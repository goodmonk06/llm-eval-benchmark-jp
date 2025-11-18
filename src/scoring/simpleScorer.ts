import { Evaluation, ScoreDetails } from '../types.js';
import { IScorer, ScoringContext } from './IScorer.js';

/**
 * シンプルなキーワードベース評価スコアラー
 */
export class SimpleScorer implements IScorer {
  readonly name = 'simple';

  /**
   * 出力をスコアリング
   * @param output LLMの出力
   * @param evaluation 評価基準
   * @param context スコアリングコンテキスト（未使用）
   * @returns スコア（0-100）とその詳細
   */
  score(
    output: string,
    evaluation: Evaluation,
    _context?: ScoringContext
  ): { score: number; details: ScoreDetails } {
    switch (evaluation.type) {
      case 'keyword':
        return this.scoreByKeywords(output, evaluation);
      case 'exact':
        return this.scoreByExactMatch(output, evaluation);
      default:
        throw new Error(`Unsupported evaluation type: ${evaluation.type}`);
    }
  }

  /**
   * Check if this scorer supports the given evaluation type
   */
  supports(evaluationType: string): boolean {
    return evaluationType === 'keyword' || evaluationType === 'exact';
  }

  /**
   * キーワードベースのスコアリング
   */
  private scoreByKeywords(
    output: string,
    evaluation: Evaluation
  ): { score: number; details: ScoreDetails } {
    const requiredKeywords = evaluation.requiredKeywords || [];
    const optionalKeywords = evaluation.optionalKeywords || [];

    const foundRequired: string[] = [];
    const missingRequired: string[] = [];
    const foundOptional: string[] = [];

    // 必須キーワードのチェック
    for (const keyword of requiredKeywords) {
      if (output.includes(keyword)) {
        foundRequired.push(keyword);
      } else {
        missingRequired.push(keyword);
      }
    }

    // オプショナルキーワードのチェック
    for (const keyword of optionalKeywords) {
      if (output.includes(keyword)) {
        foundOptional.push(keyword);
      }
    }

    // スコア計算
    // 必須キーワード: 70点満点
    // オプショナルキーワード: 30点満点
    let score = 0;

    if (requiredKeywords.length > 0) {
      const requiredScore = (foundRequired.length / requiredKeywords.length) * 70;
      score += requiredScore;
    } else {
      // 必須キーワードがない場合は基本点として70点を与える
      score += 70;
    }

    if (optionalKeywords.length > 0) {
      const optionalScore = (foundOptional.length / optionalKeywords.length) * 30;
      score += optionalScore;
    } else {
      // オプショナルキーワードがない場合は基本点として30点を与える
      score += 30;
    }

    return {
      score: Math.round(score),
      details: {
        foundRequiredKeywords: foundRequired,
        missingRequiredKeywords: missingRequired,
        foundOptionalKeywords: foundOptional,
      },
    };
  }

  /**
   * 完全一致ベースのスコアリング
   */
  private scoreByExactMatch(
    output: string,
    evaluation: Evaluation
  ): { score: number; details: ScoreDetails } {
    const expectedOutput = evaluation.expectedOutput || '';
    const isMatch = output.trim() === expectedOutput.trim();

    return {
      score: isMatch ? 100 : 0,
      details: {
        notes: isMatch ? '完全一致しました' : '一致しませんでした',
      },
    };
  }
}
