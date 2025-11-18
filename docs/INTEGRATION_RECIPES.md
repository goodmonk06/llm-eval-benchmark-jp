# Integration Recipes

This document provides practical integration patterns for incorporating llm-eval-benchmark-jp into various workflows and systems.

## CI/CD Integration

### GitHub Actions

Create `.github/workflows/llm-eval.yml`:

```yaml
name: LLM Evaluation

on:
  pull_request:
    paths:
      - 'prompts/**'
      - 'tests/**'
  schedule:
    - cron: '0 2 * * *'  # Daily at 2 AM

jobs:
  evaluate:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3

      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '20'

      - name: Install dependencies
        run: npm ci

      - name: Run evaluation
        env:
          OPENAI_API_KEY: ${{ secrets.OPENAI_API_KEY }}
        run: |
          npm run llm-eval run --model gpt-3.5-turbo --test summarization --output
          npm run llm-eval report --input results/*.json --format markdown --output report.md

      - name: Comment PR with results
        if: github.event_name == 'pull_request'
        uses: actions/github-script@v6
        with:
          script: |
            const fs = require('fs');
            const report = fs.readFileSync('report.md', 'utf8');
            github.rest.issues.createComment({
              issue_number: context.issue.number,
              owner: context.repo.owner,
              repo: context.repo.repo,
              body: `## LLM Evaluation Results\n\n${report}`
            });

      - name: Upload results
        uses: actions/upload-artifact@v3
        with:
          name: llm-eval-results
          path: results/
```

### GitLab CI

Create `.gitlab-ci.yml`:

```yaml
llm-evaluation:
  image: node:20-alpine
  stage: test
  only:
    - merge_requests
    - schedules
  script:
    - npm ci
    - npm run llm-eval run --model gpt-3.5-turbo --test summarization --output
    - npm run llm-eval report --input results/*.json --format markdown --output report.md
  artifacts:
    reports:
      junit: results/*.xml
    paths:
      - results/
      - report.md
  rules:
    - if: '$CI_PIPELINE_SOURCE == "merge_request_event"'
    - if: '$CI_PIPELINE_SOURCE == "schedule"'
```

## Docker Integration

### Standalone Evaluation Service

```yaml
# docker-compose.yml
version: '3.8'

services:
  llm-eval:
    build: .
    environment:
      - OPENAI_API_KEY=${OPENAI_API_KEY}
    volumes:
      - ./tests:/app/tests:ro
      - ./results:/app/results
    command: run --model gpt-4 --test summarization --output
```

Run:
```bash
docker-compose run llm-eval run --model gpt-4 --test summarization --output
```

### Scheduled Evaluations

```yaml
# docker-compose.scheduler.yml
version: '3.8'

services:
  scheduler:
    image: mcuadros/ofelia:latest
    depends_on:
      - llm-eval
    command: daemon --docker
    volumes:
      - /var/run/docker.sock:/var/run/docker.sock:ro
    labels:
      ofelia.job-run.llm-eval-daily.schedule: "0 2 * * *"
      ofelia.job-run.llm-eval-daily.container: "llm-eval"
      ofelia.job-run.llm-eval-daily.command: "run --model gpt-4 --test all --output"
```

## Webhook Notifications

### Slack Integration

Create `scripts/notify-slack.ts`:

```typescript
import { readFile } from 'fs/promises';
import { IncomingWebhook } from '@slack/webhook';

const webhook = new IncomingWebhook(process.env.SLACK_WEBHOOK_URL!);

async function notifySlack(resultFile: string) {
  const content = await readFile(resultFile, 'utf-8');
  const data = JSON.parse(content);

  const { metadata, results } = data;
  const avgScore = metadata.averageScore.toFixed(2);

  await webhook.send({
    text: `LLM Evaluation Complete: ${metadata.testName}`,
    blocks: [
      {
        type: 'section',
        text: {
          type: 'mrkdwn',
          text: `*${metadata.testName}* evaluation complete\\n*Model:* ${metadata.modelName}\\n*Score:* ${avgScore}/100`
        }
      },
      {
        type: 'section',
        fields: [
          { type: 'mrkdwn', text: `*Tests:* ${metadata.totalTests}` },
          { type: 'mrkdwn', text: `*Time:* ${metadata.totalExecutionTime}ms` }
        ]
      }
    ]
  });
}

notifySlack(process.argv[2]);
```

Usage:
```bash
npm run llm-eval run --model gpt-4 --test summarization --output
node scripts/notify-slack.ts results/latest.json
```

## Monitoring & Observability

### Prometheus Metrics

Create `src/observability/metrics.ts`:

```typescript
import { Registry, Counter, Histogram } from 'prom-client';

export const register = new Registry();

export const testExecutions = new Counter({
  name: 'llm_eval_test_executions_total',
  help: 'Total number of test executions',
  labelNames: ['model', 'test', 'status'],
  registers: [register],
});

export const testScores = new Histogram({
  name: 'llm_eval_test_scores',
  help: 'Distribution of test scores',
  labelNames: ['model', 'test', 'test_case'],
  buckets: [0, 25, 50, 70, 85, 95, 100],
  registers: [register],
});

export const apiLatency = new Histogram({
  name: 'llm_eval_api_latency_ms',
  help: 'LLM API call latency in milliseconds',
  labelNames: ['model', 'provider'],
  buckets: [100, 500, 1000, 2000, 5000, 10000],
  registers: [register],
});
```

Integrate into TestRunner:
```typescript
// After test execution
testExecutions.inc({ model, test: testName, status: 'success' });
testScores.observe({ model, test: testName, test_case: testCaseId }, score);
apiLatency.observe({ model, provider: 'openai' }, executionTime);
```

Expose metrics endpoint:
```typescript
import express from 'express';
import { register } from './observability/metrics';

const app = express();
app.get('/metrics', async (req, res) => {
  res.set('Content-Type', register.contentType);
  res.end(await register.metrics());
});
app.listen(9090);
```

## Database Integration (Historical Tracking)

### SQLite Storage

```typescript
// src/storage/sqlite.ts
import Database from 'better-sqlite3';

export class ResultsDatabase {
  private db: Database.Database;

  constructor(dbPath: string = './data/results.db') {
    this.db = new Database(dbPath);
    this.init();
  }

  private init() {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS test_runs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        test_name TEXT NOT NULL,
        model_name TEXT NOT NULL,
        timestamp TEXT NOT NULL,
        average_score REAL NOT NULL,
        total_time INTEGER NOT NULL,
        metadata TEXT
      );

      CREATE TABLE IF NOT EXISTS test_results (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        run_id INTEGER NOT NULL,
        test_case_id TEXT NOT NULL,
        score INTEGER NOT NULL,
        execution_time INTEGER NOT NULL,
        output TEXT,
        score_details TEXT,
        FOREIGN KEY (run_id) REFERENCES test_runs(id)
      );

      CREATE INDEX IF NOT EXISTS idx_runs_test_model
        ON test_runs(test_name, model_name, timestamp);
    `);
  }

  saveRun(testName: string, modelName: string, results: TestResult[]) {
    const avgScore = results.reduce((sum, r) => sum + r.score, 0) / results.length;
    const totalTime = results.reduce((sum, r) => sum + r.executionTime, 0);

    const run = this.db.prepare(`
      INSERT INTO test_runs (test_name, model_name, timestamp, average_score, total_time)
      VALUES (?, ?, datetime('now'), ?, ?)
    `).run(testName, modelName, avgScore, totalTime);

    const insertResult = this.db.prepare(`
      INSERT INTO test_results (run_id, test_case_id, score, execution_time, output, score_details)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    for (const result of results) {
      insertResult.run(
        run.lastInsertRowid,
        result.testCaseId,
        result.score,
        result.executionTime,
        result.output,
        JSON.stringify(result.scoreDetails)
      );
    }

    return run.lastInsertRowid;
  }

  getHistory(testName: string, modelName: string, limit: number = 10) {
    return this.db.prepare(`
      SELECT * FROM test_runs
      WHERE test_name = ? AND model_name = ?
      ORDER BY timestamp DESC
      LIMIT ?
    `).all(testName, modelName, limit);
  }
}
```

## API Server Integration

### Express REST API

```typescript
// src/server/app.ts
import express from 'express';
import { TestRunner } from './runner/testRunner';
import { createLLMClient } from './llm/clientFactory';

const app = express();
app.use(express.json());

app.post('/api/evaluate', async (req, res) => {
  const { model, test } = req.body;

  try {
    const client = createLLMClient(model);
    const runner = new TestRunner();
    const testDef = await runner.loadTestDefinition(test);
    const results = await runner.runTest(testDef, client);

    res.json({
      success: true,
      results,
      metadata: {
        model,
        test,
        timestamp: new Date().toISOString(),
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

app.listen(3000, () => {
  console.log('LLM Eval API listening on port 3000');
});
```

## Automated Regression Testing

### Pre-commit Hook

Create `.husky/pre-commit`:

```bash
#!/bin/sh
. "$(dirname "$0")/_/husky.sh"

# Run evaluation on changed prompts
CHANGED_PROMPTS=$(git diff --cached --name-only | grep "prompts/.*\.txt$")

if [ -n "$CHANGED_PROMPTS" ]; then
  echo "🔍 Detected prompt changes, running evaluation..."
  npm run llm-eval run --model gpt-3.5-turbo --test quick-check

  if [ $? -ne 0 ]; then
    echo "❌ Evaluation failed. Commit aborted."
    exit 1
  fi
fi
```

## Dashboard Integration

### Grafana Dashboard

Example Grafana dashboard JSON for Prometheus metrics:

```json
{
  "dashboard": {
    "title": "LLM Evaluation Dashboard",
    "panels": [
      {
        "title": "Average Test Scores",
        "targets": [
          {
            "expr": "avg(llm_eval_test_scores) by (model, test)"
          }
        ],
        "type": "graph"
      },
      {
        "title": "API Latency",
        "targets": [
          {
            "expr": "histogram_quantile(0.95, llm_eval_api_latency_ms)"
          }
        ],
        "type": "graph"
      }
    ]
  }
}
```

## Cost Tracking Integration

### OpenAI Usage Tracking

```typescript
// src/cost/costTracker.ts
export class CostTracker {
  private static readonly PRICING = {
    'gpt-4': { input: 0.03, output: 0.06 },
    'gpt-3.5-turbo': { input: 0.0015, output: 0.002 },
  };

  static estimateCost(model: string, inputTokens: number, outputTokens: number): number {
    const pricing = this.PRICING[model as keyof typeof this.PRICING];
    if (!pricing) return 0;

    return (
      (inputTokens / 1000) * pricing.input +
      (outputTokens / 1000) * pricing.output
    );
  }

  static async trackUsage(results: TestResult[], model: string) {
    // Estimate tokens (rough approximation: 1 token ≈ 4 characters)
    const totalInput = results.reduce((sum, r) => sum + r.prompt.length / 4, 0);
    const totalOutput = results.reduce((sum, r) => sum + r.output.length / 4, 0);

    const estimatedCost = this.estimateCost(model, totalInput, totalOutput);

    console.log(`\n💰 Estimated cost: $${estimatedCost.toFixed(4)}`);
    console.log(`   Input tokens: ~${Math.round(totalInput)}`);
    console.log(`   Output tokens: ~${Math.round(totalOutput)}`);

    return estimatedCost;
  }
}
```

## Multi-Environment Setup

### Development, Staging, Production

```typescript
// config/environments.ts
export const environments = {
  development: {
    models: ['gpt-3.5-turbo'],  // Cheap for iteration
    tests: ['quick-check'],      // Subset of tests
    saveResults: false,
  },
  staging: {
    models: ['gpt-3.5-turbo', 'gpt-4'],
    tests: ['all'],
    saveResults: true,
    notifySlack: true,
  },
  production: {
    models: ['gpt-4'],           // Best model only
    tests: ['critical'],         // Core tests
    saveResults: true,
    notifySlack: true,
    alertOnRegression: true,
  },
};

export function getConfig() {
  const env = process.env.NODE_ENV || 'development';
  return environments[env as keyof typeof environments];
}
```

## Summary

These integration patterns enable:
- **Automated testing** in CI/CD pipelines
- **Real-time monitoring** with Prometheus/Grafana
- **Historical tracking** with database storage
- **Team notifications** via Slack/webhooks
- **Cost management** with usage tracking
- **API integration** for custom workflows

Choose the patterns that fit your team's needs and gradually adopt more as your LLM evaluation maturity grows.
