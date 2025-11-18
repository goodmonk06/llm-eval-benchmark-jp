import { TestResult } from '../types.js';
import { ComparisonResult } from '../runner/batchRunner.js';

/**
 * Base interface for all reporters
 */
export interface IReporter {
  /**
   * Reporter name/identifier
   */
  readonly name: string;

  /**
   * Generate a report from test results
   * @param results Test results
   * @param options Reporter-specific options
   * @returns Generated report content
   */
  generate(results: TestResult[], options?: ReportOptions): Promise<string> | string;

  /**
   * Generate a comparison report from batch results
   */
  generateComparison?(comparison: ComparisonResult, options?: ReportOptions): Promise<string> | string;
}

/**
 * Report options
 */
export interface ReportOptions {
  /** Report title */
  title?: string;
  /** Include detailed breakdowns */
  detailed?: boolean;
  /** Include charts/visualizations */
  includeCharts?: boolean;
  /** Custom metadata */
  metadata?: Record<string, unknown>;
}

/**
 * Reporter registry
 */
export class ReporterRegistry {
  private static reporters: Map<string, IReporter> = new Map();

  static register(reporter: IReporter): void {
    this.reporters.set(reporter.name, reporter);
  }

  static get(name: string): IReporter | undefined {
    return this.reporters.get(name);
  }

  static getAll(): IReporter[] {
    return Array.from(this.reporters.values());
  }

  static clear(): void {
    this.reporters.clear();
  }
}
