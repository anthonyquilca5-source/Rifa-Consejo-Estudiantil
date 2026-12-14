const totalInput = document.getElementById("totalNumbers");
const voidInput = document.getElementById("voidCount");
const startBtn = document.getElementById("startBtn");
const drawBtn = document.getElementById("drawBtn");
const undoBtn = document.getElementById("undoBtn");
const resetBtn = document.getElementById("resetBtn");
const drawSection = document.getElementById("drawSection");
const setupMessage = document.getElementById("setupMessage");
const drawMessage = document.getElementById("drawMessage");
const resultCard = document.getElementById("resultCard");
const resultLabel = document.getElementById("resultLabel");
const resultNumber = document.getElementById("resultNumber");
const resultHint = document.getElementById("resultHint");
const voidProgress = document.getElementById("voidProgress");
const remainingCount = document.getElementById("remainingCount");
const progressBar = document.getElementById("progressBar");
const historyList = document.getElementById("historyList");
const historyTotal = document.getElementById("historyTotal");

let total = 0;
let voidTarget = 0;
let pool = [];
let history = [];
let currentPrizeVoids = 0;
let prizeNumber = 1;
let waitingToContinue = false;

function saveState() {
  localStorage.setItem("raffleState", JSON.stringify({
    total, voidTarget, pool, history, currentPrizeVoids, prizeNumber, waitingToContinue
  }));
}
function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem("raffleState"));
    if (!saved || !Array.isArray(saved.pool) || !Array.isArray(saved.history)) return;
    total = saved.total;
    voidTarget = saved.voidTarget;
    pool = saved.pool;
    history = saved.history;
    currentPrizeVoids = saved.currentPrizeVoids || 0;
    prizeNumber = saved.prizeNumber || 1;
    waitingToContinue = Boolean(saved.waitingToContinue);
    totalInput.value = total;
    voidInput.value = voidTarget;
    drawSection.classList.remove("hidden");
    render();
  } catch (_) {
    localStorage.removeItem("raffleState");
  }
}
function startRaffle() {
  const t = Number(totalInput.value);
  const v = Number(voidInput.value);
  setupMessage.textContent = "";
  if (!Number.isInteger(t) || t < 2 || t > 100000) {
    setupMessage.textContent = "Ingresa una cantidad total entre 2 y 100 000.";
    return;
  }
  if (!Number.isInteger(v) || v < 0 || v >= t) {
    setupMessage.textContent = "Los anulados deben ser un número desde 0 y menor que el total.";
    return;
  }
  if (history.length && !confirm("¿Crear un nuevo sorteo? Se borrará el registro actual.")) return;

  total = t;
  voidTarget = v;
  pool = Array.from({ length: total }, (_, i) => i + 1);
  history = [];
  currentPrizeVoids = 0;
  prizeNumber = 1;
  waitingToContinue = false;
  drawSection.classList.remove("hidden");
  drawMessage.textContent = "";
  saveState();
  render();
}
function drawNumber() {
  if (waitingToContinue || pool.length === 0) return;

  const index = Math.floor(Math.random() * pool.length);
  const [number] = pool.splice(index, 1);
  const isWinner = currentPrizeVoids >= voidTarget;

  history.push({
    number,
    type: isWinner ? "winner" : "void",
    prize: prizeNumber
  });

  if (isWinner) {
    waitingToContinue = true;
  } else {
    currentPrizeVoids++;
  }

  drawMessage.textContent = "";
  saveState();
  render();
}
function continueRaffle() {
  if (!waitingToContinue || pool.length === 0) return;
  prizeNumber++;
  currentPrizeVoids = 0;
  waitingToContinue = false;
  drawMessage.textContent = `Listo para sortear el premio ${prizeNumber}. Los números anteriores quedan fuera.`;
  saveState();
  render();
}
function undoDraw() {
  if (!history.length) return;
  const last = history.pop();
  pool.push(last.number);
  pool.sort((a, b) => a - b);

  // Recalculate the current prize state from the retained history.
  const latestWinnerIndex = history.map(item => item.type).lastIndexOf("winner");
  const currentRoundHistory = history.slice(latestWinnerIndex + 1);
  currentPrizeVoids = currentRoundHistory.filter(item => item.type === "void").length;
  prizeNumber = history.length ? history[history.length - 1].prize : 1;
  waitingToContinue = false;
  drawMessage.textContent = "Se deshizo la última extracción.";
  saveState();
  render();
}
function resetRaffle() {
  if (!confirm("¿Seguro que deseas reiniciar? Se borrará el historial del sorteo.")) return;
  pool = Array.from({ length: total }, (_, i) => i + 1);
  history = [];
  currentPrizeVoids = 0;
  prizeNumber = 1;
  waitingToContinue = false;
  drawMessage.textContent = "";
  saveState();
  render();
}
function render() {
  const drawn = history.length;
  const voidsThisPrize = currentPrizeVoids;
  const lastWinner = [...history].reverse().find(item => item.type === "winner");
  const lastItem = history[history.length - 1];

  voidProgress.textContent = `${voidsThisPrize} / ${voidTarget}`;
  remainingCount.textContent = pool.length;
  historyTotal.textContent = drawn;
  progressBar.style.width = `${voidTarget === 0 ? (waitingToContinue ? 100 : 0) : Math.min(100, voidsThisPrize / voidTarget * 100)}%`;

  drawBtn.disabled = waitingToContinue || pool.length === 0;
  drawBtn.textContent = waitingToContinue
    ? "Premio anunciado"
    : (voidsThisPrize < voidTarget ? "Extraer número anulado" : "Extraer número ganador");

  // The same button becomes "Continuar" after a winner is announced.
  let continueBtn = document.getElementById("continueBtn");
  if (!continueBtn) {
    continueBtn = document.createElement("button");
    continueBtn.id = "continueBtn";
    continueBtn.className = "btn btn-primary";
    continueBtn.textContent = "Continuar con el siguiente premio";
    drawBtn.insertAdjacentElement("afterend", continueBtn);
    continueBtn.addEventListener("click", continueRaffle);
  }
  continueBtn.classList.toggle("hidden", !waitingToContinue);
  continueBtn.disabled = pool.length === 0;

  undoBtn.disabled = drawn === 0;
  resultCard.className = "result-card";

  if (waitingToContinue && lastItem && lastItem.type === "winner") {
    resultCard.classList.add("is-winner");
    resultLabel.textContent = `¡GANADOR DEL PREMIO ${lastItem.prize}!`;
    resultNumber.textContent = String(lastItem.number).padStart(String(total).length, "0");
    resultHint.textContent = pool.length
      ? "Número anunciado y retirado del sorteo. Pulsa continuar para el siguiente premio."
      : "Ya no quedan números disponibles.";
  } else if (lastItem) {
    resultCard.classList.add("is-void");
    resultLabel.textContent = "NÚMERO ANULADO";
    resultNumber.textContent = String(lastItem.number).padStart(String(total).length, "0");
    resultHint.textContent = `Anulados del premio ${prizeNumber}: ${voidsThisPrize} de ${voidTarget}.`;
  } else {
    resultLabel.textContent = "ESPERANDO EL SORTEO";
    resultNumber.textContent = "---";
    resultHint.textContent = "Presiona el botón para extraer el primer número.";
  }

  historyList.innerHTML = "";
  if (!history.length) {
    const li = document.createElement("li");
    li.className = "empty-history";
    li.textContent = "Todavía no se ha extraído ningún número.";
    historyList.appendChild(li);
  } else {
    [...history].reverse().forEach((item, index) => {
      const li = document.createElement("li");
      const left = document.createElement("span");
      left.textContent = `Premio ${item.prize} · ${item.type === "winner" ? "Ganador" : "Extracción anulada"}`;
      const number = document.createElement("strong");
      number.textContent = String(item.number).padStart(String(total).length, "0");
      const tag = document.createElement("span");
      tag.className = `tag ${item.type === "winner" ? "tag-winner" : "tag-void"}`;
      tag.textContent = item.type === "winner" ? "GANADOR" : "ANULADO";
      li.append(left, number, tag);
      historyList.appendChild(li);
    });
  }
}
startBtn.addEventListener("click", startRaffle);
drawBtn.addEventListener("click", drawNumber);
undoBtn.addEventListener("click", undoDraw);
resetBtn.addEventListener("click", resetRaffle);
loadState();
