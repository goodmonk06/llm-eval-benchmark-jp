# Domain Notes: LLM Evaluation Framework

## Domain Overview

This framework addresses the critical challenge of evaluating Large Language Models (LLMs) on domain-specific tasks, particularly Japanese business scenarios. Unlike generic benchmarks, it provides realistic, practical assessments of how LLMs perform in actual business contexts.

## Core Domain Concepts

### 1. Test Definition
A **Test Definition** represents a complete evaluation scenario:
- **Name**: Unique identifier (e.g., "summarization", "email-writing")
- **Description**: Human-readable explanation of what's being tested
- **Test Cases**: Array of specific prompts and expected behaviors

**Design Philosophy**: Test definitions are version-controlled JSON files, making them:
- Easy to review and diff in pull requests
- Shareable across teams and organizations
- Simple to extend without code changes

### 2. Test Case
An individual **Test Case** is a single prompt-evaluation pair:
- **ID**: Unique identifier within the test (e.g., "email-001")
- **Prompt**: The exact input sent to the LLM
- **Evaluation Criteria**: How to measure success

**Key Insight**: Test cases are designed to be independent and parallelizable, though currently executed sequentially to avoid rate limits.

### 3. Evaluation Methods

The framework supports multiple evaluation approaches:

#### Simple Keyword Matching
- **Use Case**: Quick, deterministic evaluation
- **Scoring**: 70% weight on required keywords, 30% on optional
- **Pros**: Fast, no API costs, predictable
- **Cons**: Lacks semantic understanding

#### LLM-as-a-Judge
- **Use Case**: Nuanced, semantic evaluation
- **Scoring**: Uses another LLM (typically GPT-4) to assess quality
- **Pros**: Understands context, reasoning, tone
- **Cons**: Additional API costs, less deterministic

#### Future: Semantic Similarity
- **Use Case**: Comparing against reference answers
- **Scoring**: Embedding-based cosine similarity
- **Pros**: Balance of speed and semantic understanding

### 4. Scoring Details
Each evaluation produces:
- **Score** (0-100): Quantitative measure
- **Details**: Structured breakdown (keywords found/missing, reasoning, etc.)
- **Execution Time**: Performance tracking

### 5. Test Results
Complete record of execution:
- Test case ID and model used
- Prompt and LLM output
- Score and detailed breakdown
- Timing information

Results are:
- Persisted to JSON files with metadata
- Indexed by timestamp for historical tracking
- Structured for easy comparison and analysis

## Domain Model Relationships

```
TestDefinition (1) ──────> (N) TestCase
TestCase (1) ──────> (1) Evaluation
Evaluation (1) ──────> (1) EvaluationType [keyword|exact|llm-judge]

TestRun (1) ──────> (1) TestDefinition
TestRun (1) ──────> (1) LLMClient
TestRun (1) ──────> (N) TestResult

TestResult (1) ──────> (1) TestCase
TestResult (1) ──────> (1) ScoreDetails

BatchRun (1) ──────> (N) ModelBatchResult
ModelBatchResult (1) ──────> (N) TestResult
```

## Domain Invariants & Rules

### Invariant 1: Score Range
**Rule**: All scores must be in range [0, 100]
**Enforcement**: Scorers clamp values, math operations use Math.min/Math.max

### Invariant 2: Test Case Independence
**Rule**: Test cases should not depend on each other's execution
**Rationale**: Enables parallelization, easier debugging, clearer results

### Invariant 3: Idempotency
**Rule**: Running the same test with the same model should produce comparable results
**Reality**: LLM outputs vary; framework captures this variance for analysis

### Invariant 4: Validation Before Execution
**Rule**: All test definitions must pass Zod schema validation
**Benefit**: Fail fast with clear error messages, not during execution

## Extension Points

### Custom Scorers
Implement `IScorer` interface:
```typescript
interface IScorer {
  name: string;
  score(output: string, evaluation: Evaluation, context?: ScoringContext): Promise<Result>;
  supports(evaluationType: string): boolean;
}
```

**Use Cases**:
- Domain-specific evaluation (legal compliance, medical accuracy)
- Multi-language support
- Custom rubrics

### Custom Reporters
Implement `IReporter` interface:
```typescript
interface IReporter {
  name: string;
  generate(results: TestResult[], options?: ReportOptions): string;
  generateComparison?(comparison: ComparisonResult): string;
}
```

**Use Cases**:
- HTML dashboards
- PDF reports
- Slack/Discord notifications
- Grafana dashboards

### Custom LLM Providers
Implement `LLMClient` interface:
```typescript
interface LLMClient {
  modelName: string;
  generate(prompt: string): Promise<string>;
}
```

**Use Cases**:
- Self-hosted models (Ollama, vLLM)
- Custom API endpoints
- Mock clients for testing

## Common Patterns

### Pattern 1: Progressive Enhancement
Start with simple keyword evaluation, graduate to LLM-as-a-Judge for refinement:
1. Prototype tests with keyword matching
2. Iterate based on keyword findings
3. Add LLM-Judge for final validation

### Pattern 2: Comparative Analysis
Use batch execution to compare models:
1. Define comprehensive test suite
2. Run across multiple models
3. Analyze score distribution
4. Select best model for use case

### Pattern 3: Regression Detection
Track scores over time:
1. Baseline with initial model version
2. Regular automated runs
3. Alert on significant score drops
4. Investigate prompt engineering changes

### Pattern 4: Cost Optimization
Balance evaluation rigor with costs:
1. Quick keyword scan on all outputs
2. LLM-Judge on borderline cases (40-70 score)
3. Manual review only on failures

## Business Value Propositions

### For Engineering Teams
- **Objective model selection** replacing gut feelings
- **Automated regression testing** for prompt changes
- **Performance benchmarking** across versions

### For Product Teams
- **Quality metrics** for AI features
- **Comparative analysis** for vendor evaluation
- **User experience validation** before deployment

### For Procurement Teams
- **Vendor comparison** with standardized tests
- **Cost/performance analysis** across providers
- **Contract negotiation** backed by data

## Future Domain Extensions

### Advanced Evaluation Methods
- **Multi-turn conversation** evaluation
- **Factual accuracy** checking against knowledge bases
- **Bias and safety** detection
- **Multilingual** support beyond Japanese

### Enhanced Analytics
- **Statistical significance** testing
- **Confidence intervals** for scores
- **Trend analysis** over time
- **Anomaly detection** for outliers

### Integration Capabilities
- **CI/CD hooks** for automated testing
- **Webhook notifications** for stakeholders
- **Dashboard APIs** for real-time monitoring
- **Data export** to BI tools
