const portraits = [
  "assets/cards/luna.svg",
  "assets/cards/sora.svg",
  "assets/cards/mei.svg",
  "assets/cards/yuki.svg",
  "assets/cards/rin.svg",
  "assets/cards/akari.svg"
];

const players = [
  { id: "you", name: "You", isNpc: false, score: 0 },
  { id: "npc1", name: "NPC Aiko", isNpc: true, score: 0 },
  { id: "npc2", name: "NPC Hina", isNpc: true, score: 0 },
  { id: "npc3", name: "NPC Reina", isNpc: true, score: 0 }
];

const state = {
  deck: [],
  round: 0,
  over: false
};

const els = {
  playersGrid: document.getElementById("playersGrid"),
  statusText: document.getElementById("statusText"),
  playRoundBtn: document.getElementById("playRoundBtn"),
  newGameBtn: document.getElementById("newGameBtn"),
  template: document.getElementById("playerTemplate")
};

function makeDeck() {
  const d = [];
  for (let number = 1; number <= 13; number += 1) {
    for (const portrait of portraits) {
      d.push({ number, portrait });
    }
  }
  return d.sort(() => Math.random() - 0.5);
}

function renderPlayers(cards = {}) {
  els.playersGrid.innerHTML = "";

  players.forEach((player) => {
    const node = els.template.content.firstElementChild.cloneNode(true);
    node.dataset.playerId = player.id;
    node.querySelector(".player-name").textContent = player.name;
    node.querySelector(".player-score").textContent = String(player.score);

    const drawnArt = node.querySelector(".drawn-art");
    const cardNumber = node.querySelector(".card-number");
    const card = cards[player.id];

    if (card) {
      drawnArt.src = card.portrait;
      cardNumber.textContent = `Card ${card.number}`;
    } else {
      drawnArt.src = portraits[0];
      cardNumber.textContent = "--";
      drawnArt.style.opacity = "0.35";
    }

    els.playersGrid.appendChild(node);
  });
}

function resetRoundHighlights() {
  document.querySelectorAll(".player-card").forEach((card) => {
    card.classList.remove("winner");
  });
}

function setWinners(winnerIds) {
  winnerIds.forEach((id) => {
    const card = document.querySelector(`[data-player-id='${id}']`);
    card?.classList.add("winner");
  });
}

function newGame() {
  state.deck = makeDeck();
  state.round = 0;
  state.over = false;

  players.forEach((p) => {
    p.score = 0;
  });

  renderPlayers();
  resetRoundHighlights();
  els.playRoundBtn.disabled = false;
  els.statusText.textContent = "Game reset. Press Play Round to draw cards.";
}

function playRound() {
  if (state.over) return;

  const neededCards = players.length;
  if (state.deck.length < neededCards) {
    endGame();
    return;
  }

  state.round += 1;
  const roundCards = {};

  players.forEach((player) => {
    roundCards[player.id] = state.deck.pop();
  });

  const highest = Math.max(...Object.values(roundCards).map((card) => card.number));

  const winners = players
    .filter((player) => roundCards[player.id].number === highest)
    .map((player) => player.id);

  players.forEach((player) => {
    if (winners.includes(player.id)) player.score += 1;
  });

  renderPlayers(roundCards);
  resetRoundHighlights();
  setWinners(winners);

  const winnerNames = players
    .filter((p) => winners.includes(p.id))
    .map((p) => p.name)
    .join(", ");

  els.statusText.textContent = `Round ${state.round}: ${winnerNames} won with card ${highest}. ${state.deck.length} cards left.`;

  if (state.deck.length < neededCards) {
    endGame();
  }
}

function endGame() {
  state.over = true;
  els.playRoundBtn.disabled = true;

  const topScore = Math.max(...players.map((p) => p.score));
  const champions = players.filter((p) => p.score === topScore).map((p) => p.name).join(", ");

  els.statusText.textContent = `Game over after ${state.round} rounds. Champion: ${champions} (Score ${topScore}). Press New Game to play again.`;
}

els.playRoundBtn.addEventListener("click", playRound);
els.newGameBtn.addEventListener("click", newGame);

newGame();
