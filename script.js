// ---- Data: food lists (no calories) ----
const FOODS = {
  maintenance: [
    "Oats",
    "Poha",
    "Upma",
    "Chapati + Dal",
    "Rice + Rajma",
    "Paneer / Tofu",
    "Vegetable Sabji",
    "Khichdi",
    "Curd",
    "Mixed Fruits",
    "Vegetable Dalia",
    "Brown Rice",
  ],
  overweight: [
    "Sprouts",
    "Moong Dal Chilla",
    "Vegetable Salad",
    "Fruit Bowl (avoid banana/grapes)",
    "Dal + Chapati (low oil)",
    "Chana",
    "Moong",
    "Soup (any)",
    "Low-oil Sabji",
    "Steamed Vegetables",
    "Oats (unsweetened)",
  ],
  underweight: [
    "Banana Shake",
    "Peanut Butter Toast",
    "Oats with Milk",
    "Rice + Dal + Ghee",
    "Paneer Curry",
    "Sweet Potatoes",
    "Dry Fruits",
    "Paratha + Curd",
    "Smoothies",
    "Milk + Nuts",
    "Boiled Potatoes",
  ],
};

// ---- Utility: pick n random unique elements from array ----
function pickRandom(arr, n) {
  const copy = arr.slice();
  const result = [];
  n = Math.min(n, copy.length);
  for (let i = 0; i < n; i++) {
    const idx = Math.floor(Math.random() * copy.length);
    result.push(copy.splice(idx, 1)[0]);
  }
  return result;
}

// ---- BMR (Mifflin-St Jeor) ----
function calcBMR(weightKg, heightCm, age, sex) {
  if (sex === "male") return 10 * weightKg + 6.25 * heightCm - 5 * age + 5;
  return 10 * weightKg + 6.25 * heightCm - 5 * age - 161;
}

// ---- DOM refs ----
const form = document.getElementById("planForm");
const resultEl = document.getElementById("result");
const toggleThemeBtn = document.getElementById("toggleTheme");
const chartCanvas = document.getElementById("calorieChart");
let chartInstance = null;

// ---- Theme load/save ----
function loadTheme() {
  if (localStorage.getItem("theme") === "dark") {
    document.body.classList.add("dark");
    toggleThemeBtn.textContent = "☀️ Light";
  } else {
    document.body.classList.remove("dark");
    toggleThemeBtn.textContent = "🌙 Dark";
  }
}
toggleThemeBtn.addEventListener("click", () => {
  document.body.classList.toggle("dark");
  const isDark = document.body.classList.contains("dark");
  localStorage.setItem("theme", isDark ? "dark" : "light");
  toggleThemeBtn.textContent = isDark ? "☀️ Light" : "🌙 Dark";
});
loadTheme();

// ---- Chart helper: show same daily target for 7 days ----
function drawChart(dailyTarget) {
  const labels = ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];
  const data = labels.map(() => Math.round(dailyTarget));
  if (chartInstance) chartInstance.destroy();
  chartInstance = new Chart(chartCanvas, {
    type: "line",
    data: {
      labels,
      datasets: [{
        label: "Daily Calorie Target (kcal)",
        data,
        tension: 0.3,
        borderWidth: 2,
        fill: false,
        pointRadius: 4
      }]
    },
    options: {
      plugins: {
        legend: { display: true }
      },
      scales: {
        y: {
          beginAtZero: false
        }
      },
      maintainAspectRatio: false
    }
  });
}

// ---- On form submit ----
form.addEventListener("submit", (e) => {
  e.preventDefault();

  // Read inputs
  const name = document.getElementById("name").value.trim() || "User";
  const age = Number(document.getElementById("age").value);
  const sex = document.getElementById("sex").value;
  const height = Number(document.getElementById("height").value);
  const weight = Number(document.getElementById("weight").value);
  const targetWeight = Number(document.getElementById("targetWeight").value);
  const goalType = document.getElementById("goalType").value; // maintenance / overweight / underweight
  const activityFactor = Number(document.getElementById("activity").value);
  const numFoods = Math.max(4, Math.min(12, Number(document.getElementById("numFoods").value || 8)));

  // Calculations
  const bmr = calcBMR(weight, height, age, sex);
  const maintenance = Math.round(bmr * activityFactor);

  // Determine daily target:
  // - maintenance: same
  // - overweight (fat loss): -500 kcal/day (~3500 kcal/week -> ~0.5 kg/week)
  // - underweight (muscle gain): +300 kcal/day (~2100 kcal/week -> ~0.25-0.3 kg/week)
  let dailyTarget;
  let weeklyChangeMessage = "";
  if (goalType === "maintenance") {
    dailyTarget = maintenance;
    weeklyChangeMessage = "Maintain current weight.";
  } else if (goalType === "overweight") {
    dailyTarget = Math.max(1200, maintenance - 500);
    weeklyChangeMessage = "Target: ~500 kcal deficit per day → ~3500 kcal/week (≈ 0.4–0.6 kg fat loss/week).";
  } else {
    dailyTarget = maintenance + 300;
    weeklyChangeMessage = "Target: ~300 kcal surplus per day → ~2100 kcal/week (≈ 0.25–0.35 kg gain/week).";
  }
  const weeklyMaintenance = maintenance * 7;
  const weeklyTarget = Math.round(dailyTarget * 7);
  const weeklyDiff = weeklyTarget - Math.round(weeklyMaintenance);

  // Pick foods randomly from chosen category
  const foodPool = (goalType === "maintenance") ? FOODS.maintenance
                 : (goalType === "overweight") ? FOODS.overweight
                 : FOODS.underweight;

  const suggestions = pickRandom(foodPool, numFoods);

  // Build result HTML
  const html = `
    <h2>Hi ${escapeHtml(name)} — Your Plan</h2>

    <div>
      <strong>Inputs:</strong> Age ${age}, Sex ${sex}, Height ${height} cm, Current ${weight} kg, Aspired ${targetWeight} kg.
    </div>

    <div style="margin-top:12px">
      <strong>Calculated:</strong><br>
      BMR: ${Math.round(bmr)} kcal/day<br>
      Maintenance (activity factor ${activityFactor}): <strong>${maintenance} kcal/day</strong><br>
      <strong>Recommended daily target:</strong> <span style="font-size:1.05em">${dailyTarget} kcal/day</span><br>
      Weekly maintenance: ${weeklyMaintenance} kcal · Weekly target: ${weeklyTarget} kcal<br>
      ${weeklyDiff === 0 ? "" : (weeklyDiff < 0 ? `Weekly expected deficit: ${Math.abs(weeklyDiff)} kcal` : `Weekly expected surplus: ${weeklyDiff} kcal`)}
      <div style="margin-top:8px;color:#374151;font-size:13px">${weeklyChangeMessage}</div>
    </div>

    <hr style="margin:14px 0;border:none;border-top:1px solid rgba(0,0,0,0.06)" />

    <div>
      <strong>Suggested Foods (${suggestions.length}) — ${capitalize(goalType)}</strong>
      <div class="food-list">
        ${suggestions.map(f => `<span class="food-pill">${escapeHtml(f)}</span>`).join("")}
      </div>
    </div>

    <div style="margin-top:12px">
      <strong>How to use these suggestions</strong>
      <p style="margin:8px 0;color:#475569">
        These are food suggestions only (no per-item calories). Eat any combination of these foods in portion sizes that help you meet your <strong>${dailyTarget} kcal/day</strong> target. Adjust portions & frequency as per your convenience.
      </p>
    </div>

    <div style="margin-top:12px;display:flex;gap:8px">
      <button id="regenerate" class="calc-btn">Regenerate Foods</button>
      <button id="savePlan" class="calc-btn" style="background:#10b981">Save Plan</button>
      <button id="copyPlan" class="calc-btn" style="background:#f59e0b">Copy Text</button>
    </div>
  `;

  resultEl.innerHTML = html;

  // Update chart
  drawChart(dailyTarget);

  // Wire regenerate / save / copy buttons
  document.getElementById("regenerate").addEventListener("click", () => {
    const newSuggestions = pickRandom(foodPool, numFoods);
    const pills = newSuggestions.map(f => `<span class="food-pill">${escapeHtml(f)}</span>`).join("");
    const listDiv = resultEl.querySelector(".food-list");
    listDiv.innerHTML = pills;
  });

  document.getElementById("savePlan").addEventListener("click", () => {
    const saved = {
      timestamp: Date.now(),
      name, age, sex, height, weight, targetWeight, goalType, activityFactor, maintenance, dailyTarget,
      suggestions
    };
    const history = JSON.parse(localStorage.getItem("plans_history") || "[]");
    history.unshift(saved);
    localStorage.setItem("plans_history", JSON.stringify(history.slice(0, 20)));
    alert("Plan saved locally (browser). You can regenerate or make another plan anytime.");
  });

  document.getElementById("copyPlan").addEventListener("click", async () => {
    const text = buildPlainTextPlan({name, age, sex, height, weight, targetWeight, maintenance, dailyTarget, weeklyTarget, weeklyDiff, suggestions});
    try {
      await navigator.clipboard.writeText(text);
      alert("Plan copied to clipboard.");
    } catch (err) {
      // fallback
      prompt("Copy this plan:", text);
    }
  });

});

// ---- small helpers ----
function capitalize(s){
  return s.charAt(0).toUpperCase() + s.slice(1);
}
function escapeHtml(s){
  return String(s).replace(/[&<>"']/g, function(m){
    return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[m];
  });
}
function buildPlainTextPlan({name, age, sex, height, weight, targetWeight, maintenance, dailyTarget, weeklyTarget, weeklyDiff, suggestions}){
  let out = `Plan for ${name}\nAge: ${age}, Sex: ${sex}\nHeight: ${height} cm\nCurrent: ${weight} kg → Target: ${targetWeight} kg\n\nMaintenance: ${maintenance} kcal/day\nDaily target: ${dailyTarget} kcal/day\nWeekly target: ${weeklyTarget} kcal\n${weeklyDiff ? (weeklyDiff<0 ? `Weekly deficit: ${Math.abs(weeklyDiff)} kcal\n` : `Weekly surplus: ${weeklyDiff} kcal\n`) : ""}\n\nSuggested foods:\n`;
  suggestions.forEach((s,i)=> out += `${i+1}. ${s}\n`);
  out += `\nNote: Eat these foods in portions that help you reach your daily calorie target.`;
  return out;
}
