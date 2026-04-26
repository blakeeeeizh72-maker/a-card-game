class AnimePortraitModel {
  constructor() {
    this.names = ["Astra", "Mika", "Yuna", "Saki", "Noa", "Rika", "Eri", "Hana"];
    this.palettes = [
      ["#1f245e", "#8f62ff", "#ffe3f2", "#5f4ad0"],
      ["#0f4f7e", "#57b4ff", "#ffe5d8", "#3aa1ee"],
      ["#225528", "#9bdb7a", "#ffe7d9", "#7ece67"],
      ["#6f2a57", "#ef80cf", "#ffe8f2", "#c85eb5"],
      ["#7d3a11", "#ff9853", "#ffe2ce", "#eb7249"],
      ["#5a4600", "#ffd85d", "#ffe7cc", "#f0bc45"]
    ];
  }

  createSeededRng(seed) {
    let t = seed >>> 0;
    return () => {
      t += 0x6d2b79f5;
      let r = Math.imul(t ^ (t >>> 15), 1 | t);
      r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
      return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
    };
  }

  generate(cardNumber, cardIndex) {
    const rand = this.createSeededRng(cardNumber * 997 + cardIndex * 577);
    const palette = this.palettes[Math.floor(rand() * this.palettes.length)];
    const name = this.names[Math.floor(rand() * this.names.length)];

    const fringeY = 156 + Math.floor(rand() * 16 - 8);
    const eyeSpread = 30 + Math.floor(rand() * 8);
    const eyeY = 162 + Math.floor(rand() * 8 - 4);
    const mouthCurve = 12 + Math.floor(rand() * 12);

    const svg = `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 420">
        <defs>
          <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stop-color="${palette[0]}"/>
            <stop offset="1" stop-color="${palette[1]}"/>
          </linearGradient>
        </defs>
        <rect width="300" height="420" rx="24" fill="url(#bg)"/>
        <circle cx="150" cy="155" r="90" fill="${palette[2]}"/>
        <path d="M52 ${fringeY}q98-138 196 0v106H52z" fill="${palette[3]}"/>
        <ellipse cx="${150 - eyeSpread}" cy="${eyeY}" rx="10" ry="12" fill="#2f2e5f"/>
        <ellipse cx="${150 + eyeSpread}" cy="${eyeY}" rx="10" ry="12" fill="#2f2e5f"/>
        <path d="M${150 - mouthCurve} 210q${mouthCurve} ${Math.floor(mouthCurve / 2)} ${mouthCurve * 2} 0" stroke="#bf5c84" stroke-width="6" fill="none" stroke-linecap="round"/>
        <path d="M92 260q58 44 116 0v90H92z" fill="#f4f8ff"/>
        <text x="22" y="44" font-size="22" fill="#fff" font-family="Verdana">${name}</text>
      </svg>
    `;

    return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
  }
}

const portraitModel = new AnimePortraitModel();

const players = [
  { id: "you", name: "You", isNpc: false, score: 0 },
  { id: "npc1", name: "NPC Aiko", isNpc: true, score: 0 },
  { id: "npc2", name: "NPC Hina", isNpc: true, score: 0 },
  { id: "npc3", name: "NPC Reina", isNpc: true, score: 0 }
];

const state = { deck: [], round: 0, over: false };

const els = {
  playersGrid: document.getElementById("playersGrid"),
  statusText: document.getElementById("statusText"),
  playRoundBtn: document.getElementById("playRoundBtn"),
  newGameBtn: document.getElementById("newGameBtn"),
  template: document.getElementById("playerTemplate")
};

function makeDeck() {
  const deck = [];
  let cardIndex = 0;

  for (let number = 1; number <= 13; number += 1) {
    for (let variant = 0; variant < 6; variant += 1) {
      deck.push({
        number,
        portrait: portraitModel.generate(number, cardIndex),
        cardIndex
      });
      cardIndex += 1;
    }
  }

  return deck.sort(() => Math.random() - 0.5);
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
      drawnArt.style.opacity = "1";
      cardNumber.textContent = `Card ${card.number}`;
    } else {
      drawnArt.src = portraitModel.generate(7, 0);
      drawnArt.style.opacity = "0.35";
      cardNumber.textContent = "--";
    }

    els.playersGrid.appendChild(node);
  });
}

function resetRoundHighlights() {
  document.querySelectorAll(".player-card").forEach((card) => card.classList.remove("winner"));
}

function setWinners(winnerIds) {
  winnerIds.forEach((id) => document.querySelector(`[data-player-id='${id}']`)?.classList.add("winner"));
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
  const winners = players.filter((p) => roundCards[p.id].number === highest).map((p) => p.id);

  players.forEach((player) => {
    if (winners.includes(player.id)) player.score += 1;
  });

  renderPlayers(roundCards);
  resetRoundHighlights();
  setWinners(winners);

  const winnerNames = players.filter((p) => winners.includes(p.id)).map((p) => p.name).join(", ");
  els.statusText.textContent = `Round ${state.round}: ${winnerNames} won with card ${highest}. ${state.deck.length} cards left.`;

  if (state.deck.length < neededCards) endGame();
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
