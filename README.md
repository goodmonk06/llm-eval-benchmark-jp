# llm-eval-benchmark-jp

日本語ビジネスタスク向けのLLM自動評価ベンチマーク。プロンプト・期待出力・スコアリングルールを管理。

## 特徴

- 📊 日本語ビジネスタスクに特化したLLM評価
- 🔧 JSON形式でのテスト定義管理
- 🚀 CLIから簡単に実行可能
- 📈 キーワードベースのシンプルなスコアリング
- 🔌 複数のLLMプロバイダーに対応（OpenAI, Anthropic, Google AI）

## Tech Stack

- Node.js
- TypeScript
- OpenAI SDK
- Commander.js（CLI）
- JSON テスト定義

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
npm run llm-eval run --model gpt-4 --test summarization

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

### 利用可能なモデル

- `gpt-4`
- `gpt-4-turbo`
- `gpt-3.5-turbo`
- `claude-3-opus`（実装予定）
- `claude-3-sonnet`（実装予定）

### 既存のテスト

- `summarization` - ビジネス文書の要約タスク
- `proposal-structure` - ビジネス提案書の構成タスク

## ディレクトリ構成

```
llm-eval-benchmark-jp/
├── src/
│   ├── cli.ts              # CLIエントリーポイント
│   ├── types.ts            # 型定義
│   ├── runner/
│   │   └── testRunner.ts   # テスト実行ロジック
│   ├── scoring/
│   │   └── simpleScorer.ts # スコアリングロジック
│   └── llm/
│       ├── clientFactory.ts # LLMクライアントファクトリー
│       ├── modelConfig.ts   # モデル設定
│       └── openaiClient.ts  # OpenAI API クライアント
├── tests/
│   ├── summarization.json        # 要約タスク定義
│   └── proposal-structure.json   # 提案書構成タスク定義
├── package.json
├── tsconfig.json
└── README.md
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

- [ ] Anthropic Claude APIのサポート
- [ ] Google AI APIのサポート
- [ ] YAMLフォーマットのサポート
- [ ] より高度なスコアリング（LLM-as-a-Judge）
- [ ] テスト結果のJSON出力機能
- [ ] バッチ実行機能
- [ ] レポート生成機能

## ライセンス

MIT

## コントリビューション

Issue や Pull Request をお待ちしています！
