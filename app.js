"use strict";

// Each row uses either a coloured token or a 24 × 24 line drawing.
const groups = [
  {
    name: "Sospechosos",
    icon: "M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21v-2a6 6 0 0 1 6-5h4a6 6 0 0 1 6 5v2Z",
    rows: [
      ["Coronel Mustard", "#d9a022"],
      ["Profesor Plum", "#864e91"],
      ["Reverendo Green", "#398363"],
      ["Sra. Celeste", "#578ec1"],
      ["Srta. Amapola", "#c64840"],
      ["Sra. Blanco", "#fffef9"]
    ]
  },
  {
    name: "Armas",
    icon: "M3 3l5 1 10 11-3 3L4 8ZM13 20l7-7m-3 4 4 4m-2 0 2-2",
    rows: [
      ["Puñal", "m3 21 2-6L15 5l4 4L9 19Zm10-17 7 7m-3-5 3-4 2 2-4 3M5 19l10-10"],
      ["Candelabro", "M12 2v3M5 5v2m14-2v2M3 9h4m10 0h4M10 7h4M5 9q0 6 7 6t7-6M12 7v12m-5 2h10l-2-2H9Z"],
      ["Pistola", "M2 6h20v4h-9l-2 3H8l-1 6H2l2-9H2Zm2 4h9m-4 3v2h3q3 0 3-5M4 4v2m14-2v2"],
      ["Cuerda", "M11 5c-10-4-12 15-2 13 9-2 7-14 1-9-4 4 6 13 10 4 4-10-13-15-16-3-2 10 14 15 18 5M3 21l5-4m8 0 4 4"],
      ["Porra", "M3 19 9 13 16 3a3.5 3.5 0 0 1 5 5L11 15l-6 6ZM7 13l4 4m-7 0 3 3"],
      ["Llave", "M11 14a5 5 0 1 1-2-2L19 2l3 3-2 2-1-1-2 2 1 1-2 2-1-1Zm-3 3a1 1 0 1 1-2 0 1 1 0 0 1 2 0Z"]
    ]
  },
  {
    name: "Lugar del crimen",
    icon: "M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0Zm-5 0a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z",
    rows: [
      ["Hall", "M3 21h18M5 21V3h14v18M8 21V6h8v15m-3-8h1"],
      ["Salón", "M5 11V8a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v3M6 14h12v-2a2 2 0 0 1 4 0v6H2v-6a2 2 0 0 1 4 0Zm-2 4v2m16-2v2"],
      ["Comedor", "M4 3v6a3 3 0 0 0 6 0V3M7 3v18m12 0V3q-5 3-4 11h4"],
      ["Cocina", "M5 10h14v7a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3Zm-2 0h18M6 7h12m-8 0V4h4v3M2 13h3m14 0h3"],
      ["Sala de baile", "M9 17V6l11-3v11M9 10l11-3M9 17c0 4-7 5-7 1s7-5 7-1Zm11-3c0 4-7 5-7 1s7-5 7-1Z"],
      ["Invernadero", "M4 21 16 9M6 19C1 5 13 7 21 3c0 11-3 19-15 16Z"],
      ["Sala de billar", "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Zm-7 2.5a3 2.5 0 1 1-6 0 3 2.5 0 0 1 6 0Zm-.5-5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Z"],
      ["Biblioteca", "M12 20q-4-3-10-2V4q6-1 10 2 4-3 10-2v14q-6-1-10 2Zm0 0V6"],
      ["Estudio", "M2 21h20M6 21l3-7L5 9l4-5m0 0 4-2 6 6-6 6-6-6Zm6 8 2 2 2-2-2-2"]
    ]
  }
];

const key = "cluedo-anotador.v1";
const marks = ["", "×", "✓", "?"];
const descriptions = ["en blanco", "cruz", "visto bueno", "duda"];
const notes = document.querySelector("#notes");
const sheet = document.querySelector("#sheet");
const warning = document.querySelector("#warning");
const dialog = document.querySelector("#reset");
const turnDialog = document.querySelector("#turns");
const form = document.querySelector("#turn-form");
const list = document.querySelector("#history");
const turnSummary = document.querySelector("#turn-summary");
const summaryList = turnSummary.querySelector("ol");
const players = document.querySelector("#players");
const cancelEdit = document.querySelector("#cancel-edit");
let turns = [];
let editing = null;
const cells = [];

function icon(shape) {
  if (shape.startsWith("#")) {
    return `<span class="token" style="--color:${shape}"></span>`;
  }
  return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${shape}"/></svg>`;
}

function mark(button, value) {
  button.dataset.mark = value;
  button.textContent = marks[value];
  button.setAttribute("aria-label", button.dataset.label + ", " + descriptions[value]);
}

function save() {
  try {
    const values = cells.map(button => button.dataset.mark).join("");
    localStorage.setItem(key, JSON.stringify({values, notes: notes.value, turns}));
    warning.hidden = true;
  } catch {
    warning.hidden = false;
  }
}

for (const group of groups) {
  const table = document.createElement("table");
  table.setAttribute("aria-label", group.name);
  table.innerHTML = `<thead><tr>
    <th scope="col"><div>${icon(group.icon)}${group.name}</div></th>
    <th scope="col">1</th><th scope="col">2</th><th scope="col">3</th><th scope="col">4</th>
  </tr></thead>`;
  const body = table.createTBody();
  for (const [label, shape] of group.rows) {
    const row = body.insertRow();
    row.innerHTML = `<th scope="row"><div>${icon(shape)}${label}</div></th>`;
    for (let column = 1; column <= 4; column++) {
      const button = document.createElement("button");
      button.dataset.label = `${label}, columna ${column}`;
      button.addEventListener("click", () => {
        mark(button, (Number(button.dataset.mark) + 1) % marks.length);
        save();
      });
      row.insertCell().append(button);
      cells.push(button);
    }
  }
  sheet.append(table);
}

form.querySelectorAll("select").forEach((select, index) => {
  select.add(new Option("Selecciona…", "", true, true));
  for (const [label] of groups[index].rows) select.add(new Option(label));
});

function setEditor(index = null) {
  editing = index;
  form.reset();
  if (index !== null) {
    for (const field of form.querySelectorAll("input, select")) {
      field.value = turns[index][field.name];
    }
  }
  document.querySelector("#turn-title").textContent = index === null ? "Anotar turno" : "Editar turno";
  form.querySelector("[type=submit]").textContent = index === null ? "Guardar turno" : "Guardar cambios";
  cancelEdit.hidden = index === null;
  turnDialog.scrollTop = 0;
}

function renderTurns() {
  list.replaceChildren();
  summaryList.replaceChildren();
  turnSummary.hidden = turns.length === 0;
  summaryList.scrollTop = 0;
  players.replaceChildren();
  document.querySelector("#empty").hidden = turns.length > 0;
  const names = new Set();
  for (let i = turns.length - 1; i >= 0; i--) {
    const {asker, suspect, weapon, place, giver} = turns[i];
    names.add(asker);
    if (giver !== "Nadie") names.add(giver);
    const item = document.createElement("li");
    const summary = document.createElement("strong");
    summary.textContent = `${asker} pidió`;
    const cards = document.createElement("p");
    cards.textContent = [suspect, weapon, place].join(" · ");
    const answer = document.createElement("p");
    answer.textContent = `${giver} dio carta`;
    const line = document.createElement("li");
    const player = document.createElement("strong");
    player.textContent = asker;
    line.append(player, ` pidió ${suspect}, ${weapon} y ${place}. ${answer.textContent}.`);
    summaryList.append(line);
    const edit = document.createElement("button");
    edit.textContent = "Editar";
    edit.addEventListener("click", () => setEditor(i));
    const remove = document.createElement("button");
    remove.textContent = "Borrar";
    remove.addEventListener("click", () => {
      if (!confirm(`¿Borrar el turno ${i + 1} de ${asker}?`)) return;
      turns.splice(i, 1);
      if (editing === i) setEditor();
      else if (editing !== null && editing > i) editing--;
      renderTurns();
      save();
    });
    item.append(summary, cards, answer, edit, remove);
    list.append(item);
  }
  for (const name of names) players.append(new Option(name));
}

document.querySelector("#open-turns").addEventListener("click", () => turnDialog.showModal());
document.querySelector("#close-turns").addEventListener("click", () => turnDialog.close());
document.querySelector("#nobody").addEventListener("click", () => {
  form.elements.giver.value = "Nadie";
});
cancelEdit.addEventListener("click", () => setEditor());
form.addEventListener("submit", event => {
  event.preventDefault();
  const turn = Object.fromEntries(new FormData(form));
  turn.asker = turn.asker.trim();
  turn.giver = turn.giver.trim();
  if (editing === null) turns.push(turn);
  else turns[editing] = turn;
  save();
  setEditor();
  renderTurns();
  list.firstElementChild.scrollIntoView({block: "nearest"});
});

function fill(state) {
  turns = Array.isArray(state?.turns) ? state.turns : [];
  setEditor();
  renderTurns();
  notes.value = typeof state?.notes === "string" ? state.notes : "";
  cells.forEach((button, i) => {
    const value = Number(state?.values?.[i]);
    mark(button, marks[value] ? value : 0);
  });
}

try {
  fill(JSON.parse(localStorage.getItem(key)));
} catch {
  fill(null);
  warning.hidden = false;
}
notes.addEventListener("input", save);
document.querySelector("#restart").addEventListener("click", () => {
  dialog.returnValue = "";
  dialog.showModal();
});
dialog.addEventListener("close", () => {
  if (dialog.returnValue !== "clear") return;
  fill(null);
  save();
  window.scrollTo(0, 0);
});
