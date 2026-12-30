# Walletly — Your Money OS

Walletly is a browser-first personal finance workspace with **W Mini**, a deterministic prompt-processing engine. It is intentionally API-free and does not download a neural model.

## W Mini prompt pipeline
1. Normalise the user message.
2. Classify common finance intents: spending, savings, budget, income, investment, summary, transaction and greeting.
3. Extract supported entities such as INR amounts, shorthand amounts (10k, 1.5 lakh) and time periods.
4. Build a structured prompt package with system instructions, a selected response style, recent chat context and recorded finance data.
5. Run deterministic calculations for supported finance tasks. Ask for missing information instead of making up figures.
6. Display the prompt analysis and confidence for each W Mini answer.

The Syntax, Clarix and Velocx choices are response-instruction profiles, not separate trained language models. W Mini is not a general-purpose neural LLM and will ask for clarification when a message is outside its supported finance workflows.

## App features
- Chat history, new chat and search (Ctrl/Cmd + K).
- Add, review and export income/expense transactions.
- Home, Finance Workspace and Account screens.
- Responsive blue glassmorphism UI with animated transitions.
- Browser-local persistence; no bank connection or server-side finance store.

## Run locally
```bash
npm install
npm run dev
``

## Test and production build
```bash
npm test
npm run build
``

The production build runs the Node test suite before Vite compiles the app.

## Data and privacy
Chat history and transactions are stored in this browser's localStorage. Transaction entries are user-entered and are not bank-synced or verified. Export a CSV backup before clearing browser data.

## Prompt package fields
Each answer can expose the processed intent, confidence, extracted entities, system instructions, recent conversation context, financial context and normalised user prompt in its expandable Prompt analysis view.
