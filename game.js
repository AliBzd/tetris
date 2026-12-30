(() => {
  'use strict';

  const COLS = 10;
  const ROWS = 20;
  const HIDDEN_ROWS = 2;
  const TOTAL_ROWS = ROWS + HIDDEN_ROWS;
  const NEXT_COUNT = 3;
  const LOCK_DELAY_MS = 500;
  const MAX_LOCK_RESETS = 15;
  const CLEAR_FLASH_MS = 220;
  const BEST_KEY = 'atelier_tetris_best_v1';

  const PALETTE = {
    I: { base: '#38b2ac', light: '#7ee2d7', dark: '#1e7773' },
    O: { base: '#ecc94b', light: '#f8e38a', dark: '#a98718' },
    T: { base: '#e56b6f', light: '#f4a2a5', dark: '#a43a3e' },
    S: { base: '#48bb78', light: '#8ae2ad', dark: '#27794a' },
    Z: { base: '#d64545', light: '#ef8686', dark: '#8d2222' },
    J: { base: '#4c8bf5', light: '#8eb8ff', dark: '#2755ab' },
    L: { base: '#ed8936', light: '#f9bc86', dark: '#a85214' }
  };

  // Standard SRS rotation states (x, y offsets from piece origin)
  const SHAPES = {
    I: [
      [[0, 1], [1, 1], [2, 1], [3, 1]],
      [[2, 0], [2, 1], [2, 2], [2, 3]],
      [[0, 2], [1, 2], [2, 2], [3, 2]],
      [[1, 0], [1, 1], [1, 2], [1, 3]]
    ],
    O: [
      [[1, 0], [2, 0], [1, 1], [2, 1]],
      [[1, 0], [2, 0], [1, 1], [2, 1]],
      [[1, 0], [2, 0], [1, 1], [2, 1]],
      [[1, 0], [2, 0], [1, 1], [2, 1]]
    ],
    T: [
      [[1, 0], [0, 1], [1, 1], [2, 1]],
      [[1, 0], [1, 1], [2, 1], [1, 2]],
      [[0, 1], [1, 1], [2, 1], [1, 2]],
      [[1, 0], [0, 1], [1, 1], [1, 2]]
    ],
    S: [
      [[1, 0], [2, 0], [0, 1], [1, 1]],
      [[1, 0], [1, 1], [2, 1], [2, 2]],
      [[1, 1], [2, 1], [0, 2], [1, 2]],
      [[0, 0], [0, 1], [1, 1], [1, 2]]
    ],
    Z: [
      [[0, 0], [1, 0], [1, 1], [2, 1]],
      [[2, 0], [1, 1], [2, 1], [1, 2]],
      [[0, 1], [1, 1], [1, 2], [2, 2]],
      [[1, 0], [0, 1], [1, 1], [0, 2]]
    ],
    J: [
      [[0, 0], [0, 1], [1, 1], [2, 1]],
      [[1, 0], [2, 0], [1, 1], [1, 2]],
      [[0, 1], [1, 1], [2, 1], [2, 2]],
      [[1, 0], [1, 1], [0, 2], [1, 2]]
    ],
    L: [
      [[2, 0], [0, 1], [1, 1], [2, 1]],
      [[1, 0], [1, 1], [1, 2], [2, 2]],
      [[0, 1], [1, 1], [2, 1], [0, 2]],
      [[0, 0], [1, 0], [1, 1], [1, 2]]
    ]
  };

  // SRS kick offsets (dx, dy where +y is down)
  const KICKS_JLSTZ = {
    '0>1': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
    '1>0': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
    '1>2': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
    '2>1': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
    '2>3': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
    '3>2': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
    '3>0': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
    '0>3': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]]
  };

  const KICKS_I = {
    '0>1': [[0, 0], [-2, 0], [1, 0], [-2, 1], [1, -2]],
    '1>0': [[0, 0], [2, 0], [-1, 0], [2, -1], [-1, 2]],
    '1>2': [[0, 0], [-1, 0], [2, 0], [-1, -2], [2, 1]],
    '2>1': [[0, 0], [1, 0], [-2, 0], [1, 2], [-2, -1]],
    '2>3': [[0, 0], [2, 0], [-1, 0], [2, -1], [-1, 2]],
    '3>2': [[0, 0], [-2, 0], [1, 0], [-2, 1], [1, -2]],
    '3>0': [[0, 0], [1, 0], [-2, 0], [1, 2], [-2, -1]],
    '0>3': [[0, 0], [-1, 0], [2, 0], [-1, -2], [2, 1]]
  };

  // DOM Elements
  const boardCanvas = document.getElementById('board-canvas');
  const boardCtx = boardCanvas.getContext('2d');
  const holdCanvas = document.getElementById('hold-canvas');
  const holdCtx = holdCanvas.getContext('2d');
  const nextCanvas = document.getElementById('next-canvas');
  const nextCtx = nextCanvas.getContext('2d');
  const boardFrame = document.getElementById('board-frame');
  const calloutLayer = document.getElementById('callout-layer');

  const statScore = document.getElementById('stat-score');
  const statBest = document.getElementById('stat-best');
  const statLevel = document.getElementById('stat-level');
  const statLines = document.getElementById('stat-lines');

  const overlayStart = document.getElementById('overlay-start');
  const overlayPause = document.getElementById('overlay-pause');
  const overlayGameOver = document.getElementById('overlay-gameover');
  const gameOverKicker = document.getElementById('gameover-kicker');
  const gameOverScore = document.getElementById('gameover-score');
  const gameOverMeta = document.getElementById('gameover-meta');

  const btnSound = document.getElementById('btn-sound');
  const iconSoundOn = document.getElementById('icon-sound-on');
  const iconSoundOff = document.getElementById('icon-sound-off');
  const btnPause = document.getElementById('btn-pause');
  const btnRestart = document.getElementById('btn-restart');
  const btnStart = document.getElementById('btn-start');
  const btnResume = document.getElementById('btn-resume');
  const btnPauseRestart = document.getElementById('btn-pause-restart');
  const btnRetry = document.getElementById('btn-retry');

  // Synthesized Audio
  class SoundEngine {
    constructor() {
      this.enabled = true;
      this.ctx = null;
    }

    ensure() {
      if (!this.enabled) return null;
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) this.ctx = new AudioCtx();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    tone(freq, dur, type = 'triangle', gainVal = 0.06, slideTo = null, delay = 0) {
      const ctx = this.ensure();
      if (!ctx) return;
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
      gain.gain.setValueAtTime(gainVal, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    }

    move() { this.tone(240, 0.04, 'triangle', 0.028, 210); }
    rotate() { this.tone(360, 0.055, 'sine', 0.04, 480); }
    hold() { this.tone(310, 0.06, 'sine', 0.035, 240); }
    lock() { this.tone(145, 0.075, 'triangle', 0.055, 85); }
    hardDrop() { this.tone(180, 0.09, 'sawtooth', 0.045, 65); }

    lineClear(count) {
      if (count === 4) {
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
          this.tone(f, 0.19, 'triangle', 0.065, null, i * 0.045);
        });
      } else {
        const base = 360 + count * 80;
        this.tone(base, 0.13, 'triangle', 0.055, base * 1.25);
        this.tone(base * 1.5, 0.14, 'sine', 0.04, null, 0.04);
      }
    }

    gameOver() {
      [330, 293.66, 261.63, 196].forEach((f, i) => {
        this.tone(f, 0.22, 'sawtooth', 0.038, f * 0.88, i * 0.1);
      });
    }
  }

  const sfx = new SoundEngine();

  // Game State
  let board = createEmptyBoard();
  let bag = [];
  let queue = [];
  let active = null;
  let holdType = null;
  let canHold = true;

  let score = 0;
  let bestScore = loadBestScore();
  let level = 1;
  let lines = 0;
  let combo = -1;
  let b2b = false;

  let state = 'idle'; // idle | playing | paused | gameover
  let dropTimer = 0;
  let lockTimer = 0;
  let lockResets = 0;
  let clearingRows = [];
  let clearTimer = 0;
  let particles = [];
  let softDropping = false;
  let lastFrame = 0;

  // DAS / ARR state for crisp keyboard movement
  const keysHeld = new Map();
  const DAS_MS = 145;
  const ARR_MS = 38;

  function createEmptyBoard() {
    return Array.from({ length: TOTAL_ROWS }, () => Array(COLS).fill(null));
  }

  function loadBestScore() {
    try {
      const val = parseInt(localStorage.getItem(BEST_KEY) || '0', 10);
      return Number.isFinite(val) && val > 0 ? val : 0;
    } catch {
      return 0;
    }
  }

  function saveBestScore(val) {
    try {
      localStorage.setItem(BEST_KEY, String(val));
    } catch {
      // Ignore storage errors
    }
  }

  function refillBag() {
    const types = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'];
    for (let i = types.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [types[i], types[j]] = [types[j], types[i]];
    }
    bag.push(...types);
  }

  function pullFromBag() {
    if (bag.length === 0) refillBag();
    return bag.shift();
  }

  function ensureQueue() {
    while (queue.length < NEXT_COUNT) {
      queue.push(pullFromBag());
    }
  }

  function getDropInterval(lvl) {
    return Math.max(85, Math.round(800 * Math.pow(0.84, lvl - 1)));
  }

  function spawnPiece(type = null) {
    ensureQueue();
    const pieceType = type || queue.shift();
    ensureQueue();
    const p = {
      type: pieceType,
      rot: 0,
      x: pieceType === 'O' ? 3 : 3,
      y: pieceType === 'I' ? 0 : 1
    };
    lockTimer = 0;
    lockResets = 0;
    dropTimer = 0;
    if (collides(p.type, p.rot, p.x, p.y)) {
      triggerGameOver();
      return false;
    }
    active = p;
    return true;
  }

  function collides(type, rot, px, py) {
    const cells = SHAPES[type][rot];
    for (const [cx, cy] of cells) {
      const x = px + cx;
      const y = py + cy;
      if (x < 0 || x >= COLS || y >= TOTAL_ROWS) return true;
      if (y >= 0 && board[y][x] !== null) return true;
    }
    return false;
  }

  function getGhostY() {
    if (!active) return 0;
    let gy = active.y;
    while (!collides(active.type, active.rot, active.x, gy + 1)) {
      gy++;
    }
    return gy;
  }

  function isGrounded() {
    return active ? collides(active.type, active.rot, active.x, active.y + 1) : false;
  }

  function resetLockIfGrounded() {
    if (isGrounded() && lockResets < MAX_LOCK_RESETS) {
      lockTimer = 0;
      lockResets++;
    }
  }

  function movePiece(dx, dy, silent = false) {
    if (state !== 'playing' || !active || clearingRows.length > 0) return false;
    if (!collides(active.type, active.rot, active.x + dx, active.y + dy)) {
      active.x += dx;
      active.y += dy;
      if (dx !== 0) {
        resetLockIfGrounded();
        if (!silent) sfx.move();
      }
      if (dy > 0) {
        dropTimer = 0;
      }
      return true;
    }
    return false;
  }

  function rotatePiece(dir) {
    if (state !== 'playing' || !active || clearingRows.length > 0) return false;
    if (active.type === 'O') return false;
    const oldRot = active.rot;
    const newRot = (oldRot + dir + 4) % 4;
    const table = active.type === 'I' ? KICKS_I : KICKS_JLSTZ;
    const kicks = table[`${oldRot}>${newRot}`] || [[0, 0]];
    for (const [kx, ky] of kicks) {
      if (!collides(active.type, newRot, active.x + kx, active.y + ky)) {
        active.rot = newRot;
        active.x += kx;
        active.y += ky;
        resetLockIfGrounded();
        sfx.rotate();
        return true;
      }
    }
    return false;
  }

  function holdPiece() {
    if (state !== 'playing' || !active || !canHold || clearingRows.length > 0) return;
    const current = active.type;
    if (holdType === null) {
      holdType = current;
      spawnPiece();
    } else {
      const swap = holdType;
      holdType = current;
      spawnPiece(swap);
    }
    canHold = false;
    sfx.hold();
    renderHold();
  }

  function hardDrop() {
    if (state !== 'playing' || !active || clearingRows.length > 0) return;
    const gy = getGhostY();
    const distance = gy - active.y;
    if (distance > 0) {
      score += distance * 2;
      active.y = gy;
    }
    boardFrame.classList.remove('bump');
    void boardFrame.offsetWidth;
    boardFrame.classList.add('bump');
    setTimeout(() => boardFrame.classList.remove('bump'), 95);
    sfx.hardDrop();
    lockActivePiece(true);
    updateHUD();
  }

  function lockActivePiece(fromHardDrop = false) {
    if (!active) return;
    const cells = SHAPES[active.type][active.rot];
    let lockedOut = false;
    for (const [cx, cy] of cells) {
      const x = active.x + cx;
      const y = active.y + cy;
      if (y < HIDDEN_ROWS) lockedOut = true;
      if (y >= 0 && y < TOTAL_ROWS && x >= 0 && x < COLS) {
        board[y][x] = active.type;
      }
    }

    if (!fromHardDrop) sfx.lock();
    active = null;
    canHold = true;

    const fullRows = [];
    for (let r = 0; r < TOTAL_ROWS; r++) {
      if (board[r].every((cell) => cell !== null)) {
        fullRows.push(r);
      }
    }

    if (fullRows.length > 0) {
      clearingRows = fullRows;
      clearTimer = CLEAR_FLASH_MS;
      spawnRowParticles(fullRows);
      sfx.lineClear(fullRows.length);
      applyLineScore(fullRows.length);
    } else {
      combo = -1;
      if (lockedOut) {
        triggerGameOver();
      } else {
        spawnPiece();
      }
    }
  }

  function applyLineScore(count) {
    const basePoints = [0, 100, 300, 500, 800][count] || 0;
    const isDifficult = count === 4;
    let pts = basePoints * level;
    if (isDifficult && b2b) {
      pts = Math.round(pts * 1.5);
    }
    combo++;
    if (combo > 0) {
      pts += 50 * combo * level;
    }
    score += pts;
    lines += count;
    level = Math.floor(lines / 10) + 1;
    b2b = isDifficult ? true : false;

    const labels = ['', 'Single', 'Double', 'Triple', 'Tetris!'];
    if (count >= 2 || isDifficult) {
      showCallout(labels[count], isDifficult ? 'tetris' : '', -12);
    }
    if (combo >= 1) {
      showCallout(`Combo ×${combo + 1}`, 'combo', 16);
    }

    if (score > bestScore) {
      bestScore = score;
      saveBestScore(bestScore);
    }
    updateHUD();
  }

  function collapseClearedRows() {
    const remaining = board.filter((_, idx) => !clearingRows.includes(idx));
    while (remaining.length < TOTAL_ROWS) {
      remaining.unshift(Array(COLS).fill(null));
    }
    board = remaining;
    clearingRows = [];
    spawnPiece();
  }

  function spawnRowParticles(rows) {
    const cellW = boardCanvas.width / COLS;
    const cellH = boardCanvas.height / ROWS;
    for (const r of rows) {
      const vr = r - HIDDEN_ROWS;
      if (vr < 0) continue;
      for (let c = 0; c < COLS; c++) {
        const type = board[r][c];
        const color = type ? PALETTE[type].light : '#f4b942';
        for (let i = 0; i < 2; i++) {
          particles.push({
            x: (c + Math.random()) * cellW,
            y: (vr + Math.random()) * cellH,
            vx: (Math.random() - 0.5) * 140,
            vy: -40 - Math.random() * 120,
            size: 2.5 + Math.random() * 3,
            color,
            life: 1,
            decay: 1.9 + Math.random() * 1.1
          });
        }
      }
    }
  }

  function showCallout(text, cls = '', offsetY = 0) {
    const el = document.createElement('div');
    el.className = `callout ${cls}`.trim();
    el.textContent = text;
    el.style.marginTop = `${offsetY}px`;
    calloutLayer.appendChild(el);
    setTimeout(() => el.remove(), 950);
  }

  function updateHUD() {
    if (score > bestScore) {
      bestScore = score;
      saveBestScore(bestScore);
    }
    statScore.textContent = score.toLocaleString();
    statBest.textContent = bestScore.toLocaleString();
    statLevel.textContent = String(level);
    statLines.textContent = String(lines);
  }

  function startGame() {
    board = createEmptyBoard();
    bag = [];
    queue = [];
    holdType = null;
    canHold = true;
    score = 0;
    level = 1;
    lines = 0;
    combo = -1;
    b2b = false;
    clearingRows = [];
    clearTimer = 0;
    particles = [];
    softDropping = false;
    keysHeld.clear();
    calloutLayer.innerHTML = '';

    state = 'playing';
    overlayStart.hidden = true;
    overlayPause.hidden = true;
    overlayGameOver.hidden = true;

    spawnPiece();
    updateHUD();
    renderHold();
    renderNext();
    lastFrame = performance.now();
  }

  function togglePause() {
    if (state === 'playing') {
      state = 'paused';
      keysHeld.clear();
      softDropping = false;
      overlayPause.hidden = false;
    } else if (state === 'paused') {
      state = 'playing';
      overlayPause.hidden = true;
      lastFrame = performance.now();
    }
  }

  function triggerGameOver() {
    state = 'gameover';
    active = null;
    keysHeld.clear();
    softDropping = false;
    const isNewBest = score > 0 && score >= bestScore;
    if (isNewBest) {
      bestScore = score;
      saveBestScore(bestScore);
    }
    updateHUD();
    gameOverKicker.textContent = isNewBest ? 'New High Score' : 'Game Over';
    gameOverScore.textContent = score.toLocaleString();
    gameOverMeta.textContent = `Level ${level} · ${lines} ${lines === 1 ? 'line' : 'lines'}`;
    overlayGameOver.hidden = false;
    sfx.gameOver();
  }

  // Rendering
  function drawBevelCell(ctx, x, y, size, type, alpha = 1) {
    const pal = PALETTE[type];
    const pad = Math.max(1, size * 0.04);
    const s = size - pad * 2;
    const bx = x + pad;
    const by = y + pad;
    const r = Math.max(2, s * 0.14);

    ctx.save();
    ctx.globalAlpha = alpha;

    // Rounded base
    roundRect(ctx, bx, by, s, s, r);
    ctx.fillStyle = pal.base;
    ctx.fill();

    // Top & left highlight facet
    ctx.beginPath();
    ctx.moveTo(bx + r, by);
    ctx.lineTo(bx + s - r, by);
    ctx.lineTo(bx + s * 0.78, by + s * 0.22);
    ctx.lineTo(bx + s * 0.22, by + s * 0.22);
    ctx.lineTo(bx + s * 0.22, by + s * 0.78);
    ctx.lineTo(bx, by + s - r);
    ctx.closePath();
    ctx.fillStyle = pal.light;
    ctx.globalAlpha = alpha * 0.42;
    ctx.fill();

    // Bottom & right shadow facet
    ctx.beginPath();
    ctx.moveTo(bx + s, by + r);
    ctx.lineTo(bx + s, by + s - r);
    ctx.lineTo(bx + s - r, by + s);
    ctx.lineTo(bx + r, by + s);
    ctx.lineTo(bx + s * 0.22, by + s * 0.78);
    ctx.lineTo(bx + s * 0.78, by + s * 0.78);
    ctx.lineTo(bx + s * 0.78, by + s * 0.22);
    ctx.closePath();
    ctx.fillStyle = pal.dark;
    ctx.globalAlpha = alpha * 0.52;
    ctx.fill();

    // Inner flat face
    ctx.globalAlpha = alpha * 0.9;
    roundRect(ctx, bx + s * 0.2, by + s * 0.2, s * 0.6, s * 0.6, Math.max(1, r * 0.5));
    ctx.fillStyle = pal.base;
    ctx.fill();

    ctx.restore();
  }

  function drawGhostCell(ctx, x, y, size, type) {
    const pal = PALETTE[type];
    const pad = Math.max(1.5, size * 0.08);
    const s = size - pad * 2;
    ctx.save();
    roundRect(ctx, x + pad, y + pad, s, s, Math.max(2, s * 0.14));
    ctx.fillStyle = pal.base;
    ctx.globalAlpha = 0.1;
    ctx.fill();
    ctx.globalAlpha = 0.42;
    ctx.strokeStyle = pal.light;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function renderMiniPiece(ctx, type, cx, cy, cellSize, alpha = 1) {
    const cells = SHAPES[type][0];
    let minX = 4, maxX = 0, minY = 4, maxY = 0;
    for (const [x, y] of cells) {
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
    const w = (maxX - minX + 1) * cellSize;
    const h = (maxY - minY + 1) * cellSize;
    const ox = cx - w / 2;
    const oy = cy - h / 2;
    for (const [x, y] of cells) {
      drawBevelCell(ctx, ox + (x - minX) * cellSize, oy + (y - minY) * cellSize, cellSize, type, alpha);
    }
  }

  function renderHold() {
    holdCtx.clearRect(0, 0, holdCanvas.width, holdCanvas.height);
    if (!holdType) return;
    renderMiniPiece(
      holdCtx,
      holdType,
      holdCanvas.width / 2,
      holdCanvas.height / 2,
      20,
      canHold ? 1 : 0.38
    );
  }

  function renderNext() {
    nextCtx.clearRect(0, 0, nextCanvas.width, nextCanvas.height);
    ensureQueue();
    const slotH = nextCanvas.height / NEXT_COUNT;
    queue.slice(0, NEXT_COUNT).forEach((type, i) => {
      const size = i === 0 ? 20 : 17;
      renderMiniPiece(
        nextCtx,
        type,
        nextCanvas.width / 2,
        slotH * i + slotH / 2,
        size,
        i === 0 ? 1 : 0.82
      );
    });
  }

  function renderBoard() {
    const w = boardCanvas.width;
    const h = boardCanvas.height;
    const cell = w / COLS;

    boardCtx.fillStyle = '#0d0f13';
    boardCtx.fillRect(0, 0, w, h);

    // Subtle grid hairlines
    boardCtx.strokeStyle = 'rgba(255, 255, 255, 0.032)';
    boardCtx.lineWidth = 1;
    for (let c = 1; c < COLS; c++) {
      const gx = Math.round(c * cell) + 0.5;
      boardCtx.beginPath();
      boardCtx.moveTo(gx, 0);
      boardCtx.lineTo(gx, h);
      boardCtx.stroke();
    }
    for (let r = 1; r < ROWS; r++) {
      const gy = Math.round(r * cell) + 0.5;
      boardCtx.beginPath();
      boardCtx.moveTo(0, gy);
      boardCtx.lineTo(w, gy);
      boardCtx.stroke();
    }

    // Locked blocks
    for (let r = HIDDEN_ROWS; r < TOTAL_ROWS; r++) {
      const isClearing = clearingRows.includes(r);
      const vr = r - HIDDEN_ROWS;
      for (let c = 0; c < COLS; c++) {
        const cellType = board[r][c];
        if (!cellType) continue;
        if (isClearing) {
          const progress = 1 - Math.max(0, clearTimer / CLEAR_FLASH_MS);
          boardCtx.save();
          boardCtx.globalAlpha = 1 - progress * 0.85;
          boardCtx.fillStyle = '#ffffff';
          boardCtx.fillRect(c * cell + 1, vr * cell + 1, cell - 2, cell - 2);
          boardCtx.restore();
        } else {
          drawBevelCell(boardCtx, c * cell, vr * cell, cell, cellType);
        }
      }
    }

    // Ghost & active piece
    if (active && clearingRows.length === 0) {
      const gy = getGhostY();
      const cells = SHAPES[active.type][active.rot];
      if (gy > active.y) {
        for (const [cx, cy] of cells) {
          const vr = gy + cy - HIDDEN_ROWS;
          if (vr >= 0) drawGhostCell(boardCtx, (active.x + cx) * cell, vr * cell, cell, active.type);
        }
      }
      for (const [cx, cy] of cells) {
        const vr = active.y + cy - HIDDEN_ROWS;
        if (vr >= 0) drawBevelCell(boardCtx, (active.x + cx) * cell, vr * cell, cell, active.type);
      }
    }

    // Particles
    for (const p of particles) {
      boardCtx.save();
      boardCtx.globalAlpha = Math.max(0, p.life);
      boardCtx.fillStyle = p.color;
      boardCtx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      boardCtx.restore();
    }
  }

  // Main Loop
  function update(dt) {
    // Update particles even during pause/end fade
    if (particles.length > 0) {
      const sec = dt / 1000;
      for (const p of particles) {
        p.x += p.vx * sec;
        p.y += p.vy * sec;
        p.vy += 320 * sec;
        p.life -= p.decay * sec;
      }
      particles = particles.filter((p) => p.life > 0);
    }

    if (state !== 'playing') return;

    // Handle DAS/ARR horizontal repeat
    for (const [dir, info] of keysHeld.entries()) {
      info.elapsed += dt;
      if (info.elapsed >= info.nextAt) {
        movePiece(dir, 0);
        info.nextAt = info.elapsed + ARR_MS;
      }
    }

    // Line clear animation pause
    if (clearingRows.length > 0) {
      clearTimer -= dt;
      if (clearTimer <= 0) {
        collapseClearedRows();
        renderNext();
        renderHold();
      }
      return;
    }

    if (!active) return;

    const interval = softDropping ? Math.min(48, getDropInterval(level)) : getDropInterval(level);
    dropTimer += dt;
    while (dropTimer >= interval) {
      dropTimer -= interval;
      if (!collides(active.type, active.rot, active.x, active.y + 1)) {
        active.y++;
        if (softDropping) {
          score += 1;
          updateHUD();
        }
      } else {
        break;
      }
    }

    if (isGrounded()) {
      lockTimer += dt;
      if (lockTimer >= LOCK_DELAY_MS) {
        lockActivePiece(false);
        renderNext();
        renderHold();
      }
    } else {
      lockTimer = 0;
    }
  }

  function loop(now) {
    const dt = Math.min(50, Math.max(0, now - lastFrame));
    lastFrame = now;
    update(dt);
    renderBoard();
    requestAnimationFrame(loop);
  }

  // Input Handling
  function toggleSound() {
    sfx.enabled = !sfx.enabled;
    btnSound.setAttribute('aria-pressed', String(sfx.enabled));
    iconSoundOn.hidden = !sfx.enabled;
    iconSoundOff.hidden = sfx.enabled;
  }

  document.addEventListener('keydown', (e) => {
    const code = e.code;
    if (['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp', 'Space'].includes(code)) {
      e.preventDefault();
    }

    if (code === 'KeyM') {
      toggleSound();
      return;
    }

    if (code === 'KeyP' || code === 'Escape') {
      if (state === 'playing' || state === 'paused') togglePause();
      return;
    }

    if (code === 'KeyR') {
      if (state !== 'idle') startGame();
      return;
    }

    if (state === 'idle' && (code === 'Enter' || code === 'Space')) {
      startGame();
      return;
    }

    if (state === 'gameover' && (code === 'Enter' || code === 'Space')) {
      startGame();
      return;
    }

    if (state !== 'playing') return;

    if (code === 'ArrowLeft' || code === 'KeyA') {
      if (!e.repeat) {
        movePiece(-1, 0);
        keysHeld.set(-1, { elapsed: 0, nextAt: DAS_MS });
      }
    } else if (code === 'ArrowRight' || code === 'KeyD') {
      if (!e.repeat) {
        movePiece(1, 0);
        keysHeld.set(1, { elapsed: 0, nextAt: DAS_MS });
      }
    } else if (code === 'ArrowDown' || code === 'KeyS') {
      softDropping = true;
    } else if (code === 'ArrowUp' || code === 'KeyX') {
      if (!e.repeat) rotatePiece(1);
    } else if (code === 'KeyZ') {
      if (!e.repeat) rotatePiece(-1);
    } else if (code === 'KeyC' || code === 'ShiftLeft' || code === 'ShiftRight') {
      if (!e.repeat) holdPiece();
    } else if (code === 'Space') {
      if (!e.repeat) hardDrop();
    }
  });

  document.addEventListener('keyup', (e) => {
    const code = e.code;
    if (code === 'ArrowLeft' || code === 'KeyA') keysHeld.delete(-1);
    if (code === 'ArrowRight' || code === 'KeyD') keysHeld.delete(1);
    if (code === 'ArrowDown' || code === 'KeyS') softDropping = false;
  });

  window.addEventListener('blur', () => {
    keysHeld.clear();
    softDropping = false;
  });

  // Button Events
  btnSound.addEventListener('click', toggleSound);
  btnPause.addEventListener('click', () => {
    if (state === 'playing' || state === 'paused') togglePause();
  });
  btnRestart.addEventListener('click', startGame);
  btnStart.addEventListener('click', startGame);
  btnResume.addEventListener('click', togglePause);
  btnPauseRestart.addEventListener('click', startGame);
  btnRetry.addEventListener('click', startGame);

  // Touch controls
  function bindTouchRepeat(id, onStep) {
    const el = document.getElementById(id);
    if (!el) return;
    let timer = null;
    const stop = () => {
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
    };
    const start = (e) => {
      e.preventDefault();
      onStep();
      stop();
      timer = setInterval(onStep, 90);
    };
    el.addEventListener('pointerdown', start);
    el.addEventListener('pointerup', stop);
    el.addEventListener('pointerleave', stop);
    el.addEventListener('pointercancel', stop);
  }

  bindTouchRepeat('touch-left', () => movePiece(-1, 0));
  bindTouchRepeat('touch-right', () => movePiece(1, 0));
  bindTouchRepeat('touch-down', () => {
    if (movePiece(0, 1, true)) {
      score += 1;
      updateHUD();
    }
  });

  document.getElementById('touch-rotate')?.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    rotatePiece(1);
  });
  document.getElementById('touch-hold')?.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    holdPiece();
  });
  document.getElementById('touch-drop')?.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    hardDrop();
  });

  // Initial draw
  updateHUD();
  renderHold();
  renderNext();
  lastFrame = performance.now();
  requestAnimationFrame(loop);
})();
