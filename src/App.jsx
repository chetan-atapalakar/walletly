import React, { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUp, BarChart3, Bell, CalendarDays, ChevronDown, ChevronRight,
  Coins, Database, Download, House, Layers, Menu, MessageSquare,
  MoreHorizontal, Paperclip, Plus, Search, Settings2, ShieldCheck,
  Sparkles, TrendingUp, User, X
} from "lucide-react";
import "./style.css";
import { answerFinanceQuestion, buildFinanceSnapshot, buildFinanceInsights, buildMonthlyHistory } from "./financeEngine.js";

const STARTER_CHATS = [
  { id: "c1", title: "Track my December spending", group: "Today", messages: [] },
  { id: "c2", title: "Plan SIP for next 5 years", group: "Today", messages: [] },
  { id: "c3", title: "My monthly finance summary", group: "Today", messages: [] },
  { id: "c4", title: "Save ₹10,000 this month", group: "Yesterday", messages: [] },
  { id: "c5", title: "Analyze my expenses", group: "Yesterday", messages: [] },
  { id: "c6", title: "Build an emergency fund", group: "This Week", messages: [] },
  { id: "c7", title: "Debt repayment plan", group: "This Week", messages: [] }
];

const CATEGORIES = ["Food", "Housing", "Transport", "Bills", "Shopping", "Health", "Education", "Other"];
const PROMPTS = [
  { icon: TrendingUp, label: "Analyse monthly spending", prompt: "How much did I spend this month?" },
  { icon: Coins, label: "Calculate savings rate", prompt: "What is my savings rate this month?" },
  { icon: BarChart3, label: "Find largest expense", prompt: "What is my largest expense this month?" },
  { icon: CalendarDays, label: "Estimate month-end spend", prompt: "Estimate my month-end expenses." }
];

function makeId() {
  return typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : String(Date.now()) + "-" + Math.random().toString(36).slice(2);
}

function localDateString(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return year + "-" + month + "-" + day;
}

function isValidDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parts = value.split("-").map(Number);
  const date = new Date(parts[0], parts[1] - 1, parts[2]);
  return date.getFullYear() === parts[0] && date.getMonth() === parts[1] - 1 && date.getDate() === parts[2];
}

function makeChat() {
  return { id: makeId(), title: "New conversation", group: "Today", createdAt: new Date().toISOString(), messages: [] };
}

function loadChats() {
  try {
    const raw = localStorage.getItem("walletly_chats");
    if (raw !== null) {
      const saved = JSON.parse(raw);
      if (Array.isArray(saved)) {
        const cleaned = saved
          .filter(chat => chat && chat.id !== undefined && chat.id !== null)
          .map(chat => ({
            id: String(chat.id),
            title: typeof chat.title === "string" && chat.title.trim() ? chat.title.trim() : "Untitled chat",
            group: ["Today", "Yesterday", "This Week"].includes(chat.group) ? chat.group : "This Week",
            createdAt: typeof chat.createdAt === "string" ? chat.createdAt : "",
            messages: Array.isArray(chat.messages)
              ? chat.messages
                  .filter(message => message && typeof message.content === "string")
                  .map(message => ({
                    role: message.role === "assistant" ? "assistant" : "user",
                    content: message.content,
                    id: message.id ? String(message.id) : makeId()
                  }))
              : []
          }));
        return cleaned.length ? cleaned : [makeChat()];
      }
    }
  } catch (error) {
    console.warn("Walletly could not read saved chats.", error);
  }
  return STARTER_CHATS;
}

function loadTransactions() {
  try {
    const raw = localStorage.getItem("walletly_transactions");
    if (!raw) return [];
    const saved = JSON.parse(raw);
    if (!Array.isArray(saved)) return [];
    return saved
      .filter(item => item && typeof item.title === "string")
      .map(item => {
        const amount = Number(item.amount);
        if (!item.title.trim() || !Number.isFinite(amount) || amount <= 0 || amount > Number.MAX_SAFE_INTEGER) return null;
        return {
          id: item.id ? String(item.id) : makeId(),
          title: item.title.trim().slice(0, 120),
          amount,
          type: item.type === "income" ? "income" : "expense",
          category: CATEGORIES.includes(item.category) ? item.category : "Other",
          date: isValidDate(item.date) ? item.date : localDateString()
        };
      })
      .filter(Boolean);
  } catch (error) {
    console.warn("Walletly could not read saved transactions.", error);
    return [];
  }
}

function saveLocal(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.warn("Walletly local save failed.", error);
  }
}

const money = value => new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2
}).format(Number.isFinite(Number(value)) ? Number(value) : 0);

function groupForChat(chat) {
  if (!chat.createdAt) return chat.group;
  const created = new Date(chat.createdAt);
  if (Number.isNaN(created.getTime())) return chat.group;
  const today = new Date();
  const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
  const chatStart = new Date(created.getFullYear(), created.getMonth(), created.getDate()).getTime();
  const daysAgo = Math.floor((todayStart - chatStart) / 86400000);
  if (daysAgo <= 0) return "Today";
  if (daysAgo === 1) return "Yesterday";
  if (daysAgo < 7) return "This Week";
  return "Earlier";
}

function csvCell(value) {
  let text = String(value ?? "");
  if (/^\s*[=+@-]/.test(text)) text = "'" + text;
  return '"' + text.replace(/"/g, '""') + '"';
}

export default function App() {
  const [initialChats] = useState(loadChats);
  const [chats, setChats] = useState(initialChats);
  const [active, setActive] = useState(() => initialChats[0]?.id || "");
  const [section, setSection] = useState("AI");
  const [search, setSearch] = useState("");
  const [composerText, setComposerText] = useState("");
  const [toolsOpen, setToolsOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const [transactions, setTransactions] = useState(loadTransactions);
  const [showAdd, setShowAdd] = useState(false);
  const [draft, setDraft] = useState(() => ({
    title: "", amount: "", type: "expense", category: "Food", date: localDateString()
  }));

  const bottomRef = useRef(null);
  const searchRef = useRef(null);
  const composerRef = useRef(null);
  const noticeTimer = useRef(null);

  const activeChat = chats.find(chat => chat.id === active) || chats[0];
  const totals = useMemo(() => transactions.reduce((result, item) => {
    if (item.type === "income") result.income += item.amount;
    else result.expenses += item.amount;
    result.net = result.income - result.expenses;
    return result;
  }, { income: 0, expenses: 0, net: 0 }), [transactions]);
  const financeSnapshot = useMemo(() => buildFinanceSnapshot(transactions), [transactions]);
  const financeInsights = useMemo(() => buildFinanceInsights(financeSnapshot), [financeSnapshot]);
  const monthlyHistory = useMemo(() => buildMonthlyHistory(transactions), [transactions]);
  const maxMonthlyValue = Math.max(1, ...monthlyHistory.flatMap(item => [item.income, item.expenses]));

  useEffect(() => saveLocal("walletly_chats", chats), [chats]);
  useEffect(() => saveLocal("walletly_transactions", transactions), [transactions]);
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [activeChat?.messages]);
  useEffect(() => {
    if (!chats.some(chat => chat.id === active)) setActive(chats[0]?.id || "");
  }, [chats, active]);
  useEffect(() => {
    const onKeyDown = event => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchRef.current?.focus();
      }
      if (event.key === "Escape") {
        setShowAdd(false);
        setOpenMenu("");
        setToolsOpen(false);
        setMobileOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);
  useEffect(() => () => {
    if (noticeTimer.current) window.clearTimeout(noticeTimer.current);
  }, []);

  function notify(message, duration = 2400) {
    if (noticeTimer.current) window.clearTimeout(noticeTimer.current);
    setNotice(message);
    noticeTimer.current = window.setTimeout(() => setNotice(""), duration);
  }

  function navigate(nextSection) {
    setSection(nextSection);
    setMobileOpen(false);
    setToolsOpen(false);
  }

  function newChat() {
    const chat = makeChat();
    setChats(current => [chat, ...current]);
    setActive(chat.id);
    navigate("AI");
    setComposerText("");
  }

  function deleteChat(chatId) {
    const remaining = chats.filter(chat => chat.id !== chatId);
    if (remaining.length) {
      setChats(remaining);
      if (active === chatId) setActive(remaining[0].id);
    } else {
      const replacement = makeChat();
      setChats([replacement]);
      setActive(replacement.id);
    }
    setOpenMenu("");
  }

  function createTitle(value) {
    return value.length > 34 ? value.slice(0, 34) + "…" : value;
  }

  function send(value = composerText) {
    const content = String(value || "").trim();
    if (!content) return;
    const target = chats.find(chat => chat.id === active) || chats[0];
    const userMessage = { id: makeId(), role: "user", content };
    const analystMessage = { id: makeId(), role: "assistant", content: answerFinanceQuestion(content, transactions) };
    if (!target) {
      const replacement = makeChat();
      replacement.title = createTitle(content);
      replacement.messages = [userMessage, analystMessage];
      setChats([replacement]);
      setActive(replacement.id);
    } else {
      setChats(current => current.map(chat => chat.id === target.id
        ? { ...chat, title: chat.messages.length ? chat.title : createTitle(content), messages: [...chat.messages, userMessage, analystMessage] }
        : chat
      ));
    }
    setComposerText("");
    setToolsOpen(false);
    notify("Walletly Analyst calculated this on your device. No AI API was called.", 2600);
  }

  function addTransaction(event) {
    event.preventDefault();
    const title = draft.title.trim();
    const amount = Number(draft.amount);
    if (!title) return notify("Add a description for this transaction.");
    if (!Number.isFinite(amount) || amount <= 0 || amount > Number.MAX_SAFE_INTEGER) {
      return notify("Enter a valid amount greater than ₹0.");
    }
    if (!isValidDate(draft.date)) return notify("Choose a valid transaction date.");
    const transaction = {
      id: makeId(),
      title: title.slice(0, 120),
      amount,
      type: draft.type === "income" ? "income" : "expense",
      category: CATEGORIES.includes(draft.category) ? draft.category : "Other",
      date: draft.date
    };
    setTransactions(current => [transaction, ...current]);
    setDraft({ title: "", amount: "", type: "expense", category: "Food", date: localDateString() });
    setShowAdd(false);
    notify("Transaction saved.");
  }

  function downloadCSV() {
    const header = ["Date", "Title", "Category", "Type", "Amount"];
    const rows = [
      header.map(csvCell).join(","),
      ...transactions.map(item => [
        item.date, item.title, item.category, item.type, item.amount
      ].map(csvCell).join(","))
    ];
    const blob = new Blob(["\uFEFF" + rows.join("\r\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "walletly-transactions.csv";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    notify("CSV export prepared.");
  }

  const visibleChats = chats.filter(chat => chat.title.toLowerCase().includes(search.toLowerCase()));
  const groupNames = ["Today", "Yesterday", "This Week", "Earlier"];

  return (
    <div className="walletly-app">
      <aside className={"sidebar " + (mobileOpen ? "mobile-open" : "")}>
        <div className="brand-row">
          <div className="coin-logo">W</div>
          <div className="brand-copy"><b>Walletly</b><span>Your Money OS</span></div>
          <button className="collapse-btn" onClick={() => setMobileOpen(false)} aria-label="Close menu"><X size={18} /></button>
        </div>
        <button className="new-chat" onClick={newChat}><Plus size={19} />New Chat</button>
        <div className="search-chat">
          <Search size={18} />
          <input ref={searchRef} value={search} onChange={event => setSearch(event.target.value)} placeholder="Search chats…" aria-label="Search chats" />
          <kbd>Ctrl K</kbd>
        </div>
        <div className="chat-history">
          {groupNames.map(group => {
            const items = visibleChats.filter(chat => groupForChat(chat) === group);
            if (!items.length) return null;
            return (
              <div className="history-group" key={group}>
                <label>{group}</label>
                {items.map(chat => (
                  <div key={chat.id} className={"history-item " + (chat.id === active && section === "AI" ? "chosen" : "")}>
                    <button onClick={() => { setActive(chat.id); navigate("AI"); }} aria-label={"Open chat: " + chat.title}>
                      <MessageSquare size={17} /><span>{chat.title}</span>
                    </button>
                    <button className="history-more" onClick={() => setOpenMenu(openMenu === chat.id ? "" : chat.id)} aria-label={"More options for " + chat.title}>
                      <MoreHorizontal size={17} />
                    </button>
                    {openMenu === chat.id && <div className="history-menu"><button onClick={() => deleteChat(chat.id)}>Delete chat</button></div>}
                  </div>
                ))}
              </div>
            );
          })}
          {!visibleChats.length && <p className="empty-ledger">No matching chats.</p>}
        </div>
        <button className="finance-shortcut" onClick={() => navigate("Workspace")}>
          <div className="finance-icon"><BarChart3 size={22} /></div>
          <div><b>Finance Workspace</b><span>Income · Expenses · Cash flow</span></div>
          <ChevronRight size={20} />
        </button>
        <div className="sidebar-bottom">
          <button onClick={() => navigate("Account")}><Settings2 size={17} />Settings & account</button>
          <div className="profile-mini">
            <div className="avatar">C</div>
            <div><b>Chetan</b><span>Personal account</span></div>
            <MoreHorizontal size={18} />
          </div>
        </div>
      </aside>

      {mobileOpen && <div className="scrim" onClick={() => setMobileOpen(false)} />}

      <main className="main-panel">
        <header className="top-header">
          <div className="header-left">
            <button className="mobile-menu" onClick={() => setMobileOpen(true)} aria-label="Open menu"><Menu /></button>
            <button className="workspace-select" onClick={() => navigate("AI")}>Walletly Analyst <ChevronDown size={17} /></button>
          </div>
          <div className="header-right">
            <div className="model-wrap">
              <div className="model-select" aria-label="Local deterministic finance engine">
                <span className="tiny-coin">W</span><b>Local finance engine</b>
              </div>
            </div>
            <button className="header-icon" onClick={() => notify("You’re all caught up.")} aria-label="Notifications"><Bell size={20} /></button>
            <div className="header-avatar" aria-label="Account avatar">C</div>
          </div>
        </header>

        {section === "AI" ? (
          <div className="ai-screen">
            {activeChat?.messages?.length ? (
              <div className="conversation">
                <div className="conversation-title"><span>YOUR CHAT</span><h2>{activeChat.title}</h2></div>
                {activeChat.messages.map(message => (
                  <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className={"chat-message " + message.role} key={message.id}>
                    <div className="msg-avatar">{message.role === "assistant" ? "W" : "C"}</div>
                    <div><label>{message.role === "assistant" ? "Walletly Analyst · Local calculation" : "You"}</label><p>{message.content}</p></div>
                  </motion.div>
                ))}
                <div ref={bottomRef} />
              </div>
            ) : (
              <div className="welcome-screen">
                <div className="welcome-logo"><div className="coin-logo big">W</div><div className="logo-glow" /></div>
                <h1>Hello, Chetan</h1>
                <p>Ask a question. Get an answer from your actual records.</p>
                <div className="prompt-grid">
                  {PROMPTS.map(prompt => (
                    <motion.button whileHover={{ y: -4 }} whileTap={{ scale: 0.98 }} key={prompt.label} onClick={() => { setComposerText(prompt.prompt); composerRef.current?.focus(); }}>
                      <prompt.icon size={28} /><span>{prompt.label}</span>
                    </motion.button>
                  ))}
                </div>
              </div>
            )}

            <div className="composer-area">
              <form className="composer" onSubmit={event => { event.preventDefault(); send(); }}>
                <textarea
                  ref={composerRef}
                  value={composerText}
                  onChange={event => setComposerText(event.target.value)}
                  onKeyDown={event => {
                    if (event.key === "Enter" && !event.shiftKey) {
                      event.preventDefault();
                      send();
                    }
                  }}
                  placeholder="Ask Walletly about your finances…"
                  rows={1}
                  aria-label="Message Walletly"
                />
                <div className="composer-tools">
                  <div className="composer-left">
                    <button type="button" className="round-tool" onClick={() => notify("Attachments are coming soon.")} aria-label="Add attachment"><Plus size={21} /></button>
                    <button type="button" className="round-tool" onClick={() => notify("File attachments are coming soon.")} aria-label="Attach file"><Paperclip size={19} /></button>
                    <div className="tool-wrap">
                      <button type="button" className="tools-button" onClick={() => setToolsOpen(!toolsOpen)} aria-expanded={toolsOpen}><Database size={20} />Tools <ChevronDown size={16} /></button>
                      {toolsOpen && (
                        <div className="tools-menu">
                          <button type="button" onClick={() => { setToolsOpen(false); setShowAdd(true); }}><Plus size={15} />Add transaction</button>
                          <button type="button" onClick={() => navigate("Workspace")}><BarChart3 size={15} />Finance workspace</button>
                          <button type="button" onClick={() => { setToolsOpen(false); downloadCSV(); }}><Download size={15} />Export financial data</button>
                        </div>
                      )}
                    </div>
                  </div>
                  <button type="submit" className="send-button" disabled={!composerText.trim()} aria-label="Save message locally"><ArrowUp size={22} /></button>
                </div>
              </form>
              <div className="composer-note"><ShieldCheck size={13} />Local finance engine · Mathematical rules only · No AI API</div>
            </div>
          </div>
        ) : section === "Workspace" ? (
          <div className="workspace-screen">
            <div className="workspace-title">
              <span>YOUR FINANCE WORKSPACE</span><h1>Money at a glance.</h1>
              <p>Track your income, expenses and cash flow in one place.</p>
              <button className="blue-action" onClick={() => setShowAdd(true)}><Plus size={17} />Add transaction</button>
            </div>
            <div className="finance-cards">
              <div><span>Net recorded cash flow</span><b>{money(totals.net)}</b></div>
              <div><span>Recorded income</span><b>{money(totals.income)}</b></div>
              <div><span>Recorded expenses</span><b>{money(totals.expenses)}</b></div>
            </div>
            <div className="ledger-card">
              <div className="ledger-head"><h2>Recent transactions</h2><button onClick={downloadCSV}>Export CSV</button></div>
              {transactions.map(item => (
                <div className="ledger-row" key={item.id}>
                  <div><b>{item.title}</b><span>{item.category} · {item.date}</span></div>
                  <strong className={item.type}>{item.type === "income" ? "+" : "−"}{money(item.amount)}</strong>
                </div>
              ))}
              {!transactions.length && <p className="empty-ledger">No transactions yet. Add your first record.</p>}
            </div>
          </div>
        ) : section === "Account" ? (
          <div className="account-screen">
            <div className="workspace-title"><span>YOUR WALLETLY ACCOUNT</span><h1>Account & settings</h1><p>Personalise your money workspace.</p></div>
            <div className="ledger-card">
              <h2>Privacy & local intelligence</h2>
              <p>Walletly Analyst runs deterministic calculations in your browser. It uses transaction totals, percentages, date ranges, category aggregation and straight-line projections. No LLM, AI API, external model or bank connection is used.</p>
              <p className="small-note">Your transactions and chat history remain in this browser's local storage. Analysis is only as complete as the records you enter. Export a CSV backup before clearing browser data.</p>
            </div>
          </div>
        ) : (
          <div className="finance-dashboard">
            <div className="fd-heading">
              <div><span className="fd-eyebrow">WALLETLY FINANCIAL INTELLIGENCE</span><h1>Financial overview</h1><p>{financeSnapshot.monthLabel} · Calculated from your recorded transactions</p></div>
              <button className="fd-add" onClick={() => setShowAdd(true)}><Plus size={17} />Add transaction</button>
            </div>
            <div className="fd-kpis">
              <article className="fd-kpi fd-kpi-primary"><span>NET CASH FLOW</span><strong>{money(financeSnapshot.net)}</strong><small>{financeSnapshot.net>=0?"Positive recorded cash flow":"Expenses exceed income"}</small></article>
              <article className="fd-kpi"><span>RECORDED INCOME</span><strong>{money(financeSnapshot.income)}</strong><small>{financeSnapshot.incomeCount} income entries this month</small></article>
              <article className="fd-kpi"><span>RECORDED EXPENSES</span><strong>{money(financeSnapshot.expenses)}</strong><small>{financeSnapshot.expenseCount} expense entries this month</small></article>
              <article className="fd-kpi"><span>SAVINGS RATE</span><strong>{financeSnapshot.savingsRate===null?"—":financeSnapshot.savingsRate.toFixed(1)+"%"}</strong><small>{financeSnapshot.savingsRate===null?"Add income to calculate":"Net cash flow ÷ income"}</small></article>
            </div>
            <div className="fd-chart-panel">
              <div className="fd-panel-heading"><div><h2>Cash-flow trend</h2><p>Six-month view · recorded data only</p></div><div className="fd-legend"><span><i className="fd-income-dot" />Income</span><span><i className="fd-expense-dot" />Expenses</span></div></div>
              <div className="fd-chart">
                {monthlyHistory.map(month=><div className="fd-month" key={month.key}><div className="fd-bars"><div className="fd-bar fd-bar-income" style={{height:Math.max(month.income?5:0,month.income/maxMonthlyValue*100)+"%"}} title={"Income "+money(month.income)} /><div className="fd-bar fd-bar-expense" style={{height:Math.max(month.expenses?5:0,month.expenses/maxMonthlyValue*100)+"%"}} title={"Expenses "+money(month.expenses)} /></div><span>{month.label}</span></div>)}
              </div>
              {!transactions.length&&<div className="fd-chart-empty">Your six-month chart will appear after you add transactions.</div>}
            </div>
            <div className="fd-lower-grid">
              <section className="fd-panel"><div className="fd-panel-heading"><div><h2>Spending by category</h2><p>Current month · expense records</p></div></div>
                {financeSnapshot.categories.length?<div className="fd-category-list">{financeSnapshot.categories.slice(0,6).map((category,index)=><div className="fd-category" key={category.name}><div className="fd-category-line"><span>{category.name}</span><strong>{money(category.amount)}</strong></div><div className="fd-track"><i style={{width:category.share+"%"}} data-index={index} /></div><small>{category.share.toFixed(1)}% of recorded expenses</small></div>)}</div>:<p className="fd-empty">No expense categories to show for this month.</p>}
              </section>
              <section className="fd-panel"><div className="fd-panel-heading"><div><h2>Walletly intelligence</h2><p>Rule-based findings · no AI API</p></div><span className="fd-live"><i />LIVE</span></div>
                <div className="fd-insights">{financeInsights.map(insight=><article className={"fd-insight fd-insight-"+insight.tone} key={insight.title}><span className="fd-insight-mark">{insight.tone==="warning"?"!":insight.tone==="good"?"✓":"i"}</span><div><strong>{insight.title}</strong><p>{insight.body}</p></div></article>)}</div>
                <button className="fd-ask" onClick={()=>navigate("AI")}><Sparkles size={16} />Ask Walletly Analyst</button>
              </section>
            </div>
            <section className="fd-panel fd-activity"><div className="fd-panel-heading"><div><h2>Recent transactions</h2><p>Latest entries saved on this device</p></div><button className="fd-text-action" onClick={()=>navigate("Workspace")}>View all <ChevronRight size={15} /></button></div>
              {transactions.slice(0,5).map(item=><div className="fd-transaction" key={item.id}><div className="fd-transaction-icon">{item.type==="income"?"↙":"↗"}</div><div className="fd-transaction-name"><strong>{item.title}</strong><span>{item.category} · {item.date}</span></div><b className={item.type}>{item.type==="income"?"+":"−"}{money(item.amount)}</b></div>)}
              {!transactions.length&&<p className="fd-empty">No transactions yet. Add your first income or expense.</p>}
            </section>
            <p className="fd-footnote"><ShieldCheck size={13} />All figures are calculated locally from the transactions you enter. Month-end figures are estimates, never guarantees.</p>
          </div>
        )}
        <nav className="bottom-nav">
          <button className={section === "AI" ? "active" : ""} onClick={() => navigate("AI")}><span className="nav-coin">W</span><b>Analyst</b></button>
          <button className={section === "Home" ? "active" : ""} onClick={() => navigate("Home")}><House size={23} /><span>Home</span></button>
          <button className={section === "Workspace" ? "active" : ""} onClick={() => navigate("Workspace")}><Layers size={24} /><span>Workspace</span></button>
          <button className={section === "Account" ? "active" : ""} onClick={() => navigate("Account")}><User size={23} /><span>Account</span></button>
        </nav>
      </main>

      <AnimatePresence>
        {showAdd && (
          <motion.div className="modal-scrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShowAdd(false)}>
            <motion.form
              className="transaction-modal"
              initial={{ y: 15, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 12, opacity: 0 }}
              onSubmit={addTransaction}
              onClick={event => event.stopPropagation()}
            >
              <div className="modal-head"><h2>New transaction</h2><button type="button" onClick={() => setShowAdd(false)} aria-label="Close dialog"><X /></button></div>
              <div className="type-tabs">
                <button type="button" className={draft.type === "expense" ? "selected" : ""} onClick={() => setDraft(current => ({ ...current, type: "expense" }))}>Expense</button>
                <button type="button" className={draft.type === "income" ? "selected" : ""} onClick={() => setDraft(current => ({ ...current, type: "income" }))}>Income</button>
              </div>
              <label>Description<input required maxLength={120} value={draft.title} onChange={event => setDraft(current => ({ ...current, title: event.target.value }))} placeholder="e.g. Groceries" /></label>
              <label>Amount (₹)<input required type="number" min="0.01" max={Number.MAX_SAFE_INTEGER} step="0.01" value={draft.amount} onChange={event => setDraft(current => ({ ...current, amount: event.target.value }))} placeholder="0.00" /></label>
              <label>Category<select value={draft.category} onChange={event => setDraft(current => ({ ...current, category: event.target.value }))}>{CATEGORIES.map(category => <option key={category}>{category}</option>)}</select></label>
              <label>Date<input required type="date" value={draft.date} onChange={event => setDraft(current => ({ ...current, date: event.target.value }))} /></label>
              <button className="blue-action" type="submit">Save transaction</button>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {notice && <motion.div className="toast" initial={{ y: 12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 12, opacity: 0 }}>
          {notice}<button onClick={() => { if (noticeTimer.current) window.clearTimeout(noticeTimer.current); setNotice(""); }} aria-label="Dismiss notification"><X size={14} /></button>
        </motion.div>}
      </AnimatePresence>
    </div>
  );
}
