const INR = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
export const formatMoney = value => INR.format(Number.isFinite(Number(value)) ? Number(value) : 0);
const pad = value => String(value).padStart(2, "0");
const monthKey = date => date.getFullYear() + "-" + pad(date.getMonth() + 1);
function parseDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [y,m,d] = value.split("-").map(Number);
  const date = new Date(y,m-1,d);
  return date.getFullYear()===y && date.getMonth()===m-1 && date.getDate()===d ? date : null;
}
function sum(items) {
  return items.reduce((out,item) => {
    if (item.type==="income") out.income += Number(item.amount);
    else out.expenses += Number(item.amount);
    return out;
  }, {income:0,expenses:0});
}
const monthItems = (items,key) => items.filter(item => item.date.slice(0,7)===key);
export function buildFinanceSnapshot(transactions,now=new Date()) {
  const records=(Array.isArray(transactions)?transactions:[]).filter(x=>x&&parseDate(x.date)&&Number.isFinite(Number(x.amount))&&Number(x.amount)>0);
  const date=new Date(now.getFullYear(),now.getMonth(),now.getDate()), key=monthKey(date);
  const current=monthItems(records,key), totals=sum(current), net=totals.income-totals.expenses;
  const days=date.getDate(), daysInMonth=new Date(date.getFullYear(),date.getMonth()+1,0).getDate();
  const categories=Object.entries(current.filter(x=>x.type==="expense").reduce((map,x)=>{const k=x.category||"Other";map[k]=(map[k]||0)+Number(x.amount);return map;},{}))
    .map(([name,amount])=>({name,amount,share:totals.expenses?amount/totals.expenses*100:0})).sort((a,b)=>b.amount-a.amount);
  return {
    monthLabel:new Intl.DateTimeFormat("en-IN",{month:"long",year:"numeric"}).format(date), monthKey:key,
    income:totals.income,expenses:totals.expenses,net,
    savingsRate:totals.income>0?net/totals.income*100:null,
    transactionCount:current.length,incomeCount:current.filter(x=>x.type==="income").length,
    expenseCount:current.filter(x=>x.type==="expense").length,
    averageDailyExpense:days?totals.expenses/days:0,
    projectedExpenses:days?totals.expenses/days*daysInMonth:0,
    daysElapsed:days,daysInMonth,categories,topCategory:categories[0]||null,
    hasAnyRecords:records.length>0,hasCurrentMonthRecords:current.length>0,
    allTime:sum(records),records
  };
}
export function buildMonthlyHistory(transactions,now=new Date()) {
  const items=Array.isArray(transactions)?transactions:[],out=[];
  for(let offset=5;offset>=0;offset--){
    const date=new Date(now.getFullYear(),now.getMonth()-offset,1),key=monthKey(date),totals=sum(monthItems(items,key));
    out.push({key,label:new Intl.DateTimeFormat("en-IN",{month:"short"}).format(date),income:totals.income,expenses:totals.expenses});
  }
  return out;
}
export function buildFinanceInsights(s) {
  const out=[];
  if(!s.hasAnyRecords)return [{tone:"info",title:"Start with your first record",body:"Add income and expenses to unlock cash-flow analysis, spending patterns and month-end estimates."}];
  if(!s.hasCurrentMonthRecords)out.push({tone:"info",title:"No activity recorded this month",body:"Earlier records are still available. Add this month's transactions for a current cash-flow view."});
  else if(s.income===0&&s.expenses>0)out.push({tone:"warning",title:"Income data is missing",body:"Expenses are recorded, but no income is logged. A savings rate cannot be calculated until income is added."});
  else if(s.income>0&&s.net<0)out.push({tone:"warning",title:"Outflow is above recorded income",body:"You have spent "+formatMoney(Math.abs(s.net))+" more than the income recorded this month."});
  else if(s.income>0&&s.savingsRate>=20)out.push({tone:"good",title:"Positive savings margin",body:"Your recorded savings rate is "+s.savingsRate.toFixed(1)+"%, above the 20% reference mark."});
  else if(s.income>0)out.push({tone:"info",title:"Savings margin to watch",body:"Your recorded savings rate is "+s.savingsRate.toFixed(1)+"%. The 20% figure is a budgeting reference, not a rule."});
  if(s.topCategory&&s.topCategory.share>=35)out.push({tone:"warning",title:s.topCategory.name+" is your largest spending category",body:s.topCategory.share.toFixed(1)+"% of this month's recorded expenses are in this category."});
  if(s.expenses>0&&s.daysElapsed>=5)out.push({tone:"info",title:"Month-end spending run rate",body:"At the current daily pace, month-end expenses are estimated near "+formatMoney(s.projectedExpenses)+". This is a straight-line estimate, not a prediction."});
  return out.slice(0,3);
}
function periodFor(text,now) {
  if(/\ball time\b|\boverall\b|\bsince i started\b|\btotal ever\b/.test(text))return {label:"All recorded time",test:()=>true};
  if(/last 30 days|past 30 days/.test(text)){
    const d=new Date(now.getFullYear(),now.getMonth(),now.getDate()-29),cut=d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());
    return {label:"Last 30 days",test:x=>x.date>=cut};
  }
  const previous=/last month|previous month|past month/.test(text);
  const d=new Date(now.getFullYear(),now.getMonth()-(previous?1:0),1),key=monthKey(d);
  return {label:new Intl.DateTimeFormat("en-IN",{month:"long",year:"numeric"}).format(d),test:x=>x.date.slice(0,7)===key};
}
const pctChange=(a,b)=>b===0?(a===0?"no change from a zero baseline":"no previous-month percentage baseline"):((a-b)/b*100>0?"+":"")+(((a-b)/b*100).toFixed(1))+"%";
export function answerFinanceQuestion(question,transactions,now=new Date()) {
  const q=String(question||"").trim(),text=q.toLowerCase();
  const records=(Array.isArray(transactions)?transactions:[]).filter(x=>x&&parseDate(x.date)&&Number.isFinite(Number(x.amount))&&Number(x.amount)>0);
  if(!q)return "Ask me a question about your recorded income, expenses, cash flow or savings.";
  if(!records.length)return "I don't have transaction records to calculate from yet.\n\nAdd an income or expense in Finance Workspace, then ask for a monthly summary, savings rate, category breakdown or spending run rate.\n\nEverything is calculated on this device. No AI API is used.";
  if(/what can you do|help me|how do i use|examples/.test(text))return "I analyse the transactions you have entered using local calculations.\n\nTry asking:\n• How much did I spend this month?\n• What is my savings rate?\n• Which category costs me the most?\n• Compare this month with last month.\n• Estimate my month-end expenses.\n• Show my all-time cash flow.\n\nI only use Walletly records. I do not call an AI API or access your bank.";
  const period=periodFor(text,now),selected=records.filter(period.test),t=sum(selected),net=t.income-t.expenses,rate=t.income>0?net/t.income*100:null;
  if(/compare|versus|\bvs\b|month on month|month-over-month/.test(text)){
    const c=sum(monthItems(records,monthKey(now))),p=sum(monthItems(records,monthKey(new Date(now.getFullYear(),now.getMonth()-1,1))));
    return "Month-on-month comparison\n\nThis month: income "+formatMoney(c.income)+" · expenses "+formatMoney(c.expenses)+" · net "+formatMoney(c.income-c.expenses)+"\nLast month: income "+formatMoney(p.income)+" · expenses "+formatMoney(p.expenses)+" · net "+formatMoney(p.income-p.expenses)+"\n\nExpense change: "+pctChange(c.expenses,p.expenses)+"\nIncome change: "+pctChange(c.income,p.income)+"\n\nTotals use transaction dates. A zero previous-month total is not a percentage baseline.";
  }
  if(/forecast|project|predict|month.?end|run rate|end of (this )?month/.test(text)){
    const s=buildFinanceSnapshot(records,now);
    if(!s.expenses)return "There are no expenses recorded for "+s.monthLabel+" yet, so I cannot calculate a spending run rate.";
    return "Month-end spending estimate\n\nRecorded expenses: "+formatMoney(s.expenses)+"\nDays elapsed: "+s.daysElapsed+" of "+s.daysInMonth+"\nAverage per elapsed day: "+formatMoney(s.averageDailyExpense)+"\nStraight-line estimate: "+formatMoney(s.projectedExpenses)+"\n\n"+(s.income>0?"Recorded income: "+formatMoney(s.income)+"\nEstimated difference versus income: "+formatMoney(s.income-s.projectedExpenses)+"\n\n":"No income is recorded this month, so an income comparison is unavailable.\n\n")+"Formula: expenses recorded ÷ elapsed calendar days × total calendar days. This is a run rate, not a prediction.";
  }
  if(/savings rate|saving rate|percentage.*sav|how much.*save/.test(text)){
    if(t.income<=0)return "A savings rate cannot be calculated for "+period.label+" because no income is recorded in that period.\n\nFormula: (income − expenses) ÷ income × 100.";
    const target=t.income*.2;
    return "Savings analysis · "+period.label+"\n\nRecorded income: "+formatMoney(t.income)+"\nRecorded expenses: "+formatMoney(t.expenses)+"\nNet cash flow: "+formatMoney(net)+"\nSavings rate: "+rate.toFixed(1)+"%\n20% reference amount: "+formatMoney(target)+"\n\n"+(net>=target?"Your net cash flow is "+formatMoney(net-target)+" above the 20% reference amount.":"Your net cash flow is "+formatMoney(target-net)+" below the 20% reference amount.")+"\n\nFormula: (income − expenses) ÷ income × 100. The 20% figure is a budgeting reference, not a personal recommendation.";
  }
  if(/category|breakdown|where.*spend|spend.*where|spending pattern/.test(text)){
    const by=Object.entries(selected.filter(x=>x.type==="expense").reduce((m,x)=>{const k=x.category||"Other";m[k]=(m[k]||0)+Number(x.amount);return m;},{})).sort((a,b)=>b[1]-a[1]);
    if(!by.length)return "No expense records were found for "+period.label+".";
    return "Expense breakdown · "+period.label+"\n\n"+by.slice(0,8).map(([name,amount],i)=>(i+1)+". "+name+" — "+formatMoney(amount)+" ("+(t.expenses?amount/t.expenses*100:0).toFixed(1)+"%)").join("\n")+"\n\nShares are calculated against total recorded expenses in this period.";
  }
  if(/largest|biggest|highest|top expense|most expensive|maximum spend/.test(text)){
    const biggest=selected.filter(x=>x.type==="expense").sort((a,b)=>b.amount-a.amount)[0];
    if(!biggest)return "No expense records were found for "+period.label+".";
    return "Largest recorded expense · "+period.label+"\n\n"+biggest.title+"\n"+formatMoney(biggest.amount)+" · "+(biggest.category||"Other")+" · "+biggest.date+"\n\nThis is the largest single expense entry, not the largest category.";
  }
  if(/income|earned|earnings|salary/.test(text)&&!/expense|spend/.test(text))return "Income analysis · "+period.label+"\n\nRecorded income: "+formatMoney(t.income)+"\nIncome entries: "+selected.filter(x=>x.type==="income").length+"\n\nOnly transactions marked as income are included. Walletly does not import salary or bank data.";
  if(/expense|spend|spent|outflow/.test(text)&&!/income|compare/.test(text)){
    const count=selected.filter(x=>x.type==="expense").length;
    return "Expense analysis · "+period.label+"\n\nRecorded expenses: "+formatMoney(t.expenses)+"\nExpense entries: "+count+"\nAverage per expense entry: "+formatMoney(count?t.expenses/count:0)+"\n\nOnly expense transactions dated in the selected period are included.";
  }
  if(/budget|plan.*save|save.*plan|20.?30.?50/.test(text)){
    if(t.income<=0)return "A savings plan needs at least one income record in "+period.label+". Add income first; then I can calculate a 20% reference target and compare it with expenses.";
    const target=t.income*.2;
    return "Budget calculation · "+period.label+"\n\nRecorded income: "+formatMoney(t.income)+"\nRecorded expenses: "+formatMoney(t.expenses)+"\nCurrent net cash flow: "+formatMoney(net)+"\n20% savings reference: "+formatMoney(target)+"\nDifference from reference: "+formatMoney(net-target)+"\n\nThis is an arithmetic benchmark. It does not classify your spending as needs or wants or assume future income.";
  }
  if(/balance|cash flow|net|summary|overview|financial health|how am i doing/.test(text))return "Financial summary · "+period.label+"\n\nRecorded income: "+formatMoney(t.income)+"\nRecorded expenses: "+formatMoney(t.expenses)+"\nNet cash flow: "+formatMoney(net)+"\nSavings rate: "+(rate===null?"Unavailable — no income recorded":rate.toFixed(1)+"%")+"\n\nFormula: net cash flow = income − expenses. Savings rate = net cash flow ÷ income × 100.\nCoverage: "+selected.length+" transaction record(s). This is recorded cash flow, not your bank balance or net worth.";
  return "I can calculate that from your Walletly records, but I need a more specific finance question.\n\nTry: spending summary, savings rate, category breakdown, largest expense, income total, month-on-month comparison or month-end spending estimate.\n\nEvery answer is produced by local mathematical rules. No AI API, cloud model or bank connection is involved.";
}
