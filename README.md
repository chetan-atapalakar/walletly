# Walletly — Your Money OS

Walletly is a browser-first personal finance workspace. The chat interface is intentionally provider-neutral: no LLM, model runtime, API integration or backend is bundled. Add your preferred model/provider integration when ready.

## App features
- Chat interface shell with chat history, new chat and search (Ctrl/Cmd + K).
- Add, review and export income/expense transactions.
- Home, Finance Workspace and Account screens.
- Responsive glassmorphism UI with animated transitions.
- Browser-local persistence; no bank connection or server-side finance store.

## Run locally
```bash
npm install
npm run dev
```

## Production build
```bash
npm run build
```

## Data and privacy
Chat history and transactions are stored in this browser's localStorage. Transaction entries are user-entered and are not bank-synced or verified. Export a CSV backup before clearing browser data.

## AI integration
No AI responses are generated until a provider/model is connected. User messages can be entered and are saved in the local chat history, ready for a future integration.
