import test from "node:test";
import assert from "node:assert/strict";
import { processWalletlyPrompt } from "./mini-engine.js";

test("detects spending intent and calculates category totals", () => {
  const transactions = [
    { type: "expense", amount: 250, category: "Food" },
    { type: "expense", amount: 150, category: "Transport" },
    { type: "income", amount: 1000, category: "Income" }
  ];
  const result = processWalletlyPrompt("Analyze my spending", transactions);
  assert.equal(result.promptPackage.intent, "spending");
  assert.match(result.answer, /₹400/);
  assert.match(result.answer, /Food: ₹250/);
});

test("extracts rupees with k shorthand", () => {
  const result = processWalletlyPrompt("Build a budget for ₹10k per month");
  assert.equal(result.promptPackage.intent, "budget");
  assert.equal(result.promptPackage.extractedEntities.amount, 10000);
  assert.match(result.answer, /₹10,000/);
});

test("extracts Indian lakh notation", () => {
  const result = processWalletlyPrompt("Create a monthly budget for ₹1.5 lakh");
  assert.equal(result.promptPackage.extractedEntities.amount, 150000);
  assert.match(result.answer, /₹1,50,000/);
});

test("captures a savings target without inventing income", () => {
  const result = processWalletlyPrompt("I want to save 10000 this month");
  assert.equal(result.promptPackage.intent, "savings");
  assert.equal(result.promptPackage.extractedEntities.amount, 10000);
  assert.match(result.answer, /monthly amount or your total target/);
});

test("reports a negative savings rate when expenses exceed income", () => {
  const result = processWalletlyPrompt("Show my savings", [
    { type: "income", amount: 1000 },
    { type: "expense", amount: 1200 }
  ]);
  assert.match(result.answer, /-20.0%/);
});

test("response profiles produce different system instructions", () => {
  const syntax = processWalletlyPrompt("Help me plan my budget", [], "Syntax (Advanced)");
  const clarix = processWalletlyPrompt("Help me plan my budget", [], "Clarix (Fast)");
  assert.notEqual(syntax.promptPackage.systemPrompt, clarix.promptPackage.systemPrompt);
});

test("unknown prompts are not given a fabricated confidence score", () => {
  const result = processWalletlyPrompt("Tell me a story about the ocean");
  assert.equal(result.promptPackage.intent, "general");
  assert.equal(result.promptPackage.confidence, 0);
  assert.match(result.answer, /couldn’t confidently map/);
});
