# Walletly

Walletly is a private, browser-first personal finance workspace.

## Features
- Overview dashboard with income, expenses, net cash flow and savings rate.
- Cash-flow and expense-category visualisations.
- Add, filter, delete and export transactions as CSV.
- Local-first transaction persistence using browser localStorage.
- W Assistant powered by WebLLM and WebGPU. No paid AI API key or server-side inference endpoint is used.
- Streaming responses and a model loading progress indicator.
- Responsive dark glassmorphism interface with the W Coin brand mark.

## Run locally
```bash
npm install
npm run dev
``

## Build
```bash
npm run build
npm run preview
``

## Local AI
W Assistant uses `@mlc-ai/web-llm`. On a supported browser/device, select a model and press **Load local model**. The first load downloads model weights and can take time; WebLLM caches model assets in browser storage for later use. Chat generation then runs on the device through WebGPU.

WebGPU support and available memory vary by browser and device. If `navigator.gpu` is unavailable, the dashboard and transaction features remain usable, but local inference is disabled. Try a current Chromium-based browser on a compatible device.

Official documentation: https://webllm.mlc.ai/docs/user/basic_usage.html

## Data and privacy
Transactions are user-entered records stored in this browser's localStorage. They are not imported from a bank and are not verified account balances. When local AI is loaded, the current transaction context is passed to the in-browser model; no Walletly chat API route is used.

Clearing browser site data may remove locally stored transactions and cached model assets. Export a CSV backup when needed.

## Deployment
The repository is configured for Vercel with Vite and SPA rewrites. Pushes to `main` trigger deployments after the Git repository is connected.
