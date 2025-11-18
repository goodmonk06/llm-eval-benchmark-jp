import { LLMClient } from '../types.js';
import { getModelConfig } from './modelConfig.js';
import { OpenAIClient } from './openaiClient.js';

/**
 * モデル名に応じたLLMクライアントを作成
 */
export function createLLMClient(modelName: string): LLMClient {
  const config = getModelConfig(modelName);
  const apiKey = process.env[config.apiKeyEnvVar];

  if (!apiKey) {
    throw new Error(
      `API key not found. Please set ${config.apiKeyEnvVar} environment variable.`
    );
  }

  switch (config.provider) {
    case 'openai':
      return new OpenAIClient(apiKey, config.name, config.modelId);

    case 'anthropic':
      // TODO: Anthropic クライアントを実装
      throw new Error('Anthropic provider is not yet implemented');

    case 'google':
      // TODO: Google AI クライアントを実装
      throw new Error('Google provider is not yet implemented');

    default:
      throw new Error(`Unknown provider: ${config.provider}`);
  }
}
