(() => {
  const canvas = document.getElementById("volley-canvas");
  if (!canvas) return;

  const ctx = canvas.getContext("2d");
  const W = canvas.width;
  const H = canvas.height;
  const FLOOR = 258;
  const NET_X = W / 2;
  const NET_TOP = 132;
  const GRAVITY = 0.28;
  const keys = { a: false, d: false, w: false, s: false };

  const playerScoreEl = document.getElementById("volley-player-score");
  const cpuScoreEl = document.getElementById("volley-cpu-score");
  const overlay = document.getElementById("volley-overlay");
  const overlayEmoji = document.getElementById("volley-overlay-emoji");
  const overlayTitle = document.getElementById("volley-overlay-title");
  const overlayText = document.getElementById("volley-overlay-text");
  const startBtn = document.getElementById("volley-start");
  const screen = document.getElementById("volleyball-screen");

  let player;
  let cpu;
  let ball;
  let playerScore = 0;
  let cpuScore = 0;
  let running = false;
  let animation = 0;
  let previousTime = 0;
  let accumulator = 0;
  let frame = 0;
  let pointPause = 0;
  let matchOver = false;

  function makePlayer(x, color, isCpu = false) {
    return {
      x, y: FLOOR, vx: 0, vy: 0, color, isCpu,
      onGround: true, diveTime: 0, diveCooldown: 0,
      hitCooldown: 0, facing: isCpu ? -1 : 1
    };
  }

  function updateScore() {
    playerScoreEl.textContent = playerScore;
    cpuScoreEl.textContent = cpuScore;
  }

  function showOverlay(emoji, title, message, buttonText) {
    overlayEmoji.textContent = emoji;
    overlayTitle.textContent = title;
    overlayText.textContent = message;
    startBtn.textContent = buttonText;
    overlay.classList.remove("is-hidden");
  }

  function hideOverlay() {
    overlay.classList.add("is-hidden");
  }

  function resetRally(direction = 1) {
    player = makePlayer(72, "#e87936");
    cpu = makePlayer(288, "#3989c9", true);
    ball = {
      x: W / 2,
      y: 100,
      vx: direction * 2.4,
      vy: -1.5,
      r: 9,
      rotation: 0,
      lastHit: ""
    };
    pointPause = 34;
    clearKeys();
    draw();
  }

  function resetMatch() {
    playerScore = 0;
    cpuScore = 0;
    matchOver = false;
    updateScore();
    resetRally(1);
  }

  function clearKeys() {
    Object.keys(keys).forEach(key => { keys[key] = false; });
  }

  function startMatch() {
    if (running) return;
    if (matchOver) resetMatch();
    running = true;
    previousTime = 0;
    accumulator = 0;
    hideOverlay();
    cancelAnimationFrame(animation);
    animation = requestAnimationFrame(loop);
  }

  function finishMatch() {
    running = false;
    matchOver = true;
    cancelAnimationFrame(animation);
    clearKeys();
    const won = playerScore > cpuScore;
    showOverlay(
      won ? "🏆" : "🏐",
      won ? "Você venceu!" : "Fim de partida",
      won ? "Mandou muito bem! A quadra é tua." : "A CPU ganhou desta vez. Tente outra partida!",
      "Jogar novamente"
    );
  }

  function scorePoint(winner) {
    if (winner === "player") playerScore++;
    else cpuScore++;
    updateScore();

    if (playerScore >= 5 || cpuScore >= 5) {
      finishMatch();
      return;
    }

    // Quem marcou saca na direção do adversário.
    resetRally(winner === "player" ? 1 : -1);
  }

  function jump(p) {
    if (!p.onGround) return;
    p.vy = -8.1;
    p.onGround = false;
  }

  function dive(p) {
    if (!p.onGround || p.diveCooldown > 0) return;
    p.diveTime = 15;
    p.diveCooldown = 52;
    p.vx = p.facing * 5.2;
    p.vy = -1.8;
    p.onGround = false;
  }

  function updateHuman() {
    const acceleration = keys.s ? 0.72 : 0.58;
    if (keys.a) {
      player.vx -= acceleration;
      player.facing = -1;
    }
    if (keys.d) {
      player.vx += acceleration;
      player.facing = 1;
    }
    if (keys.w && player.onGround) jump(player);
    player.vx *= keys.a || keys.d ? 0.88 : 0.78;
    player.vx = Math.max(-3.7, Math.min(3.7, player.vx));
  }

  function updateCpu() {
    const onCpuSide = ball.x > NET_X - 8;
    let target = 285;

    if (onCpuSide) {
      target = Math.max(205, Math.min(335, ball.x + ball.vx * 5));
    }

    const difference = target - cpu.x;
    cpu.vx += Math.max(-0.5, Math.min(0.5, difference * 0.035));
    cpu.vx *= 0.86;
    cpu.vx = Math.max(-2.8, Math.min(2.8, cpu.vx));
    cpu.facing = cpu.vx < -0.1 ? -1 : cpu.vx > 0.1 ? 1 : cpu.facing;

    if (onCpuSide && ball.y < 205 && Math.abs(ball.x - cpu.x) < 58 && cpu.onGround) {
      jump(cpu);
    }
    if (onCpuSide && ball.y > 205 && Math.abs(ball.x - cpu.x) < 43 && cpu.onGround && cpu.diveCooldown <= 0) {
      dive(cpu);
    }
  }

  function movePlayer(p) {
    p.x += p.vx;
    p.x = Math.max(p.isCpu ? NET_X + 17 : 17, Math.min(p.isCpu ? W - 17 : NET_X - 17, p.x));

    p.y += p.vy;
    p.vy += GRAVITY;

    if (p.y >= FLOOR) {
      p.y = FLOOR;
      p.vy = 0;
      p.onGround = true;
      p.diveTime = 0;
    }

    if (p.diveTime > 0) p.diveTime--;
    if (p.diveCooldown > 0) p.diveCooldown--;
    if (p.hitCooldown > 0) p.hitCooldown--;
  }

  function hitPlayer(p) {
    if (p.hitCooldown > 0) return;

    const centerX = p.x + (p.diveTime > 0 ? p.facing * 10 : 0);
    const centerY = p.y - (p.diveTime > 0 ? 23 : 28);
    const dx = ball.x - centerX;
    const dy = ball.y - centerY;
    const radius = p.diveTime > 0 ? 34 : 27;

    if (dx * dx + dy * dy > (radius + ball.r) ** 2) return;

    const direction = p.isCpu ? -1 : 1;
    const jumpBonus = p.y < FLOOR - 8 ? 1.1 : 0;
    const movementBonus = Math.min(1.4, Math.abs(p.vx) * 0.22);

    ball.vx = direction * (3.0 + movementBonus + Math.random() * 0.45);
    ball.vy = -5.2 - jumpBonus - Math.random() * 0.7;
    ball.x = centerX + direction * (radius + ball.r + 1);
    ball.y = centerY - 5;
    ball.lastHit = p.isCpu ? "cpu" : "player";
    p.hitCooldown = 13;
  }

  function updateBall() {
    ball.x += ball.vx;
    ball.y += ball.vy;
    ball.vy += GRAVITY * 0.72;
    ball.vx *= 0.999;
    ball.rotation += ball.vx * 0.035;

    if (ball.x - ball.r < 7) {
      ball.x = 7 + ball.r;
      ball.vx = Math.abs(ball.vx) * 0.82;
    }
    if (ball.x + ball.r > W - 7) {
      ball.x = W - 7 - ball.r;
      ball.vx = -Math.abs(ball.vx) * 0.82;
    }
    if (ball.y - ball.r < 7) {
      ball.y = 7 + ball.r;
      ball.vy = Math.abs(ball.vy) * 0.78;
    }

    // A rede só bloqueia a bola quando ela cruza a altura da própria rede.
    const crossedNet = Math.abs(ball.x - NET_X) <= ball.r + 3;
    if (crossedNet && ball.y + ball.r > NET_TOP && ball.y < FLOOR) {
      if (ball.vx > 0) ball.x = NET_X - ball.r - 3;
      else ball.x = NET_X + ball.r + 3;
      ball.vx *= -0.72;
      ball.vy = Math.min(ball.vy, -0.8);
    }

    if (ball.y + ball.r >= FLOOR) {
      scorePoint(ball.x < NET_X ? "cpu" : "player");
      return;
    }

    hitPlayer(player);
    hitPlayer(cpu);
  }

  function update() {
    if (pointPause > 0) {
      pointPause--;
      return;
    }
    updateHuman();
    updateCpu();
    movePlayer(player);
    movePlayer(cpu);
    updateBall();
  }

  function drawCourt() {
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, "#b9e8f3");
    sky.addColorStop(0.58, "#e8f1d4");
    sky.addColorStop(1, "#e9bd83");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = "#fff1bd";
    ctx.beginPath();
    ctx.arc(305, 42, 20, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#f3d19a";
    ctx.fillRect(0, FLOOR, W, H - FLOOR);

    ctx.strokeStyle = "#fff7e8";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(8, FLOOR - 1);
    ctx.lineTo(W - 8, FLOOR - 1);
    ctx.moveTo(8, FLOOR + 2);
    ctx.lineTo(8, H);
    ctx.moveTo(W - 8, FLOOR + 2);
    ctx.lineTo(W - 8, H);
    ctx.stroke();

    // Rede e postes.
    ctx.strokeStyle = "#fffdf5";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(NET_X, FLOOR);
    ctx.lineTo(NET_X, NET_TOP);
    ctx.stroke();

    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 1;
    for (let y = NET_TOP + 5; y < FLOOR; y += 8) {
      ctx.beginPath();
      ctx.moveTo(NET_X - 4, y);
      ctx.lineTo(NET_X + 4, y);
      ctx.stroke();
    }
    ctx.fillStyle = "#bd7c43";
    ctx.fillRect(NET_X - 6, FLOOR - 3, 12, 5);

    ctx.fillStyle = "#98714e";
    ctx.font = "bold 8px Arial";
    ctx.textAlign = "center";
    ctx.fillText("SUA QUADRA", 88, 289);
    ctx.fillText("CPU", 272, 289);
  }

  function drawPlayer(p) {
    const lean = p.diveTime > 0 ? p.facing * 0.24 : p.vx * 0.025;
    ctx.save();
    ctx.translate(p.x, p.y - 17);
    ctx.rotate(lean);

    // Sombra no chão.
    ctx.fillStyle = "#7b573b33";
    ctx.beginPath();
    ctx.ellipse(0, 18 + Math.max(0, FLOOR - p.y), 14, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#704a34";
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-5, 8);
    ctx.lineTo(-9, 18);
    ctx.moveTo(5, 8);
    ctx.lineTo(9, 18);
    ctx.stroke();

    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.roundRect(-12, -11, 24, 24, 8);
    ctx.fill();

    ctx.fillStyle = "#f3c59d";
    ctx.beginPath();
    ctx.arc(0, -20, 9, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#543b2b";
    ctx.beginPath();
    ctx.arc(-3, -22, 1.2, 0, Math.PI * 2);
    ctx.arc(3, -22, 1.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#543b2b";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(0, -18, 2.5, 0.2, Math.PI - 0.2);
    ctx.stroke();
    ctx.restore();
  }

  function drawBall() {
    ctx.save();
    ctx.translate(ball.x, ball.y);
    ctx.rotate(ball.rotation);
    ctx.shadowColor = "#79501b55";
    ctx.shadowBlur = 5;
    ctx.fillStyle = "#fffdf5";
    ctx.beginPath();
    ctx.arc(0, 0, ball.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "#e6a33d";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, ball.r * 0.68, -1.1, 1.1);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, ball.r * 0.68, Math.PI - 0.9, Math.PI + 0.9);
    ctx.stroke();
    ctx.restore();
  }

  function draw() {
    drawCourt();
    drawPlayer(player);
    drawPlayer(cpu);
    drawBall();
  }

  function loop(time) {
    if (!running) return;
    const delta = previousTime ? Math.min(40, time - previousTime) : 16.67;
    previousTime = time;
    accumulator += delta;

    while (accumulator >= 16.67) {
      update();
      accumulator -= 16.67;
      frame++;
    }

    draw();
    animation = requestAnimationFrame(loop);
  }

  function setKey(key, pressed) {
    if (key in keys) keys[key] = pressed;
  }

  document.addEventListener("keydown", event => {
    if (screen.classList.contains("hidden")) return;
    const key = event.key.toLowerCase();
    if (!(key in keys)) return;
    event.preventDefault();

    if (key === "s" && !keys.s) dive(player);
    setKey(key, true);
  });

  document.addEventListener("keyup", event => {
    setKey(event.key.toLowerCase(), false);
  });

  document.querySelectorAll("[data-volley-key]").forEach(button => {
    const key = button.dataset.volleyKey;

    button.addEventListener("pointerdown", event => {
      event.preventDefault();
      if (key === "s") dive(player);
      setKey(key, true);
      button.setPointerCapture(event.pointerId);
    });

    ["pointerup", "pointercancel", "lostpointercapture"].forEach(type => {
      button.addEventListener(type, () => setKey(key, false));
    });
  });

  startBtn.addEventListener("click", startMatch);

  document.querySelectorAll("#volleyball-screen [data-home]").forEach(button => {
    button.addEventListener("click", () => {
      running = false;
      cancelAnimationFrame(animation);
      clearKeys();
    });
  });

  window.addEventListener("blur", clearKeys);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) clearKeys();
  });

  resetMatch();
  showOverlay(
    "🏐",
    "Bora pra quadra!",
    "A/D movimentam, W pula e S dá um mergulho. Acerte a bola para mandar de volta!",
    "Começar partida"
  );
})();