import React, { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { CreateMLCEngine, prebuiltAppConfig } from "@mlc-ai/web-llm";
import {
  Activity, ArrowDownLeft, ArrowUpRight, ArrowUpRightFromSquare, Bell, Bot, BrainCircuit,
  BriefcaseBusiness, CalendarDays, Check, ChevronDown, CircleHelp, Command, CreditCard,
  Download, FileText, Home, LayoutDashboard, LoaderCircle, Menu, MessageCircle, MoreHorizontal,
  Plus, Send, Settings2, ShieldCheck, Sparkles, Target, TrendingUp, Wallet, X, Zap
} from "lucide-react";

const starterTransactions = [
  { id: 1, title: "Monthly salary", category: "Income", date: "2026-12-28", amount: 25000, type: "income" },
  { id: 2, title: "House rent", category: "Housing", date: "2026-12-26", amount: 4500, type: "expense" },
  { id: 3, title: "Grocery store", category: "Food", date: "2026-12-25", amount: 1250, type: "expense" },
  { id: 4, title: "Fuel", category: "Transport", date: "2026-12-23", amount: 700, type: "expense" },
  { id: 5, title: "Freelance project", category: "Income", date: "2026-12-21", amount: 3500, type: "income" },
  { id: 6, title: "Electricity bill", category: "Bills", date: "2026-12-18", amount: 850, type: "expense" },
  { id: 7, title: "Eating out", category: "Food", date: "2026-12-16", amount: 560, type: "expense" }
];
const money = n => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n || 0);
const shortDate = d => new Date(d + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short" });
const palette = ["#d5f36a", "#8d9cff", "#f6b86b", "#d69cff", "#73d7c0", "#e88d9b"];

const navItems = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "transactions", label: "Transactions", icon: ArrowUpDownIcon },
  { id: "assistant", label: "W Assistant", icon: MessageCircle },
  { id: "insights", label: "Insights", icon: Activity }
];
function ArrowUpDownIcon(props) { return <ArrowUpRight {...props} />; }

function App() {
  const [page, setPage] = useState("overview");
  const [transactions, setTransactions] = useState(() => {
    try { return JSON.parse(localStorage.getItem("walletly_transactions")) || starterTransactions; } catch { return starterTransactions; }
  });
  const [showAdd, setShowAdd] = useState(false);
  const [draft, setDraft] = useState({ title: "", amount: "", category: "Food", date: new Date().toISOString().slice(0, 10), type: "expense" });
  const [filter, setFilter] = useState("all");
  const [messages, setMessages] = useState([{ role: "assistant", content: "Hey. I’m W, your money companion. Ask me about your spending, cash flow, savings goals or a transaction. Your financial data stays in this browser." }]);
  const [input, setInput] = useState("");
  const [engine, setEngine] = useState(null);
  const [aiState, setAiState] = useState("idle");
  const [progress, setProgress] = useState(0);
  const [progressText, setProgressText] = useState("Local model not loaded");
  const [modelId, setModelId] = useState("");
  const [modelMenu, setModelMenu] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const [notice, setNotice] = useState("");
  const bottomRef = useRef(null);

  useEffect(() => { localStorage.setItem("walletly_transactions", JSON.stringify(transactions)); }, [transactions]);
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  const modelOptions = useMemo(() => {
    const list = prebuiltAppConfig.model_list || [];
    const small = list.filter(m => /0\.5b|0\.6b|1b|1\.1b|1\.5b|2b/i.test(m.model_id));
    return (small.length ? small : list).slice(0, 18);
  }, []);
  useEffect(() => {
    if (!modelId && modelOptions.length) {
      const preferred = modelOptions.find(m => /1b/i.test(m.model_id)) || modelOptions[0];
      setModelId(preferred.model_id);
    }
  }, [modelOptions, modelId]);

  const totals = useMemo(() => {
    const income = transactions.filter(t => t.type === "income").reduce((a, t) => a + Number(t.amount), 0);
    const expenses = transactions.filter(t => t.type === "expense").reduce((a, t) => a + Number(t.amount), 0);
    return { income, expenses, balance: income - expenses, savings: income ? Math.max(0, (income - expenses) / income * 100) : 0 };
  }, [transactions]);

  const categoryData = useMemo(() => {
    const grouped = {};
    transactions.filter(t => t.type === "expense").forEach(t => grouped[t.category] = (grouped[t.category] || 0) + Number(t.amount));
    return Object.entries(grouped).map(([name, value]) => ({ name, value })).sort((a,b) => b.value-a.value);
  }, [transactions]);

  const monthlyData = useMemo(() => {
    const months = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - i);
      const key = d.getFullYear() + "-" + String(d.getMonth()+1).padStart(2,"0");
      const row = { month: d.toLocaleDateString("en-IN", { month: "short" }), income: 0, expenses: 0 };
      transactions.filter(t => t.date.startsWith(key)).forEach(t => row[t.type === "income" ? "income" : "expenses"] += Number(t.amount));
      months.push(row);
    }
    return months;
  }, [transactions]);

  const recent = [...transactions].sort((a,b) => b.date.localeCompare(a.date)).slice(0, 6);
  const visibleTransactions = [...transactions].filter(t => filter === "all" || t.type === filter).sort((a,b) => b.date.localeCompare(a.date));

  function addTransaction(e) {
    e.preventDefault();
    if (!draft.title.trim() || !Number(draft.amount) || Number(draft.amount) <= 0) return;
    setTransactions(prev => [{ ...draft, id: Date.now(), amount: Number(draft.amount) }, ...prev]);
    setDraft({ title: "", amount: "", category: "Food", date: new Date().toISOString().slice(0, 10), type: "expense" });
    setShowAdd(false);
    setNotice("Transaction added");
    setTimeout(() => setNotice(""), 2400);
  }

  async function loadModel() {
    if (!modelId || aiState === "loading") return;
    if (!navigator.gpu) { setAiState("unsupported"); setProgressText("WebGPU is not available in this browser"); return; }
    setAiState("loading"); setProgress(0); setProgressText("Preparing local model…");
    try {
      const loaded = await CreateMLCEngine(modelId, {
        initProgressCallback: report => {
          setProgress(Math.round((report.progress || 0) * 100));
          setProgressText(report.text || "Downloading model weights…");
        }
      });
      setEngine(loaded); setAiState("ready"); setProgress(100); setProgressText("Ready on this device");
    } catch (err) {
      console.error(err); setAiState("error"); setProgressText(err?.message || "Could not load this model. Try a smaller model or supported browser.");
    }
  }

  function financeContext() {
    const rows = transactions.map(t => `${t.date}: ${t.title} — ${t.type} ₹${t.amount} (${t.category})`).join("\n");
    return `Walletly financial snapshot (user-entered local data): total recorded income ₹${totals.income}; total recorded expenses ₹${totals.expenses}; net recorded cash flow ₹${totals.balance}; savings rate ${totals.savings.toFixed(1)}%. Transactions:\n${rows || "No transactions yet."}\nBe careful: this is only the data entered in this app, not a bank feed. Do not claim to know account balances beyond these records. Give practical, clear explanations and label estimates.`;
  }

  async function sendMessage(e) {
    e?.preventDefault();
    const prompt = input.trim();
    if (!prompt) return;
    const next = [...messages, { role: "user", content: prompt }];
    setMessages(next); setInput("");
    if (!engine) {
      setMessages([...next, { role: "assistant", content: aiState === "unsupported" ? "This browser does not expose WebGPU, so local AI cannot run here. Your dashboard and transaction tools still work. Try a current desktop Chrome/Edge browser or another WebGPU-capable device." : "Load a local model first using the model control above. Walletly does not send your financial records to a paid AI API." }]);
      return;
    }
    setMessages([...next, { role: "assistant", content: "", pending: true }]);
    try {
      const history = next.slice(-12).map(m => ({ role: m.role, content: m.content }));
      const stream = await engine.chat.completions.create({
        messages: [{ role: "system", content: "You are W, a thoughtful personal finance assistant inside Walletly. Be concise, clear, non-judgmental and financially responsible. Use Indian rupees. Never claim transactions are bank-verified. Do not give guaranteed investment returns or personalized buy/sell instructions. Use this current user-entered financial context:\n" + financeContext() }, ...history],
        temperature: 0.65, stream: true
      });
      let answer = "";
      for await (const chunk of stream) {
        answer += chunk.choices?.[0]?.delta?.content || "";
        setMessages(prev => {
          const copy = [...prev]; copy[copy.length - 1] = { role: "assistant", content: answer, pending: true }; return copy;
        });
      }
      setMessages(prev => { const copy = [...prev]; copy[copy.length - 1] = { role: "assistant", content: answer || "I couldn't generate a response. Try again." }; return copy; });
    } catch (err) {
      setMessages(prev => { const copy = [...prev]; copy[copy.length - 1] = { role: "assistant", content: "The local model ran into an issue: " + (err?.message || "unknown error") + ". Try reloading the model." }; return copy; });
    }
  }

  function exportCSV() {
    const csv = ["Date,Title,Category,Type,Amount", ...transactions.map(t => [t.date, '"' + t.title.replaceAll('"','""') + '"', t.category, t.type, t.amount].join(","))].join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const a = document.createElement("a"); a.href = url; a.download = "walletly-transactions.csv"; a.click(); URL.revokeObjectURL(url);
  }

  const PageIcon = navItems.find(n => n.id === page)?.icon || Home;

  return <div className="app-shell">
    <aside className={`sidebar ${mobileNav ? "sidebar-open" : ""}`}>
      <div className="brand"><div className="brand-mark">W</div><span>Walletly</span><span className="brand-beta">BETA</span></div>
      <div className="workspace-label">WORKSPACE</div>
      <nav>{navItems.map(item => <button key={item.id} className={`nav-link ${page === item.id ? "active" : ""}`} onClick={() => { setPage(item.id); setMobileNav(false); }}><item.icon size={18}/><span>{item.label}</span>{item.id === "assistant" && <span className="nav-live"/>}</button>)}</nav>
      <div className="sidebar-spacer"/>
      <div className="privacy-card"><div className="privacy-icon"><ShieldCheck size={17}/></div><div><strong>Your data stays yours</strong><p>Stored locally on this device.</p></div></div>
      <button className="nav-link settings-link" onClick={() => setNotice("Settings are coming soon")}><Settings2 size={18}/>Settings</button>
      <div className="profile"><div className="avatar">C</div><div className="profile-copy"><strong>My Wallet</strong><span>Personal workspace</span></div><MoreHorizontal size={18}/></div>
    </aside>
    {mobileNav && <div className="mobile-scrim" onClick={() => setMobileNav(false)}/>}
    <main className="main-area">
      <header className="topbar">
        <div className="topbar-left"><button className="icon-button mobile-menu" onClick={() => setMobileNav(true)}><Menu size={20}/></button><div className="breadcrumb">Workspace <span>/</span> <b>{navItems.find(n => n.id === page)?.label || "Overview"}</b></div></div>
        <div className="topbar-actions"><div className="local-pill"><span className={aiState === "ready" ? "dot green" : "dot"}/>{aiState === "ready" ? "Local AI ready" : "Private workspace"}</div><button className="icon-button" onClick={() => setNotice("You're all caught up")}><Bell size={18}/></button><div className="top-avatar">C</div></div>
      </header>

      {page === "overview" && <div className="page-content">
        <div className="welcome-row"><div><div className="eyebrow"><span className="eyebrow-line"/> YOUR FINANCIAL SPACE</div><h1>Money, in <span>perspective.</span></h1><p className="page-subtitle">A clearer view of where you stand, and where you’re going.</p></div><button className="primary-button" onClick={() => setShowAdd(true)}><Plus size={17}/> Add transaction</button></div>
        <section className="stats-grid">
          <StatCard label="Net cash flow" value={money(totals.balance)} icon={Wallet} tone="lime" note="Income minus expenses"/>
          <StatCard label="Total income" value={money(totals.income)} icon={ArrowDownLeft} tone="blue" note="Recorded inflows"/>
          <StatCard label="Total expenses" value={money(totals.expenses)} icon={ArrowUpRight} tone="orange" note="Recorded outflows"/>
          <StatCard label="Savings rate" value={totals.savings.toFixed(1) + "%"} icon={Target} tone="purple" note="Of recorded income"/>
        </section>
        <section className="chart-grid">
          <div className="panel cashflow-panel"><div className="panel-heading"><div><span className="panel-kicker">YOUR MONEY MOVEMENT</span><h2>Cash flow</h2></div><span className="period-tag">Last 6 months <ChevronDown size={13}/></span></div><div className="chart-legend"><span><i className="legend-dot lime-dot"/>Income</span><span><i className="legend-dot blue-dot"/>Expenses</span></div><div className="cash-chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={monthlyData} barGap={8}><XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill:"#777e88", fontSize:12 }}/><YAxis hide/><Tooltip contentStyle={{ background:"#171b21", border:"1px solid #2a3039", borderRadius:12, color:"#fff" }} formatter={v => money(v)}/><Bar dataKey="income" fill="#d5f36a" radius={[5,5,0,0]} maxBarSize={19}/><Bar dataKey="expenses" fill="#8d9cff" radius={[5,5,0,0]} maxBarSize={19}/></BarChart></ResponsiveContainer></div></div>
          <div className="panel category-panel"><div className="panel-heading"><div><span className="panel-kicker">SPENDING BREAKDOWN</span><h2>Where it goes</h2></div><button className="more-button" onClick={() => setPage("insights")}><ArrowUpRightFromSquare size={16}/></button></div><div className="donut-wrap">{categoryData.length ? <><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={categoryData} dataKey="value" nameKey="name" innerRadius={63} outerRadius={88} paddingAngle={4} stroke="none">{categoryData.map((d,i)=><Cell key={d.name} fill={palette[i % palette.length]}/>)}</Pie><Tooltip formatter={v => money(v)} contentStyle={{ background:"#171b21", border:"1px solid #2a3039", borderRadius:12 }}/></PieChart></ResponsiveContainer><div className="donut-center"><strong>{money(totals.expenses)}</strong><span>spent</span></div></> : <div className="empty-donut">Add expenses<br/>to see your breakdown</div>}</div><div className="category-legend">{categoryData.slice(0,4).map((d,i)=><div key={d.name}><span><i style={{background:palette[i % palette.length]}}/>{d.name}</span><b>{money(d.value)}</b></div>)}</div></div>
        </section>
        <section className="bottom-grid"><div className="panel transactions-panel"><div className="panel-heading"><div><span className="panel-kicker">THE LATEST</span><h2>Recent activity</h2></div><button className="text-button" onClick={() => setPage("transactions")}>View all <ArrowUpRight size={15}/></button></div><TransactionList items={recent}/></div><div className="assistant-promo"><div className="promo-orb"><Sparkles size={22}/></div><span className="panel-kicker">MEET YOUR MONEY COMPANION</span><h2>A little more clarity.<br/><em>A lot more control.</em></h2><p>Ask W to make sense of your spending, find patterns and plan your next move.</p><button className="promo-button" onClick={() => setPage("assistant")}>Talk to W <ArrowUpRight size={16}/></button><div className="promo-decoration">W</div></div></section>
        <footer className="footnote"><ShieldCheck size={14}/> Your transactions are saved in this browser. Walletly is not connected to your bank.</footer>
      </div>}

      {page === "transactions" && <div className="page-content"><div className="welcome-row"><div><div className="eyebrow"><span className="eyebrow-line"/> YOUR LEDGER</div><h1>Every rupee,<br/><span>accounted for.</span></h1><p className="page-subtitle">A simple record of money moving in and out.</p></div><div className="button-row"><button className="secondary-button" onClick={exportCSV}><Download size={16}/> Export CSV</button><button className="primary-button" onClick={() => setShowAdd(true)}><Plus size={17}/> Add transaction</button></div></div><div className="panel ledger-panel"><div className="ledger-toolbar"><div className="filter-tabs">{["all","income","expense"].map(f=><button key={f} className={filter===f?"selected":""} onClick={()=>setFilter(f)}>{f==="all"?"All activity":f==="income"?"Income":"Expenses"}</button>)}</div><span className="muted-small">{visibleTransactions.length} records</span></div><TransactionList items={visibleTransactions} removable onRemove={id=>setTransactions(prev=>prev.filter(t=>t.id!==id))}/>{!visibleTransactions.length && <div className="empty-state">No transactions in this view yet.</div>}</div></div>}

      {page === "insights" && <div className="page-content"><div className="welcome-row"><div><div className="eyebrow"><span className="eyebrow-line"/> YOUR PATTERNS</div><h1>See the story<br/><span>behind the numbers.</span></h1><p className="page-subtitle">Your spending, grouped into something useful.</p></div></div><div className="insight-grid"><div className="panel insight-chart"><div className="panel-heading"><div><span className="panel-kicker">MONTHLY OVERVIEW</span><h2>Income vs expenses</h2></div></div><div className="large-chart"><ResponsiveContainer width="100%" height="100%"><AreaChart data={monthlyData}><defs><linearGradient id="incomeFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#d5f36a" stopOpacity={.22}/><stop offset="100%" stopColor="#d5f36a" stopOpacity={0}/></linearGradient></defs><XAxis dataKey="month" axisLine={false} tickLine={false} tick={{fill:"#777e88",fontSize:12}}/><YAxis hide/><Tooltip contentStyle={{background:"#171b21",border:"1px solid #2a3039",borderRadius:12}} formatter={v=>money(v)}/><Area type="monotone" dataKey="income" stroke="#d5f36a" fill="url(#incomeFill)" strokeWidth={2}/><Area type="monotone" dataKey="expenses" stroke="#8d9cff" fill="transparent" strokeWidth={2}/></AreaChart></ResponsiveContainer></div></div><div className="panel insight-categories"><div className="panel-heading"><div><span className="panel-kicker">BY CATEGORY</span><h2>Expense mix</h2></div></div><div className="insight-category-list">{categoryData.map((d,i)=><div className="insight-category" key={d.name}><div><i style={{background:palette[i%palette.length]}}/><span>{d.name}</span><b>{money(d.value)}</b></div><div className="progress-track"><i style={{width:(totals.expenses?d.value/totals.expenses*100:0)+"%",background:palette[i%palette.length]}}/></div></div>)}</div>{!categoryData.length&&<p className="empty-state">Your expense insights will appear here.</p>}</div></div></div>}

      {page === "assistant" && <div className="assistant-page"><div className="assistant-heading"><div className="eyebrow"><span className="eyebrow-line"/> WALLETLY INTELLIGENCE</div><h1>Think clearly.<br/><span>Spend intentionally.</span></h1><p className="page-subtitle">A private AI companion for your financial life.</p></div><div className="chat-shell"><div className="chat-top"><div className="chat-identity"><div className="w-avatar">W</div><div><strong>W Assistant</strong><span><i className={aiState==="ready"?"dot green":"dot"}/>{aiState==="ready"?"Running on your device":"Local model · no API"}</span></div></div><div className="model-control"><button onClick={()=>setModelMenu(!modelMenu)}><BrainCircuit size={15}/><span>{modelId ? modelId.replace("-MLC","") : "Choose model"}</span><ChevronDown size={14}/></button>{modelMenu&&<div className="model-dropdown">{modelOptions.map(m=><button key={m.model_id} onClick={()=>{setModelId(m.model_id);setModelMenu(false);if(engine){setEngine(null);setAiState("idle");}}}>{m.model_id}<span>{m.vram_required_MB ? Math.round(m.vram_required_MB/1024)+" GB" : "Local"}</span></button>)}</div>}</div></div>
        {aiState!=="ready" && <div className="model-setup"><div className="setup-copy"><div className="setup-icon"><Download size={17}/></div><div><strong>{aiState==="loading"?"Preparing your local AI":aiState==="unsupported"?"WebGPU not available":aiState==="error"?"Model couldn't load":"Bring W onto this device"}</strong><p>{aiState==="loading"?progressText:aiState==="unsupported"?"This browser or device does not support WebGPU inference.":aiState==="error"?progressText:"Download an open model once. After it is cached, W can respond locally without a paid API."}</p></div></div>{aiState==="loading"?<div className="load-progress"><div><i style={{width:progress+"%"}}/></div><span>{progress}%</span></div>:<button className="load-model-button" onClick={loadModel} disabled={!modelId}><Zap size={15}/> Load local model</button>}</div>}
        <div className="chat-messages">{messages.map((m,i)=><div className={`message-row ${m.role}`} key={i}><div className={m.role==="assistant"?"message-avatar":"message-user-avatar"}>{m.role==="assistant"?"W":"C"}</div><div className="message-body"><span className="message-name">{m.role==="assistant"?"W Assistant":"You"}</span><div className="message-content">{m.content}{m.pending&&<span className="typing-cursor"/>}</div></div></div>)}<div ref={bottomRef}/></div>
        <div className="suggestions"><button onClick={()=>setInput("Where is most of my money going?")}>Where is my money going?</button><button onClick={()=>setInput("How much did I save from my recorded income?")}>What did I save?</button><button onClick={()=>setInput("Help me make a realistic monthly budget.")}>Build a monthly budget</button></div>
        <form className="chat-composer" onSubmit={sendMessage}><textarea value={input} onChange={e=>setInput(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();sendMessage();}}} placeholder="Ask W anything about your money…" rows={1}/><button type="submit" disabled={!input.trim()}><Send size={17}/></button></form><div className="chat-disclaimer"><ShieldCheck size={13}/> Your transaction data is included locally in the prompt. AI answers can be imperfect.</div>
      </div></div>}
    </main>
    <AnimatePresence>{showAdd&&<motion.div className="modal-backdrop" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} onClick={()=>setShowAdd(false)}><motion.form className="add-modal" initial={{y:20,opacity:0}} animate={{y:0,opacity:1}} exit={{y:20,opacity:0}} onSubmit={addTransaction} onClick={e=>e.stopPropagation()}><div className="modal-heading"><div><span className="panel-kicker">NEW RECORD</span><h2>Add transaction</h2></div><button type="button" className="icon-button" onClick={()=>setShowAdd(false)}><X size={18}/></button></div><div className="type-switch"><button type="button" className={draft.type==="expense"?"active expense-active":""} onClick={()=>setDraft({...draft,type:"expense"})}><ArrowUpRight size={16}/> Expense</button><button type="button" className={draft.type==="income"?"active income-active":""} onClick={()=>setDraft({...draft,type:"income"})}><ArrowDownLeft size={16}/> Income</button></div><label className="field-label">Description<input required autoFocus placeholder="e.g. Groceries" value={draft.title} onChange={e=>setDraft({...draft,title:e.target.value})}/></label><label className="field-label">Amount (₹)<input required type="number" min="1" placeholder="0" value={draft.amount} onChange={e=>setDraft({...draft,amount:e.target.value})}/></label><div className="form-two"><label className="field-label">Category<select value={draft.category} onChange={e=>setDraft({...draft,category:e.target.value})}>{["Food","Housing","Transport","Bills","Shopping","Health","Education","Entertainment","Income","Other"].map(c=><option key={c}>{c}</option>)}</select></label><label className="field-label">Date<input required type="date" value={draft.date} onChange={e=>setDraft({...draft,date:e.target.value})}/></label></div><button className="primary-button submit-transaction" type="submit"><Plus size={17}/> Save transaction</button></motion.form></motion.div>}</AnimatePresence>
    <AnimatePresence>{notice&&<motion.div className="toast" initial={{y:15,opacity:0}} animate={{y:0,opacity:1}} exit={{y:15,opacity:0}}><Check size={16}/>{notice}</motion.div>}</AnimatePresence>
  </div>;
}

function StatCard({label,value,icon:Icon,tone,note}) {
  return <motion.div className="stat-card" whileHover={{y:-3}} transition={{duration:.18}}><div className="stat-top"><span>{label}</span><div className={"stat-icon "+tone}><Icon size={17}/></div></div><strong className="stat-value">{value}</strong><span className="stat-note">{note}</span></motion.div>;
}
function TransactionList({items,removable=false,onRemove}) {
  const icons = { Income: ArrowDownLeft, Food: CreditCard, Housing: Home, Transport: BriefcaseBusiness, Bills: FileText, Shopping: CreditCard };
  return <div className="transaction-list">{items.map(t=>{const Icon=icons[t.category]||Wallet;return <div className="transaction-row" key={t.id}><div className={"transaction-icon "+(t.type==="income"?"income-icon":"expense-icon")}><Icon size={17}/></div><div className="transaction-info"><strong>{t.title}</strong><span>{t.category} · {shortDate(t.date)}</span></div><div className={"transaction-amount "+(t.type==="income"?"positive":"")}>{t.type==="income"?"+":"−"}{money(t.amount)}</div>{removable&&<button className="remove-transaction" onClick={()=>onRemove(t.id)} title="Delete transaction"><X size={15}/></button>}</div>})}</div>;
}
export default App;
