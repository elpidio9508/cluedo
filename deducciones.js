"use strict";

function responseOrder(roster, turns, labels) {
  const normalize = name => String(name ?? "").trim().toLocaleLowerCase("es");
  function playerIndex(name) {
    const key = normalize(name);
    if (key === "yo") return roster.findIndex(player => player.me);
    return roster.findIndex(player => normalize(player.name) === key);
  }

  return turns.map((turn, index) => {
    let letter = "";
    for (let n = index + 1; n > 0; n = Math.floor((n - 1) / 26)) {
      letter = String.fromCharCode(65 + (n - 1) % 26) + letter;
    }
    const asker = playerIndex(turn.asker);
    const nobody = normalize(turn.giver) === "nadie";
    const giver = nobody ? -1 : playerIndex(turn.giver);
    const cards = [turn.suspect, turn.weapon, turn.place].map(card => labels.indexOf(card));
    const shown = turn.shown ? labels.indexOf(turn.shown) : null;
    const clue = {letter, passed: [], giver, cards, shown, remaining: [], issue: ""};
    if (asker < 0 || (!nobody && giver < 0)) {
      clue.issue = "Revisa los nombres de los jugadores.";
    } else if (asker === giver) {
      clue.issue = "Quien pregunta no puede responder a su propio turno.";
    } else if (shown !== null && (nobody || shown < 0 || !cards.includes(shown))) {
      clue.issue = "Revisa la carta mostrada y quién respondió.";
    } else {
      // Stop before the responder, or before the asker if everyone passed.
      for (let step = 1; step < roster.length; step++) {
        const c = (asker + step) % roster.length;
        if (c === giver) break;
        clue.passed.push(c);
      }
    }
    return clue;
  });
}

// 0 = unknown, 1 = ruled out, 2 = owned. A handwritten ? is not evidence.
function deducir(roster, turns, labels, marks, ordered = true) {
  const clues = responseOrder(roster, turns, labels);
  for (const clue of clues) {
    if (clue.cards.includes(-1) || new Set(clue.cards).size !== 3) {
      clue.issue = "Revisa las tres cartas del turno.";
      clue.passed = [];
    }
  }
  const matrix = roster.map((_, c) => labels.map((_, i) => {
    const mark = marks[c][i];
    return mark === 1 || mark === 2 ? mark : 0;
  }));
  let error = "";
  let changed;
  function set(c, i, value, reason) {
    if (matrix[c][i] === value || error) return;
    if (matrix[c][i] !== 0) {
      error = `Revisa «${labels[i]}» de ${roster[c].name}. ${reason}`;
      return;
    }
    matrix[c][i] = value;
    changed = true;
  }

  for (const clue of clues) {
    if (clue.issue) continue;
    if (clue.shown !== null) {
      set(clue.giver, clue.shown, 2, `Mostró esa carta en el turno ${clue.letter}.`);
    }
    if (!ordered) continue;
    for (const c of clue.passed) {
      for (const i of clue.cards) set(c, i, 1, `Pasó en el turno ${clue.letter}.`);
    }
  }
  if (!ordered) return {matrix, clues, error};

  // Every pass through the loop either fills an unknown cell or finishes.
  do {
    changed = false;
    for (const hand of matrix) {
      hand.forEach((value, i) => {
        if (value !== 2) return;
        matrix.forEach((other, c) => {
          if (other !== hand) set(c, i, 1, "La carta ya tiene otro dueño.");
        });
      });
    }
    for (const [c, player] of roster.entries()) {
      if (error || player.total == null) continue;
      const hand = matrix[c];
      const slots = player.total - hand.filter(v => v === 2).length;
      const unknown = hand.filter(v => v === 0).length;
      if (slots < 0 || slots > unknown) {
        error = `Las marcas de ${player.name} no cuadran con su total de ${player.total} cartas.`;
      } else if (slots === 0 || slots === unknown) {
        hand.forEach((v, i) => {
          if (v === 0) set(c, i, slots === 0 ? 1 : 2);
        });
      }
    }
    for (const clue of clues) {
      const {giver, cards, letter} = clue;
      if (error || clue.issue || giver < 0) continue;
      const hand = matrix[giver];
      // The response guarantees at least one of the three, not exactly one.
      if (cards.some(i => hand[i] === 2)) {
        clue.remaining = [];
        continue;
      }
      clue.remaining = cards.filter(i => hand[i] === 0);
      if (!clue.remaining.length) {
        error = `En el turno ${letter}, ${roster[giver].name} dio carta pero tiene las tres descartadas.`;
      } else if (clue.remaining.length === 1) {
        set(giver, clue.remaining[0], 2);
      } else if (roster[giver].total === hand.filter(v => v === 2).length + 1) {
        // The last slot must satisfy every still-unresolved response.
        hand.forEach((v, i) => {
          if (v === 0 && !cards.includes(i)) set(giver, i, 1);
        });
      }
    }
  } while (changed && !error);
  return {matrix, clues, error};
}

if (typeof module !== "undefined") module.exports = deducir;
