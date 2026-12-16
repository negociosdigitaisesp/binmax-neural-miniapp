/**
 * BINMAX NEURAL AI — SINAPSE × TEAR HYBRID 60FPS MOTION ENGINE
 * ============================================================
 * Fusão exata dos dois conceitos aprovados:
 *  - Paleta Estrita "1. Sinapse" (Máx. 5 cores · Apenas o núcleo brilha):
 *      Fundo:  #070B10
 *      Texto:  #E8EEF2 (partículas brancas puras no núcleo)
 *      Neutro: #5B6B7A (fios neutros quando inativos + 3 órbitas sutis)
 *      Compra: #19E28C (marca + confluência de alta)
 *      Venda:  #FF4D6A (confluência de baixa)
 *  - Motion "5. Tear" (Esquerda -> Núcleo -> Direita):
 *      6 fios finos saem dos 6 indicadores à esquerda, ondulam e se trançam
 *      com nós visíveis (quanto maior a confluência / proximidade do :00,
 *      mais apertada fica a trança) e saem como 1 corda única à direita,
 *      por onde corre um pulso de tensão até a decisão única.
 *  - Motion "1. Sinapse" (Centro):
 *      1 esfera única de partículas 3D (720P Mobile / 2320P Desktop [RT-09])
 *      envolta por apenas 3 órbitas elípticas finas; comprime conforme a
 *      confiança sobe e solta uma onda concêntrica no disparo :00.
 *      Zero rótulos flutuantes sobre o núcleo.
 */

class NeuralShellEngine {
  constructor(canvasId) {
    this.canvas = document.getElementById(canvasId);
    this.ctx = this.canvas ? this.canvas.getContext("2d") : null;
    this.width = 0;
    this.height = 0;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    // Paleta estrita Sinapse + Acento Ouro Tear exclusivo para Membro VIP
    this.PALETTE = {
      bg: "#070B10",
      white: "#E8EEF2",
      neutral: "#5B6B7A",
      buy: "#19E28C",
      sell: "#FF4D6A",
      gold: "#D8B268",
      goldBright: "#F5DC9B"
    };

    this.isVipMode = false;
    this.state = "BUILDING"; // BUILDING | LOCK | LOCKED | LIQUIDATION
    this.stateProgress = 0;
    this.direction = "CALL"; // CALL | PUT
    this.confidence = 0.87;
    this.smoothTightness = 0.42;
    this.activeThreadStates = [1, 1, 1, 1, -1, 1]; // 1 = alinhado à direção, 0 = neutro, -1 = divergente sutil
    this.tickActivity = 1.0;
    this.cordTensionPulse = 0; // 0..1 pulso correndo pela corda única no disparo
    this.cordPulseActive = false;

    this.isMobileLod = typeof window !== "undefined" && (window.innerWidth || 720) < 680;
    this.totalParticleBudget = this.isMobileLod ? 720 : 2320;
    this.isPausedByVisibility = typeof document !== "undefined" ? Boolean(document.hidden) : false;

    this.particles = this.createSphereParticles(this.totalParticleBudget);
    this.threadSparks = this.createThreadSparks();
    this.pulseRings = [];
    this.lockedBlobBySymbol = new Map();

    if (typeof document !== "undefined" && typeof document.addEventListener === "function") {
      this._onVisibilityChange = () => {
        this.isPausedByVisibility = Boolean(document.hidden);
      };
      document.addEventListener("visibilitychange", this._onVisibilityChange, { passive: true });
    }

    this.resize();
    window.addEventListener("resize", () => this.resize(), { passive: true });
    window.addEventListener("orientationchange", () => setTimeout(() => this.resize(), 60), { passive: true });
    if (typeof ResizeObserver === "function" && this.canvas) {
      this._resizeObserver = new ResizeObserver(() => this.resize());
      this._resizeObserver.observe(this.canvas);
    }
  }

  setVipMode(flag) {
    this.isVipMode = Boolean(flag);
  }

  createSphereParticles(count) {
    const list = new Array(count);
    const goldenAngle = Math.PI * (1 + Math.sqrt(5));
    for (let i = 0; i < count; i++) {
      const u = (i + 0.5) / count;
      const phi = Math.acos(1 - 2 * u);
      const theta = goldenAngle * i;
      const sinPhi = Math.sin(phi);
      // Casca esférica orgânica com leve profundidade interna
      const shell = 0.72 + 0.28 * Math.pow((i * 7919 % 997) / 997, 0.45);
      list[i] = {
        ux: shell * sinPhi * Math.cos(theta),
        uy: shell * sinPhi * Math.sin(theta),
        uz: shell * Math.cos(phi),
        phase: (i % 37) * 0.17,
        isPureWhite: i % 3 === 0,
        isVipGold: i % 8 === 0,
        size: 0.95 + ((i * 104729) % 100) * 0.012
      };
    }
    this._colorBuckets = [
      new Float64Array(count * 3), // 0: White front (#E8EEF2)
      new Float64Array(count * 3), // 1: White back (dim)
      new Float64Array(count * 3), // 2: Accent front (#19E28C ou #FF4D6A)
      new Float64Array(count * 3), // 3: Accent back (dim)
      new Float64Array(count * 3), // 4: Subtle opposite hemisphere tint
      new Float64Array(count * 3)  // 5: Champagne Gold front (#F5DC9B - VIP only)
    ];
    this._bucketCounts = new Int32Array(6);
    return list;
  }

  createThreadSparks() {
    const sparks = [];
    for (let i = 0; i < 6; i++) {
      sparks.push({
        threadIdx: i,
        u: (i * 0.19) % 1,
        speed: 0.26 + (i % 3) * 0.07
      });
    }
    return sparks;
  }

  applyLodIfNeeded(viewportW) {
    const nextMobile = Number(viewportW) < 680;
    const nextBudget = nextMobile ? 720 : 2320;
    if (nextMobile === this.isMobileLod && this.totalParticleBudget === nextBudget) return;
    this.isMobileLod = nextMobile;
    this.totalParticleBudget = nextBudget;
    this.particles = this.createSphereParticles(nextBudget);
  }

  resize() {
    if (!this.canvas) return;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (typeof window !== "undefined") {
      this.applyLodIfNeeded(window.innerWidth || 720);
    }
    const rect = this.canvas.getBoundingClientRect();
    const w = Math.max(220, Math.round(rect.width || 360));
    const h = Math.max(150, Math.round(rect.height || 178));
    const pixelW = Math.round(w * this.dpr);
    const pixelH = Math.round(h * this.dpr);
    if (this.canvas.width !== pixelW || this.canvas.height !== pixelH || this.width !== w || this.height !== h) {
      this.width = w;
      this.height = h;
      this.canvas.width = pixelW;
      this.canvas.height = pixelH;
      if (this.ctx) {
        this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      }
    }
  }

  setState(newState, progress = 0, direction = "CALL") {
    const validState = ["BUILDING", "LOCK", "LOCKED", "LIQUIDATION"].includes(newState) ? newState : "BUILDING";
    const nextDir = direction === "PUT" ? "PUT" : "CALL";
    if (this.state !== validState) {
      if (validState === "LOCK") {
        const accent = nextDir === "PUT" ? this.PALETTE.sell : this.PALETTE.buy;
        this.triggerPulseRing(0, 0, accent, 82);
        this.triggerPulseRing(0, 0, this.PALETTE.white, 56);
        this.cordTensionPulse = 0.01;
        this.cordPulseActive = true;
      } else if (validState === "LIQUIDATION") {
        this.triggerPulseRing(0, 0, this.PALETTE.white, 74);
      }
      this.state = validState;
    }
    const safeProg = Number.isFinite(Number(progress)) ? Number(progress) : 0;
    this.stateProgress = Math.max(0, Math.min(1, safeProg));
    this.direction = nextDir;
  }

  notifyTick(isUp = true) {
    this.tickActivity = Math.min(2.2, (Number.isFinite(this.tickActivity) ? this.tickActivity : 1.0) + 0.22);
    if (!this.cordPulseActive && Math.random() < 0.42) {
      this.cordTensionPulse = 0.01;
      this.cordPulseActive = true;
    }
    if (Math.random() < 0.25) {
      this.triggerPulseRing(0, 0, isUp ? this.PALETTE.buy : this.PALETTE.sell, 46);
    }
  }

  triggerPulseRing(offsetX = 0, offsetY = 0, color = "#E8EEF2", maxRadius = 64) {
    this.pulseRings.push({
      offsetX: Number(offsetX) || 0,
      offsetY: Number(offsetY) || 0,
      color: typeof color === "string" ? color : this.PALETTE.white,
      maxRadius: Math.max(12, Number(maxRadius) || 64),
      bornAt: performance.now(),
      duration: 920
    });
    if (this.pulseRings.length > 16) {
      this.pulseRings.shift();
    }
  }

  updateBlobsFromBroker(activeAsset) {
    if (!activeAsset) return;
    const ev = activeAsset.evaluation || {};
    const confRaw = Number(ev.confidence) || 87;
    this.confidence = Math.max(0.55, Math.min(0.99, confRaw / 100));
    const isPut = (activeAsset.activeSignal?.direction || ev.direction) === "PUT";
    this.direction = isPut ? "PUT" : "CALL";

    // Quantos dos 6 fios estão em confluência ativa (4 a 6 conforme confiança; linhas inativas ficam #5B6B7A)
    const activeCount = confRaw >= 92 ? 6 : confRaw >= 84 ? 5 : confRaw >= 76 ? 4 : 3;
    for (let i = 0; i < 6; i++) {
      if (i < activeCount) {
        this.activeThreadStates[i] = 1; // Ativo na cor da decisão (#19E28C ou #FF4D6A)
      } else if (i === 4 && confRaw < 90) {
        this.activeThreadStates[i] = -1; // 1 fio divergente sutil como no Tear
      } else {
        this.activeThreadStates[i] = 0; // Neutro (#5B6B7A)
      }
    }
  }

  smoothstep(t) {
    const c = Math.max(0, Math.min(1, Number.isFinite(t) ? t : 0));
    return c * c * (3 - 2 * c);
  }

  // Calcula a posição Y de um dos 6 fios do Tear ao longo de u in [0..1]
  computeBraidThreadY(i, u, anchorsY, cy, tightness, tSec) {
    const startY = anchorsY[i];
    // Convergência suave dos 6 pontos da esquerda para o eixo da trança
    const pull = this.smoothstep(Math.min(1, u * 1.42));
    const baseAxisY = startY + (cy - startY) * pull;

    // Envelope da trança: zero na ponta esquerda (u=0), máximo no meio da trança, fecha ao entrar na esfera (u=1)
    const bell = Math.sin(Math.pow(u, 0.75) * Math.PI);
    // Quanto maior a confluência (tightness), mais apertada e rápida a trança!
    const spreadAmp = (18 - tightness * 10.5) * bell;
    const braidFreq = (2.1 + tightness * 1.55) * Math.PI;
    const phase = (i * Math.PI * 2) / 6 + (i % 2 === 0 ? 0 : 0.35);
    const wave = Math.sin(u * braidFreq - tSec * (1.55 + tightness * 0.9) + phase);

    return baseAxisY + spreadAmp * wave;
  }

  render(nowMs) {
    if (!this.ctx) return;
    if (typeof document !== "undefined" && document.hidden === true) return;

    const safeNow = Math.max(0, Number.isFinite(nowMs) ? nowMs : performance.now());
    const tSec = safeNow * 0.001;
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    if (w <= 0 || h <= 0) return;

    ctx.clearRect(0, 0, w, h);

    this.tickActivity = Math.max(1.0, (Number.isFinite(this.tickActivity) ? this.tickActivity : 1.0) * 0.975);
    if (this.cordPulseActive) {
      this.cordTensionPulse += 0.036;
      if (this.cordTensionPulse >= 1.15) {
        this.cordPulseActive = false;
        this.cordTensionPulse = 0;
      }
    }

    const isPut = this.direction === "PUT";
    const accentHex = isPut ? this.PALETTE.sell : this.PALETTE.buy;
    const accentRgb = isPut ? "255, 77, 106" : "25, 226, 140";
    const oppRgb = isPut ? "25, 226, 140" : "255, 77, 106";

    // Geometria 1:1 sincronizada com @container neural-stage em QUALQUER largura (220px a 2560px)
    const leftAnchorX = w < 316 ? 48 : w < 440 ? 58 : 74;
    const rightDecisionX = w - (w < 316 ? 78 : w < 440 ? 90 : 114);
    const activeSpan = Math.max(80, rightDecisionX - leftAnchorX);
    const coreX = Math.round(leftAnchorX + activeSpan * 0.56);
    const cy = Math.round(h * 0.5);

    // Tensão / Compressão inercial 60FPS combinando confiança da IA + rampa progressiva T-15s -> :00
    const isLockState = this.state === "LOCK" || this.state === "LOCKED";
    const rampT15 = this.stateProgress > 0.72 ? this.smoothstep((this.stateProgress - 0.72) / 0.28) : 0;
    const rawTightness = isLockState
      ? 0.80 + 0.20 * this.smoothstep(this.stateProgress)
      : Math.max(0.22, (this.confidence - 0.65) * 1.45 + rampT15 * 0.42);
    const targetTightness = Math.max(0.18, Math.min(1.0, rawTightness));
    this.smoothTightness += (targetTightness - this.smoothTightness) * 0.085;
    const tightness = this.smoothTightness;

    // Raio da esfera Sinapse proporcional ao palco ativo: comprime até 19% quando a tensão sobe!
    const baseSphereR = Math.min(h * 0.25, Math.max(24, activeSpan * 0.165));
    const compression = 1 - 0.19 * tightness + 0.025 * Math.sin(tSec * 2.1);
    const sphereR = baseSphereR * compression;

    // 1. APENAS O NÚCLEO BRILHA (Radial Halo suave restrito ao centro)
    const glowR = baseSphereR * 2.35;
    const halo = ctx.createRadialGradient(coreX, cy, sphereR * 0.15, coreX, cy, glowR);
    halo.addColorStop(0, `rgba(${accentRgb}, ${(0.14 + tightness * 0.08).toFixed(3)})`);
    halo.addColorStop(0.52, `rgba(${accentRgb}, 0.04)`);
    halo.addColorStop(1, "rgba(7, 11, 16, 0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(coreX, cy, glowR, 0, Math.PI * 2);
    ctx.fill();

    // 2. AS 3 ÓRBITAS FINAS DA SINAPSE (caem de dezenas para apenas 3!)
    this.drawThreeMinimalOrbits(ctx, coreX, cy, baseSphereR * 1.24, tSec, accentRgb, tightness);

    // 3. FIOS QUE SE TRANÇAM ("TEAR") DA ESQUERDA ATÉ O NÚCLEO + NÓS VISÍVEIS
    const topY = 20;
    const botY = h - 20;
    const stepY = (botY - topY) / 5;
    const anchorsY = [0, 1, 2, 3, 4, 5].map((i) => topY + i * stepY);
    const braidEndX = coreX - sphereR * 0.58;

    this.drawBraidedInputThreads(
      ctx,
      leftAnchorX,
      braidEndX,
      anchorsY,
      cy,
      tightness,
      tSec,
      accentHex,
      accentRgb,
      oppRgb,
      isLockState
    );

    // 4. CORDA ÚNICA DE SAÍDA À DIREITA + PULSO DE TENSÃO NO DISPARO
    const cordStartX = coreX + sphereR * 0.58;
    this.drawUnifiedExitCord(
      ctx,
      cordStartX,
      rightDecisionX,
      cy,
      tightness,
      tSec,
      accentHex,
      accentRgb,
      isLockState
    );

    // 5. ESFERA ÚNICA DE PARTÍCULAS 3D ("SINAPSE") — BRANCAS TINGIDAS PELA DIREÇÃO
    this.drawSinapseParticleSphere(ctx, coreX, cy, sphereR, tSec, accentRgb, oppRgb, tightness);

    // 6. ONDA CONCÊNTRICA NO DISPARO (:00)
    this.drawPulseRings(ctx, coreX, cy, safeNow, accentRgb);
  }

  drawThreeMinimalOrbits(ctx, cx, cy, orbitR, tSec, accentRgb, tightness) {
    const tilts = [
      { rx: orbitR * 1.08, ry: orbitR * 0.42, angle: -0.36 + tSec * 0.14, active: false },
      { rx: orbitR * 1.02, ry: orbitR * 0.38, angle: 0.48 - tSec * 0.11, active: true },
      { rx: orbitR * 0.94, ry: orbitR * 0.92, angle: tSec * 0.08, active: false }
    ];

    const passiveOrbitColor = this.isVipMode
      ? "rgba(216, 178, 104, 0.34)"
      : "rgba(91, 107, 122, 0.20)";

    for (let i = 0; i < 3; i++) {
      const o = tilts[i];
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(o.angle);
      ctx.beginPath();
      ctx.ellipse(0, 0, o.rx, o.ry, 0, 0, Math.PI * 2);
      ctx.lineWidth = this.isVipMode && !o.active ? 1.0 : 0.9;
      ctx.strokeStyle = o.active
        ? `rgba(${accentRgb}, ${(0.18 + tightness * 0.15).toFixed(3)})`
        : passiveOrbitColor;
      ctx.stroke();
      ctx.restore();
    }
  }

  drawBraidedInputThreads(
    ctx,
    startX,
    endX,
    anchorsY,
    cy,
    tightness,
    tSec,
    accentHex,
    accentRgb,
    oppRgb,
    isLockState
  ) {
    const spanX = Math.max(40, endX - startX);
    const segments = 26;
    const threadPts = new Array(6);

    for (let i = 0; i < 6; i++) {
      const pts = new Array(segments + 1);
      for (let s = 0; s <= segments; s++) {
        const u = s / segments;
        pts[s] = {
          x: startX + u * spanX,
          y: this.computeBraidThreadY(i, u, anchorsY, cy, tightness, tSec)
        };
      }
      threadPts[i] = pts;

      const st = isLockState ? 1 : this.activeThreadStates[i];
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let s = 1; s <= segments; s++) {
        ctx.lineTo(pts[s].x, pts[s].y);
      }

      if (st === 1) {
        ctx.strokeStyle = `rgba(${accentRgb}, ${(0.48 + tightness * 0.32).toFixed(3)})`;
        ctx.lineWidth = 1.3;
      } else if (st === -1) {
        ctx.strokeStyle = `rgba(${oppRgb}, 0.38)`;
        ctx.lineWidth = 1.05;
      } else {
        // Neutro (#5B6B7A no FREE · Latão/Ouro Tear #D8B268 sutil no VIP!)
        ctx.strokeStyle = this.isVipMode ? "rgba(216, 178, 104, 0.44)" : "rgba(91, 107, 122, 0.38)";
        ctx.lineWidth = 1.0;
      }
      ctx.stroke();

      // Ponto de ancoragem limpo ao lado de cada indicador à esquerda
      ctx.beginPath();
      ctx.arc(startX, anchorsY[i], 2.7, 0, Math.PI * 2);
      ctx.fillStyle =
        st === 1
          ? accentHex
          : st === -1
          ? `rgba(${oppRgb}, 0.78)`
          : this.isVipMode
          ? this.PALETTE.gold
          : this.PALETTE.neutral;
      ctx.fill();
    }

    // Nós visíveis onde os fios ativos se cruzam na trança ("Tear" visible knots)
    const activeKnotColor = this.isVipMode ? this.PALETTE.goldBright : this.PALETTE.white;
    const passiveKnotColor = this.isVipMode ? "rgba(216, 178, 104, 0.72)" : "rgba(91, 107, 122, 0.65)";
    for (let s = 8; s <= segments - 3; s += 2) {
      for (let a = 0; a < 5; a++) {
        for (let b = a + 1; b < 6; b++) {
          const dyPrev = threadPts[a][s - 1].y - threadPts[b][s - 1].y;
          const dyCurr = threadPts[a][s].y - threadPts[b][s].y;
          if (dyPrev * dyCurr <= 0 && Math.abs(dyPrev - dyCurr) > 0.25) {
            const knotX = (threadPts[a][s].x + threadPts[b][s].x) * 0.5;
            const knotY = (threadPts[a][s].y + threadPts[b][s].y) * 0.5;
            const bothActive = this.activeThreadStates[a] === 1 && this.activeThreadStates[b] === 1;
            ctx.beginPath();
            ctx.arc(knotX, knotY, bothActive ? 1.85 : 1.3, 0, Math.PI * 2);
            ctx.fillStyle = bothActive ? activeKnotColor : passiveKnotColor;
            ctx.fill();
          }
        }
      }
    }

    // Impulsos sutis correndo pelos fios ativos até o núcleo
    const dt = 0.009 * this.tickActivity;
    const sparkColor = this.isVipMode ? this.PALETTE.goldBright : this.PALETTE.white;
    for (let k = 0; k < this.threadSparks.length; k++) {
      const sp = this.threadSparks[k];
      sp.u = (sp.u + dt * sp.speed) % 1;
      const st = isLockState ? 1 : this.activeThreadStates[sp.threadIdx];
      if (st !== 1) continue;
      const sx = startX + sp.u * spanX;
      const sy = this.computeBraidThreadY(sp.threadIdx, sp.u, anchorsY, cy, tightness, tSec);
      ctx.beginPath();
      ctx.arc(sx, sy, 1.9, 0, Math.PI * 2);
      ctx.fillStyle = sparkColor;
      ctx.fill();
    }
  }

  drawUnifiedExitCord(ctx, startX, endX, cy, tightness, tSec, accentHex, accentRgb, isLockState) {
    const spanX = Math.max(24, endX - startX);
    const segments = 20;

    // 3 filamentos firmemente trançados convergindo em 1 corda única de decisão
    for (let strand = 0; strand < 3; strand++) {
      ctx.beginPath();
      for (let s = 0; s <= segments; s++) {
        const u = s / segments;
        const taper = (1 - u) * (5.2 - tightness * 3.1);
        const wave = Math.sin(u * Math.PI * 4.5 - tSec * 3.2 + (strand * Math.PI * 2) / 3) * taper;
        const x = startX + u * spanX;
        const y = cy + wave;
        if (s === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle =
        strand === 0
          ? this.isVipMode
            ? `rgba(245, 220, 155, ${(0.64 + tightness * 0.30).toFixed(3)})`
            : `rgba(232, 238, 242, ${(0.52 + tightness * 0.35).toFixed(3)})`
          : `rgba(${accentRgb}, ${(0.62 + tightness * 0.32).toFixed(3)})`;
      ctx.lineWidth = strand === 0 ? 1.2 : 1.55;
      ctx.stroke();
    }

    // Pulso de tensão correndo pela corda única no disparo :00
    if (this.cordPulseActive && this.cordTensionPulse <= 1) {
      const px = startX + this.cordTensionPulse * spanX;
      const pGrad = ctx.createRadialGradient(px, cy, 1, px, cy, 11);
      pGrad.addColorStop(0, this.isVipMode ? this.PALETTE.goldBright : this.PALETTE.white);
      pGrad.addColorStop(0.45, accentHex);
      pGrad.addColorStop(1, "rgba(7, 11, 16, 0)");
      ctx.fillStyle = pGrad;
      ctx.beginPath();
      ctx.arc(px, cy, 11, 0, Math.PI * 2);
      ctx.fill();
    }

    // Ponto focal único na ponta direita (entrada da decisão COMPRA / VENTA)
    const tipR = isLockState ? 13 : 9.5;
    const tipGlow = ctx.createRadialGradient(endX, cy, 1, endX, cy, tipR);
    tipGlow.addColorStop(0, this.isVipMode ? this.PALETTE.goldBright : this.PALETTE.white);
    tipGlow.addColorStop(0.38, accentHex);
    tipGlow.addColorStop(1, "rgba(7, 11, 16, 0)");
    ctx.fillStyle = tipGlow;
    ctx.beginPath();
    ctx.arc(endX, cy, tipR, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(endX, cy, 3.0, 0, Math.PI * 2);
    ctx.fillStyle = this.isVipMode ? this.PALETTE.goldBright : this.PALETTE.white;
    ctx.fill();
  }

  drawSinapseParticleSphere(ctx, cx, cy, radius, tSec, accentRgb, oppRgb, tightness) {
    const rotY = tSec * (0.34 + tightness * 0.22);
    const rotX = Math.sin(tSec * 0.25) * 0.32;
    const cosY = Math.cos(rotY);
    const sinY = Math.sin(rotY);
    const cosX = Math.cos(rotX);
    const sinX = Math.sin(rotX);

    const buckets = this._colorBuckets;
    const counts = this._bucketCounts;
    counts[0] = 0;
    counts[1] = 0;
    counts[2] = 0;
    counts[3] = 0;
    counts[4] = 0;
    counts[5] = 0;

    const parts = this.particles;
    const pLen = parts.length;
    const jitterAmp = (1 - tightness * 0.65) * 1.4;
    const vipActive = this.isVipMode;

    for (let i = 0; i < pLen; i++) {
      const p = parts[i];
      const microBreath = 1 + Math.sin(tSec * 2.0 + p.phase) * 0.03 * jitterAmp;
      const lx = radius * p.ux * microBreath;
      const ly = radius * p.uy * microBreath;
      const lz = radius * p.uz * microBreath;

      const rx1 = lx * cosY - lz * sinY;
      const rz1 = lx * sinY + lz * cosY;
      const ry2 = ly * cosX - rz1 * sinX;
      const rz2 = ly * sinX + rz1 * cosX;

      const perspective = 260 / Math.max(60, 260 - rz2);
      const sz = Math.max(0.75, p.size * perspective);
      const half = sz * 0.5;
      const sx = cx + rx1 * perspective - half;
      const sy = cy + ry2 * perspective - half;
      const isFront = rz2 >= 0;

      // Hemisfério tingido pela direção (#19E28C Compra / #FF4D6A Venda) + Ouro Champagne sutil no VIP
      let bIdx;
      if (vipActive && p.isVipGold && isFront) {
        bIdx = 5;
      } else if (p.isPureWhite) {
        bIdx = isFront ? 0 : 1;
      } else if (rx1 >= -radius * 0.25) {
        bIdx = isFront ? 2 : 3;
      } else {
        bIdx = isFront ? 4 : 1;
      }

      const off = counts[bIdx];
      const buf = buckets[bIdx];
      buf[off] = sx;
      buf[off + 1] = sy;
      buf[off + 2] = sz;
      counts[bIdx] = off + 3;
    }

    const bucketStyles = [
      "rgba(232, 238, 242, 0.94)",
      "rgba(232, 238, 242, 0.30)",
      `rgba(${accentRgb}, 0.92)`,
      `rgba(${accentRgb}, 0.34)`,
      `rgba(${oppRgb}, 0.42)`,
      "rgba(245, 220, 155, 0.96)"
    ];

    // Desenha back-to-front (1, 3, 4, 2, 0, 5) para profundidade 3D nítida
    const drawOrder = [1, 3, 4, 2, 0, 5];
    for (let oi = 0; oi < 6; oi++) {
      const k = drawOrder[oi];
      const len = counts[k];
      if (len === 0) continue;
      ctx.fillStyle = bucketStyles[k];
      const buf = buckets[k];
      for (let idx = 0; idx < len; idx += 3) {
        ctx.fillRect(buf[idx], buf[idx + 1], buf[idx + 2], buf[idx + 2]);
      }
    }
  }

  drawPulseRings(ctx, cx, cy, nowMs, accentRgb) {
    for (let i = this.pulseRings.length - 1; i >= 0; i--) {
      const ring = this.pulseRings[i];
      const elapsed = Math.max(0, nowMs - ring.bornAt);
      if (elapsed >= ring.duration) {
        this.pulseRings.splice(i, 1);
        continue;
      }
      const p = elapsed / ring.duration;
      const easeOut = 1 - Math.pow(1 - p, 3);
      const r = 10 + (ring.maxRadius - 10) * easeOut;
      const alpha = (1 - p) * 0.65;

      ctx.beginPath();
      ctx.arc(cx + ring.offsetX, cy + ring.offsetY, r, 0, Math.PI * 2);
      ctx.strokeStyle = ring.color === this.PALETTE.white
        ? `rgba(232, 238, 242, ${alpha.toFixed(3)})`
        : `rgba(${accentRgb}, ${alpha.toFixed(3)})`;
      ctx.lineWidth = 1.4 * (1 - p * 0.5);
      ctx.stroke();
    }
  }
}

window.NeuralShellEngine = NeuralShellEngine;
