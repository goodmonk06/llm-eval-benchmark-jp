import { TestResult } from '../types.js';
import { ComparisonResult } from '../runner/batchRunner.js';
import { IReporter, ReportOptions } from './IReporter.js';

/**
 * Markdown format reporter
 */
export class MarkdownReporter implements IReporter {
  readonly name = 'markdown';

  generate(results: TestResult[], options?: ReportOptions): string {
    const title = options?.title || 'LLM Evaluation Report';
    const timestamp = new Date().toISOString();

    let markdown = `# ${title}\n\n`;
    markdown += `**Generated:** ${timestamp}\n\n`;

    // Summary
    const totalTests = results.length;
    const totalScore = results.reduce((sum, r) => sum + r.score, 0);
    const avgScore = totalTests > 0 ? totalScore / totalTests : 0;
    const totalTime = results.reduce((sum, r) => sum + r.executionTime, 0);

    markdown += `## Summary\n\n`;
    markdown += `- **Total test cases:** ${totalTests}\n`;
    markdown += `- **Average score:** ${avgScore.toFixed(2)}/100\n`;
    markdown += `- **Total execution time:** ${totalTime}ms\n`;

    if (results.length > 0) {
      markdown += `- **Model:** ${results[0].model}\n`;
    }

    markdown += `\n`;

    // Results table
    markdown += `## Results\n\n`;
    markdown += `| Test Case | Score | Time (ms) | Status |\n`;
    markdown += `|-----------|-------|-----------|--------|\n`;

    results.forEach((result) => {
      const status = result.score >= 70 ? '✅ Pass' : result.score >= 50 ? '⚠️ Warning' : '❌ Fail';
      markdown += `| ${result.testCaseId} | ${result.score}/100 | ${result.executionTime} | ${status} |\n`;
    });

    markdown += `\n`;

    // Detailed results
    if (options?.detailed) {
      markdown += `## Detailed Results\n\n`;

      results.forEach((result) => {
        markdown += `### ${result.testCaseId}\n\n`;
        markdown += `**Score:** ${result.score}/100\n\n`;

        if (result.scoreDetails.foundRequiredKeywords?.length) {
          markdown += `**Found required keywords:**\n`;
          result.scoreDetails.foundRequiredKeywords.forEach((kw) => {
            markdown += `- ✓ ${kw}\n`;
          });
          markdown += `\n`;
        }

        if (result.scoreDetails.missingRequiredKeywords?.length) {
          markdown += `**Missing required keywords:**\n`;
          result.scoreDetails.missingRequiredKeywords.forEach((kw) => {
            markdown += `- ✗ ${kw}\n`;
          });
          markdown += `\n`;
        }

        if (result.scoreDetails.foundOptionalKeywords?.length) {
          markdown += `**Found optional keywords:**\n`;
          result.scoreDetails.foundOptionalKeywords.forEach((kw) => {
            markdown += `- + ${kw}\n`;
          });
          markdown += `\n`;
        }

        if (result.scoreDetails.notes) {
          markdown += `**Notes:** ${result.scoreDetails.notes}\n\n`;
        }

        markdown += `**Output:**\n\`\`\`\n${result.output.substring(0, 500)}${result.output.length > 500 ? '...' : ''}\n\`\`\`\n\n`;
        markdown += `---\n\n`;
      });
    }

    return markdown;
  }

  generateComparison(comparison: ComparisonResult, options?: ReportOptions): string {
    const title = options?.title || 'LLM Model Comparison Report';

    let markdown = `# ${title}\n\n`;
    markdown += `**Test:** ${comparison.testName}\n`;
    markdown += `**Timestamp:** ${comparison.timestamp}\n\n`;

    if (comparison.winner) {
      markdown += `**🏆 Winner:** ${comparison.winner}\n\n`;
    }

    // Summary table
    markdown += `## Model Rankings\n\n`;
    markdown += `| Rank | Model | Avg Score | Total Time (ms) | Status |\n`;
    markdown += `|------|-------|-----------|-----------------|--------|\n`;

    const sorted = comparison.models
      .filter((m) => !m.error)
      .sort((a, b) => b.averageScore - a.averageScore);

    sorted.forEach((model, index) => {
      const medal = index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : '';
      markdown += `| ${index + 1} ${medal} | ${model.modelName} | ${model.averageScore.toFixed(2)}/100 | ${model.totalTime} | ✅ |\n`;
    });

    // Failed models
    const failedModels = comparison.models.filter((m) => m.error);
    failedModels.forEach((model) => {
      markdown += `| - | ${model.modelName} | - | - | ❌ Failed |\n`;
    });

    markdown += `\n`;

    // Insights
    markdown += `## Insights\n\n`;
    comparison.insights.forEach((insight) => {
      markdown += `- ${insight}\n`;
    });

    markdown += `\n`;

    // Detailed comparison
    if (options?.detailed && sorted.length > 0) {
      markdown += `## Detailed Comparison\n\n`;

      // Find all test case IDs
      const testCaseIds = new Set<string>();
      sorted.forEach((model) => {
        model.results.forEach((r) => testCaseIds.add(r.testCaseId));
      });

      Array.from(testCaseIds).forEach((testCaseId) => {
        markdown += `### ${testCaseId}\n\n`;
        markdown += `| Model | Score | Time (ms) |\n`;
        markdown += `|-------|-------|-----------|\n`;

        sorted.forEach((model) => {
          const result = model.results.find((r) => r.testCaseId === testCaseId);
          if (result) {
            markdown += `| ${model.modelName} | ${result.score}/100 | ${result.executionTime} |\n`;
          }
        });

        markdown += `\n`;
      });
    }

    return markdown;
  }
}
