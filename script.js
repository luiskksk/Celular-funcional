const screens = {
  home: document.getElementById("home-screen"),
  calculator: document.getElementById("calculator-screen"),
  messages: document.getElementById("messages-screen"),
  settings: document.getElementById("settings-screen")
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

function getGridApps(grid) {
  return [...grid.children].filter(item => item.matches(".app-button"));
}

function getAppKey(app) {
  return app.dataset.appId || app.dataset.open || app.getAttribute("href") || app.textContent.trim();
}

function normalizeApps() {
  appGrids.forEach(grid => {
    [...grid.children].forEach(app => app.classList.add("app-button"));
  });
}

function updateEmptyPage() {
  if (secondPageEmpty && appGrids[1]) {
    secondPageEmpty.hidden = getGridApps(appGrids[1]).length > 0;
  }
}

function saveAppOrder() {
  const order = appGrids.map(grid =>
    getGridApps(grid).map(getAppKey).filter(Boolean)
  );
  localStorage.setItem(APP_ORDER_KEY, JSON.stringify(order));
  updateEmptyPage();
}

function restoreAppOrder() {
  let saved;
  try {
    saved = JSON.parse(localStorage.getItem(APP_ORDER_KEY) || "null");
  } catch {
    saved = null;
  }

  normalizeApps();
  const apps = new Map(
    appGrids.flatMap(grid => getGridApps(grid))
      .map(app => [getAppKey(app), app])
      .filter(([key]) => Boolean(key))
  );

  if (Array.isArray(saved)) {
    saved.forEach((page, index) => {
      if (!appGrids[index] || !Array.isArray(page)) return;
      page.forEach(key => {
        const app = apps.get(key);
        if (app) {
          appGrids[index].appendChild(app);
          apps.delete(key);
        }
      });
    });
  }

  updateEmptyPage();
  saveAppOrder();
}

function clearAppHold() {
  if (appHoldTimer !== null) clearTimeout(appHoldTimer);
  appHoldTimer = null;
  pendingAppHold = null;
}

function startAppHold(event) {
  const app = event.target.closest(".app-button");
  if (!app || !app.closest(".app-grid") || event.button !== 0) return;
  if (event.target.closest("input, textarea, select")) return;

  // Impede o navegador de iniciar o arrasto nativo de links/imagens.
  event.preventDefault();
  app.setAttribute("draggable", "false");
  clearAppHold();

  pendingAppHold = {
    app,
    pointerId: event.pointerId,
    startX: event.clientX,
    startY: event.clientY
  };

  try {
    app.setPointerCapture(event.pointerId);
  } catch {}

  appHoldTimer = setTimeout(() => {
    if (!pendingAppHold || pendingAppHold.app !== app) return;

    const rect = app.getBoundingClientRect();
    const ghost = app.cloneNode(true);
    ghost.setAttribute("draggable", "false");
    ghost.classList.add("app-drag-ghost");
    Object.assign(ghost.style, {
      position: "fixed",
      left: (rect.left + rect.width / 2) + "px",
      top: (rect.top + rect.height / 2) + "px",
      width: rect.width + "px",
      pointerEvents: "none",
      zIndex: "99999"
    });

    document.body.appendChild(ghost);
    appDrag = { app, ghost, pointerId: event.pointerId };
    app.classList.add("is-being-dragged");
    homeScreen.classList.add("is-editing");
    clearAppHold();
  }, 420);
}

// Delegação: funciona para todos os apps das duas páginas, inclusive os adicionados depois.
homeScreen.addEventListener("pointerdown", startAppHold);
document.querySelectorAll(".home-page .app-button").forEach(app => {
  app.setAttribute("draggable", "false");
});
homeScreen.addEventListener("dragstart", event => {
  if (event.target.closest(".app-button")) event.preventDefault();
});

function moveDraggedApp(event) {
  if (pendingAppHold && !appDrag && event.pointerId === pendingAppHold.pointerId) {
    const dx = event.clientX - pendingAppHold.startX;
    const dy = event.clientY - pendingAppHold.startY;
    if (Math.hypot(dx, dy) > 18) clearAppHold();
  }

  if (!appDrag || event.pointerId !== appDrag.pointerId) return;

  const { app, ghost } = appDrag;
  ghost.style.left = event.clientX + "px";
  ghost.style.top = event.clientY + "px";

  const bounds = homeScreen.getBoundingClientRect();
  if (event.clientX > bounds.right - 28 && homePage === 0) showHomePage(1);
  if (event.clientX < bounds.left + 28 && homePage === 1) showHomePage(0);

  const under = document.elementFromPoint(event.clientX, event.clientY);
  const grid = under?.closest(".app-grid");
  if (!grid || !appGrids.includes(grid)) return;

  const others = getGridApps(grid).filter(item => item !== app);
  const target = others.find(item => {
    const rect = item.getBoundingClientRect();
    return event.clientY < rect.top + rect.height / 2 ||
      (Math.abs(event.clientY - (rect.top + rect.height / 2)) < rect.height / 2 &&
       event.clientX < rect.left + rect.width / 2);
  });

  if (target) grid.insertBefore(app, target);
  else grid.appendChild(app);

  appGrids.forEach(item => item.classList.toggle("drag-target", item === grid));
}

document.addEventListener("pointermove", moveDraggedApp);

function finishAppDrag(event) {
  if (pendingAppHold && (!event || event.pointerId === pendingAppHold.pointerId)) clearAppHold();
  if (!appDrag || (event && event.pointerId !== appDrag.pointerId)) return;

  appDrag.app.classList.remove("is-being-dragged");
  appDrag.ghost.remove();
  appDrag = null;

  appGrids.forEach(grid => grid.classList.remove("drag-target"));
  homeScreen.classList.remove("is-editing");
  saveAppOrder();

  suppressAppClick = true;
  setTimeout(() => {
    suppressAppClick = false;
  }, 250);
}

document.addEventListener("pointerup", finishAppDrag);
document.addEventListener("pointercancel", finishAppDrag);

document.addEventListener("click", event => {
  if (suppressAppClick && event.target.closest(".app-button")) {
    event.preventDefault();
    event.stopImmediatePropagation();
  }
}, true);

// Apps que forem inseridos dinamicamente também entram no sistema de organização.
const appGridObserver = new MutationObserver(() => {
  normalizeApps();
  updateEmptyPage();
});
appGrids.forEach(grid => appGridObserver.observe(grid, { childList: true }));
restoreAppOrder();

 
// Central de controle e ajustes do aparelho.
const controlShade=document.getElementById("control-shade");
const quickStates={wifi:true,bluetooth:true,airplane:false,dark:false,flashlight:false,battery:false};
const quickLabels={wifi:["Conectado","Desativado"],bluetooth:["Ativado","Desativado"],airplane:["Ativado","Desativado"],dark:["Ativado","Desativado"],flashlight:["Ativada","Desativada"],battery:["Ativada","Desativada"]};
function applyQuickState(key,value){
 quickStates[key]=value;const tile=document.querySelector('[data-quick="'+key+'"]');
 if(tile){tile.classList.toggle("active",value);tile.querySelector("small").textContent=quickLabels[key][value?0:1];}
 const ids={wifi:"wifi-toggle",bluetooth:"bluetooth-toggle",airplane:"airplane-toggle",dark:"dark-toggle"};if(ids[key])document.getElementById(ids[key]).checked=value;
 if(key==="airplane"&&value){applyQuickState("wifi",false);applyQuickState("bluetooth",false);}
 if((key==="wifi"||key==="bluetooth")&&value&&quickStates.airplane)applyQuickState("airplane",false);
 if(key==="dark")document.querySelector(".phone").classList.toggle("phone-dark",value);
 if(key==="wifi")document.getElementById("wifi-status").textContent=value?"Conectado":"Desativado";
 if(key==="bluetooth")document.getElementById("bluetooth-status").textContent=value?"Ativado":"Desativado";
 localStorage.setItem("phone-quick-"+key,String(value));
}
Object.keys(quickStates).forEach(key=>{const v=localStorage.getItem("phone-quick-"+key);if(v!==null)quickStates[key]=v==="true";});
Object.keys(quickStates).forEach(key=>applyQuickState(key,quickStates[key]));
function openControlShade(){controlShade.classList.remove("hidden");document.getElementById("shade-clock").textContent=new Date().toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"});document.getElementById("shade-date").textContent=new Date().toLocaleDateString("pt-BR",{weekday:"long",day:"numeric",month:"long"});}
document.getElementById("control-center-open").addEventListener("click",openControlShade);
document.getElementById("shade-close").addEventListener("click",()=>controlShade.classList.add("hidden"));
document.getElementById("shade-settings").addEventListener("click",()=>{controlShade.classList.add("hidden");openScreen("settings");});
document.querySelectorAll("[data-quick]").forEach(tile=>tile.addEventListener("click",()=>applyQuickState(tile.dataset.quick,!quickStates[tile.dataset.quick])));
const toggleIds={wifi:"wifi-toggle",bluetooth:"bluetooth-toggle",airplane:"airplane-toggle",dark:"dark-toggle"};
Object.keys(toggleIds).forEach(key=>document.getElementById(toggleIds[key]).addEventListener("change",e=>applyQuickState(key,e.target.checked)));
function applyBrightness(value){document.querySelector(".phone").style.setProperty("--screen-brightness",Number(value)/100);document.getElementById("brightness-setting").value=value;document.getElementById("shade-brightness").value=value;localStorage.setItem("phone-brightness",value);}
document.getElementById("brightness-setting").addEventListener("input",e=>applyBrightness(e.target.value));
document.getElementById("shade-brightness").addEventListener("input",e=>applyBrightness(e.target.value));
applyBrightness(localStorage.getItem("phone-brightness")||100);
document.getElementById("storage-usage").textContent=(()=>{let n=0;for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);n+=(k.length+localStorage.getItem(k).length)*2;}return(n/1024).toFixed(1)+" KB";})();
