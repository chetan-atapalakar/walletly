// FILE: ai.js
// Connects the Walletly chat to the live Gemini AI (through /api/chat on Vercel).
// It loads AFTER the main app script, so it can safely upgrade the chat.
(function () {
  var TX_KEY = "walletly.tx.v1";
  var originalSend = sendText;
  var originalRender = render;

  // ---------- 1. Remember transactions after a refresh ----------
  try {
    var saved = JSON.parse(localStorage.getItem(TX_KEY) || "null");
    if (Array.isArray(saved)) {
      S.tx = saved.filter(function (t) {
        return t && typeof t.d === "string" && Number(t.a) > 0;
      });
    }
  } catch (e) {}

  function saveTx() {
    try {
      localStorage.setItem(
        TX_KEY,
        JSON.stringify(S.tx.map(function (t) { return { d: t.d, a: t.a, c: t.c }; }))
      );
    } catch (e) {}
  }

  render = function () {
    originalRender.apply(this, arguments);
    saveTx();
  };

  // ---------- 2. Friendly error messages ----------
  var ERRORS = {
    missing_key: "The AI is not switched on yet. The owner needs to add the Gemini key in Vercel.",
    bad_key: "Google did not accept the AI key. Please check the Gemini key in Vercel.",
    busy: "The AI is busy right now. Please try again in a minute.",
    slow_down: "You are sending messages very fast. Please wait a minute and try again.",
    timeout: "That took too long. Please try again.",
    network: "I could not reach the AI. Please check your internet. If you opened the GitHub Pages link, open your Vercel link instead."
  };

  // ---------- 3. Send the chat message to Gemini ----------
  function buildHistory() {
    return S.msgs
      .filter(function (m) { return m && typeof m.t === "string" && m.t.trim(); })
      .slice(-12)
      .map(function (m) { return { role: m.r === "me" ? "user" : "model", text: m.t }; });
  }

  function showError(code) {
    addAI(ERRORS[code] || "Something went wrong with the AI. Please try again.");
  }

  function applyAnswer(d) {
    var cards = [];
    (d.actions || []).forEach(function (a) {
      var amt = Number(a.amount);
      if (a.type === "add_expense" && amt > 0 && amt <= 10000000) {
        S.tx.unshift({ d: String(a.description || "Expense"), a: amt, c: String(a.category || "Other") });
        cards.push({ i: "money", t: inr(amt), s: (a.category || "Other") + " · logged", v: "money" });
      }
    });
    addAI(String(d.reply || "Done."), cards);
  }

  function askAI(text) {
    S.busy = true;
    var history = buildHistory();
    S.msgs.push({ r: "me", t: text, att: null });
    S.scope = null;
    S.typing = true;
    S.pop = true;
    render();

    fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message: text,
        history: history,
        mode: S.model,
        transactions: S.tx.slice(0, 60).map(function (t) { return { d: t.d, a: t.a, c: t.c }; })
      })
    })
      .then(function (r) {
        return r.json().then(function (d) { return { ok: r.ok, d: d }; });
      })
      .then(function (x) {
        S.busy = false;
        if (x.ok) applyAnswer(x.d);
        else showError(x.d && x.d.error);
      })
      .catch(function () {
        S.busy = false;
        showError("network");
      });
  }

  // ---------- 4. Decide where each message goes ----------
  // Photos/files and the older tools (tasks, trips, notes...) keep working as before.
  // Everything about money goes to Gemini.
  sendText = function (t) {
    t = (t || "").trim();
    if (!t || S.att || S.pend) return originalSend(t);
    if (S.busy) {
      var box = document.getElementById("q");
      if (box) box.value = t; // AI is still answering, so keep their text
      return;
    }
    var kind = S.scope || kindOf(t);
    if (kind && kind !== "money") return originalSend(t);
    askAI(t);
  };
})();