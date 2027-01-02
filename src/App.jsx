import React, { useMemo, useState } from "react";
import { Activity, ArrowDownLeft, ArrowUpRight, BarChart3, CalendarDays, Check, ChevronRight, CircleDollarSign, Database, Download, FileText, LayoutDashboard, Plus, Search, Settings, ShieldCheck, Target, Wallet, X } from "lucide-react";
import { buildFinanceSnapshot, buildFinanceInsights, buildMonthlyHistory, formatMoney } from "./financeEngine.js";
import "./style.css";

const CATEGORIES = ["Food", "Housing", "Transport", "Bills", "Shopping", "Health", "Education", "Subscriptions", "Other"];
const money = formatMoney;
const dateString = (d = new Date()) => [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");
const makeId = () => crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(36).slice(2);
function loadTransactions() {
  try {
    const raw = JSON.parse(localStorage.getItem("walletly_transactions") || "[]");
    return Array.isArray(raw) ? raw.filter(x => x && typeof x.title==="string" && Number(x.amount)>0 && Number.isFinite(Number(x.amount)) && /^\d{4}-\d{2}-\d{2}$/.test(x.date)).map(x=>({...x,amount:Number(x.amount),type:x.type==="income"?"income":"expense",category:CATEGORIES.includes(x.category)?x.category:"Other"})) : [];
  } catch { return []; }
}
function csvCell(value) {
  let s=String(value??"");
  if(/^\s*[=+@-]/.test(s))s="'"+s;
  return '"'+s.replace(/"/g,'""')+'"';
}
export default function App() {
  const [transactions,setTransactions]=useState(loadTransactions);
  const [section,setSection]=useState("Overview");
  const [showAdd,setShowAdd]=useState(false);
  const [query,setQuery]=useState("");
  const [filter,setFilter]=useState("All");
  const [draft,setDraft]=useState({title:"",amount:"",type:"expense",category:"Food",date:dateString()});
  const [notice,setNotice]=useState("");
  const [monthOffset,setMonthOffset]=useState(0);
  const selectedDate=useMemo(()=>new Date(new Date().getFullYear(),new Date().getMonth()+monthOffset,1),[monthOffset]);
  const selectedKey=selectedDate.getFullYear()+"-"+String(selectedDate.getMonth()+1).padStart(2,"0");
  const monthLabel=new Intl.DateTimeFormat("en-IN",{month:"long",year:"numeric"}).format(selectedDate);
  const monthItems=useMemo(()=>transactions.filter(x=>x.date.slice(0,7)===selectedKey),[transactions,selectedKey]);
  const snapshotDate=monthOffset===0?new Date():new Date(selectedDate.getFullYear(),selectedDate.getMonth()+1,0);
  const snapshot=useMemo(()=>buildFinanceSnapshot(monthItems,snapshotDate),[monthItems,selectedDate,monthOffset]);
  const insights=useMemo(()=>buildFinanceInsights(snapshot),[snapshot]);
  const history=useMemo(()=>buildMonthlyHistory(transactions),[transactions]);
  const maxHistory=Math.max(1,...history.flatMap(x=>[x.income,x.expenses]));
  const filtered=useMemo(()=>transactions.filter(x=>(filter==="All"||x.type===filter.toLowerCase())&&(x.title+" "+x.category).toLowerCase().includes(query.toLowerCase())).sort((a,b)=>b.date.localeCompare(a.date)),[transactions,filter,query]);
  const categories=snapshot.categories;
  const categoryTotal=snapshot.expenses||1;
  let donutCursor=0;
  const donutGradient="conic-gradient("+categories.map((item,index)=>{const start=donutCursor;donutCursor+=item.share;return palette[index%palette.length]+" "+start+"% "+donutCursor+"%";}).join(", ")+")";
  const palette=["#16c7b5","#f59e0b","#4389f5","#9b7af5","#e879a8","#7f91aa","#55b88c","#e46f55","#42b8df"];
  function notify(msg){setNotice(msg);window.setTimeout(()=>setNotice(""),2600);}
  function saveTransaction(e){
    e.preventDefault();
    const title=draft.title.trim(),amount=Number(draft.amount);
    if(!title||!Number.isFinite(amount)||amount<=0)return notify("Enter a description and a valid amount.");
    const item={id:makeId(),title:title.slice(0,120),amount,type:draft.type==="income"?"income":"expense",category:CATEGORIES.includes(draft.category)?draft.category:"Other",date:draft.date};
    setTransactions(current=>[item,...current]);
    setDraft({title:"",amount:"",type:"expense",category:"Food",date:dateString()});
    setShowAdd(false);notify("Transaction saved.");
  }
  function removeTransaction(id){setTransactions(current=>current.filter(x=>x.id!==id));notify("Transaction removed.");}
  function exportCSV(){
    const rows=[["Date","Description","Category","Type","Amount"],...transactions.map(x=>[x.date,x.title,x.category,x.type,x.amount])].map(row=>row.map(csvCell).join(",")).join("\r\n");
    const url=URL.createObjectURL(new Blob(["\uFEFF"+rows],{type:"text/csv;charset=utf-8"}));
    const a=document.createElement("a");a.href=url;a.download="walletly-finance-records.csv";a.click();URL.revokeObjectURL(url);notify("Your finance report is ready.");
  }
  const nav=[
    {name:"Overview",icon:LayoutDashboard},
    {name:"Transactions",icon:ArrowDownLeft},
    {name:"Insights",icon:Activity},
    {name:"Reports",icon:FileText},
    {name:"Settings",icon:Settings}
  ];
  return <div className="walletly-app finance-only">
    <aside className="finance-sidebar">
      <div className="finance-brand"><span className="finance-brand-mark">W</span><div><b>WALLE TLY</b><small>PERSONAL FINANCE</small></div></div>
      <div className="finance-side-label">FINANCE</div>
      <nav className="finance-nav">{nav.map(item=><button key={item.name} className={section===item.name?"active":""} onClick={()=>setSection(item.name)}><item.icon size={18}/><span>{item.name}</span>{item.name==="Insights"&&insights.length>0&&<i>{insights.length}</i>}</button>)}</nav>
      <div className="finance-sidebar-bottom"><div className="privacy-pill"><ShieldCheck size={16}/><span><b>Private by design</b><small>Local calculations · No AI API</small></span></div><div className="finance-profile"><span>C</span><div><b>Personal wallet</b><small>Your finance space</small></div></div></div>
    </aside>
    <main className="finance-main">
      <header className="finance-topbar"><div className="finance-mobile-brand"><span>W</span> Walletly</div><div className="finance-breadcrumb">FINANCE <ChevronRight size={13}/><b>{section.toUpperCase()}</b></div><div className="finance-top-actions"><span className="local-status"><i/> LOCAL DATA</span><button className="finance-add-top" onClick={()=>setShowAdd(true)}><Plus size={17}/> Add transaction</button></div></header>
      {section==="Overview"&&<div className="finance-content">
        <div className="finance-page-heading"><div><span className="finance-eyebrow">YOUR MONEY, CLEARLY</span><h1>Financial overview</h1><p>Track, understand and improve your money decisions.</p></div><div className="month-switch"><button onClick={()=>setMonthOffset(x=>x-1)} aria-label="Previous month">‹</button><CalendarDays size={16}/><b>{monthLabel}</b><button onClick={()=>setMonthOffset(x=>Math.min(0,x+1))} disabled={monthOffset===0} aria-label="Next month">›</button></div></div>
        <div className="finance-kpis">
          <article className="finance-kpi kpi-net"><div className="kpi-icon"><Wallet size={19}/></div><span>NET CASH FLOW</span><strong>{money(snapshot.net)}</strong><small>Income minus expenses</small></article>
          <article className="finance-kpi kpi-income"><div className="kpi-icon"><ArrowDownLeft size={19}/></div><span>INCOME</span><strong>{money(snapshot.income)}</strong><small>{snapshot.incomeCount} recorded entries</small></article>
          <article className="finance-kpi kpi-expense"><div className="kpi-icon"><ArrowUpRight size={19}/></div><span>EXPENSES</span><strong>{money(snapshot.expenses)}</strong><small>{snapshot.expenseCount} recorded entries</small></article>
          <article className="finance-kpi kpi-saving"><div className="kpi-icon"><Target size={19}/></div><span>SAVINGS RATE</span><strong>{snapshot.savingsRate===null?"—":snapshot.savingsRate.toFixed(1)+"%"}</strong><small>Net cash flow ÷ income</small></article>
        </div>
        <div className="finance-main-grid">
          <section className="finance-panel cashflow-panel"><div className="finance-panel-head"><div><h2>Income vs expenses</h2><p>Monthly cash-flow trend · last six months</p></div><div className="finance-legend"><span><i className="legend-income"/>Income</span><span><i className="legend-expense"/>Expenses</span></div></div><div className="finance-chart-y"><span>{money(maxHistory)}</span><span>{money(maxHistory*.66)}</span><span>{money(maxHistory*.33)}</span><span>₹0</span></div><div className="finance-bars">{history.map(m=><div className="finance-bar-month" key={m.key}><div className="finance-bar-pair"><i className="finance-income-bar" style={{height:Math.max(m.income?3:0,m.income/maxHistory*100)+"%"}} title={"Income "+money(m.income)}/><i className="finance-expense-bar" style={{height:Math.max(m.expenses?3:0,m.expenses/maxHistory*100)+"%"}} title={"Expenses "+money(m.expenses)}/></div><small>{m.label}</small></div>)}</div></section>
          <section className="finance-panel category-panel"><div className="finance-panel-head"><div><h2>Expense categories</h2><p>Where your money goes · {monthLabel}</p></div><button className="subtle-action" onClick={()=>setSection("Transactions")}>Details <ChevronRight size={14}/></button></div>{categories.length?<><div className="finance-donut-wrap"><div className="finance-donut" style={{background:donutGradient}}><div><b>{money(snapshot.expenses)}</b><small>Total expenses</small></div></div><div className="finance-category-legend">{categories.slice(0,5).map((c,i)=><div key={c.name}><i style={{background:palette[i%palette.length]}}/><span>{c.name}</span><b>{c.share.toFixed(1)}%</b></div>)}</div></div></>:<div className="finance-empty">Add expenses to see your category breakdown.</div>}</section>
        </div>
        <div className="finance-bottom-grid">
          <section className="finance-panel spending-panel"><div className="finance-panel-head"><div><h2>Spending breakdown</h2><p>Share of recorded expenses</p></div></div>{categories.length?categories.slice(0,6).map((c,i)=><div className="spending-row" key={c.name}><div><span>{c.name}</span><b>{money(c.amount)}</b></div><div className="spending-track"><i style={{width:c.share+"%",background:palette[i%palette.length]}}/></div><small>{c.share.toFixed(1)}% of total</small></div>):<div className="finance-empty">Your spending breakdown will appear here.</div>}</section>
          <section className="finance-panel insights-panel"><div className="finance-panel-head"><div><h2>Financial insights</h2><p>Transparent, rule-based findings</p></div><span className="insight-live"><i/>LIVE</span></div>{insights.map((item,i)=><article className={"finance-insight insight-"+item.tone} key={item.title}><span>{item.tone==="warning"?"!":item.tone==="good"?"✓":"i"}</span><div><b>{item.title}</b><p>{item.body}</p></div></article>)}<button className="subtle-action insight-more" onClick={()=>setSection("Insights")}>View all insights <ChevronRight size={14}/></button></section>
          <section className="finance-panel recent-panel"><div className="finance-panel-head"><div><h2>Recent transactions</h2><p>Your latest money movements</p></div><button className="subtle-action" onClick={()=>setSection("Transactions")}>View all <ChevronRight size={14}/></button></div>{transactions.slice().sort((a,b)=>b.date.localeCompare(a.date)).slice(0,5).map(x=><div className="finance-transaction" key={x.id}><span className={x.type==="income"?"transaction-icon-income":"transaction-icon-expense"}>{x.type==="income"?<ArrowDownLeft size={16}/>:<ArrowUpRight size={16}/>}</span><div><b>{x.title}</b><small>{x.category} · {x.date}</small></div><strong className={x.type}>{x.type==="income"?"+":"−"}{money(x.amount)}</strong></div>)}{!transactions.length&&<div className="finance-empty">No transactions yet. Add your first record.</div>}</section>
        </div>
        <div className="finance-disclaimer"><ShieldCheck size={14}/> Calculated from the records you enter. No bank sync, AI API or external model.</div>
      </div>}
      {section==="Transactions"&&<div className="finance-content"><div className="finance-page-heading"><div><span className="finance-eyebrow">YOUR MONEY MOVEMENTS</span><h1>Transactions</h1><p>Every income and expense, in one ledger.</p></div><button className="finance-add-top" onClick={()=>setShowAdd(true)}><Plus size={17}/> Add transaction</button></div><section className="finance-panel transaction-ledger"><div className="ledger-controls"><div className="ledger-search"><Search size={17}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search transactions…"/></div><select value={filter} onChange={e=>setFilter(e.target.value)}><option>All</option><option>Income</option><option>Expense</option></select><button className="export-button" onClick={exportCSV}><Download size={16}/> Export CSV</button></div><div className="transaction-table-head"><span>DESCRIPTION</span><span>CATEGORY</span><span>DATE</span><span>AMOUNT</span><span/></div>{filtered.map(x=><div className="transaction-table-row" key={x.id}><b>{x.title}</b><span>{x.category}</span><span>{x.date}</span><strong className={x.type}>{x.type==="income"?"+":"−"}{money(x.amount)}</strong><button onClick={()=>removeTransaction(x.id)} aria-label={"Delete "+x.title}><X size={15}/></button></div>)}{!filtered.length&&<div className="finance-empty">No matching transactions found.</div>}</section></div>}
      {section==="Insights"&&<div className="finance-content"><div className="finance-page-heading"><div><span className="finance-eyebrow">MATH, NOT GUESSWORK</span><h1>Financial insights</h1><p>What your recorded transactions reveal.</p></div></div><div className="insights-page-grid">{insights.map(item=><article className={"finance-panel finance-insight insight-"+item.tone} key={item.title}><span>{item.tone==="warning"?"!":item.tone==="good"?"✓":"i"}</span><div><b>{item.title}</b><p>{item.body}</p></div></article>)}<section className="finance-panel"><h2>How Walletly calculates</h2><p className="formula-line"><b>Net cash flow</b><span>Income − expenses</span></p><p className="formula-line"><b>Savings rate</b><span>(Income − expenses) ÷ income × 100</span></p><p className="formula-line"><b>Category share</b><span>Category expense ÷ total expenses × 100</span></p><p className="formula-line"><b>Month-end run rate</b><span>Daily average × days in month</span></p></section></div></div>}
      {section==="Reports"&&<div className="finance-content"><div className="finance-page-heading"><div><span className="finance-eyebrow">YOUR FINANCIAL RECORD</span><h1>Reports</h1><p>Export your financial data for your own records.</p></div><button className="finance-add-top" onClick={exportCSV}><Download size={17}/> Export CSV</button></div><section className="finance-panel report-summary"><h2>Current month summary · {monthLabel}</h2><div><span>Income<strong>{money(snapshot.income)}</strong></span><span>Expenses<strong>{money(snapshot.expenses)}</strong></span><span>Net cash flow<strong>{money(snapshot.net)}</strong></span><span>Savings rate<strong>{snapshot.savingsRate===null?"—":snapshot.savingsRate.toFixed(1)+"%"}</strong></span></div><p>Reports include manually entered transactions only. CSV export contains the date, description, category, type and amount for every saved transaction.</p></section></div>}
      {section==="Settings"&&<div className="finance-content"><div className="finance-page-heading"><div><span className="finance-eyebrow">YOUR DATA, YOUR CONTROL</span><h1>Settings</h1><p>Manage privacy and your financial records.</p></div></div><section className="finance-panel settings-card"><div className="settings-row"><ShieldCheck size={22}/><div><b>Local-first privacy</b><p>Your transactions are stored in this browser. Walletly does not connect to an AI API or bank account.</p></div></div><div className="settings-row"><Download size={22}/><div><b>Export your data</b><p>Download a CSV backup before clearing browser data or moving devices.</p><button className="export-button" onClick={exportCSV}>Export transactions <ChevronRight size={14}/></button></div></div><div className="settings-row"><CircleDollarSign size={22}/><div><b>Currency</b><p>Indian Rupee (INR · ₹)</p></div></div><div className="settings-row"><Database size={22}/><div><b>Records stored</b><p>{transactions.length} transactions on this device.</p></div></div></section></div>}
      <nav className="finance-mobile-nav">{nav.slice(0,4).map(item=><button key={item.name} className={section===item.name?"active":""} onClick={()=>setSection(item.name)}><item.icon size={19}/><span>{item.name}</span></button>)}</nav>
    </main>
    {showAdd&&<div className="finance-modal-backdrop" onClick={()=>setShowAdd(false)}><form className="finance-modal" onSubmit={saveTransaction} onClick={e=>e.stopPropagation()}><div className="finance-modal-head"><div><span className="finance-eyebrow">RECORD YOUR MONEY</span><h2>Add transaction</h2></div><button type="button" onClick={()=>setShowAdd(false)}><X/></button></div><div className="finance-type-switch"><button type="button" className={draft.type==="expense"?"selected":""} onClick={()=>setDraft(x=>({...x,type:"expense"}))}>Expense</button><button type="button" className={draft.type==="income"?"selected":""} onClick={()=>setDraft(x=>({...x,type:"income"}))}>Income</button></div><label>Description<input autoFocus required maxLength={120} value={draft.title} onChange={e=>setDraft(x=>({...x,title:e.target.value}))} placeholder="e.g. Monthly salary"/></label><label>Amount (₹)<input required type="number" min="0.01" step="0.01" value={draft.amount} onChange={e=>setDraft(x=>({...x,amount:e.target.value}))} placeholder="0.00"/></label><label>Category<select value={draft.category} onChange={e=>setDraft(x=>({...x,category:e.target.value}))}>{CATEGORIES.map(c=><option key={c}>{c}</option>)}</select></label><label>Date<input required type="date" value={draft.date} onChange={e=>setDraft(x=>({...x,date:e.target.value}))}/></label><button className="finance-save-button" type="submit"><Check size={17}/> Save transaction</button></form></div>}
    {notice&&<div className="finance-toast">{notice}</div>}
  </div>;
}
