# Walletly — Your Money OS

Walletly is a browser-first personal finance workspace with a lightweight prompt-processing assistant called **W Mini**.

## What W Mini does
W Mini is deliberately a small deterministic prompt engine, not a trained neural language model. It runs in the browser with no paid AI API, no model download and no inference server.

Pipeline:
1. Normalize the user's message.
2. Classify intent (spending, savings, budget, income, investment, summary, transaction, greeting or general).
3. Extract supported entities such as rupee amounts and time periods.
4. Build a structured prompt package with system rules, recent conversation context and the user's recorded finance data.
5. Execute deterministic finance calculations where supported; ask for missing information instead of inventing it.
6. Show the prompt analysis and confidence in the chat's expandable Prompt analysis panel.

Prompt modes (Syntax, Clarix, Velocx, Ergo) are instruction profiles in this build, not separate underlying language models. Ergo is not connected.

## Finance workspace
- Chat history and search.
- Add and view income/expense transactions.
- Recorded cash-flow summary.
- CSV export.
- Responsive blue glassmorphism UI and animated transitions.

## Run locally
```bash
npm install
npm run dev
``

## Production build
```bash
npm run build
``

## Data
Chat history and transaction entries are saved in browser localStorage. Transactions are user-entered and are not bank-synced or verified. Export a CSV backup before clearing browser data.

## Prompt design
The prompt compiler separates system instructions, conversation context, financial context, extracted entities and the original user prompt. This follows common prompt-grounding practice: clearly separate role, context, query and behavior constraints. See [Microsoft's prompt engineering guidance](https://learn.microsoft.com/en-us/azure/architecture/ai-ml/guide/rag/rag-prompt-engineering).
