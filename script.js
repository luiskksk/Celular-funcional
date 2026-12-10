const screens = {
  home: document.getElementById("home-screen"),
  calculator: document.getElementById("calculator-screen"),
  messages: document.getElementById("messages-screen"),
  snake: document.getElementById("snake-screen"),
  dogpacman: document.getElementById("dogpacman-screen")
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
  if (secondPageEmpty && appGrids[1]) {
    secondPageEmpty.hidden = !!appGrids[1].querySelector(".app-button");
  }
}

function getAppKey(app) {
  return app.dataset.appId || app.dataset.open || app.getAttribute("href");
}

function saveAppOrder() {
  const order = appGrids.map(grid =>
    [...grid.querySelectorAll(".app-button")].map(getAppKey).filter(Boolean)
  );
  localStorage.setItem(APP_ORDER_KEY, JSON.stringify(order));
  updateEmptyPage();
}

function restoreAppOrder() {
  let saved;
  try { saved = JSON.parse(localStorage.getItem(APP_ORDER_KEY)); } catch {}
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
        }
      });
    });
  }

  updateEmptyPage();
  saveAppOrder();
}

function clearAppHold() {
  clearTimeout(appHoldTimer);
  appHoldTimer = null;
  pendingAppHold = null;
}

function startAppHold(event) {
  if (event.button !== 0 || !event.isPrimary || appDrag) return;

  const app = event.currentTarget;
  clearAppHold();
  pendingAppHold = {
    app,
    pointerId: event.pointerId,
    startX: event.clientX,
    startY: event.clientY
  };

  appHoldTimer = setTimeout(() => {
    if (!pendingAppHold || pendingAppHold.app !== app) return;

    const rect = app.getBoundingClientRect();
    const ghost = app.cloneNode(true);
    ghost.classList.add("app-drag-ghost");
    ghost.style.left = pendingAppHold.startX + "px";
    ghost.style.top = pendingAppHold.startY + "px";
    ghost.style.width = rect.width + "px";
    document.body.appendChild(ghost);

    appDrag = {
      app,
      ghost,
      pointerId: pendingAppHold.pointerId
    };
    app.classList.add("is-being-dragged");
    homeScreen.classList.add("is-editing");
    pendingAppHold = null;
    appHoldTimer = null;
  }, 380);
}

document.querySelectorAll(".home-page .app-button").forEach(app => {
  app.addEventListener("pointerdown", startAppHold);
});

function moveDraggedApp(event) {
  if (!appDrag || event.pointerId !== appDrag.pointerId) return;

  const { app, ghost } = appDrag;
  ghost.style.left = event.clientX + "px";
  ghost.style.top = event.clientY + "px";

  const bounds = homeScreen.getBoundingClientRect();
  if (event.clientX > bounds.right - 30 && homePage === 0) {
    showHomePage(1);
  } else if (event.clientX < bounds.left + 30 && homePage === 1) {
    showHomePage(0);
  }

  const under = document.elementFromPoint(event.clientX, event.clientY);
  const grid = under && under.closest(".app-grid");
  appGrids.forEach(item => item.classList.toggle("drag-target", item === grid));
  if (!grid) return;

  const others = [...grid.querySelectorAll(".app-button")].filter(item => item !== app);
  const target = others.find(item => {
    const rect = item.getBoundingClientRect();
    const centerY = rect.top + rect.height / 2;
    const centerX = rect.left + rect.width / 2;
    return event.clientY < centerY ||
      (Math.abs(event.clientY - centerY) < rect.height / 2 && event.clientX < centerX);
  });

  if (target) grid.insertBefore(app, target);
  else grid.appendChild(app);
}

document.addEventListener("pointermove", event => {
  if (pendingAppHold && event.pointerId === pendingAppHold.pointerId) {
    const distance = Math.hypot(
      event.clientX - pendingAppHold.startX,
      event.clientY - pendingAppHold.startY
    );
    if (distance > 12) clearAppHold();
  }

  if (appDrag) moveDraggedApp(event);
});

function finishAppDrag(event) {
  if (pendingAppHold && (!event || event.pointerId === pendingAppHold.pointerId)) {
    clearAppHold();
  }

  if (!appDrag || (event && event.pointerId !== appDrag.pointerId)) return;

  appDrag.app.classList.remove("is-being-dragged");
  appDrag.ghost.remove();
  appGrids.forEach(grid => grid.classList.remove("drag-target"));
  homeScreen.classList.remove("is-editing");
  saveAppOrder();

  suppressAppClick = true;
  setTimeout(() => { suppressAppClick = false; }, 220);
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
