<div align="center">

<!-- Animated banner -->
<img src="https://capsule-render.vercel.app/api?type=waving&color=0:38A9E8,100:1685C6&height=230&section=header&text=WALLETLY&fontSize=72&fontColor=FFFFFF&fontAlignY=38&animation=fadeIn&desc=Your%20Money%20OS&descSize=22&descAlignY=60" alt="Walletly banner" width="100%" />

<!-- Add your coin-with-W logo here after you save it as assets/logo.png. Use your original logo file only.
<img src="assets/logo.png" alt="Walletly logo" width="110" />
-->

<!-- Typing animation: light text on dark mode, dark blue text on light mode -->
<a href="#">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://readme-typing-svg.demolab.com?font=Fira+Code&weight=600&size=22&pause=1200&color=38A9E8&center=true&vCenter=true&width=640&height=50&lines=Your+personal+finance+workspace;Add+income+and+expenses+in+seconds;Chat+with+your+money;Your+data+stays+in+your+browser">
    <source media="(prefers-color-scheme: light)" srcset="https://readme-typing-svg.demolab.com?font=Fira+Code&weight=600&size=22&pause=1200&color=1685C6&center=true&vCenter=true&width=640&height=50&lines=Your+personal+finance+workspace;Add+income+and+expenses+in+seconds;Chat+with+your+money;Your+data+stays+in+your+browser">
    <img alt="Walletly typing animation" src="https://readme-typing-svg.demolab.com?font=Fira+Code&weight=600&size=22&pause=1200&color=1685C6&center=true&vCenter=true&width=640&height=50&lines=Your+personal+finance+workspace;Add+income+and+expenses+in+seconds;Chat+with+your+money;Your+data+stays+in+your+browser">
  </picture>
</a>

<br/>

<img src="https://img.shields.io/badge/Runs%20in-Your%20Browser-38A9E8?style=for-the-badge" alt="Runs in your browser" />
<img src="https://img.shields.io/badge/Data-Stays%20Local-1685C6?style=for-the-badge" alt="Data stays local" />
<img src="https://img.shields.io/badge/Bank%20Sync-None-203247?style=for-the-badge" alt="No bank sync" />
<img src="https://img.shields.io/badge/Intelligence-Local%20Math%20Engine-38A9E8?style=for-the-badge" alt="Local mathematical finance engine" />

</div>

---

## 👋 What is Walletly?

Walletly is a personal finance workspace that runs right in your browser.

You write down what you earn and what you spend. You look back at it whenever you like. You can also talk to it through a chat screen, like you would with a friend who helps with money.

There is no sign-up, no bank login and no server holding your numbers. Everything stays on your own device.

> [!NOTE]
> **About the Analyst:** Walletly does not use an AI model or external AI API. It calculates supported finance answers from the transactions you enter, directly in your browser. Read more about the local finance engine [below](#-walletly-analyst-intelligence-without-an-ai-api).

---

## ✨ What you can do

| | Feature | In simple words |
|---|---|---|
| 🧮 | **Walletly Analyst** | Ask finance questions and receive deterministic answers from local calculations — no AI API or model required |
| ➕ | **Add transactions** | Save your income and expenses |
| 🔍 | **Review them** | See everything you have added in one place |
| 📤 | **Export** | Download your transactions as a CSV backup |
| 🏠 | **Three screens** | Home, Finance Workspace and Account |
| 📊 | **Financial intelligence dashboard** | Six-month cash-flow trends, category analysis, savings rate and rule-based alerts |
| 🎨 | **Clean, modern look** | A glass-style design that works on phones and big screens, with smooth animations |
| 💾 | **Saved in your browser** | Your chats and transactions stay on your device |

### ⌨️ Quick search

| Shortcut | What it does |
|---|---|
| `Ctrl + K` (Windows / Linux) | Opens search |
| `Cmd + K` (Mac) | Opens search |

---

## 🚀 Run it on your computer

You need [Node.js](https://nodejs.org) installed first. It comes with `npm`.

```bash
# 1. Install what the app needs
npm install

# 2. Start the app
npm run dev
```

Open the address that shows up in your terminal, and Walletly will load in your browser.

### 📦 Make a production build

```bash
npm run build
```

---

## 🔒 Your data and privacy

Here is what Walletly does with your information, plainly:

- Your **chats and transactions** are saved in your browser's `localStorage`
- There is **no bank connection** and **no server** that stores your finances
- Every transaction is **typed in by you**. Walletly does not check it or sync it with a bank, so it is only as correct as what you enter

> [!WARNING]
> Clearing your browser data will also clear your Walletly data. **Export a CSV backup first.**

---

## 🧮 Walletly Analyst: intelligence without an AI API

Walletly Analyst does not call an LLM, AI API or external model. It interprets supported finance questions with deterministic JavaScript calculations against transactions entered by the user.

Current analysis includes:
- Income, expenses and net cash flow
- Savings-rate calculations
- Spending by category and largest expense
- Month-on-month comparison
- Straight-line month-end expense run rate
- 20% savings benchmark calculations

The dashboard adds six-month cash-flow trends and rule-based insights. Every insight is tied to a formula or a threshold and can be explained. Month-end run rates are estimates, not predictions. The engine does not access bank accounts, infer missing transactions or provide investment recommendations.

**Privacy:** analysis runs in the browser against local transaction records. No finance data is sent to an AI provider.

---

## 🎨 Colours

| Colour | Name | Code |
|---|---|---|
| ![](https://img.shields.io/badge/%2338A9E8-38A9E8?style=flat-square) | Sky blue (main) | `#38A9E8` |
| ![](https://img.shields.io/badge/%231685C6-1685C6?style=flat-square) | Ocean blue (depth) | `#1685C6` |
| ![](https://img.shields.io/badge/%23D7EEFF-D7EEFF?style=flat-square) | Ice blue (soft surfaces) | `#D7EEFF` |
| ![](https://img.shields.io/badge/%23EAF6FF-EAF6FF?style=flat-square) | Cloud blue (background) | `#EAF6FF` |
| ![](https://img.shields.io/badge/%23203247-203247?style=flat-square) | Slate ink (text) | `#203247` |
| ![](https://img.shields.io/badge/%23FFFFFF-FFFFFF?style=flat-square) | Pure white (content) | `#FFFFFF` |

---

## 🤝 Want to help?

Found a bug or have an idea? You are welcome to help.

1. Open an **Issue** and tell us what you found
2. Or fork the project, make your change, and send a **Pull Request**

---

<div align="center">

**Track it. Understand it. Own it.**

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:1685C6,100:38A9E8&height=120&section=footer" alt="footer" width="100%" />

</div>