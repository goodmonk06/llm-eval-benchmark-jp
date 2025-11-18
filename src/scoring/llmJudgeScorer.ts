import { Evaluation, ScoreDetails, LLMClient } from '../types.js';
import { IScorer, ScoringContext } from './IScorer.js';

/**
 * LLM-as-a-Judge評価基準
 */
export interface LLMJudgeEvaluation extends Evaluation {
  type: 'llm-judge';
  /** 評価用のプロンプトテンプレート */
  judgePrompt?: string;
  /** 評価項目（各項目は0-10点） */
  criteria?: JudgeCriterion[];
}

/**
 * 評価項目
 */
export interface JudgeCriterion {
  /** 項目名 */
  name: string;
  /** 説明 */
  description: string;
  /** 重み（デフォルト: 1.0） */
  weight?: number;
}

/**
 * LLM Judge スコア詳細
 */
export interface LLMJudgeScoreDetails extends ScoreDetails {
  /** 各評価項目のスコア */
  criteriaScores?: Array<{
    name: string;
    score: number;
    reasoning: string;
  }>;
  /** 総合フィードバック */
  overallFeedback?: string;
  /** 使用したトークン数 */
  tokensUsed?: number;
}

/**
 * LLMを使用して出力を評価するスコアラー
 */
export class LLMJudgeScorer implements IScorer {
  readonly name = 'llm-judge';

  constructor(
    private judgeClient: LLMClient,
    private defaultJudgePrompt?: string
  ) {}

  supports(evaluationType: string): boolean {
    return evaluationType === 'llm-judge';
  }

  async score(
    output: string,
    evaluation: Evaluation,
    context?: ScoringContext
  ): Promise<{ score: number; details: LLMJudgeScoreDetails }> {
    const llmEval = evaluation as LLMJudgeEvaluation;

    // 評価プロンプトを構築
    const judgePrompt = this.buildJudgePrompt(output, llmEval, context);

    try {
      // LLMに評価を依頼
      const judgeResponse = await this.judgeClient.generate(judgePrompt);

      // レスポンスをパースしてスコアを抽出
      const parsedResult = this.parseJudgeResponse(judgeResponse, llmEval);

      return parsedResult;
    } catch (error) {
      console.error('LLM Judge evaluation failed:', error);
      return {
        score: 0,
        details: {
          notes: `LLM Judge evaluation failed: ${error instanceof Error ? error.message : String(error)}`,
        },
      };
    }
  }

  private buildJudgePrompt(
    output: string,
    evaluation: LLMJudgeEvaluation,
    context?: ScoringContext
  ): string {
    const customPrompt = evaluation.judgePrompt || this.defaultJudgePrompt;

    if (customPrompt) {
      // カスタムプロンプトを使用
      return customPrompt
        .replace('{output}', output)
        .replace('{prompt}', context?.prompt || '')
        .replace('{expectedAnswer}', context?.expectedAnswer || '');
    }

    // デフォルトプロンプトを構築
    const criteriaText =
      evaluation.criteria
        ?.map(
          (c, i) => `${i + 1}. ${c.name}: ${c.description} (配点: ${(c.weight || 1) * 10}点)`
        )
        .join('\n') || '全体的な品質を評価してください。';

    return `あなたは厳格な評価者です。以下の出力を評価してください。

【元のプロンプト】
${context?.prompt || '（なし）'}

【出力】
${output}

【評価基準】
${criteriaText}

【指示】
1. 各評価基準について0-10点で採点し、その理由を説明してください。
2. JSON形式で回答してください。

必須フォーマット:
\`\`\`json
{
  "criteria": [
    {"name": "基準名", "score": 8, "reasoning": "理由"}
  ],
  "overallFeedback": "総合的なフィードバック",
  "totalScore": 85
}
\`\`\`

JSON形式のみで回答してください。`;
  }

  private parseJudgeResponse(
    response: string,
    evaluation: LLMJudgeEvaluation
  ): { score: number; details: LLMJudgeScoreDetails } {
    try {
      // JSONブロックを抽出
      const jsonMatch = response.match(/```json\s*([\s\S]*?)\s*```/) || response.match(/{[\s\S]*}/);
      if (!jsonMatch) {
        throw new Error('No JSON found in judge response');
      }

      const jsonText = jsonMatch[1] || jsonMatch[0];
      const parsed = JSON.parse(jsonText);

      // スコアを計算
      let totalScore = 0;
      let totalWeight = 0;

      const criteriaScores =
        parsed.criteria?.map((c: { name: string; score: number; reasoning: string }) => {
          const criterion = evaluation.criteria?.find((ec) => ec.name === c.name);
          const weight = criterion?.weight || 1;
          totalScore += c.score * weight;
          totalWeight += 10 * weight;

          return {
            name: c.name,
            score: c.score,
            reasoning: c.reasoning,
          };
        }) || [];

      // 0-100スケールに正規化
      const normalizedScore = totalWeight > 0 ? (totalScore / totalWeight) * 100 : parsed.totalScore || 0;

      return {
        score: Math.round(normalizedScore),
        details: {
          criteriaScores,
          overallFeedback: parsed.overallFeedback,
          notes: `LLM Judge evaluation using ${this.judgeClient.modelName}`,
        },
      };
    } catch (error) {
      console.error('Failed to parse judge response:', error);
      console.error('Response was:', response);

      // フォールバック: 数値を探す
      const numbers = response.match(/\d+/g);
      const fallbackScore = numbers ? parseInt(numbers[0], 10) : 50;

      return {
        score: Math.min(100, Math.max(0, fallbackScore)),
        details: {
          notes: `Failed to parse structured response. Fallback score used.`,
          overallFeedback: response.substring(0, 200),
        },
      };
    }
  }
}
