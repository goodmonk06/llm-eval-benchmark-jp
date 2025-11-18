import { ModelConfig } from '../types.js';

/**
 * サポートされているモデルの設定
 */
export const MODEL_CONFIGS: Record<string, ModelConfig> = {
  'gpt-4': {
    name: 'gpt-4',
    provider: 'openai',
    apiKeyEnvVar: 'OPENAI_API_KEY',
    modelId: 'gpt-4',
  },
  'gpt-4-turbo': {
    name: 'gpt-4-turbo',
    provider: 'openai',
    apiKeyEnvVar: 'OPENAI_API_KEY',
    modelId: 'gpt-4-turbo-preview',
  },
  'gpt-3.5-turbo': {
    name: 'gpt-3.5-turbo',
    provider: 'openai',
    apiKeyEnvVar: 'OPENAI_API_KEY',
    modelId: 'gpt-3.5-turbo',
  },
  'claude-3-opus': {
    name: 'claude-3-opus',
    provider: 'anthropic',
    apiKeyEnvVar: 'ANTHROPIC_API_KEY',
    modelId: 'claude-3-opus-20240229',
  },
  'claude-3-sonnet': {
    name: 'claude-3-sonnet',
    provider: 'anthropic',
    apiKeyEnvVar: 'ANTHROPIC_API_KEY',
    modelId: 'claude-3-sonnet-20240229',
  },
};

/**
 * モデル設定を取得
 */
export function getModelConfig(modelName: string): ModelConfig {
  const config = MODEL_CONFIGS[modelName];
  if (!config) {
    throw new Error(
      `Unknown model: ${modelName}. Available models: ${Object.keys(MODEL_CONFIGS).join(', ')}`
    );
  }
  return config;
}

/**
 * 利用可能なモデルのリストを取得
 */
export function getAvailableModels(): string[] {
  return Object.keys(MODEL_CONFIGS);
}
