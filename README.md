# llm-eval-benchmark-jp

Production-ready LLM evaluation benchmark system for Japanese business tasks. Define prompts, expected outputs, and scoring rules in JSON format, and automatically evaluate LLM responses.

## Overview

This tool provides a systematic way to evaluate Large Language Models (LLMs) on Japanese business-related tasks. It supports multiple LLM providers (OpenAI, Anthropic, Google AI), provides flexible keyword-based scoring, and outputs structured results for analysis.

**Key Features:**
- 📊 Japanese business task evaluation (summarization, email writing, proposal structure)
- 🔧 JSON-based test definition management with Zod schema validation
- 🚀 CLI-based execution with result persistence
- 📈 Simple keyword-based scoring with extensible architecture
- 🔌 Multi-provider LLM client support (OpenAI, Anthropic, Google AI)
- 🐳 Docker support for reproducible environments
- ✅ Comprehensive test coverage with Vitest

## Tech Stack

- **Runtime:** Node.js 20+
- **Language:** TypeScript 5.3+
- **LLM Clients:** OpenAI SDK
- **Validation:** Zod (schema validation)
- **CLI:** Commander.js
- **Testing:** Vitest with coverage
- **Linting:** ESLint + Prettier
- **Containerization:** Docker + Docker Compose

## Domain Model

### Core Entities

**TestDefinition**
- Contains test metadata (name, description)
- Holds multiple TestCases

**TestCase**
- Unique ID for identification
- Prompt to send to LLM
- Evaluation criteria

**Evaluation**
- Type: `keyword` | `exact` | `custom`
- Required keywords (70% weight)
- Optional keywords (30% weight)
- Expected output (for exact match)

**TestResult**
- Test case ID and model used
- LLM output text
- Score (0-100) with detailed breakdown
- Execution time in milliseconds

## インストール

```bash
# リポジトリをクローン
git clone https://github.com/goodmonk06/llm-eval-benchmark-jp.git
cd llm-eval-benchmark-jp

# 依存関係をインストール
npm install

# TypeScriptをビルド
npm run build
```

## セットアップ

### 環境変数の設定

`.env`ファイルを作成し、APIキーを設定します。

```bash
# .envファイルを作成
cp .env.example .env
```

`.env`ファイルを編集してAPIキーを設定：

```
# OpenAI API Key（必須）
OPENAI_API_KEY=your_openai_api_key_here

# Anthropic API Key（オプション）
ANTHROPIC_API_KEY=your_anthropic_api_key_here

# Google AI API Key（オプション）
GOOGLE_API_KEY=your_google_api_key_here
```

## 使い方

### 基本的な使い方

```bash
# テストを実行
npm run llm-eval run --model gpt-3.5-turbo --test summarization

# 結果をJSONファイルに保存
npm run llm-eval run --model gpt-4 --test email-writing --output

# または開発モードで
npm run dev run --model gpt-3.5-turbo --test proposal-structure
```

### 利用可能なコマンド

```bash
# モデル一覧を表示
npm run llm-eval list-models

# テスト一覧を表示
npm run llm-eval list-tests

# ヘルプを表示
npm run llm-eval --help
```

### Example Flow (Vertical Slice)

Here's a complete end-to-end flow demonstrating the system:

1. **Load test definition** (`tests/summarization.json`)
   - System reads and validates the JSON test definition using Zod schema
   - Checks for required fields and proper structure

2. **Initialize LLM client**
   - Selects appropriate provider based on model name
   - Validates API key availability from environment variables

3. **Execute test cases**
   - Sends prompts to LLM sequentially
   - Captures responses and execution time for each test case

4. **Score results**
   - Applies keyword-based scoring algorithm
   - Calculates required (70%) and optional (30%) keyword matches
   - Generates detailed scoring breakdown

5. **Display and save results**
   - Shows summary with average score across all test cases
   - Lists detailed scoring breakdown per test case
   - Optionally saves results to `results/` directory in JSON format

### Docker Usage

```bash
# Build image
docker build -t llm-eval-jp .

# Run with docker-compose
docker-compose up llm-eval

# Run specific test
docker-compose run --rm llm-eval run --model gpt-3.5-turbo --test summarization --output

# Development mode with live reload
docker-compose up llm-eval-dev
```

### 利用可能なモデル

- `gpt-4`
- `gpt-4-turbo`
- `gpt-3.5-turbo`
- `claude-3-opus`（実装予定）
- `claude-3-sonnet`（実装予定）

### 既存のテスト

- `summarization` - ビジネス文書の要約タスク (2 test cases)
- `proposal-structure` - ビジネス提案書の構成タスク (2 test cases)
- `email-writing` - ビジネスメール作成タスク (3 test cases)

## ディレクトリ構成

```
llm-eval-benchmark-jp/
├── src/
│   ├── cli.ts                      # CLI entry point
│   ├── types.ts                    # TypeScript type definitions
│   ├── runner/
│   │   └── testRunner.ts           # Test execution logic
│   ├── scoring/
│   │   ├── simpleScorer.ts         # Keyword-based scoring
│   │   └── simpleScorer.test.ts    # Scorer unit tests
│   ├── llm/
│   │   ├── clientFactory.ts        # LLM client factory
│   │   ├── modelConfig.ts          # Model configuration
│   │   └── openaiClient.ts         # OpenAI API client
│   ├── validation/
│   │   ├── schemas.ts              # Zod validation schemas
│   │   └── schemas.test.ts         # Schema validation tests
│   └── errors/
│       └── customErrors.ts         # Custom error classes
├── tests/                          # Test definitions (JSON)
│   ├── summarization.json
│   ├── proposal-structure.json
│   └── email-writing.json
├── results/                        # Test results (gitignored)
├── Dockerfile                      # Production Docker image
├── docker-compose.yml              # Docker Compose configuration
├── vitest.config.ts                # Vitest configuration
├── .eslintrc.json                  # ESLint configuration
├── .prettierrc.json                # Prettier configuration
├── package.json
├── tsconfig.json
└── README.md
```

## Development

### Scripts

```bash
# Development
npm run dev              # Run CLI in development mode with live reload
npm run build            # Build TypeScript to JavaScript
npm run start            # Run built CLI

# Testing
npm test                 # Run all tests
npm run test:watch       # Run tests in watch mode
npm run test:ui          # Open Vitest UI
npm run test:coverage    # Generate coverage report

# Linting & Formatting
npm run lint             # Check for linting errors
npm run lint:fix         # Auto-fix linting errors
npm run format           # Format code with Prettier
npm run format:check     # Check code formatting
npm run typecheck        # Type-check without building
```

## カスタムテストの追加方法

### 1. テスト定義ファイルを作成

`tests/`ディレクトリに新しいJSONファイルを作成します。

例：`tests/email-writing.json`

```json
{
  "name": "email-writing",
  "description": "ビジネスメール作成タスク",
  "testCases": [
    {
      "id": "email-001",
      "prompt": "顧客への納期遅延のお詫びメールを作成してください。",
      "evaluation": {
        "type": "keyword",
        "requiredKeywords": [
          "お詫び",
          "遅延",
          "対応"
        ],
        "optionalKeywords": [
          "ご迷惑",
          "申し訳",
          "改善"
        ],
        "evaluationPoints": [
          "謝罪の言葉が含まれているか",
          "遅延の説明があるか",
          "今後の対応が示されているか"
        ]
      }
    }
  ]
}
```

### 2. テスト定義のフォーマット

#### TestDefinition

| フィールド | 型 | 説明 |
|----------|------|------|
| `name` | string | テスト名（ファイル名と同じにすることを推奨） |
| `description` | string | テストの説明 |
| `testCases` | TestCase[] | テストケースの配列 |

#### TestCase

| フィールド | 型 | 説明 |
|----------|------|------|
| `id` | string | テストケースの一意なID |
| `prompt` | string | LLMに送るプロンプト |
| `evaluation` | Evaluation | 評価基準 |

#### Evaluation

| フィールド | 型 | 説明 |
|----------|------|------|
| `type` | "keyword" \| "exact" | 評価タイプ |
| `requiredKeywords` | string[] | 必須キーワード（70点満点） |
| `optionalKeywords` | string[] | オプショナルキーワード（30点満点） |
| `expectedOutput` | string | 期待される完全一致文字列（exactタイプの場合） |
| `evaluationPoints` | string[] | 評価ポイントの説明（ドキュメント用） |

### 3. テストを実行

```bash
npm run llm-eval run --model gpt-4 --test email-writing
```

## スコアリングの仕組み

### キーワード評価（type: "keyword"）

- **必須キーワード**：70点満点
  - 全て含まれていれば70点
  - 含まれているキーワードの割合で按分
- **オプショナルキーワード**：30点満点
  - 全て含まれていれば30点
  - 含まれているキーワードの割合で按分

例：
- 必須キーワード：3個中2個 → 46.7点
- オプショナルキーワード：3個中1個 → 10点
- 合計：56.7点

### 完全一致評価（type: "exact"）

- 期待される出力と完全に一致：100点
- 一致しない：0点

## 今後の拡張予定

- [ ] Anthropic Claude API full support
- [ ] Google AI API full support
- [ ] YAML test definition format
- [ ] Advanced LLM-as-a-Judge scoring
- [ ] Batch execution mode for multiple tests
- [ ] HTML report generation
- [ ] Comparative analysis across models
- [ ] Cost tracking per evaluation
- [ ] Streaming evaluation support

## ライセンス

MIT

## コントリビューション

Contributions are welcome! Please feel free to submit issues or pull requests.

### Development Guidelines

1. Write tests for new features
2. Run `npm run lint:fix` and `npm run format` before committing
3. Ensure `npm test` passes
4. Update README for new features or changes
