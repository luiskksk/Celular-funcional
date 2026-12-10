(() => {
  const canvas = document.getElementById("snake-canvas");
  if (!canvas) return;

  const ctx = canvas.getContext("2d");
  const SIZE = 20;
  const CELLS = canvas.width / SIZE;
  const BEST_KEY = "snake-garden-best";
  const FRUITS = [
    { emoji: "🍎", points: 10 }, { emoji: "🍓", points: 15 },
    { emoji: "🍊", points: 12 }, { emoji: "🍇", points: 20 },
    { emoji: "🍒", points: 18 }, { emoji: "🍋", points: 14 },
    { emoji: "🍐", points: 16 }, { emoji: "🥝", points: 22 }
  ];

  const scoreEl = document.getElementById("snake-score");
  const bestEl = document.getElementById("snake-best");
  const fruitsEl = document.getElementById("snake-fruits");
  const overlay = document.getElementById("snake-overlay");
  const overlayEmoji = document.getElementById("snake-overlay-emoji");
  const overlayTitle = document.getElementById("snake-overlay-title");
  const overlayText = document.getElementById("snake-overlay-text");
  const startBtn = document.getElementById("snake-start");
  const pauseBtn = document.getElementById("snake-pause");
  const restartBtn = document.getElementById("snake-restart");

  let snake, direction, nextDirection, fruit, score, fruitCount, best;
  let timer = null;
  let running = false;
  let touchStart = null;

  try { best = Number(localStorage.getItem(BEST_KEY)) || 0; }
  catch { best = 0; }
  bestEl.textContent = String(best).padStart(3, "0");

  function randomFruit() {
    let position;
    do {
      position = { x: Math.floor(Math.random() * CELLS), y: Math.floor(Math.random() * CELLS) };
    } while (snake.some(part => part.x === position.x && part.y === position.y));
    return { ...position, type: FRUITS[Math.floor(Math.random() * FRUITS.length)] };
  }

  function reset() {
    snake = [{ x: 8, y: 10 }, { x: 7, y: 10 }, { x: 6, y: 10 }, { x: 5, y: 10 }];
    direction = { x: 1, y: 0 };
    nextDirection = { x: 1, y: 0 };
    score = 0;
    fruitCount = 0;
    fruit = randomFruit();
    updateStats();
    draw();
  }

  function updateStats() {
    scoreEl.textContent = String(score).padStart(3, "0");
    bestEl.textContent = String(best).padStart(3, "0");
    fruitsEl.textContent = fruitCount + " 🍓";
  }

  function roundedRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();
  }

  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#eaf7df";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    for (let y = 0; y < CELLS; y++) {
      for (let x = 0; x < CELLS; x++) {
        if ((x + y) % 2 === 0) {
          ctx.fillStyle = "#e3f2d8";
          ctx.fillRect(x * SIZE, y * SIZE, SIZE, SIZE);
        }
      }
    }

    ctx.font = "17px serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(fruit.type.emoji, fruit.x * SIZE + SIZE / 2, fruit.y * SIZE + SIZE / 2 + 1);

    snake.forEach((part, index) => {
      const inset = index === 0 ? 1 : 2;
      const x = part.x * SIZE + inset;
      const y = part.y * SIZE + inset;
      const size = SIZE - inset * 2;
      ctx.fillStyle = index === 0 ? "#16834c" : index % 2 ? "#42b96b" : "#31a95d";
      roundedRect(x, y, size, size, index === 0 ? 7 : 6);

      if (index === 0) {
        ctx.fillStyle = "#f7fff2";
        const eyeA = direction.x === 1 ? x + size - 5 : direction.x === -1 ? x + 4 : x + 5;
        const eyeB = direction.x === 1 ? x + size - 5 : direction.x === -1 ? x + 4 : x + size - 5;
        const eyeY = direction.y === 1 ? y + size - 5 : direction.y === -1 ? y + 4 : y + 5;
        const eyeYB = direction.y === 0 ? y + size - 5 : eyeY;
        ctx.beginPath(); ctx.arc(eyeA, eyeY, 2, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(eyeB, eyeYB, 2, 0, Math.PI * 2); ctx.fill();
      }
    });
  }

  function stopTimer() {
    if (timer) clearInterval(timer);
    timer = null;
  }

  function showOverlay(emoji, title, message, buttonText) {
    overlayEmoji.textContent = emoji;
    overlayTitle.textContent = title;
    overlayText.textContent = message;
    startBtn.innerHTML = buttonText + " <span>→</span>";
    overlay.classList.remove("is-hidden");
  }

  function start() {
    if (running) return;
    if (!snake) reset();
    running = true;
    overlay.classList.add("is-hidden");
    pauseBtn.disabled = false;
    pauseBtn.textContent = "Ⅱ Pausar";
    stopTimer();
    timer = setInterval(step, Math.max(75, 145 - Math.floor(score / 50) * 5));
  }

  function pause() {
    if (!running) return;
    running = false;
    stopTimer();
    pauseBtn.textContent = "▶ Continuar";
    showOverlay("🌿", "Pausa no jardim", "A cobrinha está descansando. Quando quiser, continuamos!", "Continuar");
  }

  function gameOver() {
    running = false;
    stopTimer();
    pauseBtn.disabled = true;
    if (score > best) {
      best = score;
      try { localStorage.setItem(BEST_KEY, String(best)); } catch {}
    }
    updateStats();
    showOverlay("💚", "Fim de jogo!", "Você fez " + score + " pontos e encontrou " + fruitCount + " frutinhas.", "Jogar de novo");
  }

  function step() {
    direction = nextDirection;
    const head = { x: snake[0].x + direction.x, y: snake[0].y + direction.y };
    const ate = head.x === fruit.x && head.y === fruit.y;
    const body = ate ? snake : snake.slice(0, -1);

    if (head.x < 0 || head.y < 0 || head.x >= CELLS || head.y >= CELLS ||
        body.some(part => part.x === head.x && part.y === head.y)) {
      gameOver();
      return;
    }

    snake.unshift(head);
    if (ate) {
      score += fruit.type.points;
      fruitCount++;
      fruit = randomFruit();
      if (score > best) {
        best = score;
        try { localStorage.setItem(BEST_KEY, String(best)); } catch {}
      }
      updateStats();
      stopTimer();
      timer = setInterval(step, Math.max(75, 145 - Math.floor(score / 50) * 5));
    } else {
      snake.pop();
    }
    draw();
  }

  function changeDirection(name) {
    const map = {
      up: { x: 0, y: -1 }, down: { x: 0, y: 1 },
      left: { x: -1, y: 0 }, right: { x: 1, y: 0 }
    };
    const wanted = map[name];
    if (!wanted) return;
    if (wanted.x === -direction.x && wanted.y === -direction.y) return;
    nextDirection = wanted;
    if (!running && !overlay.classList.contains("is-hidden")) return;
  }

  startBtn.addEventListener("click", () => {
    if (snake && !running && pauseBtn.textContent.includes("Continuar") &&
        overlayTitle.textContent === "Pausa no jardim") {
      start();
    } else {
      reset();
      start();
    }
  });

  pauseBtn.addEventListener("click", () => {
    if (running) pause();
    else if (snake) start();
  });

  restartBtn.addEventListener("click", () => {
    stopTimer();
    running = false;
    reset();
    pauseBtn.disabled = true;
    pauseBtn.textContent = "Ⅱ Pausar";
    showOverlay("🌼", "Prontinha?", "Uma nova rodada está esperando por você.", "Começar");
  });

  document.querySelectorAll("[data-direction]").forEach(button => {
    button.addEventListener("click", () => changeDirection(button.dataset.direction));
  });

  document.addEventListener("keydown", event => {
    const keys = { ArrowUp: "up", w: "up", ArrowDown: "down", s: "down",
      ArrowLeft: "left", a: "left", ArrowRight: "right", d: "right" };
    const wanted = keys[event.key];
    if (wanted && !document.getElementById("snake-screen").classList.contains("hidden")) {
      event.preventDefault();
      changeDirection(wanted);
    }
    if (event.code === "Space" && !document.getElementById("snake-screen").classList.contains("hidden")) {
      event.preventDefault();
      if (running) pause(); else if (snake) start();
    }
  });

  canvas.addEventListener("pointerdown", event => {
    touchStart = { x: event.clientX, y: event.clientY };
  });
  canvas.addEventListener("pointerup", event => {
    if (!touchStart) return;
    const dx = event.clientX - touchStart.x;
    const dy = event.clientY - touchStart.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) > 18) {
      changeDirection(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : (dy > 0 ? "down" : "up"));
    }
    touchStart = null;
  });

  document.querySelectorAll("[data-home]").forEach(button => {
    button.addEventListener("click", () => {
      running = false;
      stopTimer();
      pauseBtn.disabled = true;
      pauseBtn.textContent = "▶ Continuar";
      showOverlay("🌿", "Pausa no jardim", "Sua partida ficou pausada. Toque em continuar quando voltar.", "Continuar");
    });
  });

  reset();
  showOverlay("🌼", "Bem-vinda ao jardim!", "Pegue as frutas e tente bater seu recorde.", "Jogar agora");
})();