/**
 * BINMAX // MINI-CHARTS, B1 SPARKLINE, QUANT CANDLES & AREA BUDGET (Faixas B e D)
 * ================================================================================
 * Renderiza em 60 FPS via Canvas 2D (com proteção total contra NaN / raio negativo):
 * - B1: Live Equity & MTM Sparkline + Partículas Ascendentes + Radar Pulse (canvas-b1-spark)
 * - B2: Confluence Ladder com pulso viajante 60fps e anéis de sonar nos vértices (canvas-pyramid)
 * - B3: Ativo Spot M1 com interpolação 60fps, Canal de Bollinger, EMAs 9/20, Volume,
 *       Beacon pulsante na vela viva, Linha de Entrada LOCK e Pílula Laranja deslizante (canvas-spot)
 * - B4: Feed Latency & Basis com rolagem contínua 60fps (canvas-latency)
 * - B5: Signal Confidence & Exposure em degraus iluminados com scanner 60fps (canvas-exposure)
 * - D1: Area Budget ("THE SIGNAL AS AN AREA · WHEN IT LOCKS" + LOCK ZONE) (canvas-area-budget)
 */

class TerminalChartsEngine {
  constructor() {
    this.cB1Spark = this.setupCanvas("canvas-b1-spark");
    this.cPyramid = this.setupCanvas("canvas-pyramid");
    this.cSpot = this.setupCanvas("canvas-spot");
    this.cLatency = this.setupCanvas("canvas-latency");
    this.cExposure = this.setupCanvas("canvas-exposure");
    this.cAreaBudget = this.setupCanvas("canvas-area-budget");

    this.spotPill = document.getElementById("spot-price-pill");

    // Estado de B1 (Sparkline de Performance + Partículas)
    this.b1SparkSeries = [];
    for (let i = 0; i < 48; i++) {
      this.b1SparkSeries.push(0.32 + (i / 48) * 0.42 + Math.sin(i * 0.35) * 0.08);
    }
    this.b1Particles = [];
    for (let i = 0; i < 16; i++) {
      this.b1Particles.push({
        xRatio: 0.25 + Math.random() * 0.72,
        yRatio: 0.2 + Math.random() * 0.75,
        vy: 0.003 + Math.random() * 0.005,
        size: 1.0 + Math.random() * 1.6,
        alpha: 0.25 + Math.random() * 0.65
      });
    }

    // Estado de B2 (Pyramid / Confluence Ladder)
    this.ladderLabels = ["BB-Z", "RSI7", "EMA", "WICK", "FLOW"];
    this.currentConfluenceLevel = -1;
    this.ladderPoints = [];
    this.addConfluenceStep(4, true);

    // Estado de B3 (Candles M1 Reais + Interpolação 60fps + Trava Zero-Repaint)
    this.activeSymbol = null;
    this.candles = this.generateInitialCandles(24, 1.29812);
    this.smoothClose = 1.29812;
    this.targetClose = 1.29812;
    this.lockedSignalId = null;
    this.lockedEntryPrice = null;
    this.lockedDirection = "CALL";
    this.lockedSignalHash = "ZR-LOCK";

    // Estado de B4 (Latency Stream contínuo)
    this.latencySeries = [];
    for (let i = 0; i < 65; i++) {
      this.latencySeries.push({
        val: 0.42 + Math.sin(i * 0.25) * 0.2 + (Math.random() - 0.5) * 0.1,
        hasMarker: i % 10 === 0
      });
    }

    // Estado de B5 (Step Area Exposure)
    this.exposureSteps = [0.28, 0.34, 0.42, 0.48, 0.55, 0.64, 0.72, 0.78, 0.85, 0.91];

    // Estado de D1 (Area Budget)
    this.areaSeries = [];
    this.refSeries = [];
    this.isLockedState = false;
    this.lockDirectionLabel = "ACIMA ▲";
    this.initAreaBudgetSeries();
    this._needsResize = false;
    this._lastSpotPillTop = "";
    this._lastSpotPillTxt = "";

    window.addEventListener("resize", () => {
      this._needsResize = true;
    });
  }

  setupCanvas(id) {
    const el = document.getElementById(id);
    if (!el) return null;
    const ctx = el.getContext("2d");
    const cObj = { el, ctx, w: 0, h: 0, dpr: 1 };
    this.syncCanvasDimensions(cObj);
    return cObj;
  }

  syncCanvasDimensions(cObj) {
    if (!cObj || !cObj.el) return;
    const el = cObj.el;
    const parent = el.parentElement;
    const rect = parent ? parent.getBoundingClientRect() : el.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(60, Math.round(rect.width || el.clientWidth || 180));
    const h = Math.max(24, Math.round(rect.height || el.clientHeight || 80));
    const pixelW = Math.round(w * dpr);
    const pixelH = Math.round(h * dpr);

    if (el.width !== pixelW || el.height !== pixelH || cObj.w !== w || cObj.h !== h) {
      el.width = pixelW;
      el.height = pixelH;
      cObj.w = w;
      cObj.h = h;
      cObj.dpr = dpr;
      cObj.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
  }

  resizeAll() {
    this.syncCanvasDimensions(this.cB1Spark);
    this.syncCanvasDimensions(this.cPyramid);
    this.syncCanvasDimensions(this.cSpot);
    this.syncCanvasDimensions(this.cLatency);
    this.syncCanvasDimensions(this.cExposure);
    this.syncCanvasDimensions(this.cAreaBudget);
  }

  generateInitialCandles(count, basePrice) {
    const arr = [];
    let p = Number.isFinite(basePrice) && basePrice > 0 ? basePrice : 1.29812;
    const now = Date.now();
    const stepScale = p >= 100 ? p * 0.0007 : p * 0.00035;
    for (let i = count; i >= 1; i--) {
      const open = p;
      const delta = (Math.random() - 0.47) * stepScale;
      const close = open + delta;
      const high = Math.max(open, close) + Math.random() * stepScale * 0.75;
      const low = Math.min(open, close) - Math.random() * stepScale * 0.75;
      arr.push({
        time: Math.floor((now - i * 60000) / 60000) * 60000,
        open,
        high,
        low,
        close,
        volume: 12 + Math.floor(Math.random() * 28)
      });
      p = close;
    }
    return arr;
  }

  pushB1SparkPoint(normVal) {
    const safeVal = Number.isFinite(normVal) ? normVal : 0.65;
    const last = this.b1SparkSeries[this.b1SparkSeries.length - 1] ?? 0.65;
    const next = Math.max(0.18, Math.min(0.92, last * 0.65 + safeVal * 0.35 + (Math.random() - 0.46) * 0.06));
    this.b1SparkSeries.push(next);
    if (this.b1SparkSeries.length > 48) {
      this.b1SparkSeries.shift();
    }
  }

  initAreaBudgetSeries() {
    this.areaSeries = [];
    this.refSeries = [];
    let ref = 0.25;
    let price = 0.26;
    for (let i = 0; i < 60; i++) {
      ref = Math.max(0.15, Math.min(0.45, ref + (Math.random() - 0.5) * 0.03));
      if (i < 25) {
        price = ref + (Math.random() - 0.48) * 0.08;
      } else {
        const dropProgress = (i - 25) / 35;
        price = ref + dropProgress * 0.52 + (Math.random() - 0.5) * 0.05;
      }
      this.refSeries.push(ref);
      this.areaSeries.push(Math.min(0.92, Math.max(0.1, price)));
    }
  }

  addConfluenceStep(level = 4, force = false) {
    const count = Math.max(2, Math.min(5, Number(level) || 3));
    if (!force && count === this.currentConfluenceLevel && this.ladderPoints.length === 5) {
      return;
    }
    this.currentConfluenceLevel = count;
    this.ladderPoints = [];
    const now = performance.now();
    for (let i = 0; i < 5; i++) {
      const ratio = 0.10 + (i / 4) * 0.80;
      const isActive = i < count;
      this.ladderPoints.push({
        xRatio: ratio,
        yRatio: isActive ? (0.80 - (i / 4) * 0.60) : 0.82,
        active: isActive,
        label: this.ladderLabels[i] || `L${i + 1}`,
        bornAt: i === count - 1 ? now : 0
      });
    }
  }

  pushLatencyPoint(normVal, isHighlight = false) {
    const v = Number.isFinite(normVal) ? normVal : 0.35;
    this.latencySeries.push({
      val: Math.max(0.08, Math.min(0.92, v)),
      hasMarker: Boolean(isHighlight)
    });
    if (this.latencySeries.length > 65) {
      this.latencySeries.shift();
    }
  }

  pushExposureStep(normVal) {
    const v = Number.isFinite(normVal) ? normVal : 0.65;
    this.exposureSteps.push(Math.max(0.14, Math.min(0.94, v)));
    if (this.exposureSteps.length > 14) {
      this.exposureSteps.shift();
    }
  }

  sanitizeCandle(c, fallbackPrice) {
    if (!c) return null;
    const close = Number(c.close);
    if (!Number.isFinite(close) || close <= 0) return null;
    if (fallbackPrice && Math.abs(close - fallbackPrice) / fallbackPrice > 0.04) return null;
    const open = Number.isFinite(Number(c.open)) && Number(c.open) > 0 ? Number(c.open) : close;
    const high = Number.isFinite(Number(c.high)) && Number(c.high) > 0 ? Math.max(Number(c.high), open, close) : Math.max(open, close);
    const low = Number.isFinite(Number(c.low)) && Number(c.low) > 0 ? Math.min(Number(c.low), open, close) : Math.min(open, close);
    return {
      time: Number(c.time) || Date.now(),
      open,
      high,
      low,
      close,
      volume: Number(c.volume) || 15
    };
  }

  updateSpotFromAsset(recentCandles, currentCandle, symbol = null, activeSignal = null) {
    const curClose = currentCandle && Number.isFinite(Number(currentCandle.close)) && Number(currentCandle.close) > 0
      ? Number(currentCandle.close)
      : null;
    const lastHistClose = Array.isArray(recentCandles) && recentCandles.length > 0 && Number.isFinite(Number(recentCandles[recentCandles.length - 1]?.close))
      ? Number(recentCandles[recentCandles.length - 1].close)
      : null;
    const refPrice = curClose || lastHistClose;

    if (symbol && symbol !== this.activeSymbol) {
      this.activeSymbol = symbol;
      if (refPrice) {
        this.candles = this.generateInitialCandles(24, refPrice);
        this.smoothClose = refPrice;
        this.targetClose = refPrice;
      }
    }

    if (activeSignal && Number.isFinite(Number(activeSignal.entryPrice)) && Number(activeSignal.entryPrice) > 0) {
      const sigId = activeSignal.id || "sig_live";
      // Trava Visual Zero-Repaint: se o mesmo sinal já está travado na tela, PROIBIDO alterar entryPrice ou direction!
      if (this.lockedSignalId !== sigId || this.lockedEntryPrice === null) {
        this.lockedSignalId = sigId;
        this.lockedEntryPrice = Number(activeSignal.entryPrice);
        this.lockedDirection = activeSignal.direction === "PUT" ? "PUT" : "CALL";
        this.lockedSignalHash = activeSignal.signalHash ? String(activeSignal.signalHash).slice(0, 6) : "ZR-LOCK";
        this.lockedLeadAgent = activeSignal.leadAgent ? String(activeSignal.leadAgent) : "SNIPER";
        this.lockedConsensus = activeSignal.consensus ? String(activeSignal.consensus).split(" ")[0] : "3/3";
      }
    } else {
      this.lockedSignalId = null;
      this.lockedEntryPrice = null;
      this.lockedLeadAgent = null;
      this.lockedConsensus = null;
    }

    if (Array.isArray(recentCandles) && recentCandles.length >= 3) {
      const merged = [];
      for (const raw of recentCandles.slice(-24)) {
        const clean = this.sanitizeCandle(raw, refPrice);
        if (clean) merged.push(clean);
      }
      const cleanCur = this.sanitizeCandle(currentCandle, refPrice);
      if (cleanCur) {
        if (merged.length > 0 && merged[merged.length - 1].time === cleanCur.time) {
          merged[merged.length - 1] = cleanCur;
        } else {
          merged.push(cleanCur);
        }
      }
      if (merged.length >= 3) {
        this.candles = merged.slice(-25);
      }
    } else {
      const cleanCur = this.sanitizeCandle(currentCandle, refPrice);
      if (cleanCur) {
        const last = this.candles[this.candles.length - 1];
        if (!last || Math.abs(last.close - cleanCur.close) / cleanCur.close > 0.02) {
          this.candles = this.generateInitialCandles(23, cleanCur.close);
          this.candles.push(cleanCur);
          this.smoothClose = cleanCur.close;
        } else if (last.time === cleanCur.time) {
          this.candles[this.candles.length - 1] = cleanCur;
        } else {
          this.candles.push(cleanCur);
          if (this.candles.length > 25) this.candles.shift();
        }
      }
    }

    if (this.candles.length > 0) {
      const latestClose = this.candles[this.candles.length - 1].close;
      if (Number.isFinite(latestClose) && latestClose > 0) {
        this.targetClose = latestClose;
        if (!Number.isFinite(this.smoothClose) || Math.abs(this.smoothClose - latestClose) / latestClose > 0.015) {
          this.smoothClose = latestClose;
        }
      }
    }
  }

  setAreaLockMode(isLocked, progress = 0, dirLabel = "ACIMA ▲") {
    this.isLockedState = Boolean(isLocked);
    this.lockProgress = Number.isFinite(progress) ? progress : 0;
    this.lockDirectionLabel = dirLabel || "ACIMA ▲";
  }

  stepAreaBudget(inLockState) {
    const lastRef = this.refSeries[this.refSeries.length - 1] || 0.25;
    const nextRef = Math.max(0.16, Math.min(0.36, lastRef + (Math.random() - 0.5) * 0.025));

    let nextPrice;
    if (inLockState) {
      const lastP = this.areaSeries[this.areaSeries.length - 1] || 0.65;
      nextPrice = Math.max(0.58, Math.min(0.90, lastP + (Math.random() - 0.44) * 0.035));
    } else {
      nextPrice = Math.max(0.20, Math.min(0.62, nextRef + 0.14 + (Math.random() - 0.48) * 0.06));
    }

    this.refSeries.push(nextRef);
    this.areaSeries.push(nextPrice);
    if (this.refSeries.length > 60) {
      this.refSeries.shift();
      this.areaSeries.shift();
    }
  }

  renderAll(nowMs) {
    const tMs = Math.max(0, Number.isFinite(nowMs) ? nowMs : performance.now());
    if (this._needsResize) {
      this._needsResize = false;
      this.resizeAll();
    }
    try { this.renderB1Sparkline(tMs); } catch (e) {}
    try { this.renderPyramid(tMs); } catch (e) {}
    try { this.renderSpotCandles(tMs); } catch (e) {}
    try { this.renderLatency(tMs); } catch (e) {}
    try { this.renderExposure(tMs); } catch (e) {}
    try { this.renderAreaBudget(tMs); } catch (e) {}
  }

  /**
   * B1: Sparkline de Equity + Partículas Ascendentes + Radar Pulse em 60 FPS
   */
  renderB1Sparkline(nowMs) {
    if (!this.cB1Spark) return;
    const { ctx, w, h } = this.cB1Spark;
    ctx.clearRect(0, 0, w, h);

    const scanY = Math.abs((nowMs * 0.025) % h);
    const scanGrad = ctx.createLinearGradient(0, scanY - 8, 0, scanY + 8);
    scanGrad.addColorStop(0, "rgba(0, 255, 136, 0)");
    scanGrad.addColorStop(0.5, "rgba(0, 255, 136, 0.09)");
    scanGrad.addColorStop(1, "rgba(0, 255, 136, 0)");
    ctx.fillStyle = scanGrad;
    ctx.fillRect(0, 0, w, h);

    const n = this.b1SparkSeries.length;
    if (n < 2) return;

    const phaseShift = nowMs * 0.004;
    if (!this._b1X || this._b1X.length !== n) {
      this._b1X = new Float64Array(n);
      this._b1Y = new Float64Array(n);
    }
    const xs = this._b1X;
    const ys = this._b1Y;
    const invN = 1 / (n - 1);
    const plotW = w - 8;
    const plotH = h - 7;
    for (let i = 0; i < n; i++) {
      xs[i] = i * invN * plotW + 2;
      const wave = Math.sin(phaseShift + i * 0.28) * 0.04;
      const val = Math.max(0.1, Math.min(0.92, this.b1SparkSeries[i] + wave));
      ys[i] = h - 3 - val * plotH;
    }

    ctx.beginPath();
    ctx.moveTo(xs[0], h);
    for (let i = 0; i < n; i++) ctx.lineTo(xs[i], ys[i]);
    ctx.lineTo(xs[n - 1], h);
    ctx.closePath();

    if (this.cB1Spark._gradH !== h || !this.cB1Spark._fillGrad) {
      const fillGrad = ctx.createLinearGradient(0, 0, 0, h);
      fillGrad.addColorStop(0, "rgba(0, 255, 136, 0.28)");
      fillGrad.addColorStop(0.6, "rgba(0, 229, 255, 0.10)");
      fillGrad.addColorStop(1, "rgba(0, 255, 136, 0.0)");
      this.cB1Spark._fillGrad = fillGrad;
      this.cB1Spark._gradH = h;
    }
    ctx.fillStyle = this.cB1Spark._fillGrad;
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(xs[0], ys[0]);
    for (let i = 1; i < n; i++) ctx.lineTo(xs[i], ys[i]);
    ctx.strokeStyle = "rgba(0, 255, 136, 0.72)";
    ctx.lineWidth = 1.4;
    ctx.stroke();

    for (let i = 0; i < this.b1Particles.length; i++) {
      const pt = this.b1Particles[i];
      pt.yRatio -= pt.vy;
      if (pt.yRatio < 0.05) {
        pt.yRatio = 0.92;
        pt.xRatio = 0.20 + Math.random() * 0.76;
      }
      if (!pt._fillStr) {
        pt._fillStr = `rgba(0, 255, 136, ${(pt.alpha * 0.58).toFixed(3)})`;
      }
      ctx.beginPath();
      ctx.arc(pt.xRatio * w, pt.yRatio * h, Math.max(0.8, pt.size), 0, Math.PI * 2);
      ctx.fillStyle = pt._fillStr;
      ctx.fill();
    }

    const tipX = xs[n - 1];
    const tipY = ys[n - 1];
    const pulseR = Math.max(2.5, 2.5 + Math.abs((nowMs * 0.008) % 6.5));
    const pulseAlpha = Math.max(0, 1 - (pulseR - 2.5) / 6.5);
    ctx.beginPath();
    ctx.arc(tipX, tipY, pulseR, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(0, 255, 136, ${pulseAlpha * 0.85})`;
    ctx.lineWidth = 1.1;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(tipX, tipY, 2.4, 0, Math.PI * 2);
    ctx.fillStyle = "#00ff88";
    ctx.fill();
  }

  /**
   * B2: Confluence Ladder com Pulso Viajante 60 FPS + Vértices Sonar
   */
  renderPyramid(nowMs) {
    if (!this.cPyramid) return;
    const { ctx, w, h } = this.cPyramid;
    ctx.clearRect(0, 0, w, h);

    ctx.strokeStyle = "rgba(255, 255, 255, 0.06)";
    ctx.lineWidth = 0.7;
    for (let i = 1; i <= 2; i++) {
      const y = (h / 3) * i;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    if (this.ladderPoints.length < 2) return;

    ctx.beginPath();
    ctx.moveTo(this.ladderPoints[0].xRatio * w, h);
    for (const pt of this.ladderPoints) {
      ctx.lineTo(pt.xRatio * w, pt.yRatio * h);
    }
    ctx.lineTo(this.ladderPoints[this.ladderPoints.length - 1].xRatio * w, h);
    ctx.closePath();
    if (this.cPyramid._gradH !== h || !this.cPyramid._fillGrad) {
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, "rgba(255, 184, 0, 0.24)");
      grad.addColorStop(0.65, "rgba(0, 229, 255, 0.08)");
      grad.addColorStop(1, "rgba(255, 184, 0, 0.0)");
      this.cPyramid._fillGrad = grad;
      this.cPyramid._gradH = h;
    }
    ctx.fillStyle = this.cPyramid._fillGrad;
    ctx.fill();

    ctx.beginPath();
    this.ladderPoints.forEach((pt, idx) => {
      const px = pt.xRatio * w;
      const py = pt.yRatio * h;
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.strokeStyle = "#ffb800";
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Pacote de luz viajante (60 FPS) subindo a escada de confluência
    const travelT = Math.abs((nowMs * 0.00075) % 1);
    const totalSegs = this.ladderPoints.length - 1;
    const segFloat = travelT * totalSegs;
    const segIdx = Math.max(0, Math.min(totalSegs - 1, Math.floor(segFloat)));
    const localT = Math.max(0, Math.min(1, segFloat - segIdx));
    const pA = this.ladderPoints[segIdx];
    const pB = this.ladderPoints[segIdx + 1];
    if (pA && pB) {
      const lx = (pA.xRatio + (pB.xRatio - pA.xRatio) * localT) * w;
      const ly = (pA.yRatio + (pB.yRatio - pA.yRatio) * localT) * h;
      const glow = ctx.createRadialGradient(lx, ly, 0.5, lx, ly, 8);
      glow.addColorStop(0, "rgba(255, 255, 255, 1)");
      glow.addColorStop(0.45, "rgba(0, 229, 255, 0.65)");
      glow.addColorStop(1, "rgba(0, 229, 255, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(lx, ly, 8, 0, Math.PI * 2);
      ctx.fill();
    }

    let lastActiveIdx = 0;
    this.ladderPoints.forEach((pt, idx) => {
      if (pt.active) lastActiveIdx = idx;
    });

    this.ladderPoints.forEach((pt, idx) => {
      let scale = 1;
      if (pt.bornAt > 0) {
        const elapsed = Math.max(0, nowMs - pt.bornAt);
        const t = Math.max(0, Math.min(1, elapsed / 280));
        scale = t < 1 ? Math.max(0.3, Math.sin(t * Math.PI * 0.85) * 1.25) : 1;
      }
      const px = pt.xRatio * w;
      const py = pt.yRatio * h;

      if (idx === lastActiveIdx) {
        const ringR = Math.max(3.5, 3.5 + Math.abs((nowMs * 0.01) % 7));
        const ringAlpha = Math.max(0, 1 - (ringR - 3.5) / 7);
        ctx.beginPath();
        ctx.arc(px, py, ringR, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(0, 229, 255, ${ringAlpha * 0.9})`;
        ctx.lineWidth = 1.1;
        ctx.stroke();
      }

      const dotR = Math.max(1.5, (pt.active ? 3.3 : 2.2) * scale);
      ctx.beginPath();
      ctx.arc(px, py, dotR, 0, Math.PI * 2);
      ctx.fillStyle = pt.active ? (idx === lastActiveIdx ? "#00e5ff" : "#ffb800") : "#465a75";
      ctx.fill();
      ctx.strokeStyle = "#05080e";
      ctx.lineWidth = 1;
      ctx.stroke();
    });
  }

  /**
   * B3: Gráficos de Velas M1 Reais + Interpolação 60fps + Bandas de Bollinger + EMAs + Volume + Beacon
   */
  renderSpotCandles(nowMs = performance.now()) {
    if (!this.cSpot || !Array.isArray(this.candles) || this.candles.length === 0) return;
    const { ctx, w, h } = this.cSpot;
    ctx.clearRect(0, 0, w, h);

    const validCandles = this.candles;
    const n = validCandles.length;
    const lastC = validCandles[n - 1];
    if (!lastC || !Number.isFinite(lastC.close) || lastC.close <= 0) return;
    if (!Number.isFinite(this.targetClose) || this.targetClose <= 0) this.targetClose = lastC.close;
    if (!Number.isFinite(this.smoothClose) || this.smoothClose <= 0) this.smoothClose = lastC.close;

    this.smoothClose += (this.targetClose - this.smoothClose) * 0.18;
    let rangeEst = lastC.close * 0.0002;
    for (let i = 0; i < n; i++) {
      const c = validCandles[i];
      const r = (c.high || c.close) - (c.low || c.close);
      if (r > rangeEst) rangeEst = r;
    }
    const liveBreath = Math.sin(nowMs * 0.0065) * (rangeEst * 0.06);
    const animatedClose = this.smoothClose + liveBreath;

    const rightPad = 42;
    const plotW = Math.max(40, w - rightPad);

    let minP = Infinity;
    let maxP = -Infinity;
    for (let i = 0; i < n; i++) {
      const c = validCandles[i];
      const hi = i === n - 1 ? Math.max(c.high, animatedClose) : c.high;
      const lo = i === n - 1 ? Math.min(c.low, animatedClose) : c.low;
      if (Number.isFinite(lo) && lo < minP) minP = lo;
      if (Number.isFinite(hi) && hi > maxP) maxP = hi;
    }
    if (!Number.isFinite(minP) || !Number.isFinite(maxP)) {
      minP = lastC.close * 0.999;
      maxP = lastC.close * 1.001;
    }

    if (this.lockedEntryPrice && Math.abs(this.lockedEntryPrice - lastC.close) / lastC.close < 0.02) {
      if (this.lockedEntryPrice < minP) minP = this.lockedEntryPrice;
      if (this.lockedEntryPrice > maxP) maxP = this.lockedEntryPrice;
    }

    const rawSpan = Math.max(maxP - minP, lastC.close * 0.00015, 1e-6);
    const padSpan = rawSpan * 0.12;
    minP -= padSpan;
    maxP += padSpan;
    const span = Math.max(maxP - minP, 1e-6);
    const invSpan = 1 / span;
    const plotH = h - 12;

    const stepX = plotW / Math.max(n, 1);
    const bodyW = Math.max(2.8, Math.min(9.5, stepX * 0.64));

    const priceToY = (p) => h - 6 - (p - minP) * invSpan * plotH;

    // 1. Grade de Fundo Quant (6% --ns-ink)
    ctx.strokeStyle = "rgba(234, 242, 248, 0.06)";
    ctx.lineWidth = 0.6;
    for (let g = 1; g <= 3; g++) {
      const gy = (h * 0.25) * g;
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(plotW, gy);
      ctx.stroke();
    }

    // 2. Canal de Bandas de Bollinger Sombreado + Leque EMA 5, EMA 9, EMA 20 + SNR 20 Velas
    if (n >= 4) {
      if (!this._cxArr || this._cxArr.length < n) {
        this._cxArr = new Float64Array(32);
        this._ema5Y = new Float64Array(32);
        this._ema9Y = new Float64Array(32);
        this._ema20Y = new Float64Array(32);
        this._bbUpY = new Float64Array(32);
        this._bbLowY = new Float64Array(32);
      }
      const cxArr = this._cxArr;
      const ema5Y = this._ema5Y;
      const ema9Y = this._ema9Y;
      const ema20Y = this._ema20Y;
      const bbUpY = this._bbUpY;
      const bbLowY = this._bbLowY;

      let e5 = validCandles[0].close;
      let e9 = validCandles[0].close;
      let e20 = validCandles[0].close;
      const k5 = 2 / 6;
      const k9 = 2 / 10;
      const k20 = 2 / 21;
      const minStd = rawSpan * 0.08;

      let snrHigh = -Infinity;
      let snrLow = Infinity;
      const snrEnd = Math.max(1, n - 1);
      for (let i = Math.max(0, snrEnd - 20); i < snrEnd; i++) {
        if (validCandles[i].high > snrHigh) snrHigh = validCandles[i].high;
        if (validCandles[i].low < snrLow) snrLow = validCandles[i].low;
      }

      for (let i = 0; i < n; i++) {
        const cl = i === n - 1 ? animatedClose : validCandles[i].close;
        e5 = cl * k5 + e5 * (1 - k5);
        e9 = cl * k9 + e9 * (1 - k9);
        e20 = cl * k20 + e20 * (1 - k20);
        cxArr[i] = i * stepX + stepX * 0.5;
        ema5Y[i] = priceToY(e5);
        ema9Y[i] = priceToY(e9);
        ema20Y[i] = priceToY(e20);

        const winStart = i > 9 ? i - 9 : 0;
        const winLen = i - winStart + 1;
        let sum = 0;
        for (let j = winStart; j <= i; j++) {
          sum += j === n - 1 ? animatedClose : validCandles[j].close;
        }
        const mean = sum / winLen;
        let sqSum = 0;
        for (let j = winStart; j <= i; j++) {
          const d = (j === n - 1 ? animatedClose : validCandles[j].close) - mean;
          sqSum += d * d;
        }
        const std = Math.max(Math.sqrt(sqSum / winLen), minStd);
        bbUpY[i] = priceToY(mean + 1.8 * std);
        bbLowY[i] = priceToY(mean - 1.8 * std);
      }

      // Zonas de Suporte e Resistência M1 (SNR 20 Velas — ob-sniper-reversao)
      if (Number.isFinite(snrHigh) && Number.isFinite(snrLow)) {
        ctx.save();
        ctx.setLineDash([2, 3]);
        ctx.lineWidth = 0.75;
        const yRes = priceToY(snrHigh);
        const ySup = priceToY(snrLow);
        ctx.strokeStyle = "rgba(255, 59, 92, 0.35)";
        ctx.beginPath();
        ctx.moveTo(0, yRes);
        ctx.lineTo(plotW, yRes);
        ctx.stroke();

        ctx.strokeStyle = "rgba(0, 255, 136, 0.35)";
        ctx.beginPath();
        ctx.moveTo(0, ySup);
        ctx.lineTo(plotW, ySup);
        ctx.stroke();
        ctx.restore();
      }

      ctx.beginPath();
      ctx.moveTo(cxArr[0], bbUpY[0]);
      for (let i = 1; i < n; i++) ctx.lineTo(cxArr[i], bbUpY[i]);
      for (let i = n - 1; i >= 0; i--) ctx.lineTo(cxArr[i], bbLowY[i]);
      ctx.closePath();
      ctx.fillStyle = "rgba(41, 121, 255, 0.08)";
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(cxArr[0], ema20Y[0]);
      for (let i = 1; i < n; i++) ctx.lineTo(cxArr[i], ema20Y[i]);
      ctx.strokeStyle = "rgba(184, 107, 255, 0.65)";
      ctx.lineWidth = 1.0;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(cxArr[0], ema9Y[0]);
      for (let i = 1; i < n; i++) ctx.lineTo(cxArr[i], ema9Y[i]);
      ctx.strokeStyle = "rgba(0, 229, 255, 0.80)";
      ctx.lineWidth = 1.15;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(cxArr[0], ema5Y[0]);
      for (let i = 1; i < n; i++) ctx.lineTo(cxArr[i], ema5Y[i]);
      ctx.strokeStyle = "rgba(0, 255, 136, 0.82)";
      ctx.lineWidth = 1.05;
      ctx.stroke();
    }

    // 3. Zona de Operação Travada + Selo Visual Zero-Repaint (Cor de acordo com a ordem: ACIMA = Verde, ABAIXO = Vermelho)
    if (this.lockedEntryPrice && Math.abs(this.lockedEntryPrice - lastC.close) / lastC.close < 0.02) {
      const yEntry = Math.max(2, Math.min(h - 2, priceToY(this.lockedEntryPrice)));
      const isCall = this.lockedDirection !== "PUT";
      const zoneGrad = ctx.createLinearGradient(0, isCall ? 0 : yEntry, 0, isCall ? yEntry : h);
      if (isCall) {
        zoneGrad.addColorStop(0, "rgba(0, 255, 136, 0.16)");
        zoneGrad.addColorStop(1, "rgba(0, 255, 136, 0.02)");
        ctx.fillStyle = zoneGrad;
        ctx.fillRect(0, 0, plotW, yEntry);
      } else {
        zoneGrad.addColorStop(0, "rgba(255, 59, 92, 0.02)");
        zoneGrad.addColorStop(1, "rgba(255, 59, 92, 0.16)");
        ctx.fillStyle = zoneGrad;
        ctx.fillRect(0, yEntry, plotW, h - yEntry);
      }

      ctx.beginPath();
      ctx.setLineDash([3, 2]);
      ctx.moveTo(0, yEntry);
      ctx.lineTo(plotW, yEntry);
      ctx.strokeStyle = isCall ? "#00ff88" : "#ff3b5c";
      ctx.lineWidth = 1.15;
      ctx.stroke();
      ctx.setLineDash([]);

      const entryFmt = this.lockedEntryPrice >= 500
        ? this.lockedEntryPrice.toFixed(2)
        : this.lockedEntryPrice >= 10
        ? this.lockedEntryPrice.toFixed(3)
        : this.lockedEntryPrice.toFixed(5);
      ctx.font = "600 7.5px 'IBM Plex Mono', 'JetBrains Mono', Consolas, monospace";
      ctx.fillStyle = isCall ? "#00ff88" : "#ff3b5c";
      const badgeY = yEntry > 14 ? yEntry - 3 : yEntry + 9;
      const leadTag = this.lockedLeadAgent ? ` · [${this.lockedLeadAgent} ${this.lockedConsensus || "3/3"}]` : "";
      ctx.fillText(`🔒 ${isCall ? "ACIMA ▲" : "ABAIXO ▼"} @ ${entryFmt} #${this.lockedSignalHash}${leadTag}`, 4, badgeY);
    }

    // 4. Barras de Micro-Volume no Rodapé + Velas M1 (ALTA = Verde #00ff88, BAIXA = Vermelho #ff3b5c)
    for (let i = 0; i < n; i++) {
      const c = validCandles[i];
      const isLast = i === n - 1;
      const closeVal = isLast ? animatedClose : c.close;
      const highVal = isLast ? Math.max(c.high, closeVal) : c.high;
      const lowVal = isLast ? Math.min(c.low, closeVal) : c.low;

      const cx = i * stepX + stepX * 0.5;
      const isBull = closeVal >= c.open;
      const color = isBull ? "#00ff88" : "#ff3b5c";

      const volNorm = Math.min(1, ((c.volume || 10) % 40) / 40 + 0.2);
      const volH = volNorm * (h * 0.15);
      ctx.fillStyle = isBull ? "rgba(0, 255, 136, 0.16)" : "rgba(255, 59, 92, 0.16)";
      ctx.fillRect(cx - bodyW * 0.45, h - volH, bodyW * 0.9, volH);

      const yHigh = priceToY(highVal);
      const yLow = priceToY(lowVal);
      const yOpen = priceToY(c.open);
      const yClose = priceToY(closeVal);
      const topY = Math.min(yOpen, yClose);
      const boxH = Math.max(1.8, Math.abs(yClose - yOpen));

      if (isLast) {
        // Halo vetorial rápido da vela viva (0 shadowBlur de software)
        ctx.fillStyle = isBull ? "rgba(0, 255, 136, 0.24)" : "rgba(255, 59, 92, 0.24)";
        ctx.fillRect(cx - bodyW * 0.5 - 2, topY - 2, bodyW + 4, boxH + 4);
      }

      ctx.beginPath();
      ctx.moveTo(cx, yHigh);
      ctx.lineTo(cx, yLow);
      ctx.strokeStyle = color;
      ctx.lineWidth = isLast ? 1.3 : 1;
      ctx.stroke();

      ctx.fillStyle = color;
      ctx.fillRect(cx - bodyW * 0.5, topY, bodyW, boxH);
    }

    // 5. Linha laser do preço atual + Beacon Sonar Pulsante + Pílula Deslizante
    const lastX = (n - 1) * stepX + stepX * 0.5;
    const lastY = priceToY(animatedClose);

    ctx.beginPath();
    ctx.setLineDash([2, 2]);
    ctx.moveTo(0, lastY);
    ctx.lineTo(w, lastY);
    ctx.strokeStyle = "rgba(255, 123, 0, 0.65)";
    ctx.lineWidth = 0.95;
    ctx.stroke();
    ctx.setLineDash([]);

    const sonarR = Math.max(2.5, 2.5 + Math.abs((nowMs * 0.012) % 8.5));
    const sonarAlpha = Math.max(0, 1 - (sonarR - 2.5) / 8.5);
    ctx.beginPath();
    ctx.arc(lastX, lastY, sonarR, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(255, 184, 0, ${sonarAlpha * 0.9})`;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(lastX, lastY, 2.3, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff";
    ctx.fill();

    if (this.spotPill) {
      const clampedY = Math.max(14, Math.min(86, (lastY / h) * 100));
      const topStr = `${clampedY.toFixed(1)}%`;
      if (this._lastSpotPillTop !== topStr) {
        this._lastSpotPillTop = topStr;
        this.spotPill.style.top = topStr;
      }
      const displayP = this.targetClose;
      const txtStr = displayP >= 500
        ? displayP.toFixed(2)
        : displayP >= 10
        ? displayP.toFixed(3)
        : displayP.toFixed(5);
      if (this._lastSpotPillTxt !== txtStr) {
        this._lastSpotPillTxt = txtStr;
        this.spotPill.textContent = txtStr;
      }
    }
  }

  renderLatency(nowMs = performance.now()) {
    if (!this.cLatency || this.latencySeries.length < 2) return;
    const { ctx, w, h } = this.cLatency;
    ctx.clearRect(0, 0, w, h);

    ctx.beginPath();
    ctx.setLineDash([2, 3]);
    ctx.moveTo(0, h * 0.55);
    ctx.lineTo(w, h * 0.55);
    ctx.strokeStyle = "rgba(234, 242, 248, 0.14)";
    ctx.lineWidth = 0.8;
    ctx.stroke();
    ctx.setLineDash([]);

    const n = this.latencySeries.length;
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const x = (i / (n - 1)) * w;
      const wave = Math.sin(nowMs * 0.005 + i * 0.3) * 0.03;
      const y = h - 4 - Math.max(0.06, Math.min(0.94, this.latencySeries[i].val + wave)) * (h - 8);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = "rgba(234, 242, 248, 0.72)";
    ctx.lineWidth = 1.25;
    ctx.stroke();

    for (let i = 0; i < n; i++) {
      if (this.latencySeries[i].hasMarker || i === n - 1) {
        const x = (i / (n - 1)) * w;
        const wave = Math.sin(nowMs * 0.005 + i * 0.3) * 0.03;
        const y = h - 4 - Math.max(0.06, Math.min(0.94, this.latencySeries[i].val + wave)) * (h - 8);
        ctx.beginPath();
        ctx.arc(x, y, i === n - 1 ? 2.6 : 1.9, 0, Math.PI * 2);
        ctx.fillStyle = "#5CE1E6";
        ctx.fill();
      }
    }
  }

  renderExposure(nowMs = performance.now()) {
    if (!this.cExposure || this.exposureSteps.length < 2) return;
    const { ctx, w, h } = this.cExposure;
    ctx.clearRect(0, 0, w, h);

    const n = this.exposureSteps.length;
    const stepW = w / (n - 1);

    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let i = 0; i < n; i++) {
      const x = i * stepW;
      const y = h - 4 - this.exposureSteps[i] * (h - 8);
      if (i === 0) {
        ctx.lineTo(x, y);
      } else {
        const prevY = h - 4 - this.exposureSteps[i - 1] * (h - 8);
        ctx.lineTo(x, prevY);
        ctx.lineTo(x, y);
      }
    }
    ctx.lineTo(w, h);
    ctx.closePath();

    if (this.cExposure._gradH !== h || !this.cExposure._fillGrad) {
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, "rgba(92, 225, 230, 0.24)");
      grad.addColorStop(1, "rgba(92, 225, 230, 0.03)");
      this.cExposure._fillGrad = grad;
      this.cExposure._gradH = h;
    }
    ctx.fillStyle = this.cExposure._fillGrad;
    ctx.fill();

    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const x = i * stepW;
      const y = h - 4 - this.exposureSteps[i] * (h - 8);
      if (i === 0) {
        ctx.moveTo(x, y);
      } else {
        const prevY = h - 4 - this.exposureSteps[i - 1] * (h - 8);
        ctx.lineTo(x, prevY);
        ctx.lineTo(x, y);
      }
    }
    ctx.strokeStyle = "#5CE1E6";
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Scanner vertical suave em 60fps
    const scanX = Math.abs((nowMs * 0.04) % w);
    const sGrad = ctx.createLinearGradient(scanX - 10, 0, scanX + 10, 0);
    sGrad.addColorStop(0, "rgba(92, 225, 230, 0)");
    sGrad.addColorStop(0.5, "rgba(92, 225, 230, 0.14)");
    sGrad.addColorStop(1, "rgba(92, 225, 230, 0)");
    ctx.fillStyle = sGrad;
    ctx.fillRect(0, 0, w, h);
  }

  renderAreaBudget(nowMs = performance.now()) {
    if (!this.cAreaBudget || this.areaSeries.length < 2) return;
    const { ctx, w, h } = this.cAreaBudget;
    ctx.clearRect(0, 0, w, h);

    const n = this.areaSeries.length;
    const animPhase = nowMs * 0.004;

    if (!this.isLockedState) {
      for (let band = 0; band < 5; band++) {
        ctx.beginPath();
        for (let i = 0; i < n; i++) {
          const x = (i / (n - 1)) * w;
          const offset = Math.sin(i * 0.35 + band + animPhase) * 0.12;
          const val = Math.max(0.08, Math.min(0.92, this.areaSeries[i] * 0.75 + offset));
          const y = 6 + val * (h - 12);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = band === 0 ? "rgba(0, 255, 136, 0.78)" : "rgba(0, 255, 136, 0.22)";
        ctx.lineWidth = band === 0 ? 1.4 : 0.85;
        ctx.stroke();
      }
    } else {
      const isPutLock = String(this.lockDirectionLabel).includes("▼") || String(this.lockDirectionLabel).includes("ABAIXO") || String(this.lockDirectionLabel).includes("ABAJO") || String(this.lockDirectionLabel).includes("LOWER") || String(this.lockDirectionLabel).includes("PUT");
      ctx.fillStyle = "rgba(5, 8, 14, 0.55)";
      ctx.fillRect(0, 0, w, h);

      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const x = (i / (n - 1)) * w;
        const wave = Math.sin(animPhase + i * 0.22) * 0.02;
        const yRef = 6 + Math.max(0.05, Math.min(0.95, this.refSeries[i] + wave)) * (h - 12);
        if (i === 0) ctx.moveTo(x, yRef);
        else ctx.lineTo(x, yRef);
      }
      for (let i = n - 1; i >= 0; i--) {
        const x = (i / (n - 1)) * w;
        const wave = Math.cos(animPhase + i * 0.25) * 0.025;
        const yPrice = 6 + Math.max(0.05, Math.min(0.95, this.areaSeries[i] + wave)) * (h - 12);
        ctx.lineTo(x, yPrice);
      }
      ctx.closePath();

      const areaGrad = ctx.createLinearGradient(0, 0, 0, h);
      if (isPutLock) {
        areaGrad.addColorStop(0, "rgba(255, 59, 92, 0.14)");
        areaGrad.addColorStop(1, "rgba(255, 59, 92, 0.46)");
      } else {
        areaGrad.addColorStop(0, "rgba(0, 255, 136, 0.14)");
        areaGrad.addColorStop(1, "rgba(0, 255, 136, 0.46)");
      }
      ctx.fillStyle = areaGrad;
      ctx.fill();

      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const x = (i / (n - 1)) * w;
        const wave = Math.sin(animPhase + i * 0.22) * 0.02;
        const yRef = 6 + Math.max(0.05, Math.min(0.95, this.refSeries[i] + wave)) * (h - 12);
        if (i === 0) ctx.moveTo(x, yRef);
        else ctx.lineTo(x, yRef);
      }
      ctx.strokeStyle = isPutLock ? "rgba(255, 59, 92, 0.85)" : "rgba(0, 255, 136, 0.85)";
      ctx.lineWidth = 1.1;
      ctx.stroke();

      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const x = (i / (n - 1)) * w;
        const wave = Math.cos(animPhase + i * 0.25) * 0.025;
        const yPrice = 6 + Math.max(0.05, Math.min(0.95, this.areaSeries[i] + wave)) * (h - 12);
        if (i === 0) ctx.moveTo(x, yPrice);
        else ctx.lineTo(x, yPrice);
      }
      ctx.strokeStyle = "#EAF2F8";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      const boxX = w * 0.48;
      const boxY = h * 0.14;
      const boxW = w * 0.48;
      const boxH = h * 0.72;

      ctx.fillStyle = isPutLock ? "rgba(255, 59, 92, 0.14)" : "rgba(0, 255, 136, 0.14)";
      ctx.fillRect(boxX, boxY, boxW, boxH);
      ctx.strokeStyle = isPutLock ? "#ff3b5c" : "#00ff88";
      ctx.lineWidth = 1.2;
      ctx.strokeRect(boxX, boxY, boxW, boxH);

      ctx.font = "700 7.5px 'IBM Plex Mono', 'JetBrains Mono', Consolas, monospace";
      ctx.fillStyle = isPutLock ? "#ff3b5c" : "#00ff88";
      ctx.fillText(`LOCK · ${this.lockDirectionLabel}`, boxX + 5, boxY + 11);
    }
  }
}

window.TerminalChartsEngine = TerminalChartsEngine;
