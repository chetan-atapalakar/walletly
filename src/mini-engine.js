const money = n => new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",maximumFractionDigits:0}).format(n||0);

const aliases = [
  [/\b(spend|spent|expense|expenses|kharcha|expenditure)\b/i,"spending"],
  [/\b(save|saving|savings|bachat)\b/i,"savings"],
  [/\b(budget|monthly plan|allocate)\b/i,"budget"],
  [/\b(income|salary|earning|earnings)\b/i,"income"],
  [/\b(invest|investment|sip|mutual fund|stocks?)\b/i,"investment"],
  [/\b(summary|overview|report|monthly summary)\b/i,"summary"],
  [/\b(transaction|payment|paid|debit|credit)\b/i,"transaction"],
  [/\b(hello|hi|hey|namaste)\b/i,"greeting"]
];

function normalize(text){
  return String(text||"").normalize("NFKC").replace(/[\u2018\u2019]/g,"'").replace(/\s+/g," ").trim();
}
function classify(text){
  const q=text.toLowerCase();
  const matches=aliases.filter(([re])=>re.test(q)).map(([,intent])=>intent);
  const unique=[...new Set(matches)];
  const intent=unique[0]||"general";
  const confidence=intent==="general"?0:Math.min(.96,.58+Math.max(0,unique.length-1)*.08);
  return {intent,confidence,signals:unique};
}
function parseAmount(value, unit=""){
  const n=Number(String(value).replace(/,/g,""));
  if(!Number.isFinite(n))return null;
  const multiplier=/^(k|thousand)$/i.test(unit.trim())?1000:/^(lakh|lac)$/i.test(unit.trim())?100000:/^(cr|crore)$/i.test(unit.trim())?10000000:1;
  return n*multiplier;
}
function extract(text){
  const currency=text.match(/(?:₹|rs\\.?\\s*|inr\\s*)([\\d,]+(?:\\.\\d{1,2})?)(\\s*(?:k|thousand|lakh|lac|cr|crore)?)/i);
  const shorthand=text.match(/\\b([\\d,]+(?:\\.\\d{1,2})?)\\s*(k|thousand|lakh|lac|cr|crore)\\b/i);
  const contextual=text.match(/\\b(?:budget|income|salary|save|saving|invest|sip|amount|earn|spend|expense)\\D{0,18}([\\d,]+(?:\\.\\d{1,2})?)\\b/i);
  const amount=currency?parseAmount(currency[1],currency[2]):shorthand?parseAmount(shorthand[1],shorthand[2]):contextual?parseAmount(contextual[1]):null;
  const period=(text.match(/\\b(this month|next month|per month|a month|monthly|weekly|this week|today|tomorrow|January|February|March|April|May|June|July|August|September|October|November|December)\\b/i)||[])[0]||null;
  const years=(text.match(/\\b(\\d{1,2})\\s*(?:years?|yrs?)\\b/i)||[])[1];
  return {amount,period,years:years?Number(years):null};
}
function aggregate(transactions){
  const income=transactions.filter(t=>t.type==="income").reduce((a,t)=>a+Number(t.amount||0),0);
  const expenses=transactions.filter(t=>t.type==="expense").reduce((a,t)=>a+Number(t.amount||0),0);
  const byCategory={};
  transactions.filter(t=>t.type==="expense").forEach(t=>byCategory[t.category]=(byCategory[t.category]||0)+Number(t.amount||0));
  return {income,expenses,net:income-expenses,rate:income?(income-expenses)/income*100:0,byCategory};
}
function topCategories(byCategory){
  return Object.entries(byCategory).sort((a,b)=>b[1]-a[1]).slice(0,3);
}
function answerFor(intent, facts, entities, raw){
  const {income,expenses,net,rate,byCategory}=facts;
  const top=topCategories(byCategory);
  if(intent==="greeting") return "Hey! I’m W, your Walletly money companion. I can help interpret the transactions you have recorded, structure a budget, and turn a finance question into a clear action plan. What would you like to work on?";
  if(intent==="spending"){
    if(!expenses)return "I don’t have any expense records yet. Add a few transactions in Finance Workspace and I can analyse your spending categories.";
    return `Here’s your recorded spending snapshot:\n\n• Total expenses: ${money(expenses)}\n• Recorded income: ${money(income)}\n• Net cash flow: ${money(net)}\n${top.length?"\nLargest expense categories:\n"+top.map(([k,v],i)=>`${i+1}. ${k}: ${money(v)}`).join("\n"):""}\n\nThese are only the transactions entered in Walletly, not a live bank statement. A useful next step is to review the largest category and separate essential from discretionary spending.`;
  }
  if(intent==="savings"){
    if(!income&&!expenses&&entities.amount)return "I captured a savings target of "+money(entities.amount)+" "+(entities.period||"")+". Is that a monthly amount or your total target? Tell me the time horizon and I can divide it into a practical plan."; 
    if(!income&&!expenses)return "I need recorded income and expense entries to calculate your savings. Add your transactions and I’ll work from those numbers.";
    return `Based on your recorded entries:\n\n• Income: ${money(income)}\n• Expenses: ${money(expenses)}\n• Remaining cash flow: ${money(net)}\n• Savings rate: ${rate.toFixed(1)}%\n\n${net>0?"You have a positive recorded surplus. Protect it first with an emergency buffer before increasing investment commitments.":net<0?"Your recorded expenses exceed income. Prioritise essential costs and reduce flexible spending before setting a savings target.":"Your recorded income and expenses currently balance out."}`;
  }
  if(intent==="budget"){
    if(entities.amount){
      const essentials=Math.round(entities.amount*.5),goals=Math.round(entities.amount*.2),flex=Math.round(entities.amount*.2),buffer=entities.amount-essentials-goals-flex;
      return `A starter allocation for ${money(entities.amount)} ${entities.period||"monthly"} income:\n\n• Essentials (50%): ${money(essentials)}\n• Savings / goals (20%): ${money(goals)}\n• Flexible spending (20%): ${money(flex)}\n• Buffer (10%): ${money(buffer)}\n\nThis is a starting framework, not a rule. Adjust essentials to your actual rent, food, transport and family responsibilities.`;
    }
    return `Let’s build your budget from four buckets:\n\n1. Essentials — rent, food, bills and transport.\n2. Financial goals — emergency fund and planned savings.\n3. Flexible spending — shopping, outings and subscriptions.\n4. Buffer — irregular costs you cannot predict.\n\nTell me your monthly take-home income and fixed expenses, and I can calculate a realistic allocation.`;
  }
  if(intent==="investment") return "I can help organise an investment plan, explain SIP compounding, compare risk categories and build scenarios. I won’t invent expected returns or give guaranteed outcomes. To make a useful plan, we need your monthly contribution, time horizon, emergency-fund status and risk tolerance.";
  if(intent==="income") return income? `Your recorded income totals ${money(income)}. Your recorded expenses are ${money(expenses)}, leaving ${money(net)} in net cash flow. These are entered records only.`:"There are no income entries recorded yet. Add your salary or other inflows in Finance Workspace to build an accurate summary.";
  if(intent==="summary") return `Walletly recorded finance summary:\n\n• Income: ${money(income)}\n• Expenses: ${money(expenses)}\n• Net cash flow: ${money(net)}\n• Savings rate: ${rate.toFixed(1)}%\n• Expense categories tracked: ${Object.keys(byCategory).length}\n\nThis summary includes only records entered into this browser.`;
  if(intent==="transaction") return "I can use transactions already entered in Finance Workspace. To add a new one, open Tools → Add transaction. For a correction, tell me the transaction description and the corrected amount.";
  return `I can help with spending analysis, savings calculations, monthly budgets, income summaries and investment education.\n\nI couldn’t confidently map this message to one of those workflows yet. Could you rephrase it as a finance task or tell me what outcome you need?\n\nYour message: “${raw}”`;
}

export function processWalletlyPrompt(input, transactions=[], mode="Syntax (Advanced)", history=[]){
  const original=String(input||"");
  const normalized=normalize(original);
  const classification=classify(normalized);
  const entities=extract(normalized);
  const facts=aggregate(transactions);
  const answer=answerFor(classification.intent,facts,entities,normalized);
  const modeRules={
    "Syntax (Advanced)":"Use a structured answer with clear reasoning, assumptions, calculations and practical next steps.",
    "Clarix (Fast)":"Prefer a short, direct answer. Lead with the result and ask only for essential missing information.",
    "Velocx (Balanced)":"Balance clarity and detail. Use a brief explanation followed by realistic next steps."
  };
  const systemRules=[
    "You are W, Walletly personal finance assistant.",
    "Use Indian rupees and plain, clear English.",
    "Only use user-entered transaction records supplied in context; never claim bank access.",
    "Never invent financial figures, guaranteed returns, or claim a transaction is verified.",
    "Ask one focused question when essential information is missing.",
    "Explain assumptions and distinguish calculations from suggestions.",
    "Profile: "+(modeRules[mode]||modeRules["Velocx (Balanced)"])
  ];
  const context={recordedIncome:facts.income,recordedExpenses:facts.expenses,netCashFlow:facts.net,savingsRate:Number(facts.rate.toFixed(2)),expenseCategories:facts.byCategory};
  const promptPackage={
    mode,
    intent:classification.intent,
    confidence:classification.confidence,
    extractedEntities:entities,
    systemPrompt:systemRules.join("\n"),
    conversationContext:history.slice(-6),
    financialContext:context,
    userPrompt:normalized,
    instruction:"Answer only within the detected intent. Ground calculations in financialContext. If required data is absent, ask the user for it rather than estimating."
  };
  return {answer,promptPackage};
}
