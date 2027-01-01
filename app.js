"use strict";

// Each row uses either a coloured token or a 24 × 24 line drawing.
const groups = [
  {
    name: "Sospechosos",
    field: "suspect",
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
    field: "weapon",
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
    field: "place",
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
const grid = document.querySelector("#grid");
const setup = document.querySelector("#setup");
const seats = document.querySelector("#seats");
const hand = document.querySelector("#hand");
const labels = groups.flatMap(group => group.rows.map(([label]) => label));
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
let roster = [];
let columns = [];
let ordered = false;
let annotations = {};

function isSelfName(name) {
  return name.trim().toLocaleLowerCase("es") === "yo";
}

function selfLabel(player) {
  return player.me && !isSelfName(player.name);
}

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
    const values = labels.map((_, i) => columns.map(col => col[i].dataset.mark).join("")).join("");
    localStorage.setItem(key, JSON.stringify({values, roster, ordered, notes: notes.value, turns, annotations}));
    warning.hidden = true;
  } catch {
    warning.hidden = false;
  }
}

function makeCardLabel(label, shape) {
  const button = document.createElement("button");
  button.className = "row-label";
  button.innerHTML = `${icon(shape)}<span class="card-name">${label}</span>`;
  function display() {
    const state = annotations[label];
    button.dataset.annotation = state || "";
    const action = state === "suspect" ? "subrayado, tocar para tachar" :
      state === "excluded" ? "tachado, tocar para quitar la marca" : "tocar para subrayar";
    button.setAttribute("aria-label", label + ", " + action);
  }
  button.addEventListener("click", () => {
    if (annotations[label] === "excluded") delete annotations[label];
    else annotations[label] = annotations[label] === "suspect" ? "excluded" : "suspect";
    display();
    save();
  });
  display();
  return button;
}

function renderGrid(values = "") {
  const width = roster.length || 4;
  columns = Array.from({length: width}, () => []);
  grid.replaceChildren();
  grid.dataset.width = width;
  const help = document.querySelector("#player-help");
  help.hidden = !roster.length;
  help.textContent = ordered ? "Toca una letra para descartar o deshacer. Toca un jugador para marcar sus cartas." : "Confirma el orden en «Jugadores, orden y cartas» para activar los descartes automáticos.";
  document.querySelector("#key").hidden = !ordered;
  for (const group of groups) {
    const table = document.createElement("table");
    table.setAttribute("aria-label", group.name);
    const head = table.createTHead().insertRow();
    head.innerHTML = `<th scope="col"><div class="row-label">${icon(group.icon)}${group.name}</div></th>`;
    columns.forEach((_, c) => {
      const th = document.createElement("th");
      th.scope = "col";
      const player = roster[c];
      if (player) {
        const button = document.createElement("button");
        button.innerHTML = "<span></span><small></small>";
        button.querySelector("span").textContent = player.me ? "Yo" : player.name;
        button.addEventListener("click", () => openHand(c));
        th.classList.toggle("mine", player.me);
        th.append(button);
      } else {
        th.textContent = c + 1;
      }
      head.append(th);
    });
    const body = table.createTBody();
    for (const [label, shape] of group.rows) {
      const row = body.insertRow();
      const heading = document.createElement("th");
      heading.scope = "row";
      heading.append(makeCardLabel(label, shape));
      row.append(heading);
      columns.forEach((col, c) => {
        const i = col.length;
        const button = document.createElement("button");
        button.dataset.label = label + ", " + (roster[c]?.name || `columna ${c + 1}`);
        const value = Number(values[i * width + c]);
        mark(button, marks[value] ? value : 0);
        button.addEventListener("click", () => {
          if (button.dataset.seen) {
            setEditor(Number(button.dataset.seen));
            turnDialog.showModal();
            return;
          }
          if (button.dataset.auto === "2") {
            if (confirm(`Se deduce que ${roster[c].name} tiene «${label}». ¿También has visto esta carta y quieres confirmarla?`)) changeMark(c, i, 2);
            return;
          }
          let next = (Number(button.dataset.mark) + 1) % marks.length;
          if (button.dataset.linked && next === 2) next = 0;
          if (button.querySelector(".link-tag")) next = 1;
          // A tap cycles through annotations. Only an explicit hand edit transfers a card.
          if (next === 2 && roster.length && ownerOf(i) !== -1) next = 3;
          changeMark(c, i, next);
        });
        row.insertCell().append(button);
        col.push(button);
      });
    }
    grid.append(table);
  }
}

function updateCounts() {
  roster.forEach((player, c) => {
    const known = columns[c].filter(cell => cell.dataset.mark === "2" || cell.dataset.auto === "2").length;
    const excess = player.total !== null && known > player.total;
    const count = `${known}/${player.total ?? "?"}`;
    grid.querySelectorAll(`thead th:nth-child(${c + 2}) button`).forEach(button => {
      button.querySelector("small").textContent = count;
      button.title = `${player.name} · ${count} cartas`;
      button.setAttribute("aria-label", button.title + (selfLabel(player) ? ", yo" : ""));
      button.classList.toggle("excess", excess);
    });
    if (hand.open && Number(hand.dataset.column) === c) {
      const status = document.querySelector("#hand-count");
      status.textContent = count + " cartas conocidas" + (excess ? " · Revisa el total" : "");
      status.classList.toggle("excess", excess);
    }
  });
}

function ownerOf(i) {
  return columns.findIndex(col => col[i].dataset.mark === "2" || col[i].dataset.seen);
}

function changeMark(c, i, value) {
  if (roster.length && value === 2) {
    const owner = ownerOf(i);
    if (owner !== -1 && owner !== c) {
      if (columns[owner][i].dataset.seen) {
        alert(`${roster[owner].name} te mostró «${labels[i]}». Para corregirlo, toca el ✓ de esa carta en la tabla.`);
        return false;
      }
      if (!confirm(`${roster[owner].name} ya tiene «${labels[i]}». ¿Pasar la carta a ${roster[c].name}?`)) return false;
      mark(columns[owner][i], 0);
    }
  }
  mark(columns[c][i], value);
  refreshDeductions();
  save();
  return true;
}

function openHand(c) {
  const player = roster[c];
  hand.dataset.column = c;
  document.querySelector("#hand-title").textContent = [player.name, selfLabel(player) ? "Yo" : "", player.character].filter(Boolean).join(" · ");
  const cards = document.querySelector("#cards");
  cards.replaceChildren();
  let index = 0;
  for (const group of groups) {
    const heading = document.createElement("h3");
    heading.textContent = group.name;
    cards.append(heading);
    for (const [label, shape] of group.rows) {
      const i = index++;
      const row = document.createElement("label");
      row.innerHTML = `<input type="checkbox">${icon(shape)}${label}`;
      const box = row.querySelector("input");
      box.checked = columns[c][i].dataset.mark === "2";
      box.addEventListener("change", () => {
        if (!changeMark(c, i, box.checked ? 2 : 0)) box.checked = false;
      });
      cards.append(row);
    }
  }
  hand.showModal();
  hand.scrollTop = 0;
  refreshDeductions();
}

document.querySelector("#done").addEventListener("click", () => hand.close());
document.querySelectorAll(".dismiss").forEach(button => {
  button.addEventListener("click", () => button.closest("dialog").close());
});

const addPlayer = document.querySelector("#add-player");
function updateSeats() {
  const rows = [...seats.children];
  addPlayer.disabled = rows.length >= 6;
  rows.forEach((row, i) => {
    const number = i + 1;
    row.querySelector("[type=text]").placeholder = `Jugador ${number}`;
    row.querySelector("button").disabled = rows.length <= 2;
    const order = row.querySelector(".order");
    order.replaceChildren(...rows.map((_, j) => new Option(j + 1, j)));
    order.value = i;
    const fields = ["Soy el jugador", "Nombre del jugador", "Personaje del jugador", "Total de cartas del jugador", "Posición del jugador", "Quitar al jugador"];
    row.querySelectorAll("input, select, button").forEach((field, j) => {
      field.setAttribute("aria-label", fields[j] + " " + number);
    });
  });
}

function addSeat(original) {
  const row = document.querySelector("#seat").content.firstElementChild.cloneNode(true);
  const player = roster[original];
  // Keep the original column index even when a middle seat is removed.
  if (original !== undefined) row.dataset.original = original;
  const me = row.querySelector("[type=radio]");
  const name = row.querySelector("[type=text]");
  me.checked = player?.me ?? false;
  name.value = player?.name ?? "";
  name.addEventListener("change", () => {
    if (isSelfName(name.value)) me.checked = true;
  });
  row.querySelector("[type=number]").value = player?.total ?? "";
  const select = row.querySelector("select");
  for (const [label] of groups[0].rows) select.add(new Option(label));
  select.value = player?.character ?? "";
  row.querySelector(".order").addEventListener("change", event => {
    const index = Number(event.target.value);
    const others = [...seats.children].filter(other => other !== row);
    seats.insertBefore(row, others[index] ?? null);
    updateSeats();
    event.target.focus();
  });
  row.querySelector("button").addEventListener("click", () => {
    row.remove();
    updateSeats();
  });
  seats.append(row);
  updateSeats();
}

document.querySelector("#manage").addEventListener("click", () => {
  seats.replaceChildren();
  columns.forEach((_, c) => addSeat(c));
  setup.showModal();
  setup.scrollTop = 0;
});
addPlayer.addEventListener("click", () => addSeat());

document.querySelector("#roster-form").addEventListener("submit", event => {
  event.preventDefault();
  const rows = [...seats.children];
  const next = rows.map(row => {
    const name = row.querySelector("[type=text]");
    const total = row.querySelector("[type=number]");
    return {
      name: isSelfName(name.value) ? "Yo" : name.value.trim() || name.placeholder,
      me: row.querySelector("[type=radio]").checked,
      character: row.querySelector("select").value,
      total: total.value === "" ? null : total.valueAsNumber
    };
  });
  const names = next.map(player => player.name.toLocaleLowerCase("es"));
  if (new Set(names).size !== names.length || names.includes("nadie") || next.some((player, i) => names[i] === "yo" && !player.me)) {
    alert("Usa nombres distintos. «Nadie» se reserva para los turnos sin respuesta y «Yo» para tu jugador.");
    return;
  }
  const kept = rows.map(row => columns[row.dataset.original]);
  const removed = columns.filter(col => !kept.includes(col) && col.some(cell => cell.dataset.mark !== "0"));
  if (removed.length && !confirm("Se borrarán las marcas de las columnas que has quitado. ¿Continuar?")) return;
  const values = labels.map((_, i) => kept.map(col => col?.[i].dataset.mark ?? "0"));
  const conflicts = values.filter(row => row.filter(value => value === "2").length > 1);
  if (conflicts.length) {
    if (!confirm("Hay cartas con varios ✓ en la misma fila. ¿Convertir esos ✓ en dudas (?) para que puedas asignarlas a un solo jugador?")) return;
    for (const row of conflicts) {
      row.forEach((value, i) => { if (value === "2") row[i] = "3"; });
    }
  }
  // Follow the original seat when renaming a player or changing their position.
  const renames = new Map();
  rows.forEach((row, i) => {
    const previous = roster[row.dataset.original];
    if (previous) renames.set(previous.name.toLocaleLowerCase("es"), next[i].name);
  });
  for (const turn of turns) {
    for (const field of ["asker", "giver"]) {
      turn[field] = renames.get(turn[field].toLocaleLowerCase("es")) ?? turn[field];
    }
  }
  roster = next;
  ordered = true;
  renderGrid(values.flat().join(""));
  setEditor();
  renderTurns();
  save();
  setup.close();
});

for (const {field, rows} of groups) {
  const select = form.elements[field];
  select.add(new Option("Selecciona…", "", true, true));
  for (const [label] of rows) select.add(new Option(label));
}

const cardFields = [...form.querySelectorAll("select")].filter(select =>
  groups.some(group => group.field === select.name)
);
function turnCards(turn) {
  return cardFields.map(select => turn ? turn[select.name] : select.value);
}

const playerFields = [form.elements.asker, form.elements.giver];
function configureTurnFields() {
  const choices = new Map(roster.map(p => [p.name.toLocaleLowerCase("es"), p]));
  if (!roster.length) choices.set("yo", {name: "Yo"});
  if (!ordered) {
    for (const {asker, giver} of turns) {
      for (const name of [asker, giver]) {
        const key = name.trim().toLocaleLowerCase("es");
        if (key && key !== "nadie" && !choices.has(key) && !(key === "yo" && roster.length)) {
          choices.set(key, {name: name.trim()});
        }
      }
    }
  }
  for (const select of playerFields) {
    select.replaceChildren(new Option("Selecciona…", "", true, true));
    for (const player of choices.values()) {
      select.add(new Option(player.name + (selfLabel(player) ? " (yo)" : ""), player.name));
    }
    if (select.name === "giver") select.add(new Option("Nadie"));
    if (!roster.length) {
      const other = new Option("Añadir nombre…");
      other.dataset.other = "true";
      select.add(other);
    }
  }
  const order = document.querySelector("#turn-order");
  order.hidden = !ordered;
  order.textContent = roster.map(p => p.name).join(" → ") + " ↻";
}

function playerValue(select) {
  const input = document.querySelector("#new-" + select.name);
  return input.disabled ? select.value : input.value.trim();
}

function describePasses(clue) {
  const names = clue.passed.map(c => roster[c].name);
  if (!names.length) return "Respondió el siguiente jugador.";
  return (names.length === 1 ? "Pasó " : "Pasaron ") + names.join(" → ") + ".";
}

const shownCard = document.querySelector("#shown-card");
function askShownCard(asker, giver) {
  const me = roster.find(player => player.me)?.name.toLocaleLowerCase("es") ?? "yo";
  const cards = turnCards();
  const show = asker === me && giver && giver !== "nadie" && giver !== asker && cards.every(Boolean);
  shownCard.disabled = shownCard.hidden = !show;
  const context = JSON.stringify([asker, giver, ...cards]);
  if (shownCard.dataset.context === context) return;
  shownCard.dataset.context = context;
  shownCard.querySelectorAll("input").forEach((radio, i) => {
    radio.checked = false;
    radio.value = cards[i];
    radio.nextElementSibling.textContent = cards[i];
  });
}

const replyAlert = document.querySelector("#reply-alert");
function checkMyReply(asker, giver, response) {
  replyAlert.hidden = true;
  const me = roster.findIndex(player => player.me);
  if (me < 0 || !asker || asker === roster[me].name.toLocaleLowerCase("es") || isSelfName(asker)) return;
  if (giver && giver !== "nadie" && (!ordered || !response.passed.includes(me))) return;
  const requested = turnCards().filter(Boolean);
  if (!requested.length) return;
  const mine = requested.filter(card => columns[me][labels.indexOf(card)].dataset.mark === "2");
  let title;
  let detail;
  if (mine.length) {
    const first = ordered && response.passed[0] === me;
    if (giver) title = "Revisa la respuesta. Te toca mostrar una carta.";
    else if (first) title = "Te toca mostrar una carta.";
    else title = "Si te llega el turno, muestra una carta.";
    detail = mine.length === 1 ? `Tienes «${mine[0]}».` : "Elige solo una · " + mine.join(" · ");
  } else {
    // An inferred card warrants a reminder to check the hand, not a definite claim.
    const possible = requested.filter(card => columns[me][labels.indexOf(card)].dataset.auto === "2");
    if (!possible.length || editing !== null) return;
    title = "Comprueba tu mano antes de pasar.";
    detail = "Según las deducciones podrías tener " + possible.join(" o ") + ".";
  }
  replyAlert.querySelector("strong").textContent = title;
  replyAlert.querySelector("span").textContent = detail;
  replyAlert.hidden = false;
}

function previewOrder() {
  const preview = document.querySelector("#pass-preview");
  preview.hidden = true;
  for (const select of playerFields) {
    const input = document.querySelector("#new-" + select.name);
    input.disabled = input.hidden = !select.selectedOptions[0]?.dataset.other;
    input.setCustomValidity("");
    select.setCustomValidity("");
  }
  const asker = playerValue(form.elements.asker).toLocaleLowerCase("es");
  const giver = form.elements.giver;
  for (const option of giver.options) {
    option.disabled = !!asker && !option.dataset.other && option.value.toLocaleLowerCase("es") === asker;
  }
  if (giver.selectedOptions[0]?.disabled) giver.value = "";
  const responder = playerValue(giver).toLocaleLowerCase("es");
  askShownCard(asker, responder);
  const [clue] = responseOrder(roster, [{asker, giver: responder || "Nadie"}], labels);
  checkMyReply(asker, responder, clue);
  if (!ordered || !asker || !giver.value) return;
  preview.textContent = describePasses(clue);
  preview.hidden = false;
}
form.addEventListener("input", previewOrder);
form.addEventListener("change", previewOrder);

function nextAsker() {
  if (!ordered) return "";
  if (!turns.length) return roster[0].name;
  const last = turns.at(-1).asker.trim().toLocaleLowerCase("es");
  const index = roster.findIndex(player => last === "yo" ? player.me : player.name.toLocaleLowerCase("es") === last);
  return index < 0 ? "" : roster[(index + 1) % roster.length].name;
}

function setEditor(index = null) {
  editing = index;
  form.reset();
  configureTurnFields();
  if (index === null) {
    form.elements.asker.value = nextAsker();
  } else {
    for (const field of form.querySelectorAll("select")) {
      let value = turns[index][field.name];
      if (playerFields.includes(field)) {
        const key = value.trim().toLocaleLowerCase("es");
        const match = [...field.options].find(option => option.value.toLocaleLowerCase("es") === key);
        value = match?.value ?? (key === "yo" ? roster.find(p => p.me)?.name : "") ?? "";
      }
      field.value = value;
    }
  }
  document.querySelector("#turn-title").textContent = index === null ? "Anotar turno" : "Editar turno";
  form.querySelector("[type=submit]").textContent = index === null ? "Guardar turno" : "Guardar cambios";
  cancelEdit.hidden = index === null;
  previewOrder();
  if (index !== null && turns[index].shown && !shownCard.disabled) {
    form.elements.shown.value = turns[index].shown;
  }
  turnDialog.scrollTop = 0;
}

function renderTurns() {
  list.replaceChildren();
  summaryList.replaceChildren();
  turnSummary.hidden = turns.length === 0;
  summaryList.scrollTop = 0;
  players.replaceChildren();
  document.querySelector("#empty").hidden = turns.length > 0;
  const names = new Set(roster.map(player => player.name));
  for (let i = turns.length - 1; i >= 0; i--) {
    const {asker, giver, shown} = turns[i];
    const requested = turnCards(turns[i]);
    names.add(asker);
    if (giver !== "Nadie") names.add(giver);
    const item = document.createElement("li");
    const summary = document.createElement("strong");
    summary.textContent = `${asker} pidió`;
    const cards = document.createElement("p");
    cards.textContent = requested.join(" · ");
    const answer = document.createElement("p");
    answer.textContent = shown ? `${giver} te mostró «${shown}»` : `${giver} dio carta`;
    const line = document.createElement("li");
    const player = document.createElement("strong");
    player.textContent = asker;
    line.append(player, ` pidió ${requested[0]}, ${requested[1]} y ${requested[2]}. ${answer.textContent}.`);
    summaryList.append(line);
    const edit = document.createElement("button");
    edit.textContent = "Editar";
    edit.addEventListener("click", () => setEditor(i));
    const remove = document.createElement("button");
    remove.textContent = "Borrar";
    remove.addEventListener("click", () => {
      if (!confirm(`¿Borrar el turno ${i + 1} de ${asker}?`)) return;
      const refreshDefault = ordered && editing === null && i === turns.length - 1 &&
        form.elements.asker.value === nextAsker() && !form.elements.giver.value &&
        cardFields.every(select => !select.value);
      turns.splice(i, 1);
      if (editing === i || refreshDefault) setEditor();
      else if (editing !== null && editing > i) editing--;
      renderTurns();
      save();
    });
    item.append(summary, cards, answer, edit, remove);
    list.append(item);
  }
  for (const name of names) players.append(new Option(name));
  refreshDeductions();
}

function clueTag(letter) {
  const tag = document.createElement("b");
  tag.className = "link-tag";
  tag.dataset.tone = letter.charCodeAt(letter.length - 1) % 4;
  tag.textContent = letter;
  return tag;
}

// Only data-mark is saved. Every automatic mark is rebuilt from the raw evidence.
function refreshDeductions() {
  const manual = columns.map(col => col.map(cell => Number(cell.dataset.mark)));
  const {matrix, clues, error} = ordered || (roster.length && turns.some(turn => turn.shown))
    ? deducir(roster, turns, labels, manual, ordered)
    : {matrix: manual, clues: [], error: ""};
  const issues = clues.filter(clue => clue.issue).map(clue => clue.letter);
  const message = error ? error + " Deducciones en pausa." :
    issues.length ? `Revisa los turnos sin aplicar (${issues.join(", ")}) en + Turno.` : "";
  for (const selector of ["#logic-status", "#turn-error"]) {
    const status = document.querySelector(selector);
    status.hidden = !message;
    status.textContent = message;
  }
  const links = columns.map(col => col.map(() => []));
  for (const col of columns) for (const cell of col) {
    delete cell.dataset.linked;
    delete cell.dataset.seen;
  }
  clues.forEach((clue, index) => {
    if (!error && !clue.issue && clue.shown !== null) {
      columns[clue.giver][clue.shown].dataset.seen = index;
    }
    if (!ordered) return;
    const row = list.children[turns.length - 1 - index];
    const note = summaryList.children[turns.length - 1 - index];
    for (const item of [row, note]) {
      item.querySelector(".link-tag")?.remove();
      item.prepend(clueTag(clue.letter));
    }
    let detail = row.querySelector(".pass-detail");
    if (!detail) {
      detail = document.createElement("p");
      detail.className = "pass-detail";
      row.querySelector("button").before(detail);
    }
    detail.textContent = clue.issue || describePasses(clue);
    if (clue.issue || clue.giver === -1 || clue.shown !== null) return;
    for (const i of clue.cards) columns[clue.giver][i].dataset.linked = "true";
    if (error) return;
    for (const i of clue.remaining) links[clue.giver][i].push(clue.letter);
    if (clue.remaining.length) {
      const possible = turnCards(turns[index]).filter(card => clue.remaining.includes(labels.indexOf(card)));
      detail.textContent += " Posibles cartas de " + roster[clue.giver].name + " · " + possible.join(", ");
    }
  });
  columns.forEach((col, c) => col.forEach((cell, i) => {
    const value = manual[c][i];
    const auto = !error && matrix[c][i] !== value ? matrix[c][i] : 0;
    const letters = links[c][i];
    delete cell.dataset.auto;
    cell.removeAttribute("title");
    mark(cell, value);
    if (auto) {
      cell.dataset.auto = auto;
      cell.textContent = marks[auto];
      cell.title = cell.dataset.label + (auto === 2 ? ", deducida" : ", descartada automáticamente");
    } else if (letters.length) {
      const badge = clueTag(letters[0]);
      if (letters.length > 1) badge.textContent = letters.join("·").length <= 3 ? letters.join("·") : letters[0] + "+";
      cell.append(badge);
      cell.title = cell.dataset.label + ", posible en " + letters.join(", ");
    }
    if (cell.dataset.seen) cell.title = cell.dataset.label + ", carta vista. Toca para editar el turno.";
    if (cell.title) cell.setAttribute("aria-label", cell.title);
    if (hand.open && Number(hand.dataset.column) === c) {
      const box = hand.querySelectorAll("input")[i];
      box.checked = value === 2 || auto === 2;
      box.disabled = auto === 2 || !!cell.dataset.seen;
      box.closest("label").dataset.hint = cell.dataset.seen ? "Vista" : auto === 2 ? "Deducida" : auto === 1 ? "Descartada" : letters.join(" · ");
    }
  }));
  updateCounts();
}

document.querySelector("#open-turns").addEventListener("click", () => {
  previewOrder();
  turnDialog.showModal();
});
document.querySelector("#close-turns").addEventListener("click", () => turnDialog.close());
cancelEdit.addEventListener("click", () => setEditor());
form.addEventListener("submit", event => {
  event.preventDefault();
  const turn = Object.fromEntries(new FormData(form));
  for (const select of playerFields) {
    const name = playerValue(select);
    const key = name.toLocaleLowerCase("es");
    const input = document.querySelector("#new-" + select.name);
    if (!input.disabled && key === "nadie") {
      input.setCustomValidity("Elige «Nadie» en la lista si no hubo respuesta.");
      input.reportValidity();
      return;
    }
    const existing = [...select.options].find(option => !option.dataset.other && option.value.toLocaleLowerCase("es") === key);
    turn[select.name] = existing?.value ?? name;
  }
  if (turn.asker.toLocaleLowerCase("es") === turn.giver.toLocaleLowerCase("es")) {
    const giver = document.querySelector("#new-giver");
    giver.setCustomValidity("Elige una persona distinta de quien preguntó.");
    giver.reportValidity();
    return;
  }
  if (editing === null) turns.push(turn);
  else turns[editing] = turn;
  save();
  setEditor();
  renderTurns();
  list.firstElementChild.scrollIntoView({block: "nearest"});
});

function fill(state) {
  roster = Array.isArray(state?.roster) ? state.roster : [];
  // Early versions preselected seat one even if another player was explicitly named Yo.
  const namedSelf = roster.find(player => isSelfName(player.name));
  if (namedSelf) {
    for (const player of roster) player.me = player === namedSelf;
    namedSelf.name = "Yo";
  }
  ordered = roster.length > 0 && state?.ordered === true;
  annotations = {...state?.annotations};
  renderGrid(state?.values);
  turns = Array.isArray(state?.turns) ? state.turns : [];
  setEditor();
  renderTurns();
  notes.value = typeof state?.notes === "string" ? state.notes : "";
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
