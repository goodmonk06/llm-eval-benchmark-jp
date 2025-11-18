/**
 * テスト定義の型
 */
export interface TestDefinition {
  /** テスト名 */
  name: string;
  /** テストの説明 */
  description: string;
  /** テストケースのリスト */
  testCases: TestCase[];
}

/**
 * 個別のテストケース
 */
export interface TestCase {
  /** テストケースID */
  id: string;
  /** LLMに送るプロンプト */
  prompt: string;
  /** 評価基準 */
  evaluation: Evaluation;
}

/**
 * 評価基準
 */
export interface Evaluation {
  /** 評価タイプ */
  type: 'keyword' | 'exact' | 'custom';
  /** 必須キーワード（type が 'keyword' の場合） */
  requiredKeywords?: string[];
  /** オプショナルキーワード（type が 'keyword' の場合） */
  optionalKeywords?: string[];
  /** 期待される完全一致文字列（type が 'exact' の場合） */
  expectedOutput?: string;
  /** 評価ポイントの説明 */
  evaluationPoints?: string[];
}

/**
 * テスト結果
 */
export interface TestResult {
  /** テストケースID */
  testCaseId: string;
  /** 使用したモデル */
  model: string;
  /** プロンプト */
  prompt: string;
  /** LLMの出力 */
  output: string;
  /** スコア（0-100） */
  score: number;
  /** スコアの詳細 */
  scoreDetails: ScoreDetails;
  /** 実行時間（ミリ秒） */
  executionTime: number;
}

/**
 * スコアの詳細
 */
export interface ScoreDetails {
  /** 見つかった必須キーワード */
  foundRequiredKeywords?: string[];
  /** 見つからなかった必須キーワード */
  missingRequiredKeywords?: string[];
  /** 見つかったオプショナルキーワード */
  foundOptionalKeywords?: string[];
  /** その他のメモ */
  notes?: string;
}

/**
 * LLMクライアントのインターフェース
 */
export interface LLMClient {
  /** モデル名 */
  modelName: string;
  /** テキスト生成 */
  generate(prompt: string): Promise<string>;
}

/**
 * モデル設定
 */
export interface ModelConfig {
  /** モデル名 */
  name: string;
  /** プロバイダー */
  provider: 'openai' | 'anthropic' | 'google';
  /** APIキー環境変数名 */
  apiKeyEnvVar: string;
  /** モデルID */
  modelId: string;
}
