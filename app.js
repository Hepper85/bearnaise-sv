"use strict";

const modes = {
  butter: {
    title: "Smør i gram",
    unit: "g",
    presets: [100, 200, 250, 400, 600],
    step: 25,
    stepLabel: "25 gram"
  },
  yolks: {
    title: "Hele æggeblommer",
    unit: "stk.",
    presets: [1, 2, 3, 4, 6],
    step: 1,
    stepLabel: "1 æggeblomme"
  }
};

const names = ["Smør", "Æggeblommer", "Essens", "Estragon", "Hvid peber"];
const number = new Intl.NumberFormat("da-DK", { maximumFractionDigits: 2 });
const teaspoons = n => n < 0.005 ? "< 0,01 tsk." : `${number.format(n)} tsk.`;

function calculate(mode, amount) {
  // Arket bruger 80 g smør pr. hel blomme og 25 g blommer pr. 100 g smør.
  const whole = mode === "yolks";
  const butter = whole ? amount * 80 : amount;
  const portions = butter / 80;
  return {
    servings: Math.max(1, Math.floor(portions)),
    quantities: [
      `${number.format(butter)} g`,
      whole ? `${number.format(amount)} stk.` : `${number.format(butter / 4)} g`,
      teaspoons(portions),
      teaspoons(portions),
      teaspoons(portions / 8)
    ]
  };
}

const input = document.querySelector("#amount");
const minus = document.querySelector("#minus");
const plus = document.querySelector("#plus");
const presets = document.querySelector(".presets");
const modeButtons = document.querySelectorAll("[data-mode]");
const maximum = 9999;
let mode = "butter";
const amounts = { butter: 250, yolks: 3 };

const rows = names.map((name, i) => {
  const li = document.createElement("li");
  li.innerHTML = `<label>
    <span class="food" aria-hidden="true" style="background-position-y:${i * 25}%"></span>
    <span class="name">${name}</span>
    <span class="leader"></span>
    <strong></strong>
    <input type="checkbox">
  </label>`;
  document.querySelector("#list").append(li);
  return li;
});

function render() {
  const value = input.value.trim();
  const amount = Number(value);
  const valid = /^\d{1,4}$/.test(value) && amount >= 1;
  const recipe = valid ? calculate(mode, amount) : null;
  const servings = document.querySelector("#servings");
  input.style.width = `${Math.max(1, Math.min(4, value.length)) + 0.15}ch`;
  input.setAttribute("aria-invalid", String(!valid));
  document.querySelector("#error").textContent = valid || !value ? "" : "Indtast et helt tal fra 1 til 9.999.";
  minus.disabled = valid && amount <= 1;
  plus.disabled = valid && amount >= maximum;
  for (const button of presets.children) {
    button.setAttribute("aria-pressed", String(valid && amount === Number(button.value)));
  }
  servings.textContent = valid
    ? `${number.format(recipe.servings)} ${recipe.servings === 1 ? "person" : "personer"}`
    : "—";
  rows.forEach((row, i) => {
    row.querySelector("strong").textContent = valid ? recipe.quantities[i] : "—";
    if (valid && amount !== amounts[mode]) row.querySelector("input").checked = false;
  });
  if (valid) amounts[mode] = amount;
  document.querySelector("#summary").textContent = valid
    ? `${servings.textContent}. ${names.map((name, i) => `${name}: ${recipe.quantities[i]}`).join(". ")}`
    : "";
}

function setAmount(amount) {
  input.value = Math.max(1, Math.min(maximum, amount));
  render();
}

function selectMode(next) {
  mode = next;
  const config = modes[mode];
  for (const button of modeButtons) {
    button.setAttribute("aria-pressed", String(button.dataset.mode === mode));
  }
  input.setAttribute("aria-label", config.title);
  document.querySelector("#unit").textContent = config.unit;
  minus.setAttribute("aria-label", `Træk ${config.stepLabel} fra`);
  plus.setAttribute("aria-label", `Tilføj ${config.stepLabel}`);
  presets.replaceChildren();
  for (const value of config.presets) {
    const button = document.createElement("button");
    button.type = "button";
    button.value = value;
    button.textContent = `${value} ${config.unit}`;
    button.addEventListener("click", () => setAmount(value));
    presets.append(button);
  }
  for (const row of rows) row.querySelector("input").checked = false;
  setAmount(amounts[mode]);
}

function step(direction) {
  setAmount(amounts[mode] + direction * modes[mode].step);
}

for (const button of modeButtons) {
  button.addEventListener("click", () => {
    if (button.dataset.mode !== mode) selectMode(button.dataset.mode);
  });
}
minus.addEventListener("click", () => step(-1));
plus.addEventListener("click", () => step(1));
input.addEventListener("focus", () => input.select());
input.addEventListener("input", render);
input.addEventListener("blur", () => setAmount(amounts[mode]));
input.addEventListener("keydown", event => {
  if (event.key === "Enter") input.blur();
  if (event.key === "ArrowUp" || event.key === "ArrowDown") {
    event.preventDefault();
    step(event.key === "ArrowUp" ? 1 : -1);
  }
});
document.querySelector("#reset").addEventListener("click", () => {
  amounts.butter = 250;
  amounts.yolks = 3;
  selectMode("butter");
});
document.querySelector("#print").addEventListener("click", () => window.print());

// Samme beregning for alle ti kolonner i den samlede tabel.
for (const [key, config] of Object.entries(modes)) {
  const recipes = config.presets.map(amount => calculate(key, amount));
  const table = document.createElement("table");
  table.createCaption().textContent = config.title;
  const head = table.createTHead().insertRow();
  head.innerHTML = `<th scope="col">Ingrediens</th>`;
  for (const amount of config.presets) {
    const th = document.createElement("th");
    th.scope = "col";
    th.textContent = `${amount} ${config.unit}`;
    head.append(th);
  }
  const body = table.createTBody();
  [...names, "Personer"].forEach((name, i) => {
    const row = body.insertRow();
    row.innerHTML = `<th scope="row">${name}</th>`;
    for (const recipe of recipes) row.insertCell().textContent = recipe.quantities[i] ?? recipe.servings;
  });
  const scroller = document.createElement("div");
  scroller.append(table);
  document.querySelector("#tables").append(scroller);
}

selectMode(mode);
