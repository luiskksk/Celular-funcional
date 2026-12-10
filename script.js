const screens = {
  home: document.getElementById("home-screen"),
  calculator: document.getElementById("calculator-screen"),
  messages: document.getElementById("messages-screen"),
  snake: document.getElementById("snake-screen")
};

function openScreen(name) {
  Object.values(screens).forEach(screen => screen.classList.add("hidden"));
  screens[name].classList.remove("hidden");
}

document.querySelectorAll("[data-open]").forEach(button => {
  button.addEventListener("click", () => openScreen(button.dataset.open));
});

document.querySelectorAll("[data-home]").forEach(button => {
  button.addEventListener("click", () => openScreen("home"));
});

// Papel de parede escolhido na galeria Wallsy
function aplicarPapelDeParede() {
  const tela = document.getElementById("home-screen");
  try {
    const salvo = JSON.parse(localStorage.getItem("meu-celular-wallpaper") || "null");
    if (salvo && salvo.url) {
      tela.style.backgroundImage = 'linear-gradient(180deg, #07101a55, #07101a88), url("' + salvo.url.replace(/["\\]/g, "") + '")';
      tela.style.backgroundSize = "cover";
      tela.style.backgroundPosition = "center";
      tela.style.backgroundRepeat = "no-repeat";
    }
  } catch (erro) {
    console.warn("Não foi possível carregar o papel de parede salvo.", erro);
  }
}
aplicarPapelDeParede();

// Relógio e data
function updateClock() {
  const now = new Date();
  document.getElementById("status-time").textContent =
    now.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  document.getElementById("home-date").textContent =
    now.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" });
}
updateClock();
setInterval(updateClock, 1000);

// Calculadora
const result = document.getElementById("calc-result");
const history = document.getElementById("calc-history");
let expression = "";
let finished = false;

function showExpression() {
  result.textContent = expression || "0";
}

function calculate() {
  if (!expression) return;
  try {
    const safeExpression = expression
      .replaceAll("×", "*")
      .replaceAll("÷", "/")
      .replace(/%/g, "/100");

    if (!/^[0-9+*/.()\- ]+$/.test(safeExpression)) throw new Error("Expressão inválida");
    const answer = Function('"use strict"; return (' + safeExpression + ')')();
    if (!Number.isFinite(answer)) throw new Error("Conta inválida");

    history.textContent = expression + " =";
    expression = String(Number(answer.toFixed(10)));
    result.textContent = expression;
    finished = true;
  } catch {
    result.textContent = "Erro";
    expression = "";
  }
}

document.querySelector(".calc-keys").addEventListener("click", event => {
  const button = event.target.closest("button");
  if (!button) return;

  const action = button.dataset.action;
  const value = button.dataset.value;

  if (action === "clear") {
    expression = "";
    history.textContent = "";
    finished = false;
    showExpression();
    return;
  }
  if (action === "delete") {
    expression = expression.slice(0, -1);
    finished = false;
    showExpression();
    return;
  }
  if (action === "calculate") {
    calculate();
    return;
  }
  if (value) {
    if (finished && /[0-9.]/.test(value)) {
      expression = "";
      history.textContent = "";
    }
    finished = false;
    expression += value;
    showExpression();
  }
});

// Mensagens: histórico salvo no próprio navegador
const STORAGE_KEY = "meu-celular-mensagens";
const chatMessages = document.getElementById("chat-messages");
const messageForm = document.getElementById("message-form");
const messageInput = document.getElementById("message-input");

function getMessages() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

function renderMessages() {
  const messages = getMessages();
  chatMessages.innerHTML = "";

  if (messages.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty-chat";
    empty.textContent = "Suas mensagens aparecerão aqui.";
    chatMessages.appendChild(empty);
    return;
  }

  messages.forEach(message => {
    const bubble = document.createElement("div");
    bubble.className = "message mine";

    const content = document.createElement("div");
    content.textContent = message.text;

    const time = document.createElement("time");
    time.textContent = message.time;

    bubble.append(content, time);
    chatMessages.appendChild(bubble);
  });

  chatMessages.scrollTop = chatMessages.scrollHeight;
}

messageForm.addEventListener("submit", event => {
  event.preventDefault();
  const text = messageInput.value.trim();
  if (!text) return;

  const messages = getMessages();
  messages.push({
    text,
    time: new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })
  });

  localStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
  messageInput.value = "";
  renderMessages();
});

document.getElementById("new-chat").addEventListener("click", () => {
  const confirmed = confirm("Deseja apagar o histórico desta conversa?");
  if (!confirmed) return;
  localStorage.removeItem(STORAGE_KEY);
  renderMessages();
});

renderMessages();


// Navegação entre páginas da tela inicial por clique segurado e arrasto.
const homeScreen = document.getElementById("home-screen");
const homePages = document.getElementById("home-pages");
const pageDots = document.querySelectorAll(".home-page-indicator span");
let homePage = 0;
let dragStartX = 0;
let dragStartY = 0;
let draggingHome = false;

function showHomePage(page) {
  homePage = Math.max(0, Math.min(1, page));
  homePages.style.transform = `translateX(-${homePage * 50}%)`;
  pageDots.forEach((dot, index) => dot.classList.toggle("active", index === homePage));
}

homeScreen.addEventListener("pointerdown", event => {
  if (event.button !== 0 || event.target.closest(".app-button, button, a")) return;
  dragStartX = event.clientX;
  dragStartY = event.clientY;
  draggingHome = true;
  homeScreen.classList.add("is-dragging");
  homeScreen.setPointerCapture(event.pointerId);
});

homeScreen.addEventListener("pointermove", event => {
  if (!draggingHome) return;
  const deltaX = event.clientX - dragStartX;
  const deltaY = event.clientY - dragStartY;
  if (Math.abs(deltaY) > Math.abs(deltaX) + 12) {
    draggingHome = false;
    homeScreen.classList.remove("is-dragging");
    return;
  }
  const offset = Math.max(-1, Math.min(0, -homePage + deltaX / homeScreen.clientWidth));
  homePages.style.transform = `translateX(${offset * 50}%)`;
});

function finishHomeDrag(event) {
  if (!draggingHome) return;
  const deltaX = event.clientX - dragStartX;
  if (Math.abs(deltaX) > 45) showHomePage(homePage + (deltaX < 0 ? 1 : -1));
  else showHomePage(homePage);
  draggingHome = false;
  homeScreen.classList.remove("is-dragging");
}

homeScreen.addEventListener("pointerup", finishHomeDrag);
homeScreen.addEventListener("pointercancel", () => {
  draggingHome = false;
  homeScreen.classList.remove("is-dragging");
  showHomePage(homePage);
});


// Organização dos apps: segure, arraste e solte para mudar de posição/página.
const APP_ORDER_KEY = "meu-celular-apps-v1";
const appGrids = [...document.querySelectorAll("[data-app-grid], .app-grid")];
const secondPageEmpty = document.getElementById("second-page-empty");
let appHoldTimer = null;
let pendingAppHold = null;
let appDrag = null;
let suppressAppClick = false;

function saveAppOrder() {
  const order = appGrids.map(grid => [...grid.querySelectorAll(".app-button")].map(app => app.dataset.open));
  localStorage.setItem(APP_ORDER_KEY, JSON.stringify(order));
  if (secondPageEmpty) {
    secondPageEmpty.style.display = appGrids[1]?.querySelector(".app-button") ? "none" : "";
  }
}

function restoreAppOrder() {
  let saved;
  try { saved = JSON.parse(localStorage.getItem(APP_ORDER_KEY)); } catch {}
  if (!Array.isArray(saved)) { saveAppOrder(); return; }
  const apps = new Map([...document.querySelectorAll(".app-button[data-open]")].map(app => [app.dataset.open, app]));
  saved.forEach((page, index) => {
    const grid = appGrids[index];
    if (!grid || !Array.isArray(page)) return;
    page.forEach(name => { if (apps.has(name)) grid.appendChild(apps.get(name)); });
  });
  apps.forEach(app => appGrids[0].appendChild(app));
  saveAppOrder();
}

function clearAppHold() {
  clearTimeout(appHoldTimer);
  appHoldTimer = null;
  pendingAppHold = null;
}

function startAppHold(event) {
  if (event.button !== undefined && event.button !== 0) return;
  const app = event.currentTarget;
  clearAppHold();
  const startX = event.clientX;
  const startY = event.clientY;
  pendingAppHold = { app, startX, startY };
  appHoldTimer = setTimeout(() => {
    appDrag = { app, pointerId: event.pointerId, startX, startY, moved: false };
    app.classList.add("is-being-dragged");
    const ghost = app.cloneNode(true);
    ghost.classList.add("app-drag-ghost");
    ghost.style.left = startX + "px";
    ghost.style.top = startY + "px";
    ghost.style.width = app.getBoundingClientRect().width + "px";
    document.body.appendChild(ghost);
    appDrag.ghost = ghost;
    appDrag.moved = true;
  }, 260);
}

document.querySelectorAll(".app-button").forEach(app => {
  app.addEventListener("pointerdown", startAppHold);
  app.addEventListener("pointerup", clearAppHold);
  app.addEventListener("pointercancel", clearAppHold);
  app.addEventListener("pointermove", event => {
    if (appDrag && appDrag.app === app) moveDraggedApp(event);
    else if (pendingAppHold?.app === app && Math.hypot(event.clientX - pendingAppHold.startX, event.clientY - pendingAppHold.startY) > 12) clearAppHold();
  });
});

function moveDraggedApp(event) {
  if (!appDrag) return;
  const { ghost, app } = appDrag;
  ghost.style.left = event.clientX + "px";
  ghost.style.top = event.clientY + "px";
  const under = document.elementFromPoint(event.clientX, event.clientY);
  const grid = under?.closest(".app-grid");
  appGrids.forEach(item => item.classList.toggle("drag-target", item === grid));
  if (!grid) return;
  const siblings = [...grid.querySelectorAll(".app-button")].filter(item => item !== app);
  const target = siblings.find(item => {
    const r = item.getBoundingClientRect();
    return event.clientY < r.bottom && event.clientX < r.left + r.width / 2;
  });
  if (target) grid.insertBefore(app, target);
  else grid.appendChild(app);
  appDrag.moved = true;
}

document.addEventListener("pointermove", event => {
  if (appDrag) moveDraggedApp(event);
});

document.addEventListener("pointerup", () => {
  clearAppHold();
  if (!appDrag) return;
  appDrag.app.classList.remove("is-being-dragged");
  appDrag.ghost.remove();
  appGrids.forEach(grid => grid.classList.remove("drag-target"));
  saveAppOrder();
  suppressAppClick = true;
  setTimeout(() => { suppressAppClick = false; }, 100);
  appDrag = null;
});

document.addEventListener("click", event => {
  if (suppressAppClick && event.target.closest(".app-button")) {
    event.preventDefault();
    event.stopImmediatePropagation();
  }
}, true);

restoreAppOrder();

document.addEventListener("pointercancel", () => { if (appDrag) { appDrag.app.classList.remove("is-being-dragged"); appDrag.ghost.remove(); appDrag = null; appGrids.forEach(grid => grid.classList.remove("drag-target")); } });
