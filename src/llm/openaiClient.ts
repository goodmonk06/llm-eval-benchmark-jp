import OpenAI from 'openai';
import { LLMClient } from '../types.js';

/**
 * OpenAI APIクライアント
 */
export class OpenAIClient implements LLMClient {
  private client: OpenAI;
  public modelName: string;
  private modelId: string;

  constructor(apiKey: string, modelName: string, modelId: string) {
    this.client = new OpenAI({ apiKey });
    this.modelName = modelName;
    this.modelId = modelId;
  }

  async generate(prompt: string): Promise<string> {
    try {
      const response = await this.client.chat.completions.create({
        model: this.modelId,
        messages: [
          {
            role: 'user',
            content: prompt,
          },
        ],
        temperature: 0.7,
        max_tokens: 2000,
      });

      return response.choices[0]?.message?.content || '';
    } catch (error) {
      throw new Error(
        `OpenAI API error: ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }
}
