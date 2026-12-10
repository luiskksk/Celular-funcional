const screens = {
  home: document.getElementById("home-screen"),
  calculator: document.getElementById("calculator-screen"),
  messages: document.getElementById("messages-screen"),
  snake: document.getElementById("snake-screen"),
  dogpacman: document.getElementById("dogpacman-screen")
};

function openScreen(name) {
  Object.values(screens).forEach(screen => screen.classList.add("hidden"));
  if (!screens[name]) { console.error("Tela não encontrada:", name); return; }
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
      tela.style.backgroundImage = 'linear-gradient(180deg, #07101a55, #07101a88), url("' + salvo.url.replace(/["\\\\]/g, "") + '")';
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


// Organização dos aplicativos nas páginas iniciais.
const APP_ORDER_KEY = "meu-celular-apps-v2";
const appGrids = [...document.querySelectorAll(".home-page .app-grid")];
const secondPageEmpty = document.getElementById("second-page-empty");
let appHoldTimer = null;
let pendingAppHold = null;
let appDrag = null;
let suppressAppClick = false;

function updateEmptyPage() {
  if (secondPageEmpty) {
    secondPageEmpty.hidden = !!appGrids[1].querySelector(".app-button");
  }
}

<<<<<<< HEAD
function saveAppOrder() {
  const order = appGrids.map(grid => [...grid.querySelectorAll(".app-button")].map(app => app.dataset.open));
=======
function getAppKey(app) {
  return app.dataset.appId || app.dataset.open || app.getAttribute("href");
}

function saveAppOrder() {
  const order = appGrids.map(grid =>
    [...grid.querySelectorAll(".app-button")].map(getAppKey).filter(Boolean)
  );
>>>>>>> 76dc682b1bdf13c584fefae072a1b5f34e9cf799
  localStorage.setItem(APP_ORDER_KEY, JSON.stringify(order));
  updateEmptyPage();
}

function restoreAppOrder() {
  let saved;
  try { saved = JSON.parse(localStorage.getItem(APP_ORDER_KEY)); } catch {}
<<<<<<< HEAD
  const apps = new Map([...document.querySelectorAll(".app-button[data-open]")].map(app => [app.dataset.open, app]));
  if (Array.isArray(saved)) {
    saved.forEach((page, index) => {
      if (!appGrids[index] || !Array.isArray(page)) return;
      page.forEach(name => {
        if (apps.has(name)) {
          appGrids[index].appendChild(apps.get(name));
          apps.delete(name);
=======
  const apps = new Map(
    [...document.querySelectorAll(".home-page .app-button")]
      .map(app => [getAppKey(app), app])
      .filter(([key]) => Boolean(key))
  );

  if (Array.isArray(saved)) {
    saved.forEach((page, index) => {
      if (!appGrids[index] || !Array.isArray(page)) return;
      page.forEach(key => {
        if (apps.has(key)) {
          appGrids[index].appendChild(apps.get(key));
          apps.delete(key);
>>>>>>> 76dc682b1bdf13c584fefae072a1b5f34e9cf799
        }
      });
    });
  }
<<<<<<< HEAD
  apps.forEach(app => appGrids[0].appendChild(app));
=======

  // Apps novos ou antigos que ainda não aparecem no histórico ficam
  // na página em que já estão no HTML, sem serem jogados para a primeira.
>>>>>>> 76dc682b1bdf13c584fefae072a1b5f34e9cf799
  updateEmptyPage();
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
  const x = event.clientX;
  const y = event.clientY;
  pendingAppHold = { app, x, y };
  appHoldTimer = setTimeout(() => {
    if (!pendingAppHold || pendingAppHold.app !== app) return;
    const ghost = app.cloneNode(true);
    ghost.classList.add("app-drag-ghost");
    ghost.style.position = "fixed";
    ghost.style.left = x + "px";
    ghost.style.top = y + "px";
    ghost.style.width = app.getBoundingClientRect().width + "px";
    document.body.appendChild(ghost);
    appDrag = { app, ghost, pointerId: event.pointerId };
    app.classList.add("is-being-dragged");
    homeScreen.classList.add("is-editing");
    clearAppHold();
  }, 420);
}

<<<<<<< HEAD
document.querySelectorAll(".app-button[data-open]").forEach(app => {
=======
document.querySelectorAll(".home-page .app-button").forEach(app => {
>>>>>>> 76dc682b1bdf13c584fefae072a1b5f34e9cf799
  app.addEventListener("pointerdown", startAppHold);
  app.addEventListener("pointermove", event => {
    if (pendingAppHold?.app === app &&
        Math.hypot(event.clientX - pendingAppHold.x, event.clientY - pendingAppHold.y) > 10) {
      clearAppHold();
    }
  });
  app.addEventListener("pointerup", clearAppHold);
  app.addEventListener("pointercancel", clearAppHold);
});

function moveDraggedApp(event) {
  if (!appDrag) return;
  const { app, ghost } = appDrag;
  ghost.style.left = event.clientX + "px";
  ghost.style.top = event.clientY + "px";

  const bounds = homeScreen.getBoundingClientRect();
  if (event.clientX > bounds.right - 28 && homePage === 0) showHomePage(1);
  if (event.clientX < bounds.left + 28 && homePage === 1) showHomePage(0);

  const under = document.elementFromPoint(event.clientX, event.clientY);
  const grid = under?.closest(".app-grid");
  appGrids.forEach(item => item.classList.toggle("drag-target", item === grid));
  if (!grid) return;

  const others = [...grid.querySelectorAll(".app-button")].filter(item => item !== app);
  const target = others.find(item => {
    const r = item.getBoundingClientRect();
    const midY = r.top + r.height / 2;
    const midX = r.left + r.width / 2;
    return event.clientY < midY || (Math.abs(event.clientY - midY) < r.height / 2 && event.clientX < midX);
  });
  if (target) grid.insertBefore(app, target);
  else grid.appendChild(app);
}

document.addEventListener("pointermove", event => {
  if (appDrag) moveDraggedApp(event);
});

function finishAppDrag() {
  clearAppHold();
  if (!appDrag) return;
  appDrag.app.classList.remove("is-being-dragged");
  appDrag.ghost.remove();
  appGrids.forEach(grid => grid.classList.remove("drag-target"));
  homeScreen.classList.remove("is-editing");
  saveAppOrder();
  suppressAppClick = true;
  setTimeout(() => { suppressAppClick = false; }, 180);
  appDrag = null;
}

document.addEventListener("pointerup", finishAppDrag);
document.addEventListener("pointercancel", finishAppDrag);
document.addEventListener("click", event => {
  if (suppressAppClick && event.target.closest(".app-button")) {
    event.preventDefault();
    event.stopImmediatePropagation();
  }
}, true);

restoreAppOrder();
