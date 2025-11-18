import { Evaluation, ScoreDetails } from '../types.js';

/**
 * Base interface for all scorers
 */
export interface IScorer {
  /**
   * Scorer name/identifier
   */
  readonly name: string;

  /**
   * Score an output against evaluation criteria
   * @param output The LLM output to score
   * @param evaluation The evaluation criteria
   * @param context Additional context (prompt, expected answer, etc.)
   * @returns Score (0-100) and detailed breakdown
   */
  score(
    output: string,
    evaluation: Evaluation,
    context?: ScoringContext
  ): Promise<{ score: number; details: ScoreDetails }> | { score: number; details: ScoreDetails };

  /**
   * Check if this scorer supports the given evaluation type
   */
  supports(evaluationType: string): boolean;
}

/**
 * Additional context for scoring
 */
export interface ScoringContext {
  /** The original prompt */
  prompt?: string;
  /** Expected/reference answer */
  expectedAnswer?: string;
  /** Test case ID */
  testCaseId?: string;
  /** Any additional metadata */
  metadata?: Record<string, unknown>;
}

/**
 * Scorer registry for managing available scorers
 */
export class ScorerRegistry {
  private static scorers: Map<string, IScorer> = new Map();

  /**
   * Register a scorer
   */
  static register(scorer: IScorer): void {
    this.scorers.set(scorer.name, scorer);
  }

  /**
   * Get a scorer by name
   */
  static get(name: string): IScorer | undefined {
    return this.scorers.get(name);
  }

  /**
   * Get all registered scorers
   */
  static getAll(): IScorer[] {
    return Array.from(this.scorers.values());
  }

  /**
   * Find a scorer that supports the given evaluation type
   */
  static findSupporting(evaluationType: string): IScorer | undefined {
    return Array.from(this.scorers.values()).find((scorer) =>
      scorer.supports(evaluationType)
    );
  }

  /**
   * Clear all scorers (mainly for testing)
   */
  static clear(): void {
    this.scorers.clear();
  }
}
