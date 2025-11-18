/**
 * カスタムエラーの基底クラス
 */
export class BaseError extends Error {
  constructor(
    message: string,
    public code: string,
    public statusCode: number = 500
  ) {
    super(message);
    this.name = this.constructor.name;
    Error.captureStackTrace(this, this.constructor);
  }
}

/**
 * テスト定義が見つからない
 */
export class TestDefinitionNotFoundError extends BaseError {
  constructor(testName: string) {
    super(`Test definition not found: ${testName}`, 'TEST_NOT_FOUND', 404);
  }
}

/**
 * テスト定義のバリデーションエラー
 */
export class TestDefinitionValidationError extends BaseError {
  constructor(message: string, public validationErrors?: unknown) {
    super(message, 'VALIDATION_ERROR', 400);
  }
}

/**
 * LLMクライアントエラー
 */
export class LLMClientError extends BaseError {
  constructor(message: string, public provider?: string) {
    super(message, 'LLM_CLIENT_ERROR', 500);
  }
}

/**
 * APIキーが設定されていない
 */
export class APIKeyNotFoundError extends BaseError {
  constructor(keyName: string) {
    super(
      `API key not found. Please set ${keyName} environment variable.`,
      'API_KEY_NOT_FOUND',
      401
    );
  }
}

/**
 * モデルが見つからない
 */
export class ModelNotFoundError extends BaseError {
  constructor(modelName: string, availableModels: string[]) {
    super(
      `Unknown model: ${modelName}. Available models: ${availableModels.join(', ')}`,
      'MODEL_NOT_FOUND',
      404
    );
  }
}

/**
 * エラーフォーマッター
 */
export class ErrorFormatter {
  static format(error: unknown): {
    message: string;
    code: string;
    statusCode: number;
    details?: unknown;
  } {
    if (error instanceof BaseError) {
      return {
        message: error.message,
        code: error.code,
        statusCode: error.statusCode,
        details:
          error instanceof TestDefinitionValidationError ? error.validationErrors : undefined,
      };
    }

    if (error instanceof Error) {
      return {
        message: error.message,
        code: 'INTERNAL_ERROR',
        statusCode: 500,
      };
    }

    return {
      message: 'An unknown error occurred',
      code: 'UNKNOWN_ERROR',
      statusCode: 500,
      details: error,
    };
  }
}
