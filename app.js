const canvas = document.querySelector("#chartCanvas");
const ctx = canvas.getContext("2d");
const emptyState = document.querySelector("#emptyState");
const screenshotInput = document.querySelector("#screenshotInput");
const assetSelect = document.querySelector("#assetSelect");
const chartTime = document.querySelector("#chartTime");
const protectionsSelect = document.querySelector("#protectionsSelect");
const rsiInput = document.querySelector("#rsiInput");
const rsiValue = document.querySelector("#rsiValue");
const bandSelect = document.querySelector("#bandSelect");
const maSelect = document.querySelector("#maSelect");
const analyzeButton = document.querySelector("#analyzeButton");
const resetButton = document.querySelector("#resetButton");
const resultPanel = document.querySelector("#resultPanel");
const aiChat = document.querySelector("#aiChat");
const aiQuestion = document.querySelector("#aiQuestion");
const askAiButton = document.querySelector("#askAiButton");
const countrySelect = document.querySelector("#countrySelect");
const localClock = document.querySelector("#localClock");
const utcClock = document.querySelector("#utcClock");
const basicPanel = document.querySelector("#basicPanel");
const proPanel = document.querySelector("#proPanel");
const modeHint = document.querySelector("#modeHint");
const autoTrend = document.querySelector("#autoTrend");
const autoConfidence = document.querySelector("#autoConfidence");
const autoBand = document.querySelector("#autoBand");
const menuButton = document.querySelector("#menuButton");
const appMenu = document.querySelector("#appMenu");
const logoutButton = document.querySelector("#logoutButton");
const authGate = document.querySelector("#authGate");
const loginForm = document.querySelector("#loginForm");
const registerForm = document.querySelector("#registerForm");
const forgotForm = document.querySelector("#forgotForm");
const forgotButton = document.querySelector("#forgotButton");
const authMessage = document.querySelector("#authMessage");
const modalBackdrop = document.querySelector("#modalBackdrop");
const modalContent = document.querySelector("#modalContent");
const modalCloseButton = document.querySelector("#modalCloseButton");

let uploadedImage = null;
let visualProfile = null;
let activeMode = "basic";
let selectedTrend = "lateral";
let overlayMode = "full";
let lastSignal = null;
let lastSchedule = null;
let currentSignalId = null;
let currentUser = null;
const memoryStorage = {};

const assetCatalog = {
  "otc:BTC": { name: "Bitcoin OTC", market: "otc", family: "Cripto" },
  "otc:ETH": { name: "Ethereum OTC", market: "otc", family: "Cripto" },
  "otc:SOL": { name: "Solana OTC", market: "otc", family: "Cripto" },
  "otc:ADA": { name: "Cardano OTC", market: "otc", family: "Cripto" },
  "otc:EURUSD": { name: "EUR/USD OTC", market: "otc", family: "Forex" },
  "otc:GBPUSD": { name: "GBP/USD OTC", market: "otc", family: "Forex" },
  "otc:USDJPY": { name: "USD/JPY OTC", market: "otc", family: "Forex" },
  "otc:AUDCAD": { name: "AUD/CAD OTC", market: "otc", family: "Forex" },
  "otc:EURJPY": { name: "EUR/JPY OTC", market: "otc", family: "Forex" },
  "normal:EURUSD": { name: "EUR/USD", market: "normal", family: "Forex" },
  "normal:GBPUSD": { name: "GBP/USD", market: "normal", family: "Forex" },
  "normal:USDJPY": { name: "USD/JPY", market: "normal", family: "Forex" },
  "normal:AUDUSD": { name: "AUD/USD", market: "normal", family: "Forex" },
  "normal:USDCAD": { name: "USD/CAD", market: "normal", family: "Forex" },
  "normal:EURJPY": { name: "EUR/JPY", market: "normal", family: "Forex" },
};

const marketProfiles = {
  otc: {
    label: "OTC",
    threshold: 1.55,
    trendWeight: 1.2,
    candleWeight: 0.65,
    recentWeight: 0.85,
    bandWeight: 0.8,
    rejectionWeight: 1.1,
    momentumWeight: 1.25,
    maWeight: 0.7,
    rsiWeight: 0.6,
    riskText: "OTC em 1 minuto tem mais ruido, pavios e mudancas rapidas de fluxo.",
  },
  normal: {
    label: "Ativo normal",
    threshold: 1.85,
    trendWeight: 1.35,
    candleWeight: 0.55,
    recentWeight: 0.7,
    bandWeight: 0.95,
    rejectionWeight: 1.25,
    momentumWeight: 0.95,
    maWeight: 0.85,
    rsiWeight: 0.7,
    riskText: "Pares normais tendem a respeitar melhor tendencia, horario e zonas tecnicas, mas ainda sofrem com noticia e volatilidade.",
  },
};

const modeHints = {
  basic: "Para alunos iniciantes: envie o print e a leitura visual gera o sinal automaticamente.",
  pro: "Para leitura mais precisa: preencha RSI, Bollinger, medias e tendencia antes de gerar o sinal.",
};

const storageKeys = {
  user: "tns:user",
  session: "tns:session",
  signals: "tns:signals",
  questions: "tns:questions",
};

const demoUser = {
  name: "Usuario Demo",
  email: "teste@thenorth.com",
  phone: "+57 000 000 0000",
  password: "123456",
  createdAt: "2026-07-14T00:00:00.000Z",
};

function readStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key) ?? memoryStorage[key];
    return raw ? JSON.parse(raw) : fallback;
  } catch (error) {
    try {
      return memoryStorage[key] ? JSON.parse(memoryStorage[key]) : fallback;
    } catch (fallbackError) {
      return fallback;
    }
  }
}

function writeStorage(key, value) {
  const serialized = JSON.stringify(value);
  memoryStorage[key] = serialized;
  try {
    localStorage.setItem(key, serialized);
  } catch (error) {
    // Some browser contexts can block localStorage; keep the session in memory.
  }
}

function nowStamp() {
  return new Date().toISOString();
}

function formatDateTime(value) {
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(new Date(value));
}

function loadCurrentUser() {
  const user = readStorage(storageKeys.user, null);
  const session = readStorage(storageKeys.session, null);
  const sessionUser = session?.email === demoUser.email ? demoUser : user;
  currentUser = session && sessionUser?.email === session.email ? sessionUser : null;
  setAuthGateVisible(!currentUser);
}

function setAuthGateVisible(isVisible) {
  authGate.classList.toggle("hidden-panel", !isVisible);
  document.body.classList.toggle("auth-locked", isVisible);
  if (isVisible) {
    authGate.scrollTop = 0;
    authGate.querySelector(".auth-card").scrollTop = 0;
  }
}

function pad(value) {
  return String(value).padStart(2, "0");
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function currentAsset() {
  return assetCatalog[assetSelect.value] || assetCatalog["otc:BTC"];
}

function currentMarketProfile() {
  return marketProfiles[currentAsset().market];
}

function utcTimeParts(date = new Date()) {
  return {
    hours: date.getUTCHours(),
    minutes: date.getUTCMinutes(),
    seconds: date.getUTCSeconds(),
  };
}

function updateClock() {
  const now = new Date();
  const { hours, minutes, seconds } = utcTimeParts(now);
  const localFormatter = new Intl.DateTimeFormat("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
    timeZone: countrySelect.value,
  });

  localClock.textContent = localFormatter.format(now);
  utcClock.textContent = `UTC ${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
}

function setDefaultChartTime() {
  const { hours, minutes } = utcTimeParts();
  chartTime.value = `${pad(hours)}:${pad(minutes)}`;
}

function resizeCanvas() {
  const rect = canvas.getBoundingClientRect();
  const ratio = window.devicePixelRatio || 1;
  canvas.width = Math.max(800, Math.floor(rect.width * ratio));
  canvas.height = Math.max(420, Math.floor(rect.height * ratio));
  drawStage();
}

function drawStage() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  if (!uploadedImage) {
    drawEmptyGrid();
    return;
  }

  const imageRatio = uploadedImage.width / uploadedImage.height;
  const canvasRatio = canvas.width / canvas.height;
  const coverScale =
    imageRatio > canvasRatio
      ? canvas.height / uploadedImage.height
      : canvas.width / uploadedImage.width;
  let drawWidth = uploadedImage.width * coverScale;
  let drawHeight = uploadedImage.height * coverScale;
  let offsetX = (canvas.width - drawWidth) / 2;
  let offsetY = (canvas.height - drawHeight) * 0.58;

  if (offsetY > 0) {
    offsetY = 0;
  }

  if (offsetY + drawHeight < canvas.height) {
    offsetY = canvas.height - drawHeight;
  }

  ctx.fillStyle = "#050706";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(uploadedImage, offsetX, offsetY, drawWidth, drawHeight);

  if (overlayMode === "clean") {
    return;
  }

  const chartBox = {
    x: offsetX + drawWidth * 0.06,
    y: offsetY + drawHeight * 0.08,
    w: drawWidth * 0.88,
    h: drawHeight * 0.78,
  };

  drawOverlay(chartBox);
}

function drawEmptyGrid() {
  ctx.fillStyle = "#050403";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.lineWidth = 1;

  for (let x = 0; x < canvas.width; x += 72) {
    ctx.strokeStyle = x % 288 === 0 ? "rgba(255,138,0,.12)" : "rgba(255,255,255,.045)";
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, canvas.height);
    ctx.stroke();
  }

  for (let y = 0; y < canvas.height; y += 54) {
    ctx.strokeStyle = y % 216 === 0 ? "rgba(255,138,0,.1)" : "rgba(255,255,255,.04)";
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(canvas.width, y);
    ctx.stroke();
  }

  ctx.save();
  ctx.strokeStyle = "rgba(255,138,0,.58)";
  ctx.lineWidth = Math.max(2, canvas.width * 0.002);
  ctx.shadowColor = "rgba(255,138,0,.42)";
  ctx.shadowBlur = 18;
  ctx.beginPath();
  ctx.moveTo(canvas.width * 0.08, canvas.height * 0.72);
  ctx.bezierCurveTo(
    canvas.width * 0.22,
    canvas.height * 0.64,
    canvas.width * 0.32,
    canvas.height * 0.78,
    canvas.width * 0.46,
    canvas.height * 0.56,
  );
  ctx.bezierCurveTo(
    canvas.width * 0.58,
    canvas.height * 0.38,
    canvas.width * 0.72,
    canvas.height * 0.46,
    canvas.width * 0.9,
    canvas.height * 0.27,
  );
  ctx.stroke();

  ctx.strokeStyle = "rgba(255,255,255,.15)";
  ctx.shadowBlur = 0;
  ctx.beginPath();
  ctx.moveTo(canvas.width * 0.08, canvas.height * 0.74);
  ctx.lineTo(canvas.width * 0.9, canvas.height * 0.29);
  ctx.stroke();
  ctx.restore();
}

function drawOverlay(box) {
  drawLevels(box);

  if (overlayMode === "levels") {
    return;
  }

  const points = createIndicatorPoints(box);
  drawLine(points.upperBand, "rgba(69, 163, 255, .8)", 2);
  drawLine(points.middleBand, "rgba(244, 201, 93, .72)", 2);
  drawLine(points.lowerBand, "rgba(69, 163, 255, .8)", 2);
  drawLine(points.fastMa, "rgba(41, 211, 145, .92)", 3);
  drawLine(points.slowMa, "rgba(255, 107, 107, .92)", 3);

  const marker = signalMarker(box);
  drawSignalMarker(marker.x, marker.y);
  drawTag("RSI " + getIndicatorState().rsi, box.x + box.w - 92, box.y + box.h + 32, "#45a3ff");
}

function drawLevels(box) {
  const supportY =
    activeMode === "basic" && visualProfile
      ? box.y + box.h * visualProfile.supportRatio
      : box.y + box.h * 0.72;
  const resistanceY =
    activeMode === "basic" && visualProfile
      ? box.y + box.h * visualProfile.resistanceRatio
      : box.y + box.h * 0.28;

  ctx.save();
  ctx.setLineDash([12, 10]);
  ctx.lineWidth = 2;

  ctx.strokeStyle = "rgba(41, 211, 145, .72)";
  ctx.beginPath();
  ctx.moveTo(box.x, supportY);
  ctx.lineTo(box.x + box.w, supportY);
  ctx.stroke();

  ctx.strokeStyle = "rgba(255, 107, 107, .72)";
  ctx.beginPath();
  ctx.moveTo(box.x, resistanceY);
  ctx.lineTo(box.x + box.w, resistanceY);
  ctx.stroke();

  ctx.restore();
  drawTag("Suporte", box.x + 12, supportY - 10, "#29d391");
  drawTag("Resistencia", box.x + 12, resistanceY - 10, "#ff6b6b");
}

function getIndicatorState() {
  if (activeMode === "basic" && visualProfile) {
    return {
      trend: visualProfile.trend,
      rsi: visualProfile.rsi,
      band: visualProfile.band,
      ma: visualProfile.ma,
      volatility: visualProfile.volatility,
    };
  }

  return {
    trend: selectedTrend,
    rsi: Number(rsiInput.value),
    band: bandSelect.value,
    ma: maSelect.value,
    volatility: 0.42,
  };
}

function createIndicatorPoints(box) {
  const state = getIndicatorState();
  const fastBias = state.ma === "bullish" ? -22 : state.ma === "bearish" ? 22 : 0;
  const slowBias = state.ma === "bullish" ? 18 : state.ma === "bearish" ? -18 : 0;
  const bandWidth = 0.18 + state.volatility * 0.12;
  const middle = state.band === "upper" ? 0.43 : state.band === "lower" ? 0.57 : 0.5;

  return {
    upperBand: wave(box, middle - bandWidth, 0.025, 0, 0, state.trend),
    middleBand: wave(box, middle, 0.035, 1.2, 0, state.trend),
    lowerBand: wave(box, middle + bandWidth, 0.025, 2.4, 0, state.trend),
    fastMa: wave(box, middle - 0.02, 0.055, 0.5, fastBias, state.trend),
    slowMa: wave(box, middle + 0.02, 0.04, 1.8, slowBias, state.trend),
  };
}

function wave(box, center, amplitude, phase, bias = 0, trend = selectedTrend) {
  const points = [];
  for (let i = 0; i <= 48; i += 1) {
    const progress = i / 48;
    const trendDrift = trend === "alta" ? -progress * 58 : trend === "baixa" ? progress * 58 : 0;
    const x = box.x + box.w * progress;
    const y =
      box.y +
      box.h * center +
      Math.sin(progress * Math.PI * 3 + phase) * box.h * amplitude +
      trendDrift +
      bias;
    points.push({ x, y });
  }
  return points;
}

function drawLine(points, color, width) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  points.forEach((point, index) => {
    if (index === 0) {
      ctx.moveTo(point.x, point.y);
    } else {
      ctx.lineTo(point.x, point.y);
    }
  });
  ctx.stroke();
  ctx.restore();
}

function signalMarker(box) {
  const direction = lastSignal?.direction || calculateSignal().direction;
  const x = box.x + box.w * 0.8;
  const base = direction === "buy" ? 0.64 : direction === "sell" ? 0.36 : 0.5;
  return { x, y: box.y + box.h * base };
}

function drawSignalMarker(x, y) {
  const direction = lastSignal?.direction || calculateSignal().direction;
  const color = direction === "buy" ? "#29d391" : direction === "sell" ? "#ff6b6b" : "#f4c95d";
  const label = direction === "buy" ? "Compra" : direction === "sell" ? "Venda" : "Aguardar";

  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, 10, 0, Math.PI * 2);
  ctx.fill();
  drawTag(label, x + 16, y - 13, color);
  ctx.restore();
}

function drawTag(text, x, y, color) {
  ctx.save();
  ctx.font = `${Math.max(13, canvas.width * 0.012)}px Inter, sans-serif`;
  const metrics = ctx.measureText(text);
  ctx.shadowColor = "rgba(0,0,0,.55)";
  ctx.shadowBlur = 10;
  ctx.fillStyle = "rgba(6, 5, 4, .9)";
  ctx.fillRect(x - 8, y - 18, metrics.width + 16, 28);
  ctx.shadowBlur = 0;
  ctx.strokeStyle = color;
  ctx.strokeRect(x - 8, y - 18, metrics.width + 16, 28);
  ctx.fillStyle = "#fff8ef";
  ctx.fillText(text, x, y + 1);
  ctx.restore();
}

function analyzeScreenshot(image) {
  const sampleWidth = 240;
  const sampleHeight = 135;
  const sampleCanvas = document.createElement("canvas");
  const sampleCtx = sampleCanvas.getContext("2d", { willReadFrequently: true });
  sampleCanvas.width = sampleWidth;
  sampleCanvas.height = sampleHeight;
  sampleCtx.drawImage(image, 0, 0, sampleWidth, sampleHeight);

  const crop = {
    x: Math.floor(sampleWidth * 0.06),
    y: Math.floor(sampleHeight * 0.08),
    w: Math.floor(sampleWidth * 0.88),
    h: Math.floor(sampleHeight * 0.78),
  };

  const data = sampleCtx.getImageData(crop.x, crop.y, crop.w, crop.h).data;
  const columns = [];
  let green = 0;
  let red = 0;
  let recentGreen = 0;
  let recentRed = 0;
  let totalSignalPixels = 0;

  for (let x = 0; x < crop.w; x += 1) {
    let weightedY = 0;
    let weight = 0;
    let minHitY = Infinity;
    let maxHitY = -Infinity;

    for (let y = 0; y < crop.h; y += 1) {
      const index = (y * crop.w + x) * 4;
      const r = data[index];
      const g = data[index + 1];
      const b = data[index + 2];
      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      const saturation = max - min;
      const brightness = (r + g + b) / 3;
      const isGreen = g > r + 14 && g > b + 8 && g > 70;
      const isRed = r > g + 14 && r > b + 8 && r > 70;
      const isCandleLike = (isGreen || isRed || saturation > 42) && brightness > 54;

      if (!isCandleLike) {
        continue;
      }

      const pixelWeight = isGreen || isRed ? 2 : 1;
      weightedY += y * pixelWeight;
      weight += pixelWeight;
      totalSignalPixels += 1;

      if (isGreen) {
        green += 1;
        if (x > crop.w * 0.64) {
          recentGreen += 1;
        }
      }

      if (isRed) {
        red += 1;
        if (x > crop.w * 0.64) {
          recentRed += 1;
        }
      }

      minHitY = Math.min(minHitY, y / crop.h);
      maxHitY = Math.max(maxHitY, y / crop.h);
    }

    if (weight > 0) {
      columns.push({
        x: x / crop.w,
        y: weightedY / weight / crop.h,
        minY: minHitY,
        maxY: maxHitY,
        weight,
      });
    }
  }

  if (columns.length < 12) {
    return fallbackVisualProfile("Poucos candles detectados no print");
  }

  const left = average(columns.slice(0, Math.max(4, Math.floor(columns.length * 0.28))).map((point) => point.y));
  const right = average(columns.slice(Math.floor(columns.length * 0.72)).map((point) => point.y));
  const recent = columns.slice(Math.floor(columns.length * 0.75));
  const recentLeft = average(recent.slice(0, Math.max(3, Math.floor(recent.length * 0.35))).map((point) => point.y));
  const recentRight = average(recent.slice(Math.floor(recent.length * 0.65)).map((point) => point.y));
  const recentY = average(recent.map((point) => point.y));
  const minY = Math.min(...columns.map((point) => point.y));
  const maxY = Math.max(...columns.map((point) => point.y));
  const recentHighTouch = Math.min(...recent.map((point) => point.minY));
  const recentLowTouch = Math.max(...recent.map((point) => point.maxY));
  const slope = left - right;
  const recentSlope = recentLeft - recentRight;
  const priceRange = Math.max(0.05, maxY - minY);
  const position = clamp((recentY - minY) / priceRange, 0, 1);
  const candleBias = (green - red) / Math.max(1, green + red);
  const recentCandleBias = (recentGreen - recentRed) / Math.max(1, recentGreen + recentRed);
  const volatility = clamp(standardDeviation(columns.map((point) => point.y)) / 0.22, 0.08, 1);
  const columnCoverage = columns.length / crop.w;
  const signalDensity = totalSignalPixels / (crop.w * crop.h);
  const trendStrength = clamp(Math.abs(slope) / 0.2, 0, 1);
  const colorAgreement = clamp(Math.abs(candleBias), 0, 1);
  const edgeClarity = clamp(Math.abs(position - 0.5) * 2, 0, 1);
  const movementNoise =
    columns.length > 1
      ? clamp(
          average(
            columns.slice(1).map((point, index) => Math.abs(point.y - columns[index].y)),
          ) / 0.055,
          0,
          1,
        )
      : 1;
  const readableCandles = clamp(columnCoverage * 0.7 + signalDensity * 3, 0, 1);
  const trend = slope > 0.08 ? "alta" : slope < -0.08 ? "baixa" : "lateral";
  const band = position >= 0.62 ? "lower" : position <= 0.38 ? "upper" : "middle";
  const touchedUpper = (recentHighTouch - minY) / priceRange <= 0.24;
  const touchedLower = (recentLowTouch - minY) / priceRange >= 0.76;
  const rejectionSellStrength = clamp(
    (touchedUpper ? 0.8 : 0) + Math.max(0, -recentSlope) * 5 + Math.max(0, -recentCandleBias) * 0.9,
    0,
    2.4,
  );
  const rejectionBuyStrength = clamp(
    (touchedLower ? 0.8 : 0) + Math.max(0, recentSlope) * 5 + Math.max(0, recentCandleBias) * 0.9,
    0,
    2.4,
  );
  const rejection =
    rejectionSellStrength >= 1.15 && rejectionSellStrength > rejectionBuyStrength
      ? "sell"
      : rejectionBuyStrength >= 1.15 && rejectionBuyStrength > rejectionSellStrength
        ? "buy"
        : null;
  const momentumBuyStrength = clamp(
    Math.max(0, recentSlope) * 7 + Math.max(0, recentCandleBias) * 1.1 + (trend === "alta" ? 0.35 : 0),
    0,
    2.4,
  );
  const momentumSellStrength = clamp(
    Math.max(0, -recentSlope) * 7 + Math.max(0, -recentCandleBias) * 1.1 + (trend === "baixa" ? 0.35 : 0),
    0,
    2.4,
  );
  const quickMomentum =
    momentumBuyStrength >= 1.05 && momentumBuyStrength > momentumSellStrength
      ? "buy"
      : momentumSellStrength >= 1.05 && momentumSellStrength > momentumBuyStrength
        ? "sell"
        : null;
  const ma =
    rejection === "sell"
      ? "bearish"
      : rejection === "buy"
        ? "bullish"
        : quickMomentum === "buy"
          ? "bullish"
          : quickMomentum === "sell"
            ? "bearish"
            : slope > 0.07
          ? "bullish"
          : slope < -0.07
            ? "bearish"
            : "neutral";
  const rsi = Math.round(clamp(50 + slope * 120 + candleBias * 18 - (position - 0.5) * 24, 18, 82));
  const confidence = Math.round(
    clamp(
      34 +
        trendStrength * 22 +
        colorAgreement * 14 +
        edgeClarity * 10 +
        readableCandles * 12 -
        movementNoise * 12 +
        Math.max(rejectionSellStrength, rejectionBuyStrength) * 5 +
        Math.max(momentumBuyStrength, momentumSellStrength) * 5,
      32,
      86,
    ),
  );

  return {
    trend,
    band,
    ma,
    rsi,
    confidence,
    candleBias,
    recentCandleBias,
    recentSlope,
    rejection,
    rejectionStrength: Math.max(rejectionSellStrength, rejectionBuyStrength),
    quickMomentum,
    momentumStrength: Math.max(momentumBuyStrength, momentumSellStrength),
    volatility,
    supportRatio: clamp(maxY + 0.04, 0.18, 0.88),
    resistanceRatio: clamp(minY - 0.04, 0.12, 0.82),
    notes: [
      `inclinacao visual ${trend}`,
      recentGreen >= recentRed ? "predominio recente de candles verdes" : "predominio recente de candles vermelhos",
      rejection === "sell"
        ? "toque e rejeicao visual na resistencia"
        : rejection === "buy"
          ? "toque e rejeicao visual no suporte"
          : "sem rejeicao forte confirmada",
      quickMomentum === "buy"
        ? "impulso curto favorece compra"
        : quickMomentum === "sell"
          ? "impulso curto favorece venda"
          : "sem impulso curto dominante",
      band === "lower"
        ? "preco perto da faixa inferior"
        : band === "upper"
          ? "preco perto da faixa superior"
          : "preco no centro do canal",
    ],
  };
}

function fallbackVisualProfile(reason) {
  return {
    trend: "lateral",
    band: "middle",
    ma: "neutral",
    rsi: 50,
    confidence: 35,
    candleBias: 0,
    recentCandleBias: 0,
    recentSlope: 0,
    rejection: null,
    rejectionStrength: 0,
    quickMomentum: null,
    momentumStrength: 0,
    volatility: 0.35,
    supportRatio: 0.72,
    resistanceRatio: 0.28,
    notes: [reason, "leitura visual conservadora aplicada"],
  };
}

function average(values) {
  if (!values.length) {
    return 0;
  }

  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function standardDeviation(values) {
  const avg = average(values);
  const variance = average(values.map((value) => (value - avg) ** 2));
  return Math.sqrt(variance);
}

function calculateSignal() {
  return activeMode === "pro" ? calculateProSignal() : calculateBasicSignal();
}

function signalContextLabel(profile, direction) {
  if (!profile || direction === "wait") {
    return "leitura neutra";
  }

  if (profile.trend === "alta" && direction === "sell") {
    return "alta com exaustao";
  }

  if (profile.trend === "baixa" && direction === "buy") {
    return "baixa com repique";
  }

  if (direction === "buy") {
    return profile.quickMomentum === "buy" ? "impulso de alta" : "compra alinhada";
  }

  return profile.quickMomentum === "sell" ? "impulso de baixa" : "venda alinhada";
}

function calculateBasicSignal() {
  if (!uploadedImage || !visualProfile) {
    return {
      direction: "wait",
      score: 0,
      confidence: 0,
      reasons: ["nenhum print foi carregado para leitura visual"],
      source: "Basico",
    };
  }

  const profile = visualProfile;
  const market = currentMarketProfile();
  let score = 0;
  const reasons = [
    `${market.label}: pesos ajustados para ${currentAsset().family.toLowerCase()} em vela de 1 minuto`,
    ...profile.notes,
  ];
  const hasSellRejection = profile.rejection === "sell";
  const hasBuyRejection = profile.rejection === "buy";
  const hasBuyMomentum = profile.quickMomentum === "buy";
  const hasSellMomentum = profile.quickMomentum === "sell";

  if (profile.trend === "alta" && !hasSellRejection && !hasSellMomentum) {
    score += hasBuyMomentum ? market.trendWeight * 0.88 : market.trendWeight;
  }

  if (profile.trend === "baixa" && !hasBuyRejection && !hasBuyMomentum) {
    score -= hasSellMomentum ? market.trendWeight * 0.88 : market.trendWeight;
  }

  if (profile.candleBias > 0.08) {
    score += hasSellRejection || hasSellMomentum ? 0.15 : market.candleWeight;
  }

  if (profile.candleBias < -0.08) {
    score -= hasBuyRejection || hasBuyMomentum ? 0.15 : market.candleWeight;
  }

  if (profile.recentCandleBias > 0.12) {
    score += hasSellRejection ? 0.15 : market.recentWeight;
    reasons.push("candles recentes favorecem compra");
  }

  if (profile.recentCandleBias < -0.12) {
    score -= hasBuyRejection ? 0.15 : market.recentWeight;
    reasons.push("candles recentes favorecem venda");
  }

  if (profile.band === "lower") {
    score += market.bandWeight;
    reasons.push("regiao sugere possivel repique de compra");
  }

  if (profile.band === "upper") {
    score -= market.bandWeight;
    reasons.push("regiao sugere possivel rejeicao de venda");
  }

  if (hasSellRejection) {
    score -= market.rejectionWeight;
    reasons.push("rejeicao na resistencia entra como confluencia de venda");
  }

  if (hasBuyRejection) {
    score += market.rejectionWeight;
    reasons.push("rejeicao no suporte entra como confluencia de compra");
  }

  if (hasBuyMomentum) {
    score += market.momentumWeight;
    reasons.push("impulso curto permite entrada rapida de compra");
  }

  if (hasSellMomentum) {
    score -= market.momentumWeight;
    reasons.push("impulso curto permite entrada rapida de venda");
  }

  if (profile.ma === "bullish") {
    score += hasSellRejection || hasSellMomentum ? 0.15 : market.maWeight;
    reasons.push("medias estimadas apontam para continuacao de alta");
  }

  if (profile.ma === "bearish") {
    score -= hasBuyRejection || hasBuyMomentum ? 0.15 : market.maWeight;
    reasons.push("medias estimadas apontam para continuacao de baixa");
  }

  if (profile.rsi <= 35) {
    score += market.rsiWeight;
    reasons.push(`RSI visual aproximado em ${profile.rsi}, sobrevenda`);
  } else if (profile.rsi >= 65) {
    score -= market.rsiWeight;
    reasons.push(`RSI visual aproximado em ${profile.rsi}, sobrecompra`);
  } else {
    reasons.push(`RSI visual aproximado em ${profile.rsi}`);
  }

  const direction = score >= market.threshold ? "buy" : score <= -market.threshold ? "sell" : "wait";
  return {
    direction,
    score,
    confidence: profile.confidence,
    reasons,
    source: "Basico",
    contextLabel: signalContextLabel(profile, direction),
  };
}

function calculateProSignal() {
  const market = currentMarketProfile();
  const rsi = Number(rsiInput.value);
  const band = bandSelect.value;
  const ma = maSelect.value;
  let score = 0;
  const reasons = [`${market.label}: leitura Pro ajustada para ${currentAsset().name}`];

  if (selectedTrend === "alta") {
    score += 1;
    reasons.push("tendencia visual favorece continuacao de alta");
  }

  if (selectedTrend === "baixa") {
    score -= 1;
    reasons.push("tendencia visual favorece continuacao de baixa");
  }

  if (rsi <= 34) {
    score += 2;
    reasons.push(`RSI em ${rsi}, zona de sobrevenda`);
  } else if (rsi >= 66) {
    score -= 2;
    reasons.push(`RSI em ${rsi}, zona de sobrecompra`);
  } else {
    reasons.push(`RSI em ${rsi}, sem extremo claro`);
  }

  if (band === "lower") {
    score += 1;
    reasons.push("preco proximo da banda inferior de Bollinger");
  }

  if (band === "upper") {
    score -= 1;
    reasons.push("preco proximo da banda superior de Bollinger");
  }

  if (ma === "bullish") {
    score += 1;
    reasons.push("MME 9 acima da MME 21");
  }

  if (ma === "bearish") {
    score -= 1;
    reasons.push("MME 9 abaixo da MME 21");
  }

  const threshold = currentAsset().market === "normal" ? 2.25 : 2;
  const direction = score >= threshold ? "buy" : score <= -threshold ? "sell" : "wait";
  const confidence = Math.round(clamp(48 + Math.abs(score) * 10, 45, 92));

  return { direction, score, confidence, reasons, source: "Pro" };
}

function addMinutesToTime(time, amount) {
  const [hour, minute] = time.split(":").map(Number);
  const total = hour * 60 + minute + amount;
  const normalized = ((total % 1440) + 1440) % 1440;
  return `${pad(Math.floor(normalized / 60))}:${pad(normalized % 60)}`;
}

function renderAnalysis() {
  const signal = calculateSignal();
  lastSignal = signal;
  const assetInfo = currentAsset();
  const asset = assetInfo.name;
  const baseTime = chartTime.value || "00:00";
  const entryTime = addMinutesToTime(baseTime, 1);
  const windowEnd = addMinutesToTime(baseTime, 3);
  const protections = Number(protectionsSelect.value);
  const entries = Array.from({ length: protections + 1 }, (_, index) => ({
    label: index === 0 ? "Entrada" : `Protecao ${index}`,
    time: addMinutesToTime(entryTime, index),
  }));
  lastSchedule = {
    asset,
    market: assetInfo.market,
    marketLabel: currentMarketProfile().label,
    baseTime,
    entryTime,
    windowEnd,
    entries,
  };
  currentSignalId = `signal-${Date.now()}`;

  const labels = {
    buy: {
      pill: "Compra educacional",
      title: `Possivel alta em ${asset}`,
      action: "comprado",
      className: "buy",
    },
    sell: {
      pill: "Venda educacional",
      title: `Possivel baixa em ${asset}`,
      action: "vendido",
      className: "sell",
    },
    wait: {
      pill: "Aguardar",
      title: `Sem entrada limpa em ${asset}`,
      action: "aguardar",
      className: "wait",
    },
  };

  const meta = labels[signal.direction];
  const reasonText = signal.reasons.join(", ");
  const confidenceText = signal.confidence ? `${signal.confidence}%` : "--";
  const counterTrendNote =
    signal.contextLabel === "alta com exaustao"
      ? "<p><strong>Leitura:</strong> a tendencia geral ainda parece alta, mas a entrada sugerida e de venda por possivel exaustao na faixa superior e perda de impulso recente.</p>"
      : signal.contextLabel === "baixa com repique"
        ? "<p><strong>Leitura:</strong> a tendencia geral ainda parece baixa, mas a entrada sugerida e de compra por possivel repique na faixa inferior e recuperacao de impulso recente.</p>"
        : "";
  const entryMarkup =
    signal.direction === "wait"
      ? "<p>O conjunto visual ainda nao criou vantagem rapida suficiente. Melhor esperar um gatilho curto: candle com direcao, forca recente e sem pavio contra a entrada.</p>"
      : `
        <p>Janela sugerida: entre ${entryTime} e ${windowEnd} UTC, com operacao ${meta.action} e expiracao de 1 minuto. Priorize entrada rapida quando o candle confirmar o impulso.</p>
        <ul class="signal-list">
          ${entries
            .map((entry) => `<li><span>${entry.label}</span><strong>${entry.time} UTC</strong></li>`)
            .join("")}
        </ul>
      `;

  resultPanel.innerHTML = `
    <div class="status-pill ${meta.className}">${meta.pill}</div>
    <h2>${meta.title}</h2>
    ${counterTrendNote}
    ${entryMarkup}
    <p><strong>Precisao estimada:</strong> ${confidenceText} no modo ${signal.source}. Isto e uma leitura de probabilidade, nao garantia.</p>
    <p><strong>Por que:</strong> ${reasonText}.</p>
    <p><strong>Depois me conta o resultado.</strong> Assim analisamos juntos a leitura e o comportamento do candle.</p>
  `;

  saveSignalRecord(signal, lastSchedule, reasonText);
  updateAutoReadout();
  drawStage();
}

function saveSignalRecord(signal, schedule, reasonText) {
  const signals = readStorage(storageKeys.signals, []);
  signals.unshift({
    id: currentSignalId,
    createdAt: nowStamp(),
    userEmail: currentUser?.email || "local",
    mode: signal.source,
    asset: schedule.asset,
    market: schedule.marketLabel,
    direction: signal.direction,
    confidence: signal.confidence || 0,
    entryTime: schedule.entryTime,
    windowEnd: schedule.windowEnd,
    entries: schedule.entries,
    reasons: reasonText,
  });
  writeStorage(storageKeys.signals, signals.slice(0, 120));
}

function appendAiMessage(role, text) {
  const message = document.createElement("div");
  message.className = `ai-message ${role}`;
  message.textContent = text;
  aiChat.appendChild(message);
  aiChat.scrollTop = aiChat.scrollHeight;
}

function includesAny(text, terms) {
  return terms.some((term) => text.includes(term));
}

function responseStyle(question) {
  const styles = [
    "Vou olhar com calma.",
    "Boa pergunta. Aqui eu separaria a decisao em partes.",
    "Da para refinar essa leitura sem forcar entrada.",
  ];
  const index = question.split("").reduce((sum, char) => sum + char.charCodeAt(0), 0) % styles.length;
  return styles[index];
}

function confirmationPlan(direction) {
  const state = getIndicatorState();
  const rsiText = state.rsi ? `RSI perto de ${state.rsi}` : "RSI visual ainda neutro";

  if (direction === "buy") {
    return [
      "candle atual abrindo com corpo verde e pouca devolucao",
      "sequencia curta de candles verdes ou retomada rapida depois de pavio inferior",
      `${rsiText} acompanhando a virada para cima`,
      "MME curta inclinando para cima ou preco ficando acima dela",
    ];
  }

  if (direction === "sell") {
    return [
      "candle atual abrindo com corpo vermelho e pouca devolucao",
      "sequencia curta de candles vermelhos ou retomada rapida depois de pavio superior",
      `${rsiText} acompanhando a virada para baixo`,
      "MME curta inclinando para baixo ou preco ficando abaixo dela",
    ];
  }

  return [
    "aparecer corpo de candle com direcao clara, sem muito pavio contra",
    "forca recente ficar do mesmo lado por 1 ou 2 candles",
    `${rsiText} sair da neutralidade acompanhando o candle`,
    "preco respeitar a MME curta sem ficar travado no meio do canal",
  ];
}

function invalidationPlan(direction) {
  if (direction === "buy") {
    return "Eu descartaria a compra se o proximo candle fechar abaixo do suporte marcado, se vier candle vermelho forte contra a entrada ou se a media curta perder inclinacao.";
  }

  if (direction === "sell") {
    return "Eu descartaria a venda se o proximo candle fechar acima da resistencia marcada, se vier candle verde forte contra a entrada ou se a media curta virar para cima.";
  }

  return "Eu descartaria qualquer entrada se o preco continuar no centro do canal, com candles pequenos e pavios dos dois lados. Isso costuma gerar entrada emocional em OTC.";
}

function describeCurrentRead(directionLabel, reasons) {
  return `Leitura atual: ${directionLabel}. Base principal: ${reasons}.`;
}

function lossReview(directionLabel, reasons) {
  const market = currentMarketProfile();
  const confidence = lastSignal.confidence || "--";
  const precisionLine =
    confidence === "--"
      ? "A precisao nao estava definida porque faltava uma leitura mais completa do print."
      : `A precisao estimada era ${confidence}%, entao ainda existia uma margem real para falha.`;

  return [
    `Poxa, entendi. Em ${market.label.toLowerCase()} de 1 minuto isso pode acontecer mesmo quando a leitura fazia sentido no print.`,
    precisionLine,
    `Nesta entrada, o risco principal estava em operar ${directionLabel} com base em: ${reasons}. ${market.riskText} Se o candle seguinte mudou rapido, provavelmente a leitura foi invalidada por ruido, pavio forte, noticia ou falta de continuidade.`,
    "O mais importante agora e nao tentar recuperar no impulso. Melhor mandar outro print e revisar se havia confirmacao suficiente antes da entrada.",
  ].join("\n\n");
}

function answerAiQuestion(question) {
  const normalized = question.toLowerCase();

  if (!lastSignal || !lastSchedule) {
    return "Antes de responder com mais seguranca, gere um sinal. Envie o print no modo Basico ou preencha os indicadores no Pro e clique em Gerar sinal.";
  }

  const directionLabel =
    lastSignal.direction === "buy" ? "compra" : lastSignal.direction === "sell" ? "venda" : "aguardar";
  const reasons = lastSignal.reasons.slice(0, 3).join(", ");
  const market = currentMarketProfile();
  const entriesText = lastSchedule.entries
    .map((entry) => `${entry.label}: ${entry.time} UTC`)
    .join("; ");

  const asksTiming = normalized.includes("momento") || normalized.includes("hora") || normalized.includes("entrar");
  const asksProtection =
    normalized.includes("protecao") ||
    normalized.includes("gale") ||
    normalized.includes("martingale") ||
    normalized.includes("recuper");
  const asksConfirmation =
    includesAny(normalized, ["confirm", "aguard", "esperar", "validar", "gatilho"]) ||
    (asksTiming && normalized.includes("deveria"));
  const reportsLoss = includesAny(normalized, [
    "perdi",
    "perdeu",
    "loss",
    "red",
    "nao coincidiu",
    "nao bateu",
    "deu errado",
    "falhou",
    "errei",
  ]);
  const reportsWin = includesAny(normalized, ["ganhei", "win", "green", "bateu", "deu certo", "lucro"]);
  const tone = responseStyle(question);

  if (reportsLoss) {
    return lossReview(directionLabel, reasons);
  }

  if (reportsWin) {
    return `Boa. Fico feliz que tenha coincidido.\n\nMesmo assim, guarda a leitura: ${describeCurrentRead(directionLabel, reasons)}\n\nO ideal e manter o mesmo gerenciamento e nao aumentar a mao depois de um acerto. O proximo print precisa ser analisado do zero.`;
  }

  if (asksConfirmation) {
    const plan = confirmationPlan(lastSignal.direction);
    const invalidation = invalidationPlan(lastSignal.direction);
    const base =
      lastSignal.direction === "wait"
        ? "Como o sinal atual esta em aguardar, eu nao esperaria uma confirmacao longa. Eu buscaria um gatilho rapido e objetivo antes de clicar."
        : `Para confirmar uma entrada de ${directionLabel}, eu buscaria um gatilho rapido no candle atual ou no proximo, sem esperar demais.`;

    return `${tone}\n\n${base}\n\nO que confirmaria melhor:\n1. ${plan[0]}\n2. ${plan[1]}\n3. ${plan[2]}\n4. ${plan[3]}\n\n${invalidation}\n\nEm ${market.label.toLowerCase()} de 1 minuto, a confirmacao precisa ser simples e rapida. Se esperar varios candles, o ponto pode passar.`;
  }

  if (asksTiming) {
    if (lastSignal.direction === "wait") {
      return `${tone}\n\nNeste print eu nao entraria agora, mas tambem nao esperaria uma confirmacao longa. A leitura atual ficou neutra: ${reasons}.\n\nEu buscaria um gatilho rapido: corpo do candle tomando direcao, pouca devolucao contra a entrada e forca recente do mesmo lado. Se isso aparecer, a entrada pode ser no candle atual ou no proximo minuto.`;
    }

    if (asksProtection) {
      return `${tone}\n\nO melhor momento sugerido e entre ${lastSchedule.entryTime} e ${lastSchedule.windowEnd} UTC, com direcao de ${directionLabel}.\n\nSequencia: ${entriesText}.\n\nEu usaria protecao somente se o movimento rapido ainda estiver vivo. Se o candle virar contra com forca, a protecao deixa de ser tecnica e vira recuperacao emocional.`;
    }

    return `${tone}\n\nO melhor momento sugerido e entre ${lastSchedule.entryTime} e ${lastSchedule.windowEnd} UTC, com direcao de ${directionLabel}.\n\nSequencia sugerida: ${entriesText}.\n\nEu evitaria entrar se o candle ja tiver esticado demais antes do clique. Em binarias, o ponto bom costuma ser quando o impulso acabou de aparecer, nao depois de muita espera.`;
  }

  if (asksProtection) {
    if (lastSignal.direction === "wait") {
      return `${tone}\n\nComo o sinal esta em aguardar, eu nao faria protecao. Protecao so faz sentido quando existe entrada principal clara.\n\nSe ainda nao tem confirmacao, proteger uma entrada fraca apenas aumenta exposicao. Melhor esperar novo print ou novo candle.`;
    }

    return `${tone}\n\nUse protecao com limite. Para esta leitura: ${entriesText}.\n\nEu faria protecao somente se a estrutura do sinal continuar viva. Se o mercado romper contra a ideia original, encerrar e esperar novo print e uma decisao mais limpa.`;
  }

  if (normalized.includes("porque") || normalized.includes("por que") || normalized.includes("motivo")) {
    return `${tone}\n\nA leitura apontou ${directionLabel} por estes fatores: ${lastSignal.reasons.join(", ")}.\n\nA precisao estimada foi ${lastSignal.confidence || "--"}%, mas isso continua sendo probabilidade, nao garantia. O ponto mais importante e ver se o proximo candle confirma a intencao ou invalida a leitura.`;
  }

  if (normalized.includes("risco") || normalized.includes("confiavel") || normalized.includes("assertiv")) {
    return `${tone}\n\nO risco existe porque opcoes binarias em 1 minuto dependem de timing curto. ${market.riskText}\n\nEu trataria esta leitura como apoio operacional, nao como certeza. Precisao estimada: ${lastSignal.confidence || "--"}%. Se o gatilho nao vier claro, a melhor operacao pode ser nao operar.`;
  }

  if (normalized.includes("print") || normalized.includes("grafico") || normalized.includes("indicador")) {
    return `${tone}\n\nNeste grafico eu estou considerando ${directionLabel}. Principais pontos: ${reasons}.\n\nAs marcacoes no print mostram suporte, resistencia, medias e bandas estimadas. Eu usaria essas marcacoes para procurar rejeicao ou rompimento confirmado, nao para entrar no meio do movimento.`;
  }

  if (lastSignal.direction === "wait") {
    return `${tone}\n\nEu aguardaria, mas por pouco tempo: aguardaria um gatilho rapido.\n\nMotivo principal: ${reasons}.\n\nA confirmacao que eu gostaria de ver e corpo de candle tomando direcao, forca recente alinhada e pouca devolucao contra a entrada. Se isso nao aparecer em 1 ou 2 candles, melhor esperar outro print.`;
  }

  return `${tone}\n\nO sinal atual favorece ${directionLabel} em ${lastSchedule.asset}, entre ${lastSchedule.entryTime} e ${lastSchedule.windowEnd} UTC.\n\nMotivo: ${reasons}.\n\nDepois me conta o resultado para analisarmos juntos a leitura e o comportamento do candle.`;
}

function handleAiQuestion() {
  const question = aiQuestion.value.trim();

  if (!question) {
    appendAiMessage("assistant", "Digite uma pergunta sobre o sinal, o melhor momento, protecoes ou a analise do print.");
    return;
  }

  appendAiMessage("user", question);
  const answer = answerAiQuestion(question);
  appendAiMessage("assistant", answer);
  saveQuestionRecord(question, answer);
  aiQuestion.value = "";
}

function saveQuestionRecord(question, answer) {
  const questions = readStorage(storageKeys.questions, []);
  questions.unshift({
    id: `question-${Date.now()}`,
    signalId: currentSignalId,
    createdAt: nowStamp(),
    userEmail: currentUser?.email || "local",
    asset: lastSchedule?.asset || "Sem sinal vinculado",
    direction: lastSignal?.direction || "sem sinal",
    question,
    answer,
  });
  writeStorage(storageKeys.questions, questions.slice(0, 200));
}

function updateAutoReadout() {
  if (!visualProfile) {
    autoTrend.textContent = "Aguardando print";
    autoConfidence.textContent = "--";
    autoBand.textContent = "--";
    return;
  }

  const bandLabels = {
    lower: "Faixa inferior",
    middle: "Centro do canal",
    upper: "Faixa superior",
  };

  autoTrend.textContent = lastSignal?.contextLabel || visualProfile.trend;
  autoConfidence.textContent = `${visualProfile.confidence}%`;
  autoBand.textContent = bandLabels[visualProfile.band];
}

function setMode(mode) {
  activeMode = mode;
  lastSignal = null;
  updateAutoReadout();
  basicPanel.classList.toggle("hidden-panel", mode !== "basic");
  proPanel.classList.toggle("hidden-panel", mode !== "pro");
  modeHint.textContent = modeHints[mode];

  document.querySelectorAll("[data-mode]").forEach((button) => {
    const isActive = button.dataset.mode === mode;
    button.classList.toggle("active", isActive);
    button.setAttribute("aria-selected", String(isActive));
  });

  drawStage();
}

function resetApp() {
  uploadedImage = null;
  visualProfile = null;
  lastSignal = null;
  lastSchedule = null;
  currentSignalId = null;
  screenshotInput.value = "";
  rsiInput.value = "42";
  rsiValue.textContent = "42";
  bandSelect.value = "middle";
  maSelect.value = "neutral";
  selectedTrend = "lateral";
  document.querySelectorAll("[data-trend]").forEach((button) => {
    button.classList.toggle("active", button.dataset.trend === selectedTrend);
  });
  emptyState.hidden = false;
  updateAutoReadout();
  resultPanel.innerHTML = `
    <div class="status-pill neutral">Aguardando print</div>
    <h2>Nenhuma analise gerada</h2>
    <p>Use o modo Basico para gerar pelo print ou o modo Pro para informar indicadores.</p>
  `;
  aiChat.innerHTML = `
    <div class="ai-message assistant">
      Pergunte sobre o melhor momento, motivo da entrada, protecoes ou se vale aguardar.
    </div>
  `;
  aiQuestion.value = "";
  drawStage();
}

function openModal(html) {
  modalContent.innerHTML = html;
  modalBackdrop.classList.remove("hidden-panel");
  appMenu.classList.remove("open");
  menuButton.classList.remove("active");
  menuButton.setAttribute("aria-expanded", "false");
}

function closeModal() {
  modalBackdrop.classList.add("hidden-panel");
  modalContent.innerHTML = "";
}

function openInstructions() {
  openModal(`
    <h2>Instrucoes do The North Signal</h2>
    <p>O The North Signal e uma ferramenta educacional para apoiar leituras rapidas de opcoes binarias em vela de 1 minuto. Ela interpreta o print do grafico, organiza confluencias tecnicas e sugere compra, venda ou aguardar.</p>
    <p>A precisao exibida e uma estimativa visual da qualidade do sinal, nao uma promessa de acerto. Mesmo uma leitura forte pode falhar por volatilidade, pavio, noticia, atraso de entrada ou mudanca brusca de fluxo.</p>

    <h3>Modo Basico</h3>
    <ol>
      <li>Escolha o ativo ou par na lista. OTC e pares normais usam pesos diferentes.</li>
      <li>Envie um print recente do grafico em vela de 1 minuto.</li>
      <li>Confirme a hora UTC aproximada do print.</li>
      <li>Clique em Gerar sinal.</li>
      <li>Leia a direcao sugerida, a janela de entrada e as protecoes.</li>
      <li>Use a area Perguntar para IA para pedir confirmacao, motivo da entrada ou revisao do resultado.</li>
    </ol>
    <p>No Basico, a IA observa tendencia visual, impulso recente, rejeicoes, regiao do preco, RSI aproximado, medias e bandas estimadas.</p>

    <h3>Modo Pro</h3>
    <ol>
      <li>Escolha o ativo ou par.</li>
      <li>Preencha tendencia visual, RSI, posicao nas Bollinger e medias moveis.</li>
      <li>Clique em Gerar sinal.</li>
      <li>Use a resposta como apoio operacional, validando se o candle atual ainda respeita a leitura.</li>
    </ol>
    <p>O Pro tende a ser mais preciso quando o operador informa indicadores corretamente. Ainda assim, a decisao final depende de gestao de banca, timing e controle emocional.</p>
  `);
}

function openSignalHistory() {
  const signals = readStorage(storageKeys.signals, []).filter((item) => item.userEmail === (currentUser?.email || "local"));
  const items = signals.length
    ? signals
        .map(
          (signal) => `
            <li class="modal-item">
              <strong>${signal.asset} - ${signal.direction.toUpperCase()}</strong>
              <p>${formatDateTime(signal.createdAt)} | ${signal.market} | ${signal.mode} | Precisao ${signal.confidence || "--"}%</p>
              <p>Janela: ${signal.entryTime} a ${signal.windowEnd} UTC</p>
              <p>${signal.reasons}</p>
            </li>
          `,
        )
        .join("")
    : `<li class="modal-item"><p>Nenhum sinal gerado ainda.</p></li>`;

  openModal(`
    <h2>Historico de sinais</h2>
    <ul class="modal-list">${items}</ul>
  `);
}

function openQuestionHistory() {
  const questions = readStorage(storageKeys.questions, []).filter(
    (item) => item.userEmail === (currentUser?.email || "local"),
  );
  const items = questions.length
    ? questions
        .map(
          (item) => `
            <li class="modal-item">
              <strong>${item.asset} - ${item.direction.toUpperCase()}</strong>
              <p>${formatDateTime(item.createdAt)} | Sinal vinculado: ${item.signalId || "sem sinal"}</p>
              <p><strong>Pergunta:</strong> ${item.question}</p>
              <p><strong>IA:</strong> ${item.answer}</p>
            </li>
          `,
        )
        .join("")
    : `<li class="modal-item"><p>Nenhuma duvida enviada ainda.</p></li>`;

  openModal(`
    <h2>Historico de duvidas</h2>
    <ul class="modal-list">${items}</ul>
  `);
}

function openAccount() {
  const signals = readStorage(storageKeys.signals, []).filter((item) => item.userEmail === currentUser?.email);
  const questions = readStorage(storageKeys.questions, []).filter((item) => item.userEmail === currentUser?.email);
  openModal(`
    <h2>Minha conta</h2>
    <div class="account-grid">
      <div><span>Nome</span><strong>${currentUser?.name || "--"}</strong></div>
      <div><span>Email</span><strong>${currentUser?.email || "--"}</strong></div>
      <div><span>Telefone</span><strong>${currentUser?.phone || "--"}</strong></div>
      <div><span>Conta criada</span><strong>${currentUser?.createdAt ? formatDateTime(currentUser.createdAt) : "--"}</strong></div>
      <div><span>Sinais gerados</span><strong>${signals.length}</strong></div>
      <div><span>Duvidas enviadas</span><strong>${questions.length}</strong></div>
    </div>
  `);
}

screenshotInput.addEventListener("change", (event) => {
  const [file] = event.target.files;
  if (!file) {
    return;
  }

  const image = new Image();
  image.onload = () => {
    uploadedImage = image;
    visualProfile = analyzeScreenshot(image);
    lastSignal = null;
    currentSignalId = null;
    emptyState.hidden = true;
    updateAutoReadout();
    drawStage();
  };
  image.src = URL.createObjectURL(file);
});

document.querySelectorAll("[data-mode]").forEach((button) => {
  button.addEventListener("click", () => setMode(button.dataset.mode));
});

document.querySelectorAll("[data-auth-tab]").forEach((button) => {
  button.addEventListener("click", () => {
    const tab = button.dataset.authTab;
    authMessage.textContent = "";
    loginForm.classList.toggle("hidden-panel", tab !== "login");
    registerForm.classList.toggle("hidden-panel", tab !== "register");
    forgotForm.classList.toggle("hidden-panel", tab !== "forgot");
    document.querySelectorAll(".auth-tab").forEach((item) => {
      item.classList.toggle("active", item.dataset.authTab === tab);
    });
    authGate.querySelector(".auth-card").scrollTop = 0;
  });
});

forgotButton.addEventListener("click", () => {
  authMessage.textContent = "";
  loginForm.classList.add("hidden-panel");
  registerForm.classList.add("hidden-panel");
  forgotForm.classList.remove("hidden-panel");
  document.querySelectorAll(".auth-tab").forEach((item) => item.classList.remove("active"));
  authGate.querySelector(".auth-card").scrollTop = 0;
});

registerForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const name = document.querySelector("#registerName").value.trim();
  const email = document.querySelector("#registerEmail").value.trim().toLowerCase();
  const phone = document.querySelector("#registerPhone").value.trim();
  const password = document.querySelector("#registerPassword").value;
  const confirmPassword = document.querySelector("#registerConfirmPassword").value;

  if (!name || !email || !phone || !password) {
    authMessage.textContent = "Preencha todos os campos para criar sua conta.";
    return;
  }

  if (password !== confirmPassword) {
    authMessage.textContent = "A confirmacao de senha nao confere.";
    return;
  }

  const user = { name, email, phone, password, createdAt: nowStamp() };
  writeStorage(storageKeys.user, user);
  writeStorage(storageKeys.session, { email });
  currentUser = user;
  setAuthGateVisible(false);
  registerForm.reset();
});

loginForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const email = document.querySelector("#loginEmail").value.trim().toLowerCase();
  const password = document.querySelector("#loginPassword").value;
  const user = readStorage(storageKeys.user, null);
  const matchedUser =
    email === demoUser.email && password === demoUser.password
      ? demoUser
      : user?.email === email && user?.password === password
        ? user
        : null;

  if (!matchedUser) {
    authMessage.textContent = "Email ou senha incorretos.";
    return;
  }

  writeStorage(storageKeys.session, { email });
  currentUser = matchedUser;
  setAuthGateVisible(false);
  loginForm.reset();
});

forgotForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const email = document.querySelector("#forgotEmail").value.trim().toLowerCase();
  const user = readStorage(storageKeys.user, null);
  authMessage.textContent =
    user?.email === email
      ? "Conta localizada. Nesta versao local, fale com o suporte para redefinir a senha."
      : "Nao encontramos uma conta com esse email neste navegador.";
});

menuButton.addEventListener("click", () => {
  const isOpen = appMenu.classList.toggle("open");
  menuButton.classList.toggle("active", isOpen);
  menuButton.setAttribute("aria-expanded", String(isOpen));
});

appMenu.addEventListener("click", (event) => {
  const panel = event.target?.dataset?.panel;
  if (panel === "instructions") openInstructions();
  if (panel === "signalHistory") openSignalHistory();
  if (panel === "questionHistory") openQuestionHistory();
  if (panel === "account") openAccount();
});

logoutButton.addEventListener("click", () => {
  localStorage.removeItem(storageKeys.session);
  currentUser = null;
  setAuthGateVisible(true);
  appMenu.classList.remove("open");
});

modalCloseButton.addEventListener("click", closeModal);
modalBackdrop.addEventListener("click", (event) => {
  if (event.target === modalBackdrop) closeModal();
});

document.querySelectorAll("[data-trend]").forEach((button) => {
  button.addEventListener("click", () => {
    selectedTrend = button.dataset.trend;
    document.querySelectorAll("[data-trend]").forEach((item) => {
      item.classList.toggle("active", item === button);
    });
    drawStage();
  });
});

document.querySelectorAll("[data-overlay]").forEach((button) => {
  button.addEventListener("click", () => {
    overlayMode = button.dataset.overlay;
    document.querySelectorAll("[data-overlay]").forEach((item) => {
      item.classList.toggle("active", item === button);
    });
    drawStage();
  });
});

rsiInput.addEventListener("input", () => {
  rsiValue.textContent = rsiInput.value;
  drawStage();
});

[bandSelect, maSelect, assetSelect, protectionsSelect].forEach((control) => {
  control.addEventListener("change", drawStage);
});

analyzeButton.addEventListener("click", renderAnalysis);
resetButton.addEventListener("click", resetApp);
askAiButton.addEventListener("click", handleAiQuestion);
countrySelect.addEventListener("change", updateClock);
aiQuestion.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
    handleAiQuestion();
  }
});
window.addEventListener("resize", resizeCanvas);

setDefaultChartTime();
updateClock();
setInterval(updateClock, 1000);
setMode("basic");
loadCurrentUser();
resizeCanvas();
