const canvas = document.getElementById('board');
const ctx = canvas.getContext('2d');
const resetBtn = document.getElementById('resetBtn');
const statusEl = document.getElementById('status');

// Board representation:
// pits[0..5]   = South (human) pits, left→right
// pits[6..11]  = North (AI) pits, left→right
// storeSouth   = human store (right side bottom)
// storeNorth   = AI store (right side top)
let pits, storeSouth, storeNorth;
let currentPlayer; // 'south' or 'north'
let gameOver = false;

const PIT_RADIUS = 30;
const PIT_SPACING = 90;
const BOARD_MARGIN_X = 120;
const BOARD_CENTER_Y = canvas.height / 2;

function initGame() {
  pits = Array(12).fill(4); // 4 stones in each pit
  storeSouth = 0;
  storeNorth = 0;
  currentPlayer = 'south';
  gameOver = false;
  statusEl.textContent = "Your turn. Click one of your pits (bottom row).";
  drawBoard();
}

function drawBoard() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = '#c9a26b';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Stores
  drawStore(40, BOARD_CENTER_Y, storeNorth, 'N');
  drawStore(canvas.width - 40, BOARD_CENTER_Y, storeSouth, 'S');

  // Pits
  for (let i = 0; i < 6; i++) {
    const x = BOARD_MARGIN_X + i * PIT_SPACING;
    const ySouth = BOARD_CENTER_Y + 60;
    const yNorth = BOARD_CENTER_Y - 60;

    drawPit(x, ySouth, pits[i], 'south', i);
    drawPit(x, yNorth, pits[11 - i], 'north', 11 - i);
  }

  // Labels
  ctx.save();
  ctx.fillStyle = '#000';
  ctx.font = '16px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Computer (North)', canvas.width / 2, 30);
  ctx.fillText('You (South)', canvas.width / 2, canvas.height - 30);
  ctx.restore();
}

function drawPit(x, y, stones, side, index) {
  ctx.beginPath();
  ctx.arc(x, y, PIT_RADIUS, 0, Math.PI * 2);
  ctx.fillStyle = '#8b5a2b';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#000';
  ctx.stroke();

  ctx.save();
  ctx.fillStyle = '#fff';
  ctx.font = '18px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(stones, x, y);
  ctx.restore();
}

function drawStore(x, y, stones, label) {
  const w = 50;
  const h = 180;
  ctx.beginPath();
  ctx.roundRect(x - w / 2, y - h / 2, w, h, 10);
  ctx.fillStyle = '#8b5a2b';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#000';
  ctx.stroke();

  ctx.save();
  ctx.fillStyle = '#fff';
  ctx.font = '18px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(stones, x, y);
  ctx.font = '14px sans-serif';
  ctx.fillText(label, x, y - h / 2 + 12);
  ctx.restore();
}

function handleClick(evt) {
  if (gameOver || currentPlayer !== 'south') return;

  const rect = canvas.getBoundingClientRect();
  const x = (evt.clientX - rect.left) * (canvas.width / rect.width);
  const y = (evt.clientY - rect.top) * (canvas.height / rect.height);

  const pitIndex = hitTestSouthPit(x, y);
  if (pitIndex === null) return;

  if (pits[pitIndex] === 0) return;

  makeMove('south', pitIndex);
  drawBoard();

  if (checkGameOver()) {
    finishGame();
    return;
  }

  if (currentPlayer === 'north') {
    statusEl.textContent = "Computer thinking...";
    setTimeout(aiMove, 400);
  } else {
    statusEl.textContent = "Your turn. Click one of your pits (bottom row).";
  }
}

function hitTestSouthPit(x, y) {
  const ySouth = BOARD_CENTER_Y + 60;
  for (let i = 0; i < 6; i++) {
    const px = BOARD_MARGIN_X + i * PIT_SPACING;
    const py = ySouth;
    const dx = x - px;
    const dy = y - py;
    if (dx * dx + dy * dy <= PIT_RADIUS * PIT_RADIUS) {
      return i;
    }
  }
  return null;
}

function makeMove(player, pitIndex) {
  let stones = pits[pitIndex];
  pits[pitIndex] = 0;

  let index = pitIndex;
  while (stones > 0) {
    index = (index + 1) % 14; // 12 pits + 2 stores (virtual indices)
    if (player === 'south') {
      if (index === 13) continue; // skip north store
    } else {
      if (index === 12) continue; // skip south store
    }

    if (index < 12) {
      pits[index]++;
    } else if (index === 12) {
      storeSouth++;
    } else if (index === 13) {
      storeNorth++;
    }
    stones--;
  }

  let extraTurn = false;

  if (player === 'south') {
    if (index === 12) {
      extraTurn = true;
    } else if (index >= 0 && index <= 5 && pits[index] === 1) {
      const opposite = 11 - index;
      if (pits[opposite] > 0) {
        storeSouth += pits[opposite] + 1;
        pits[opposite] = 0;
        pits[index] = 0;
      }
    }
  } else {
    if (index === 13) {
      extraTurn = true;
    } else if (index >= 6 && index <= 11 && pits[index] === 1) {
      const opposite = 11 - index;
      if (pits[opposite] > 0) {
        storeNorth += pits[opposite] + 1;
        pits[opposite] = 0;
        pits[index] = 0;
      }
    }
  }

  if (!extraTurn) {
    currentPlayer = player === 'south' ? 'north' : 'south';
  }
}

function checkGameOver() {
  const southEmpty = pits.slice(0, 6).every(v => v === 0);
  const northEmpty = pits.slice(6, 12).every(v => v === 0);
  return southEmpty || northEmpty;
}

function finishGame() {
  const southRemaining = pits.slice(0, 6).reduce((a, b) => a + b, 0);
  const northRemaining = pits.slice(6, 12).reduce((a, b) => a + b, 0);

  storeSouth += southRemaining;
  storeNorth += northRemaining;

  for (let i = 0; i < 12; i++) pits[i] = 0;

  drawBoard();

  gameOver = true;
  if (storeSouth > storeNorth) {
    statusEl.textContent = `Game over. You win! (${storeSouth} vs ${storeNorth})`;
  } else if (storeNorth > storeSouth) {
    statusEl.textContent = `Game over. Computer wins. (${storeNorth} vs ${storeSouth})`;
  } else {
    statusEl.textContent = `Game over. It's a tie. (${storeSouth} vs ${storeNorth})`;
  }
}

function aiMove() {
  if (gameOver || currentPlayer !== 'north') return;

  const moves = [];
  for (let i = 6; i < 12; i++) {
    if (pits[i] > 0) moves.push(i);
  }
  if (moves.length === 0) {
    if (checkGameOver()) finishGame();
    return;
  }

  let bestMoves = [];
  let bestGain = -Infinity;

  for (const pit of moves) {
    const sim = simulateMove('north', pit);
    const gain = sim.storeNorth - storeNorth;
    if (gain > bestGain) {
      bestGain = gain;
      bestMoves = [pit];
    } else if (gain === bestGain) {
      bestMoves.push(pit);
    }
  }

  const choice = bestMoves[Math.floor(Math.random() * bestMoves.length)];
  makeMove('north', choice);
  drawBoard();

  if (checkGameOver()) {
    finishGame();
    return;
  }

  if (currentPlayer === 'north') {
    statusEl.textContent = "Computer gets another turn...";
    setTimeout(aiMove, 400);
  } else {
    statusEl.textContent = "Your turn. Click one of your pits (bottom row).";
  }
}

function simulateMove(player, pitIndex) {
  const pitsCopy = pits.slice();
  let sSouth = storeSouth;
  let sNorth = storeNorth;

  let stones = pitsCopy[pitIndex];
  pitsCopy[pitIndex] = 0;

  let index = pitIndex;
  while (stones > 0) {
    index = (index + 1) % 14;
    if (player === 'south') {
      if (index === 13) continue;
    } else {
      if (index === 12) continue;
    }

    if (index < 12) {
      pitsCopy[index]++;
    } else if (index === 12) {
      sSouth++;
    } else if (index === 13) {
      sNorth++;
    }
    stones--;
  }

  if (player === 'south') {
    if (index >= 0 && index <= 5 && pitsCopy[index] === 1) {
      const opposite = 11 - index;
      if (pitsCopy[opposite] > 0) {
        sSouth += pitsCopy[opposite] + 1;
        pitsCopy[opposite] = 0;
        pitsCopy[index] = 0;
      }
    }
  } else {
    if (index >= 6 && index <= 11 && pitsCopy[index] === 1) {
      const opposite = 11 - index;
      if (pitsCopy[opposite] > 0) {
        sNorth += pitsCopy[opposite] + 1;
        pitsCopy[opposite] = 0;
        pitsCopy[index] = 0;
      }
    }
  }

  return { pits: pitsCopy, storeSouth: sSouth, storeNorth: sNorth };
}

canvas.addEventListener('click', handleClick);
resetBtn.addEventListener('click', initGame);

initGame();
