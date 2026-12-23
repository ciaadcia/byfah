(() => {
  "use strict";

  const W = 560, H = 760, CELL = 20, COLS = 22, ROWS = 30;
  const BOARD = { x: 60, y: 92, w: COLS * CELL, h: ROWS * CELL };
  const C = {
    bg: "#fff7fb", pink: "#eb83a8", dark: "#eb578e", soft: "#fbc7d3",
    accent: "#f28aa9", light: "#efa6be", purple: "#c97ddc", border: "#ffb8c4"
  };
  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = true;

  const assets = {};
  const assetFiles = {
    title: "SUPER (2).png", over: "SUPER (10).png", start: "SUPER (4).png",
    quit: "SUPER (5).png", player: "SUPER (6).png", top5: "SUPER (7).png",
    again: "SUPER (11).png", menu: "SUPER (12).png", snake: "snake.png", heart: "heart.png"
  };
  for (const [key, file] of Object.entries(assetFiles)) {
    const image = new Image();
    image.src = `./assets/${encodeURIComponent(file)}`;
    assets[key] = image;
  }

  const fontReady = document.fonts.load('700 18px Montserrat').catch(() => []);
  let state = "menu", playerName = "", focused = false, paused = false;
  let snake = [], direction = { x: 1, y: 0 }, nextDirection = { x: 1, y: 0 };
  let turnLocked = false, food = { x: 0, y: 0 }, score = 0;
  let lastMove = 0, speed = 125, status = "";
  let touchStart = null;

  function readScores() {
    try {
      const data = JSON.parse(localStorage.getItem("snake-game-scores") || "{}");
      return data && typeof data === "object" && !Array.isArray(data) ? data : {};
    } catch { return {}; }
  }
  function writeScores(data) {
    try { localStorage.setItem("snake-game-scores", JSON.stringify(data)); }
    catch { status = "Skor tidak dapat disimpan di browser ini."; }
  }
  function highScore(name) { return readScores()[name] || 0; }
  function saveScore() {
    if (!playerName.trim()) return;
    const data = readScores();
    const key = Object.keys(data).find(k => k.toLowerCase() === playerName.trim().toLowerCase()) || playerName.trim();
    data[key] = Math.max(Number(data[key]) || 0, score);
    writeScores(data);
  }
  function topPlayers() {
    return Object.entries(readScores())
      .map(([name, value]) => [name, Number(value) || 0])
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 5);
  }
  function drawImage(key, x, y, w, h) {
    const im = assets[key];
    if (!im || !im.complete || !im.naturalWidth) return;
    const scale = Math.min(w / im.naturalWidth, h / im.naturalHeight);
    const dw = im.naturalWidth * scale, dh = im.naturalHeight * scale;
    ctx.drawImage(im, x - dw / 2, y - dh / 2, dw, dh);
  }
  function text(value, x, y, size = 16, color = C.dark, align = "center", weight = 700) {
    ctx.save();
    ctx.font = `${weight} ${size}px Montserrat, Arial, sans-serif`;
    ctx.textAlign = align;
    ctx.textBaseline = "middle";
    ctx.fillStyle = color;
    ctx.fillText(String(value), x, y);
    ctx.restore();
  }
  function roundRect(x, y, w, h, r, fill, stroke = null, lineWidth = 1) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) { ctx.lineWidth = lineWidth; ctx.strokeStyle = stroke; ctx.stroke(); }
  }
  function button(label, x, y, w, h, filled) {
    roundRect(x, y, w, h, h / 2, filled ? C.dark : C.bg, C.border, 2);
    text(label, x + w / 2, y + h / 2 + 1, 18, filled ? C.bg : C.dark);
  }
  function background() { ctx.fillStyle = C.bg; ctx.fillRect(0, 0, W, H); }

  function drawMenu() {
    background();
    drawImage("title", W / 2, 95, 230, 118);
    drawImage("snake", W / 2, 205, 120, 100);
    if (playerName) text(playerName.toUpperCase().slice(0, 18), W / 2, 290, 18);
    else drawImage("player", W / 2, 290, 170, 35);

    roundRect(125, 315, 310, 36, 18, C.bg, focused ? C.dark : C.border, 2);
    const shown = playerName || "Enter your name...";
    ctx.save();
    ctx.beginPath();
    ctx.rect(139, 316, 282, 34);
    ctx.clip();
    text(shown, 140, 333, playerName ? 18 : 16, C.dark, "left");
    if (focused && Math.floor(Date.now() / 500) % 2 === 0) {
      ctx.font = `${playerName ? 700 : 600} ${playerName ? 18 : 16}px Montserrat, Arial, sans-serif`;
      const caret = 140 + ctx.measureText(shown).width + 2;
      ctx.fillStyle = C.dark;
      ctx.fillRect(Math.min(caret, 418), 324, 2, 18);
    }
    ctx.restore();

    button("START", 210, 365, 140, 36, true);
    button("QUIT", 210, 412, 140, 36, false);
    if (status) text(status, W / 2, 464, 11, C.dark);
    roundRect(82, 480, 396, 190, 22, C.bg, C.border, 2);
    drawImage("top5", W / 2, 507, 140, 30);
    const players = topPlayers();
    if (!players.length) text("Be the first player!", W / 2, 565, 13, C.dark);
    players.forEach(([name, points], i) => {
      const y = 548 + i * 24;
      text(`${i + 1}.`, 108, y, 14, C.dark, "left");
      text(name.slice(0, 18), 137, y, 14, C.dark, "left");
      text(points, 452, y, 14, C.dark);
    });
  }

  function placeFood() {
    do { food = { x: Math.floor(Math.random() * COLS), y: Math.floor(Math.random() * ROWS) }; }
    while (snake.some(p => p.x === food.x && p.y === food.y));
  }
  function resetGame() {
    snake = [{ x: 10, y: 14 }, { x: 9, y: 14 }, { x: 8, y: 14 }];
    direction = { x: 1, y: 0 }; nextDirection = { x: 1, y: 0 };
    score = 0; speed = 125; paused = false; turnLocked = false; lastMove = performance.now();
    placeFood(); state = "game"; status = "";
  }
  function endGame() { saveScore(); state = "over"; }
  function step() {
    direction = { ...nextDirection };
    const head = { x: snake[0].x + direction.x, y: snake[0].y + direction.y };
    const eating = head.x === food.x && head.y === food.y;
    const body = eating ? snake : snake.slice(0, -1);
    if (head.x < 0 || head.x >= COLS || head.y < 0 || head.y >= ROWS || body.some(p => p.x === head.x && p.y === head.y)) {
      endGame(); return;
    }
    snake.unshift(head);
    if (eating) { score += 10; speed = Math.max(60, 125 - Math.floor(score / 50) * 7); placeFood(); }
    else snake.pop();
    turnLocked = false;
  }
  function setDirection(x, y) {
    if (state !== "game" || paused || turnLocked) return;
    if (x === -direction.x && y === -direction.y) return;
    nextDirection = { x, y }; turnLocked = true;
  }
  function drawGame() {
    background();
    text(playerName.toUpperCase().slice(0, 14) || "PLAYER", 25, 27, 14, C.dark, "left");
    for (let i = 0; i < 5; i++) drawImage("heart", 190 + i * 26, 44, 20, 20);
    text("POINT", 485, 25, 16, C.dark);
    text(score, 485, 57, 38, C.dark);

    roundRect(BOARD.x, BOARD.y, BOARD.w, BOARD.h, 22, C.bg, C.border, 2);
    ctx.save();
    ctx.beginPath(); ctx.roundRect(BOARD.x + 2, BOARD.y + 2, BOARD.w - 4, BOARD.h - 4, 20); ctx.clip();
    ctx.strokeStyle = "rgba(255,184,196,.38)"; ctx.lineWidth = 1;
    for (let x = 1; x < COLS; x++) {
      ctx.beginPath(); ctx.moveTo(BOARD.x + x * CELL, BOARD.y + 4); ctx.lineTo(BOARD.x + x * CELL, BOARD.y + BOARD.h - 4); ctx.stroke();
    }
    for (let y = 1; y < ROWS; y++) {
      ctx.beginPath(); ctx.moveTo(BOARD.x + 4, BOARD.y + y * CELL); ctx.lineTo(BOARD.x + BOARD.w - 4, BOARD.y + y * CELL); ctx.stroke();
    }
    ctx.restore();

    const fx = BOARD.x + food.x * CELL + CELL / 2, fy = BOARD.y + food.y * CELL + CELL / 2;
    ctx.beginPath(); ctx.arc(fx, fy, 7, 0, Math.PI * 2); ctx.fillStyle = C.purple; ctx.fill();
    snake.forEach((part, i) => {
      roundRect(BOARD.x + part.x * CELL + 1, BOARD.y + part.y * CELL + 1, CELL - 2, CELL - 2, 6, i ? C.pink : C.dark);
    });
    text("ESC TO PAUSE", 100, 724, 11, C.dark);
    drawImage("snake", W / 2, 724, 55, 42);
    text("GAIN YOUR POINT", 455, 724, 11, C.dark);
    if (paused) {
      ctx.fillStyle = "rgba(255,247,251,.86)"; ctx.fillRect(0, 0, W, H);
      roundRect(70, 285, 420, 140, 20, C.bg, C.border, 2);
      text("PAUSED", W / 2, 335, 32, C.dark);
      text("PRESS ESC TO CONTINUE", W / 2, 380, 15, C.dark);
    }
  }
  function scoreCard(label, value, y, fill) {
    roundRect(155, y, 250, 88, 28, fill, fill === C.bg ? C.border : null, 2);
    text(label, W / 2, y + 23, 13, fill === C.soft ? C.bg : C.dark);
    text(value, W / 2, y + 59, 38, C.dark);
  }
  function drawOver() {
    background();
    drawImage("over", W / 2, 140, 230, 118);
    drawImage("snake", W / 2, 270, 125, 85);
    scoreCard("SCORE", score, 350, C.soft);
    scoreCard("YOUR HIGHSCORE", highScore(playerName), 455, C.bg);
    button("PLAY AGAIN", 180, 594, 200, 36, true);
    button("MAIN MENU", 180, 650, 200, 36, false);
  }
  function frame(now) {
    if (state === "game" && !paused && now - lastMove >= speed) {
      step(); lastMove = now;
    }
    if (state === "menu") drawMenu();
    else if (state === "game") drawGame();
    else drawOver();
    requestAnimationFrame(frame);
  }

  function pointerPosition(event) {
    const r = canvas.getBoundingClientRect();
    return { x: (event.clientX - r.left) * W / r.width, y: (event.clientY - r.top) * H / r.height };
  }
  canvas.addEventListener("pointerdown", event => {
    canvas.focus();
    const p = pointerPosition(event);
    if (state === "menu") {
      focused = p.x >= 115 && p.x <= 445 && p.y >= 305 && p.y <= 360;
      if (p.x >= 195 && p.x <= 365 && p.y >= 355 && p.y <= 411) {
        if (playerName.trim()) resetGame(); else { focused = true; status = "Ketik nama dulu untuk mulai."; }
      } else if (p.x >= 195 && p.x <= 365 && p.y >= 405 && p.y <= 455) {
        window.close(); status = "Kamu bisa menutup tab ini untuk keluar.";
      }
    } else if (state === "over") {
      if (p.x >= 170 && p.x <= 390 && p.y >= 585 && p.y <= 635) resetGame();
      else if (p.x >= 170 && p.x <= 390 && p.y >= 642 && p.y <= 700) { state = "menu"; paused = false; }
    } else if (state === "game" && event.pointerType !== "touch" && p.y > BOARD.y && p.y < BOARD.y + BOARD.h) {
      const dx = p.x - (BOARD.x + BOARD.w / 2), dy = p.y - (BOARD.y + BOARD.h / 2);
      if (Math.abs(dx) > Math.abs(dy)) setDirection(dx > 0 ? 1 : -1, 0);
      else setDirection(0, dy > 0 ? 1 : -1);
    }
  });
  canvas.addEventListener("pointermove", () => {});
  canvas.addEventListener("touchstart", event => {
    if (event.touches.length) touchStart = { x: event.touches[0].clientX, y: event.touches[0].clientY };
  }, { passive: true });
  canvas.addEventListener("touchend", event => {
    if (!touchStart || !event.changedTouches.length || state !== "game") return;
    const t = event.changedTouches[0], dx = t.clientX - touchStart.x, dy = t.clientY - touchStart.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) > 20) {
      if (Math.abs(dx) > Math.abs(dy)) setDirection(dx > 0 ? 1 : -1, 0);
      else setDirection(0, dy > 0 ? 1 : -1);
    }
    touchStart = null;
  }, { passive: true });

  window.addEventListener("keydown", event => {
    if (state === "menu" && focused) {
      if (event.key === "Enter") { if (playerName.trim()) resetGame(); }
      else if (event.key === "Backspace") playerName = playerName.slice(0, -1);
      else if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && playerName.length < 18) playerName += event.key;
      event.preventDefault(); return;
    }
    if (state === "game") {
      if (event.key === "Escape") { paused = !paused; if (!paused) lastMove = performance.now(); event.preventDefault(); }
      else if (event.key === "ArrowUp" || event.key.toLowerCase() === "w") setDirection(0, -1);
      else if (event.key === "ArrowDown" || event.key.toLowerCase() === "s") setDirection(0, 1);
      else if (event.key === "ArrowLeft" || event.key.toLowerCase() === "a") setDirection(-1, 0);
      else if (event.key === "ArrowRight" || event.key.toLowerCase() === "d") setDirection(1, 0);
      if (event.key.startsWith("Arrow")) event.preventDefault();
    }
  });
  window.addEventListener("blur", () => { if (state === "game") paused = true; });
  Promise.resolve(fontReady).finally(() => requestAnimationFrame(frame));
})();
