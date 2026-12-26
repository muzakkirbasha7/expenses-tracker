"use strict";

const $ = (id) => document.getElementById(id);
const todayEl = $("todayTotal"), monthEl = $("monthTotal"), budgetLeftEl = $("budgetLeft"), allEl = $("allTotal");
const progressBar = $("progressBar"), progressText = $("progressText"), budgetInput = $("budgetInput");
const amountInput = $("amountInput"), categoryInput = $("categoryInput"), noteInput = $("noteInput");
const categoryList = $("categoryList"), categoryEmpty = $("categoryEmpty");
const expenseList = $("expenseList"), emptyText = $("emptyText");

let data = loadData();

function loadData() {
  try {
    const saved = JSON.parse(localStorage.getItem("muzzi-expenses-tracker") || "null");
    if (saved && Array.isArray(saved.expenses)) return { budget: saved.budget || 10000, expenses: saved.expenses };
  } catch (_) {}
  return { budget: 10000, expenses: [] };
}
function saveData() { localStorage.setItem("muzzi-expenses-tracker", JSON.stringify(data)); }
function dateKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
function monthKey(date = new Date()) { return dateKey(date).slice(0, 7); }
function money(amount) { return `₹${Math.round(amount).toLocaleString("en-IN")}`; }
function sum(list) { return list.reduce((total, e) => total + e.amount, 0); }

function render() {
  const today = sum(data.expenses.filter((e) => e.date === dateKey()));
  const monthExpenses = data.expenses.filter((e) => e.date.startsWith(monthKey()));
  const month = sum(monthExpenses);
  const total = sum(data.expenses);
  const percent = data.budget > 0 ? Math.min(100, Math.round((month / data.budget) * 100)) : 0;

  todayEl.textContent = money(today);
  monthEl.textContent = money(month);
  budgetLeftEl.textContent = money(Math.max(0, data.budget - month));
  allEl.textContent = money(total);
  progressBar.style.width = `${percent}%`;
  progressText.textContent = `${percent}%`;
  budgetInput.value = data.budget;

  const byCategory = {};
  for (const expense of monthExpenses) byCategory[expense.category] = (byCategory[expense.category] || 0) + expense.amount;
  const categories = Object.entries(byCategory).sort((a, b) => b[1] - a[1]);
  categoryList.innerHTML = "";
  categoryEmpty.style.display = categories.length ? "none" : "block";
  const max = Math.max(...categories.map(([, amount]) => amount), 1);
  for (const [category, amount] of categories) {
    const row = document.createElement("div"); row.className = "category-row";
    const head = document.createElement("div"); head.className = "category-head";
    const name = document.createElement("span"); name.textContent = category;
    const value = document.createElement("span"); value.textContent = money(amount);
    head.append(name, value);
    const bar = document.createElement("div"); bar.className = "category-bar";
    const fill = document.createElement("div"); fill.style.width = `${Math.max(3, (amount / max) * 100)}%`;
    bar.appendChild(fill);
    row.append(head, bar);
    categoryList.appendChild(row);
  }

  expenseList.innerHTML = "";
  const recent = [...data.expenses].sort((a, b) => b.createdAt - a.createdAt).slice(0, 15);
  emptyText.style.display = recent.length ? "none" : "block";
  for (const expense of recent) {
    const li = document.createElement("li");
    const left = document.createElement("div");
    const title = document.createElement("strong");
    title.textContent = expense.note ? `${expense.category} • ${expense.note}` : expense.category;
    const small = document.createElement("small"); small.textContent = expense.date;
    left.append(title, small);
    const right = document.createElement("div");
    const amount = document.createElement("span"); amount.className = "amount"; amount.textContent = money(expense.amount);
    const remove = document.createElement("button"); remove.type = "button"; remove.textContent = "Delete";
    remove.style.marginLeft = "9px";
    remove.addEventListener("click", () => {
      data.expenses = data.expenses.filter((e) => e.id !== expense.id);
      saveData(); render();
    });
    right.append(amount, remove);
    li.append(left, right);
    expenseList.appendChild(li);
  }
}

function addExpense(amount) {
  const cleanAmount = Math.round(Number(amount));
  if (!cleanAmount || cleanAmount < 1) return;
  data.expenses.push({
    id: Date.now() + Math.random(),
    amount: cleanAmount,
    category: categoryInput.value,
    note: noteInput.value.trim(),
    date: dateKey(),
    createdAt: Date.now(),
  });
  saveData(); render();
}

$("addButton").addEventListener("click", () => {
  addExpense(amountInput.value);
  amountInput.value = ""; noteInput.value = "";
});
document.querySelectorAll("[data-amount]").forEach((button) => {
  button.addEventListener("click", () => addExpense(button.dataset.amount));
});
budgetInput.addEventListener("change", () => {
  data.budget = Math.max(0, Math.round(Number(budgetInput.value) || 0));
  saveData(); render();
});

render();
