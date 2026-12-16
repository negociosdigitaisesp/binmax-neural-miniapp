/**
 * BINMAX // NEURAL AUTO-TRADER — TELEGRAM MINI-APP CLIENT & 60FPS HUD ORCHESTRATOR
 * ================================================================================
 * Escopo: Zona D Frontend (public/miniapp-client.js)
 * Conformidade RedTeam:
 *  - [RT-01] Envia Telegram.WebApp.initData real (ou ?dev_init_data assinado em 127.0.0.1/localhost)
 *  - [RT-03] ZERO credenciais, senhas ou JWT persistidos em localStorage/sessionStorage (RAM-only)
 *  - [RT-05/RT-11] Segregação DEMO vs REAL com modal de confirmação explícita + trava stake <= 10%
 *  - [RT-07] Stream SSE via ticket efêmero single-use (POST /at/v1/sse-ticket -> /at/v1/stream?ticket=...)
 *  - [RT-08] DOM-Safe rendering (100% createElement + textContent + URL sanitizer)
 *  - [RT-09] Visibility Throttling (pausa rAF quando document.hidden === true + resync GET /at/v1/state)
 *  - [RT-10] Reconexão SSE com Exponential Backoff + Jitter e fechamento limpo de EventSource
 */

(function () {
  "use strict";

  // 1. Promoção assíncrona de Google Fonts sem inline onload (100% CSP-Safe [RT-13])
  const fontLink = document.getElementById("bmx-google-fonts");
  if (fontLink) {
    if (document.readyState === "complete") {
      fontLink.media = "all";
    } else {
      window.addEventListener(
        "load",
        function () {
          fontLink.media = "all";
        },
        { once: true }
      );
    }
  }

  // ============================================================================
  // DICIONÁRIO MULTI-IDIOMA COMPLETO (ES PADRÃO LATAM | PT BRASIL | EN GLOBAL)
  // ============================================================================
  const LANG_PREF_STORAGE_KEY = "bmx_miniapp_ui_lang";
  const SUPPORTED_LANGS = ["es", "pt", "en"];

  const I18N = {
    es: {
      brandSub: "Dólares en Automático",
      liveFeed: "EN VIVO",
      nextZeroLbl: "MOTOR :00",
      dirUp: "ARRIBA ▲",
      dirDown: "ABAJO ▼",
      dirBuyWord: "Compra",
      dirSellWord: "Venta",
      dirUpFull: "COMPRA ▲",
      dirDownFull: "VENTA ▼",
      brokerConnectedShort: "BINMAX · OK",
      brokerDisconnectedShort: "BINMAX",
      brokerConnectPill: "Conectar",
      brokerConnectedPill: "{email}",
      licLifetimeBadge: "MIEMBRO VIP",
      licTrialBadge: "SUBIR A VIP",
      licExpiredBadge: "FREE EXPIRADO",
      ftdBarTrial: "FREE {hours}H: {clock}",
      ftdBarUrgent: "FREE {hours}H: {clock}",
      ftdBarCritical: "FREE {hours}H: {clock}",
      ftdBarDaily: "FREE HOY: {rem}/{max}",
      ftdBarDailyZero: "FREE HOY: 0/{max}",
      ftdBarLifetime: "VIP ILIMITADO",
      ftdBarCta: "Modo FREE ($0 Retirable) · Ser VIP",
      ftdBarCtaPnl: "+${pnl} Simulado · Activar Real VIP",
      ftdBarCtaVipDemo: "VIP Activo · Ir a Cuenta Real",
      painCapsuleReal: "VIP Cuenta Real · Retiro Libre",
      profitHdr: "PROFIT DE LA SESIÓN",
      handWord: "Mano",
      wrCardLbl: "ACIERTO",
      sheetTitle: "Configuración del Motor Neural :00",
      setupStepReq: "PASO OBLIGATORIO ANTES DE INICIAR",
      setupStepOk: "CONFIGURACIÓN CONFIRMADA ✓",
      setupNoticeReq: "Confirma tu modo de cuenta, mano base, Martingale opcional y límites de ganancia/stop-loss para desbloquear el Motor :00.",
      step1BrokerIdle: "1. Conectar Binmax",
      step1BrokerDone: "1. Cuenta Binmax",
      step2SetupIdle: "2. Configurar Gestión",
      step2SetupDone: "2. Gestión ${stake}",
      powerLockedBrokerMain: "MOTOR :00 BLOQUEADO",
      powerLockedBrokerSub: "Paso 1: Conecta tu cuenta Binmax",
      powerLockedSetupMain: "CONFIGURACIÓN OBLIGATORIA",
      powerLockedSetupSub: "Toca para definir mano, meta y protección",
      powerReadyMain: "INICIAR MOTOR :00",
      powerReadySub: "Mano ${stake} · Meta +${sw} / Stop -${sl}",
      powerActiveMain: "MOTOR :00 ACTIVO · ARMADO",
      powerActiveSub: "IA ganando en vivo · Toca para pausar",
      btnConfirmCfg: "Confirmar Configuración",
      btnConfirmAndArm: "Confirmar e Iniciar Motor :00",
      whisperIdle: "Motor en espera · Confirma tu gestión para iniciar",
      whisperReady: "Motor listo · Activa el switch arriba para operar al :00",
      whisperScan: "Siguiente señal en:",
      whisperLock: "En operación: {sym} · {dir} {amt}",
      whisperWin: "+{amt} WIN acreditado en saldo",
      toastWinTitle: "+{wins} WIN simulado en Modo FREE",
      toastWinBody: "El saldo Demo no se retira. Hazte VIP depositando en TU PROPIO SALDO ($0 por el robot) para ganar +${profit} USD reales.",
      toastWinCta: "DESBLOQUEAR CUENTA REAL VIP →",
      deckTitle: "MOTOR NEURAL :00",
      inFlightPill: "${amt}",
      btnArmed: "● IA GANANDO · PAUSAR",
      btnPaused: "INICIAR MOTOR :00",
      btnKill: "STOP",
      modeDemo: "MODO DEMO (FREE)",
      modeRealLocked: "CUENTA REAL · SOLO VIP",
      modeRealActive: "CUENTA REAL · VIP",
      lblStake: "VALOR BASE POR ENTRADA ($)",
      lblGaleMode: "MARTINGALE (RECUPERACIÓN)",
      galeOffBtn: "OFF (Fijo)",
      gale1Btn: "1 Gale",
      gale2Btn: "2 Gales",
      galePreviewOff: "Mano Fija {s0}",
      galeTagOff: "0% Martingale",
      lblStopWin: "META DEL DÍA ($)",
      lblStopLoss: "PROTECCIÓN ($)",
      lblMinConf: "FILTRO IA (%)",
      lblAsset: "MERCADO",
      lblStrategy: "ESTRATEGIA IA",
      stratOptAuto: "🧠 AUTO (Matriz EV+)",
      stratOptSniper: "⚡ BYPASS (Punto Ciego :00)",
      stratOptFluxo: "🔓 BRECHA (Presión Oculta)",
      stratOptApex: "🎯 APEX (Pullback Limpio)",
      stratOptTrap: "🪤 TRAP (Caza-Trampas OTC)",
      stratOptQuant: "👻 GHOST (Modo Sigilo)",
      stratVolWarn: "⚠️ Este modo veta mercados VOL_* por seguridad. Usa AUTO, BRECHA o GHOST para VOL.",
      autoRadarOpt: "AUTO (6 Mercados)",
      btnSave: "✓ GUARDAR Y VOLVER",
      saveSync: "OK",
      saveSaving: "...",
      saveSaved: "✓ LISTO",
      saveErr: "ERROR",
      apiErrGeneric: "No se pudo completar la acción",
      apiErr_NETWORK_ERROR: "Sin conexión con el servidor del bot. Revisa tu internet e inténtalo de nuevo.",
      apiErr_TIMEOUT: "El servidor tardó demasiado en responder. Inténtalo de nuevo.",
      apiErr_GATEWAY: "El servidor del bot está fuera de línea o reiniciándose. Espera unos segundos e inténtalo de nuevo.",
      apiErr_SERVER_ERROR: "Error interno del servidor. Inténtalo de nuevo en unos segundos.",
      apiErr_UNAUTHORIZED: "Sesión no válida. Cierra y vuelve a abrir el Mini-App.",
      apiErr_MISSING_OR_INVALID_SESSION_TOKEN: "Sesión no válida. Cierra y vuelve a abrir el Mini-App.",
      apiErr_SESSION_TOKEN_EXPIRED: "Sesión expirada. Cierra y vuelve a abrir el Mini-App.",
      apiErr_RATE_LIMITED: "Demasiados intentos. Espera un momento e inténtalo de nuevo.",
      apiErr_INVALID_JSON: "Datos inválidos. Revisa la configuración.",
      apiErr_PAYLOAD_TOO_LARGE: "Datos inválidos. Revisa la configuración.",
      apiErr_BROKER_NOT_CONNECTED: "Conecta tu cuenta Binmax antes de iniciar el Motor :00.",
      apiErr_BROKER_REAUTH_REQUIRED: "Tu sesión en Binmax expiró. Vuelve a conectar tu cuenta.",
      apiErr_DAILY_FREE_QUOTA_REACHED: "Alcanzaste el límite diario gratuito.",
      apiErr_GLOBAL_KILL_SWITCH_ACTIVE: "El motor está en pausa global por mantenimiento.",
      apiErr_INSUFFICIENT_DEMO_BALANCE: "Saldo DEMO insuficiente para este valor base.",
      apiErr_INSUFFICIENT_REAL_BALANCE: "Saldo REAL insuficiente para este valor base.",
      apiErr_INVALID_MARTINGALE_FACTOR: "Factor de Martingale inválido (1.5x a 3.0x).",
      apiErr_INVALID_MARTINGALE_STEPS: "Gales inválidos (0 a 2).",
      apiErr_INVALID_MIN_CONFIDENCE: "Filtro IA inválido (70% a 99%).",
      apiErr_INVALID_SELECTED_STRATEGY: "Estrategia inválida.",
      apiErr_INVALID_ACCOUNT_MODE: "Modo de cuenta inválido (usa DEMO o REAL).",
      apiErr_INVALID_ARM_PAYLOAD: "Solicitud inválida para iniciar el motor.",
      apiErr_CONTRACT_IN_FLIGHT: "Espera a que termine la operación actual antes de cambiar.",
      apiErr_INVALID_STAKE_MINOR: "Valor base inválido (mínimo $1.00).",
      apiErr_INVALID_STOP_LIMITS: "Meta o Protección inválidas.",
      apiErr_REAL_CONSENT_REQUIRED: "Confirma el consentimiento para operar en cuenta REAL.",
      apiErr_STAKE_EXCEEDS_10PCT_REAL_BANKROLL: "El valor base no puede superar el 10% de tu saldo REAL.",
      apiErr_STAKE_EXCEEDS_STOP_LOSS: "El valor base no puede ser mayor que la Protección.",
      apiErr_STOP_LOSS_ALREADY_REACHED: "La Protección de la sesión ya fue alcanzada.",
      apiErr_STOP_LOSS_REQUIRED_FOR_REAL: "Define una Protección (> $0) para operar en REAL.",
      apiErr_STOP_WIN_ALREADY_REACHED: "La Meta del Día ya fue alcanzada.",
      apiErr_STOP_WIN_REQUIRED_FOR_REAL: "Define una Meta del Día (> $0) para operar en REAL.",
      apiErr_TRIAL_EXPIRED_FTD_REQUIRED: "Tu prueba gratuita terminó. Haz tu depósito para continuar.",
      apiErr_UNSUPPORTED_BASKET_SYMBOL: "Mercado no soportado.",
      apiErr_USER_NOT_FOUND: "Usuario no encontrado. Cierra y vuelve a abrir el Mini-App.",
      apiErr_VIP_DEPOSIT_REQUIRED_FOR_REAL: "La cuenta REAL requiere ser miembro VIP (depósito mínimo).",
      b1HdrTitle: "PROFIT DE LA SESIÓN",
      b1DeltaRow: "{arrow} {pnl} · {payout}%",
      b1OrdersLbl: "ENTRADAS",
      b1CandleLbl: "CIERRE :00",
      b4RadarTitle: "MERCADOS",
      neuralHdrTitle: "MOTOR NEURAL :00",
      neuralNarrativeTop: "DISPARO EN LA NUBE · 0% MARTINGALE",
      neuralStateScan: ":{sec}s",
      neuralStatePre: ":{sec}s",
      neuralStateLock: ":00s",
      neuralStateTrade: ":{sec}s",
      neuralSigPrefix: "{dir}",
      inLblCountdown: ":00",
      outLblDir: "DIR",
      outLblEntry: "SPOT",
      lockTagPre: "Convergencia alta · Preparando disparo al :00",
      lockTagFire: "Disparando orden exacta al segundo :00",
      lockTagOpen: "Operación activa",
      nfBuy: "COMPRA",
      nfSell: "VENTA",
      tapeTitle: "ÚLTIMOS RESULTADOS",
      thTime: "HORA",
      thAsset: "PAR",
      thDir: "DIR",
      thEntry: "PRECIO",
      thStake: "MANO",
      thContract: "ID",
      thStatus: "RESULTADO",
      tapeEmpty: "Confirma tu gestión e inicia el Motor :00 arriba para operar.",
      stOpen: "EN JUEGO",
      stDispatch: "DISPARANDO",
      stWin: "+${amt} WIN",
      stLoss: "-${amt} LOSS",
      stDraw: "$0.00 EMPATE",
      stFailed: "OMITIDA ({code})",
      d1StopWin: "META",
      d1StopLoss: "STOP",
      d1InFlight: "EN VUELO",
      d1NetPnl: "PROFIT",
      d2LastOrder: "ÚLTIMA",
      d2Account: "MODO",
      d2Engine: "IA",
      engineArmed: "ARMADO",
      enginePaused: "PAUSADO",
      engineRiskStop: "META CUMPLIDA",
      soundOn: "ON",
      soundOff: "OFF",
      footerBroker: "Binmax",
      brokerModalBadge: "CONEXIÓN SEGURA AES-256-GCM · BINMAX",
      brokerModalTitle: "CONECTA TU CUENTA",
      brokerModalSub: "Entra o crea tu cuenta en 15 segundos para que la IA opere en automático por ti.",
      tabHaveAccount: "Ya tengo cuenta",
      tabCreateAccount: "Crear en 15s",
      lblEmail: "TU CORREO BINMAX",
      lblPass: "CONTRASEÑA",
      btnConnectSubmit: "CONECTAR Y EMPEZAR EN MODO FREE",
      lblRegName: "TU NOMBRE",
      lblRegEmail: "TU CORREO",
      lblRegPass: "CREAR CONTRASEÑA (MÍN. 6)",
      lblRegCountry: "PAÍS (CUENTA EN DÓLARES USD)",
      btnRegSubmit: "CREAR CUENTA Y EMPEZAR GRATIS",
      brokerVaultNote: "Cifrado blindado AES-256-GCM. Tus datos nunca quedan guardados en el navegador.",
      brokerConnecting: "Conectando tu cuenta Binmax...",
      brokerConnectOk: "Cuenta conectada. Confirma tu gestión para iniciar el Motor :00.",
      brokerNeedConnectBeforeArm: "Conecta o crea tu cuenta Binmax en 15s antes de iniciar el Motor :00.",
      onbTgConnected: "Telegram conectado · Paso 1 de 3",
      onbTgConnectedNamed: "Telegram conectado (${name}) · Paso 1 de 3",
      onbStep1: "Conectar Binmax",
      onbStep1Ok: "Cuenta OK",
      onbStep2: "Gestión",
      onbStep3: "Iniciar :00",
      onbBrokerDoneOpeningSetup: "✓ Cuenta conectada. Abriendo Paso 2 (Gestión)...",
      realBadge: "ACTIVAR CUENTA REAL VIP",
      realCancelTop: "✕ CANCELAR",
      realTitle: "Confirma tu protección antes de operar con dinero REAL",
      realDesc: "Para cuidar tu capital, la mano base máxima en REAL es 10% del saldo y cualquier Gale respeta tu Stop-Loss.",
      realLblBal: "SALDO REAL",
      realLblStake: "MANO BASE (MÁX 10%)",
      realAutofixBtn: "Ajustar mano al 10% seguro (${amt})",
      realChkText: "Confirmo operar en CUENTA REAL con mis límites de ganancia y protección.",
      realKeepDemo: "Seguir en DEMO",
      realConfirmBtn: "ACTIVAR CUENTA REAL",
      realErrNoBalance: "Tu saldo REAL es $0.00. Completa tu depósito VIP en Binmax para retirar ganancias reales.",
      realErrStops: "Define tu Meta del Día y Protección (> $0) antes de activar REAL.",
      realErrStakeCap: "Protección activa: Mano (${stake}) supera el 10% de tu saldo REAL (máx ${max}).",
      realErrConsent: "Marca la casilla de confirmación para activar Cuenta REAL.",
      pwBadge: "PASAPORTE VIP · $0 COSTO DEL ROBOT",
      pwBadgeActive: "MIEMBRO VIP ACTIVO · FILA PRIORITARIA P0",
      pwStrip: "CUENTA REAL EXCLUSIVA PARA MIEMBROS VIP · ACTÍVALO CON TU DEPÓSITO",
      pwStripDailyOut: "AGOTASTE TUS {max}/{max} ENTRADAS FREE DE HOY · PASA A VIP ILIMITADO",
      pwStripRealGate: "PARA OPERAR EN CUENTA REAL NECESITAS ACTIVAR TU ESTATUS VIP",
      vipQuestTitle: "PROGRESO A CUENTA REAL VIP",
      vipQuestStep1: "1. Cuenta OK",
      vipQuestStep2: "2. IA Validada",
      vipQuestStep3: "3. Depósito VIP",
      vipQuestLeft1: "2/3 · FALTA 1 PASO",
      vipQuestLeft2: "1/3 · CONECTA Y DEPOSITA",
      vipReasonHdr: "¿POR QUÉ SER VIP ES GRATIS AL DEPOSITAR?",
      vipReasonBody: "Los servidores de disparo exacto al :00 tienen cupos limitados: filtramos cuentas sin saldo para evitar retrasos, y la plataforma financia nuestra nube por volumen institucional. Solo ganamos si tú ganas en Cuenta Real.",
      vipPerk1: "Motor :00 liberado en Cuenta Real (Fila Prioritaria P0 sin límites)",
      vipPerk2: "Sala VIP de Apalancamiento (Sesiones guiadas de multiplicación)",
      vipPerk3: "Grupo VIP Exclusivo (Configuración del día y mejores horarios OTC)",
      vipPerk4: "100% del dinero es TUYO: capital + ganancias libres para retirar",
      pwOrdersLbl: "ENTRADAS",
      pwResultLbl: "SIMULADO",
      pwTitle: "100% Del Dinero Es Tuyo. Pasa de FREE a VIP Hoy.",
      pwSub: "NO pagas nada por la herramienta ($0 mensualidad). El depósito queda 100% EN TU PROPIO SALDO Binmax para multiplicarlo en Cuenta Real y retirar cuando quieras:",
      tier10Desc: "VIP Básico · Cuenta Real + Grupo VIP",
      tier25Desc: "BANCA VIP RECOMENDADA · + Sala Apalancamiento",
      tier50Desc: "VIP ESCALA DOBLE · Máximo Margen",
      pwDepositBtn: "DEPOSITAR EN MI SALDO Y SER VIP AHORA →",
      pwVerifyBtn: "Ya completé mi depósito — Desbloquear mi VIP ahora",
      pwVerifying: "Verificando tu depósito en Binmax...",
      pwVerifiedOk: "Estatus MIEMBRO VIP activado. Cuenta Real liberada.",
      pwVerifyPending: "Aún no vemos un depósito confirmado ($10+ USD) en tu saldo. Si acabas de depositar, espera 1 minuto y toca verificar.",
      vipHubStrip: "ESTATUS MIEMBRO VIP ACTIVO · ACCESO ILIMITADO FILA P0",
      vipHubTitle: "Tu Ecosistema VIP Está Desbloqueado",
      vipHubSub: "100% de tu saldo y ganancias están bajo tu control. Activa la Cuenta Real en el Motor :00 y entra a tus canales exclusivos:",
      vipHubGoReal: "OPERAR EN CUENTA REAL AHORA →",
      vipHubLeverage: "ENTRAR A SALA VIP DE APALANCAMIENTO →",
      vipHubGroup: "ENTRAR AL GRUPO VIP EXCLUSIVO →",
      vipHubTopup: "RECARGAR SALDO EN BINMAX",
      vipLinkPendingMsg: "Tu acceso VIP ya está registrado. Solicita el enlace directo en el chat del bot (@neuralautomate_bot)."
    },

    pt: {
      brandSub: "Dinheiro no Automático",
      liveFeed: "AO VIVO",
      nextZeroLbl: "MOTOR :00",
      dirUp: "ACIMA ▲",
      dirDown: "ABAIXO ▼",
      dirBuyWord: "Compra",
      dirSellWord: "Venda",
      dirUpFull: "COMPRA ▲",
      dirDownFull: "VENDA ▼",
      brokerConnectedShort: "BINMAX · OK",
      brokerDisconnectedShort: "BINMAX",
      brokerConnectPill: "Conectar",
      brokerConnectedPill: "{email}",
      licLifetimeBadge: "MEMBRO VIP",
      licTrialBadge: "VIRAR VIP",
      licExpiredBadge: "FREE EXPIRADO",
      ftdBarTrial: "FREE {hours}H: {clock}",
      ftdBarUrgent: "FREE {hours}H: {clock}",
      ftdBarCritical: "FREE {hours}H: {clock}",
      ftdBarDaily: "FREE HOJE: {rem}/{max}",
      ftdBarDailyZero: "FREE HOJE: 0/{max}",
      ftdBarLifetime: "VIP ILIMITADO",
      ftdBarCta: "Modo FREE ($0 Sacável) · Virar VIP",
      ftdBarCtaPnl: "+${pnl} Simulado · Ativar Real VIP",
      ftdBarCtaVipDemo: "VIP Ativo · Ir para Conta Real",
      painCapsuleReal: "VIP Conta Real · Saque Livre",
      profitHdr: "PROFIT DA SESSÃO",
      handWord: "Mão",
      wrCardLbl: "ACERTO",
      sheetTitle: "Configuração do Motor Neural :00",
      setupStepReq: "PASSO OBRIGATÓRIO ANTES DE LIGAR",
      setupStepOk: "CONFIGURAÇÃO CONFIRMADA ✓",
      setupNoticeReq: "Confirme seu modo de conta, mão base, Martingale opcional e limites de meta/stop-loss para liberar o Motor :00.",
      step1BrokerIdle: "1. Conectar Binmax",
      step1BrokerDone: "1. Conta Binmax",
      step2SetupIdle: "2. Configurar Gestão",
      step2SetupDone: "2. Gestão ${stake}",
      powerLockedBrokerMain: "MOTOR :00 BLOQUEADO",
      powerLockedBrokerSub: "Passo 1: Conecte sua conta Binmax",
      powerLockedSetupMain: "CONFIGURAÇÃO OBRIGATÓRIA",
      powerLockedSetupSub: "Toque para definir mão, meta e proteção",
      powerReadyMain: "INICIAR MOTOR :00",
      powerReadySub: "Mão ${stake} · Meta +${sw} / Stop -${sl}",
      powerActiveMain: "MOTOR :00 ATIVO · ARMADO",
      powerActiveSub: "IA lucrando ao vivo · Toque para pausar",
      btnConfirmCfg: "Confirmar Configuração",
      btnConfirmAndArm: "Confirmar e Ligar Motor :00",
      whisperIdle: "Motor em espera · Confirme sua gestão para iniciar",
      whisperReady: "Motor pronto · Ative o switch acima para operar no :00",
      whisperScan: "Próximo sinal em:",
      whisperLock: "Em operação: {sym} · {dir} {amt}",
      whisperWin: "+{amt} WIN creditado no saldo",
      toastWinTitle: "+{wins} WIN simulado no Modo FREE",
      toastWinBody: "Lucro Demo não cai no PIX. Vire VIP depositando no SEU PRÓPRIO SALDO ($0 pelo robô) para ganhar +${profit} USD reais.",
      toastWinCta: "DESBLOQUEAR CONTA REAL VIP →",
      deckTitle: "MOTOR NEURAL :00",
      inFlightPill: "${amt}",
      btnArmed: "● IA LUCRANDO · PAUSAR",
      btnPaused: "INICIAR MOTOR :00",
      btnKill: "STOP",
      modeDemo: "MODO DEMO (FREE)",
      modeRealLocked: "CONTA REAL · SÓ VIP",
      modeRealActive: "CONTA REAL · VIP",
      lblStake: "VALOR BASE POR ENTRADA ($)",
      lblGaleMode: "MARTINGALE (RECUPERAÇÃO)",
      galeOffBtn: "OFF (Fixo)",
      gale1Btn: "1 Gale",
      gale2Btn: "2 Gales",
      galePreviewOff: "Mão Fixa {s0}",
      galeTagOff: "0% Martingale",
      lblStopWin: "META DO DIA ($)",
      lblStopLoss: "PROTEÇÃO ($)",
      lblMinConf: "FILTRO IA (%)",
      lblAsset: "MERCADO",
      lblStrategy: "ESTRATÉGIA IA",
      stratOptAuto: "🧠 AUTO (Matriz EV+)",
      stratOptSniper: "⚡ BYPASS (Ponto Cego :00)",
      stratOptFluxo: "🔓 BRECHA (Pressão Oculta)",
      stratOptApex: "🎯 APEX (Pullback Limpo)",
      stratOptTrap: "🪤 TRAP (Caça-Armadilha OTC)",
      stratOptQuant: "👻 GHOST (Modo Furtivo)",
      stratVolWarn: "⚠️ Este modo bloqueia mercados VOL_* por segurança. Use AUTO, BRECHA ou GHOST para VOL.",
      autoRadarOpt: "AUTO (6 Mercados)",
      btnSave: "✓ SALVAR E VOLTAR",
      saveSync: "OK",
      saveSaving: "...",
      saveSaved: "✓ SALVO",
      saveErr: "ERRO",
      apiErrGeneric: "Não foi possível concluir a ação",
      apiErr_NETWORK_ERROR: "Sem conexão com o servidor do bot. Verifique sua internet e tente novamente.",
      apiErr_TIMEOUT: "O servidor demorou demais para responder. Tente novamente.",
      apiErr_GATEWAY: "O servidor do bot está offline ou reiniciando. Aguarde alguns segundos e tente novamente.",
      apiErr_SERVER_ERROR: "Erro interno do servidor. Tente novamente em alguns segundos.",
      apiErr_UNAUTHORIZED: "Sessão inválida. Feche e abra o Mini-App novamente.",
      apiErr_MISSING_OR_INVALID_SESSION_TOKEN: "Sessão inválida. Feche e abra o Mini-App novamente.",
      apiErr_SESSION_TOKEN_EXPIRED: "Sessão expirada. Feche e abra o Mini-App novamente.",
      apiErr_RATE_LIMITED: "Muitas tentativas. Aguarde um momento e tente novamente.",
      apiErr_INVALID_JSON: "Dados inválidos. Revise a configuração.",
      apiErr_PAYLOAD_TOO_LARGE: "Dados inválidos. Revise a configuração.",
      apiErr_BROKER_NOT_CONNECTED: "Conecte sua conta Binmax antes de iniciar o Motor :00.",
      apiErr_BROKER_REAUTH_REQUIRED: "Sua sessão na Binmax expirou. Reconecte sua conta.",
      apiErr_DAILY_FREE_QUOTA_REACHED: "Você atingiu o limite diário gratuito.",
      apiErr_GLOBAL_KILL_SWITCH_ACTIVE: "O motor está em pausa global para manutenção.",
      apiErr_INSUFFICIENT_DEMO_BALANCE: "Saldo DEMO insuficiente para este valor base.",
      apiErr_INSUFFICIENT_REAL_BALANCE: "Saldo REAL insuficiente para este valor base.",
      apiErr_INVALID_MARTINGALE_FACTOR: "Fator de Martingale inválido (1.5x a 3.0x).",
      apiErr_INVALID_MARTINGALE_STEPS: "Gales inválidos (0 a 2).",
      apiErr_INVALID_MIN_CONFIDENCE: "Filtro IA inválido (70% a 99%).",
      apiErr_INVALID_SELECTED_STRATEGY: "Estratégia inválida.",
      apiErr_INVALID_ACCOUNT_MODE: "Modo de conta inválido (use DEMO ou REAL).",
      apiErr_INVALID_ARM_PAYLOAD: "Solicitação inválida para iniciar o motor.",
      apiErr_CONTRACT_IN_FLIGHT: "Aguarde a operação atual terminar antes de alterar.",
      apiErr_INVALID_STAKE_MINOR: "Valor base inválido (mínimo $1.00).",
      apiErr_INVALID_STOP_LIMITS: "Meta ou Proteção inválidas.",
      apiErr_REAL_CONSENT_REQUIRED: "Confirme o consentimento para operar na conta REAL.",
      apiErr_STAKE_EXCEEDS_10PCT_REAL_BANKROLL: "O valor base não pode superar 10% do seu saldo REAL.",
      apiErr_STAKE_EXCEEDS_STOP_LOSS: "O valor base não pode ser maior que a Proteção.",
      apiErr_STOP_LOSS_ALREADY_REACHED: "A Proteção da sessão já foi atingida.",
      apiErr_STOP_LOSS_REQUIRED_FOR_REAL: "Defina uma Proteção (> $0) para operar em REAL.",
      apiErr_STOP_WIN_ALREADY_REACHED: "A Meta do Dia já foi atingida.",
      apiErr_STOP_WIN_REQUIRED_FOR_REAL: "Defina uma Meta do Dia (> $0) para operar em REAL.",
      apiErr_TRIAL_EXPIRED_FTD_REQUIRED: "Seu teste gratuito acabou. Faça seu depósito para continuar.",
      apiErr_UNSUPPORTED_BASKET_SYMBOL: "Mercado não suportado.",
      apiErr_USER_NOT_FOUND: "Usuário não encontrado. Feche e abra o Mini-App novamente.",
      apiErr_VIP_DEPOSIT_REQUIRED_FOR_REAL: "A conta REAL exige ser membro VIP (depósito mínimo).",
      b1HdrTitle: "PROFIT DA SESSÃO",
      b1DeltaRow: "{arrow} {pnl} · {payout}%",
      b1OrdersLbl: "ENTRADAS",
      b1CandleLbl: "FECHAMENTO :00",
      b4RadarTitle: "MERCADOS",
      neuralHdrTitle: "MOTOR NEURAL :00",
      neuralNarrativeTop: "DISPARO NA NUVEM · 0% MARTINGALE",
      neuralStateScan: ":{sec}s",
      neuralStatePre: ":{sec}s",
      neuralStateLock: ":00s",
      neuralStateTrade: ":{sec}s",
      neuralSigPrefix: "{dir}",
      inLblCountdown: ":00",
      outLblDir: "DIR",
      outLblEntry: "SPOT",
      lockTagPre: "Convergência alta · Preparando disparo no :00",
      lockTagFire: "Disparando ordem exata no segundo :00",
      lockTagOpen: "Operação ativa",
      nfBuy: "COMPRA",
      nfSell: "VENDA",
      tapeTitle: "ÚLTIMOS RESULTADOS",
      thTime: "HORA",
      thAsset: "PAR",
      thDir: "DIR",
      thEntry: "PREÇO",
      thStake: "MÃO",
      thContract: "ID",
      thStatus: "RESULTADO",
      tapeEmpty: "Confirme sua gestão e ligue o Motor :00 acima para operar.",
      stOpen: "NA MESA",
      stDispatch: "DISPARANDO",
      stWin: "+${amt} WIN",
      stLoss: "-${amt} LOSS",
      stDraw: "$0.00 EMPATE",
      stFailed: "PULADA ({code})",
      d1StopWin: "META",
      d1StopLoss: "STOP",
      d1InFlight: "EM VOO",
      d1NetPnl: "PROFIT",
      d2LastOrder: "ÚLTIMA",
      d2Account: "MODO",
      d2Engine: "IA",
      engineArmed: "ARMADO",
      enginePaused: "PAUSADO",
      engineRiskStop: "META BATIDA",
      soundOn: "ON",
      soundOff: "OFF",
      footerBroker: "Binmax",
      brokerModalBadge: "CONEXÃO SEGURA AES-256-GCM · BINMAX",
      brokerModalTitle: "CONECTE SUA CONTA",
      brokerModalSub: "Entre ou crie sua conta em 15 segundos para a IA operar em automático para você.",
      tabHaveAccount: "Já tenho conta",
      tabCreateAccount: "Criar em 15s",
      lblEmail: "SEU E-MAIL BINMAX",
      lblPass: "SENHA",
      btnConnectSubmit: "CONECTAR E COMEÇAR NO MODO FREE",
      lblRegName: "SEU NOME",
      lblRegEmail: "SEU MELHOR E-MAIL",
      lblRegPass: "CRIAR SENHA (MÍN. 6)",
      lblRegCountry: "PAÍS (CONTA EM DÓLAR USD)",
      btnRegSubmit: "CRIAR CONTA E COMEÇAR GRÁTIS",
      brokerVaultNote: "Criptografia blindada AES-256-GCM. Seus dados nunca ficam salvos no navegador.",
      brokerConnecting: "Conectando sua conta Binmax...",
      brokerConnectOk: "Conta conectada. Confirme sua gestão para iniciar o Motor :00.",
      brokerNeedConnectBeforeArm: "Conecte ou crie sua conta Binmax em 15s antes de iniciar o Motor :00.",
      onbTgConnected: "Telegram conectado · Passo 1 de 3",
      onbTgConnectedNamed: "Telegram conectado (${name}) · Passo 1 de 3",
      onbStep1: "Conectar Binmax",
      onbStep1Ok: "Conta OK",
      onbStep2: "Gestão",
      onbStep3: "Iniciar :00",
      onbBrokerDoneOpeningSetup: "✓ Conta conectada. Abrindo Passo 2 (Gestão)...",
      realBadge: "ATIVAR CONTA REAL VIP",
      realCancelTop: "✕ CANCELAR",
      realTitle: "Confirme sua proteção antes de lucrar com saldo REAL",
      realDesc: "Para proteger seu capital, a mão base máxima em REAL é 10% do saldo e qualquer Gale respeita seu Stop-Loss.",
      realLblBal: "SALDO REAL",
      realLblStake: "MÃO BASE (MÁX 10%)",
      realAutofixBtn: "Ajustar mão para 10% seguro (${amt})",
      realChkText: "Confirmo operar em CONTA REAL com meus limites de meta e proteção.",
      realKeepDemo: "Ficar na DEMO",
      realConfirmBtn: "ATIVAR CONTA REAL",
      realErrNoBalance: "Seu saldo REAL é $0.00. Complete seu depósito VIP na Binmax para sacar lucro real.",
      realErrStops: "Defina sua Meta do Dia e Proteção (> $0) antes de ativar REAL.",
      realErrStakeCap: "Proteção ativa: Mão (${stake}) passa de 10% do seu saldo REAL (máx ${max}).",
      realErrConsent: "Marque a confirmação acima para ativar a Conta REAL.",
      pwBadge: "PASSAPORTE VIP · $0 CUSTO DO ROBÔ",
      pwBadgeActive: "MEMBRO VIP ATIVO · FILA PRIORITÁRIA P0",
      pwStrip: "CONTA REAL EXCLUSIVA PARA MEMBROS VIP · ATIVE COM SEU DEPÓSITO",
      pwStripDailyOut: "VOCÊ USOU SUAS {max}/{max} ENTRADAS FREE DE HOJE · VIRE VIP ILIMITADO",
      pwStripRealGate: "PARA OPERAR NA CONTA REAL VOCÊ PRECISA ATIVAR SEU STATUS VIP",
      vipQuestTitle: "PROGRESSO PARA CONTA REAL VIP",
      vipQuestStep1: "1. Conta OK",
      vipQuestStep2: "2. IA Validada",
      vipQuestStep3: "3. Depósito VIP",
      vipQuestLeft1: "2/3 · FALTA 1 PASSO",
      vipQuestLeft2: "1/3 · CONECTE E DEPOSITE",
      vipReasonHdr: "POR QUE O VIP É GRÁTIS AO DEPOSITAR?",
      vipReasonBody: "Nossos servidores de disparo exato no :00 têm vagas limitadas: filtramos contas sem saldo para evitar atrasos, e a corretora financia nossa nuvem pelo volume institucional. Só ganhamos quando você ganha na Conta Real.",
      vipPerk1: "Motor :00 liberado na Conta Real (Fila Prioritária P0 sem limites)",
      vipPerk2: "Sala VIP de Alavancagem (Sessões guiadas de multiplicação)",
      vipPerk3: "Grupo VIP Exclusivo (Configuração do dia e melhores horários OTC)",
      vipPerk4: "100% do dinheiro é SEU: capital + lucros livres para sacar",
      pwOrdersLbl: "ENTRADAS",
      pwResultLbl: "SIMULADO",
      pwTitle: "100% Do Dinheiro É Seu. Saia do FREE para o VIP Hoje.",
      pwSub: "Você NÃO paga nada pela ferramenta ($0 mensalidade). O depósito fica 100% NO SEU PRÓPRIO SALDO Binmax para multiplicar na Conta Real e sacar quando quiser:",
      tier10Desc: "VIP Básico · Conta Real + Grupo VIP",
      tier25Desc: "BANCA VIP RECOMENDADA · + Sala Alavancagem",
      tier50Desc: "VIP ESCALA DOBRADA · Margem Máxima",
      pwDepositBtn: "DEPOSITAR NO MEU SALDO E VIRAR VIP AGORA →",
      pwVerifyBtn: "Já concluí meu depósito — Desbloquear meu VIP agora",
      pwVerifying: "Verificando seu depósito na Binmax...",
      pwVerifiedOk: "Status MEMBRO VIP ativado. Conta Real liberada.",
      pwVerifyPending: "Ainda não identificamos depósito confirmado ($10+ USD). Se acabou de pagar, aguarde 1 minuto e toque em verificar.",
      vipHubStrip: "STATUS MEMBRO VIP ATIVO · ACESSO ILIMITADO FILA P0",
      vipHubTitle: "Seu Ecossistema VIP Está Desbloqueado",
      vipHubSub: "100% do seu saldo e lucros estão sob seu controle. Ative a Conta Real no Motor :00 e acesse seus canais exclusivos:",
      vipHubGoReal: "OPERAR EM CONTA REAL AGORA →",
      vipHubLeverage: "ENTRAR NA SALA VIP DE ALAVANCAGEM →",
      vipHubGroup: "ENTRAR NO GRUPO VIP EXCLUSIVO →",
      vipHubTopup: "RECARREGAR SALDO NA BINMAX",
      vipLinkPendingMsg: "Seu acesso VIP já está registrado. Solicite o link direto no chat do bot (@neuralautomate_bot)."
    },

    en: {
      brandSub: "Automatic Dollar Profit",
      liveFeed: "LIVE",
      nextZeroLbl: ":00 ENGINE",
      dirUp: "HIGHER ▲",
      dirDown: "LOWER ▼",
      dirBuyWord: "Buy",
      dirSellWord: "Sell",
      dirUpFull: "BUY ▲",
      dirDownFull: "SELL ▼",
      brokerConnectedShort: "BINMAX · OK",
      brokerDisconnectedShort: "BINMAX",
      brokerConnectPill: "Connect",
      brokerConnectedPill: "{email}",
      licLifetimeBadge: "VIP MEMBER",
      licTrialBadge: "GO VIP",
      licExpiredBadge: "FREE EXPIRED",
      ftdBarTrial: "FREE {hours}H: {clock}",
      ftdBarUrgent: "FREE {hours}H: {clock}",
      ftdBarCritical: "FREE {hours}H: {clock}",
      ftdBarDaily: "FREE TODAY: {rem}/{max}",
      ftdBarDailyZero: "FREE TODAY: 0/{max}",
      ftdBarLifetime: "VIP UNLIMITED",
      ftdBarCta: "FREE Mode ($0 Cashable) · Go VIP",
      ftdBarCtaPnl: "+${pnl} Simulated · Unlock Real VIP",
      ftdBarCtaVipDemo: "VIP Active · Switch to Real",
      painCapsuleReal: "VIP Real Account · Free Payout",
      profitHdr: "SESSION PROFIT",
      handWord: "Stake",
      wrCardLbl: "WIN RATE",
      sheetTitle: ":00 Neural Engine Configuration",
      setupStepReq: "MANDATORY STEP BEFORE STARTING",
      setupStepOk: "CONFIGURATION CONFIRMED ✓",
      setupNoticeReq: "Confirm your account mode, base stake, optional Martingale, and profit/stop-loss limits to unlock the :00 Engine.",
      step1BrokerIdle: "1. Connect Binmax",
      step1BrokerDone: "1. Binmax Account",
      step2SetupIdle: "2. Configure Risk",
      step2SetupDone: "2. Risk ${stake}",
      powerLockedBrokerMain: ":00 ENGINE LOCKED",
      powerLockedBrokerSub: "Step 1: Connect your Binmax account",
      powerLockedSetupMain: "MANDATORY SETUP",
      powerLockedSetupSub: "Tap to confirm stake, goal & protection",
      powerReadyMain: "START :00 ENGINE",
      powerReadySub: "Stake ${stake} · Goal +${sw} / Stop -${sl}",
      powerActiveMain: ":00 ENGINE ACTIVE · ARMED",
      powerActiveSub: "AI profiting live · Tap to pause",
      btnConfirmCfg: "Confirm Configuration",
      btnConfirmAndArm: "Confirm & Start :00 Engine",
      whisperIdle: "Engine standby · Confirm your risk setup to start",
      whisperReady: "Engine ready · Toggle switch above to trade at :00",
      whisperScan: "Next signal in:",
      whisperLock: "Live trade: {sym} · {dir} {amt}",
      whisperWin: "+{amt} WIN credited to balance",
      toastWinTitle: "+{wins} simulated WIN in FREE Mode",
      toastWinBody: "Demo balance cannot be withdrawn. Go VIP by funding YOUR OWN BALANCE ($0 bot fee) to pocket +${profit} USD real.",
      toastWinCta: "UNLOCK VIP REAL ACCOUNT →",
      deckTitle: ":00 NEURAL ENGINE",
      inFlightPill: "${amt}",
      btnArmed: "● AI PROFITING · PAUSE",
      btnPaused: "START :00 ENGINE",
      btnKill: "STOP",
      modeDemo: "DEMO MODE (FREE)",
      modeRealLocked: "REAL ACCOUNT · VIP ONLY",
      modeRealActive: "REAL ACCOUNT · VIP",
      lblStake: "BASE STAKE PER ENTRY ($)",
      lblGaleMode: "MARTINGALE (RECOVERY)",
      galeOffBtn: "OFF (Fixed)",
      gale1Btn: "1 Gale",
      gale2Btn: "2 Gales",
      galePreviewOff: "Fixed {s0}",
      galeTagOff: "0% Martingale",
      lblStopWin: "DAILY GOAL ($)",
      lblStopLoss: "PROTECTION ($)",
      lblMinConf: "AI FILTER (%)",
      lblAsset: "MARKET",
      lblStrategy: "AI STRATEGY",
      stratOptAuto: "🧠 AUTO (EV+ Matrix)",
      stratOptSniper: "⚡ BYPASS (:00 Blind-Spot)",
      stratOptFluxo: "🔓 BREACH (Hidden Flow)",
      stratOptApex: "🎯 APEX (Clean Pullback)",
      stratOptTrap: "🪤 TRAP (OTC Trap-Hunter)",
      stratOptQuant: "👻 GHOST (Stealth Mode)",
      stratVolWarn: "⚠️ This mode vetoes VOL_* markets for safety. Use AUTO, BREACH, or GHOST for VOL.",
      autoRadarOpt: "AUTO (6 Markets)",
      btnSave: "✓ SAVE & BACK",
      saveSync: "OK",
      saveSaving: "...",
      saveSaved: "✓ SAVED",
      saveErr: "ERROR",
      apiErrGeneric: "Could not complete the action",
      apiErr_NETWORK_ERROR: "Can't reach the bot server. Check your connection and try again.",
      apiErr_TIMEOUT: "The server took too long to respond. Please try again.",
      apiErr_GATEWAY: "The bot server is offline or restarting. Wait a few seconds and try again.",
      apiErr_SERVER_ERROR: "Internal server error. Try again in a few seconds.",
      apiErr_UNAUTHORIZED: "Invalid session. Close and reopen the Mini-App.",
      apiErr_MISSING_OR_INVALID_SESSION_TOKEN: "Invalid session. Close and reopen the Mini-App.",
      apiErr_SESSION_TOKEN_EXPIRED: "Session expired. Close and reopen the Mini-App.",
      apiErr_RATE_LIMITED: "Too many attempts. Wait a moment and try again.",
      apiErr_INVALID_JSON: "Invalid data. Check your settings.",
      apiErr_PAYLOAD_TOO_LARGE: "Invalid data. Check your settings.",
      apiErr_BROKER_NOT_CONNECTED: "Connect your Binmax account before starting the :00 Engine.",
      apiErr_BROKER_REAUTH_REQUIRED: "Your Binmax session expired. Reconnect your account.",
      apiErr_DAILY_FREE_QUOTA_REACHED: "You reached the free daily limit.",
      apiErr_GLOBAL_KILL_SWITCH_ACTIVE: "The engine is globally paused for maintenance.",
      apiErr_INSUFFICIENT_DEMO_BALANCE: "Insufficient DEMO balance for this base amount.",
      apiErr_INSUFFICIENT_REAL_BALANCE: "Insufficient REAL balance for this base amount.",
      apiErr_INVALID_MARTINGALE_FACTOR: "Invalid Martingale factor (1.5x to 3.0x).",
      apiErr_INVALID_MARTINGALE_STEPS: "Invalid Gales (0 to 2).",
      apiErr_INVALID_MIN_CONFIDENCE: "Invalid AI filter (70% to 99%).",
      apiErr_INVALID_SELECTED_STRATEGY: "Invalid strategy.",
      apiErr_INVALID_ACCOUNT_MODE: "Invalid account mode (use DEMO or REAL).",
      apiErr_INVALID_ARM_PAYLOAD: "Invalid request to start the engine.",
      apiErr_CONTRACT_IN_FLIGHT: "Wait for the current operation to finish before changing settings.",
      apiErr_INVALID_STAKE_MINOR: "Invalid base amount (minimum $1.00).",
      apiErr_INVALID_STOP_LIMITS: "Invalid Goal or Protection.",
      apiErr_REAL_CONSENT_REQUIRED: "Confirm consent to trade on the REAL account.",
      apiErr_STAKE_EXCEEDS_10PCT_REAL_BANKROLL: "Base amount cannot exceed 10% of your REAL balance.",
      apiErr_STAKE_EXCEEDS_STOP_LOSS: "Base amount cannot be greater than the Protection.",
      apiErr_STOP_LOSS_ALREADY_REACHED: "The session Protection was already reached.",
      apiErr_STOP_LOSS_REQUIRED_FOR_REAL: "Set a Protection (> $0) to trade in REAL.",
      apiErr_STOP_WIN_ALREADY_REACHED: "The Daily Goal was already reached.",
      apiErr_STOP_WIN_REQUIRED_FOR_REAL: "Set a Daily Goal (> $0) to trade in REAL.",
      apiErr_TRIAL_EXPIRED_FTD_REQUIRED: "Your free trial ended. Make your deposit to continue.",
      apiErr_UNSUPPORTED_BASKET_SYMBOL: "Unsupported market.",
      apiErr_USER_NOT_FOUND: "User not found. Close and reopen the Mini-App.",
      apiErr_VIP_DEPOSIT_REQUIRED_FOR_REAL: "REAL account requires VIP membership (minimum deposit).",
      b1HdrTitle: "SESSION PROFIT",
      b1DeltaRow: "{arrow} {pnl} · {payout}%",
      b1OrdersLbl: "ENTRIES",
      b1CandleLbl: "CLOSE :00",
      b4RadarTitle: "MARKETS",
      neuralHdrTitle: ":00 NEURAL ENGINE",
      neuralNarrativeTop: "CLOUD EXECUTION · 0% MARTINGALE",
      neuralStateScan: ":{sec}s",
      neuralStatePre: ":{sec}s",
      neuralStateLock: ":00s",
      neuralStateTrade: ":{sec}s",
      neuralSigPrefix: "{dir}",
      inLblCountdown: ":00",
      outLblDir: "DIR",
      outLblEntry: "SPOT",
      lockTagPre: "High confluence · Preparing :00 execution",
      lockTagFire: "Firing exact order at second :00",
      lockTagOpen: "Active contract",
      nfBuy: "BUY",
      nfSell: "SELL",
      tapeTitle: "LATEST RESULTS",
      thTime: "TIME",
      thAsset: "PAIR",
      thDir: "DIR",
      thEntry: "PRICE",
      thStake: "STAKE",
      thContract: "ID",
      thStatus: "RESULT",
      tapeEmpty: "Confirm your risk setup and start the :00 Engine above.",
      stOpen: "LIVE",
      stDispatch: "FIRING",
      stWin: "+${amt} WIN",
      stLoss: "-${amt} LOSS",
      stDraw: "$0.00 TIE",
      stFailed: "SKIPPED ({code})",
      d1StopWin: "GOAL",
      d1StopLoss: "STOP",
      d1InFlight: "LIVE",
      d1NetPnl: "PROFIT",
      d2LastOrder: "LAST",
      d2Account: "MODE",
      d2Engine: "AI",
      engineArmed: "ARMED",
      enginePaused: "PAUSED",
      engineRiskStop: "GOAL HIT",
      soundOn: "ON",
      soundOff: "OFF",
      footerBroker: "Binmax",
      brokerModalBadge: "SECURE AES-256-GCM CONNECTION · BINMAX",
      brokerModalTitle: "CONNECT YOUR ACCOUNT",
      brokerModalSub: "Sign in or create an account in 15 seconds so the AI trades automatically for you.",
      tabHaveAccount: "Existing Account",
      tabCreateAccount: "Create in 15s",
      lblEmail: "YOUR BINMAX EMAIL",
      lblPass: "PASSWORD",
      btnConnectSubmit: "CONNECT & START FREE MODE",
      lblRegName: "YOUR NAME",
      lblRegEmail: "YOUR EMAIL",
      lblRegPass: "CREATE PASSWORD (MIN 6)",
      lblRegCountry: "COUNTRY (USD ACCOUNT)",
      btnRegSubmit: "CREATE ACCOUNT & START FREE",
      brokerVaultNote: "Encrypted server-side via AES-256-GCM. Never stored in browser storage.",
      brokerConnecting: "Connecting your Binmax account...",
      brokerConnectOk: "Account connected. Confirm your risk setup to start the :00 Engine.",
      brokerNeedConnectBeforeArm: "Connect or create your Binmax account in 15s before starting the :00 Engine.",
      onbTgConnected: "Telegram connected · Step 1 of 3",
      onbTgConnectedNamed: "Telegram connected (${name}) · Step 1 of 3",
      onbStep1: "Connect Binmax",
      onbStep1Ok: "Account OK",
      onbStep2: "Risk Setup",
      onbStep3: "Start :00",
      onbBrokerDoneOpeningSetup: "✓ Account connected. Opening Step 2 (Setup)...",
      realBadge: "ACTIVATE VIP REAL ACCOUNT",
      realCancelTop: "✕ CANCEL",
      realTitle: "Confirm your protection before profiting with REAL balance",
      realDesc: "To protect your capital, base stake in REAL is capped at 10% of balance and any Gale respects your Stop-Loss.",
      realLblBal: "REAL BALANCE",
      realLblStake: "BASE STAKE (MAX 10%)",
      realAutofixBtn: "Auto-set stake to safe 10% (${amt})",
      realChkText: "I confirm trading REAL ACCOUNT under my goal and protection limits.",
      realKeepDemo: "Stay on DEMO",
      realConfirmBtn: "ACTIVATE REAL ACCOUNT",
      realErrNoBalance: "Your REAL balance is $0.00. Complete your VIP deposit on Binmax to cash out real profit.",
      realErrStops: "Set Daily Goal and Protection (> $0) before enabling REAL mode.",
      realErrStakeCap: "Safety cap: Stake (${stake}) exceeds 10% of REAL balance (max ${max}).",
      realErrConsent: "Check the confirmation box to activate REAL Account.",
      pwBadge: "VIP PASSPORT · $0 BOT FEE",
      pwBadgeActive: "ACTIVE VIP MEMBER · P0 PRIORITY QUEUE",
      pwStrip: "REAL ACCOUNT IS EXCLUSIVE TO VIP MEMBERS · UNLOCK WITH YOUR DEPOSIT",
      pwStripDailyOut: "YOU USED ALL {max}/{max} FREE TRADES TODAY · GO UNLIMITED VIP",
      pwStripRealGate: "TO TRADE ON REAL ACCOUNT YOU MUST ACTIVATE YOUR VIP STATUS",
      vipQuestTitle: "PROGRESS TO VIP REAL ACCOUNT",
      vipQuestStep1: "1. Account OK",
      vipQuestStep2: "2. AI Verified",
      vipQuestStep3: "3. VIP Deposit",
      vipQuestLeft1: "2/3 · 1 STEP LEFT",
      vipQuestLeft2: "1/3 · CONNECT & FUND",
      vipReasonHdr: "WHY IS VIP FREE WHEN YOU DEPOSIT?",
      vipReasonBody: "Our exact :00 cloud execution servers have limited slots: we filter unfunded accounts to prevent latency, and the broker funds our cloud via institutional volume. We only win when you profit on Real.",
      vipPerk1: ":00 Engine unlocked on Real Account (Unlimited P0 Priority Queue)",
      vipPerk2: "VIP Leverage Room (Guided small-bankroll multiplication sessions)",
      vipPerk3: "Exclusive VIP Member Group (Daily settings & top OTC windows)",
      vipPerk4: "100% of the money is YOURS: withdraw principal + profits anytime",
      pwOrdersLbl: "ENTRIES",
      pwResultLbl: "SIMULATED",
      pwTitle: "100% Of The Money Is Yours. Upgrade From FREE To VIP.",
      pwSub: "You pay $0 monthly fee for the bot. Your deposit goes 100% INTO YOUR OWN Binmax balance so the AI multiplies real money you can withdraw anytime:",
      tier10Desc: "Basic VIP · Real Account + VIP Group",
      tier25Desc: "RECOMMENDED VIP BANKROLL · + Leverage Room",
      tier50Desc: "DOUBLE SCALE VIP · Maximum Margin",
      pwDepositBtn: "FUND MY BALANCE & UNLOCK VIP NOW →",
      pwVerifyBtn: "I completed my deposit — Unlock my VIP now",
      pwVerifying: "Checking your Binmax deposit...",
      pwVerifiedOk: "VIP MEMBER Status active. Real Account unlocked.",
      pwVerifyPending: "No confirmed deposit ($10+ USD) found yet. If you just paid, wait 1 minute and tap verify.",
      vipHubStrip: "ACTIVE VIP MEMBER STATUS · UNLIMITED P0 ACCESS",
      vipHubTitle: "Your VIP Ecosystem Is Unlocked",
      vipHubSub: "100% of your balance and profits are under your control. Activate Real Account on the :00 Engine and join your exclusive channels:",
      vipHubGoReal: "TRADE ON REAL ACCOUNT NOW →",
      vipHubLeverage: "JOIN VIP LEVERAGE ROOM →",
      vipHubGroup: "JOIN EXCLUSIVE VIP GROUP →",
      vipHubTopup: "TOP UP BINMAX BALANCE",
      vipLinkPendingMsg: "Your VIP status is active. Request your direct invite link in the bot chat (@neuralautomate_bot)."
    }
  };

  // ============================================================================
  // TELEGRAM WEBAPP BRIDGE (ASYNC-SAFE) & SAFE HAPTICS / URL SANITIZER
  // ============================================================================
  let tgWebAppBound = false;

  function getTgWebApp() {
    return typeof window !== "undefined" && window.Telegram && window.Telegram.WebApp
      ? window.Telegram.WebApp
      : null;
  }

  function syncTelegramViewportCssVar() {
    const tg = getTgWebApp();
    if (!tg) return;
    const stableH = Number(tg.viewportStableHeight) || Number(tg.viewportHeight) || 0;
    if (stableH >= 240) {
      document.documentElement.style.setProperty("--tg-viewport-stable-height", `${Math.round(stableH)}px`);
    }
  }

  function initTelegramWebApp() {
    const tg = getTgWebApp();
    if (!tg) return false;
    try {
      if (typeof tg.ready === "function") tg.ready();
      if (typeof tg.expand === "function") tg.expand();
      if (typeof tg.setHeaderColor === "function") tg.setHeaderColor("#070B10");
      if (typeof tg.setBackgroundColor === "function") tg.setBackgroundColor("#070B10");
      if (typeof tg.setBottomBarColor === "function") tg.setBottomBarColor("#070B10");
      syncTelegramViewportCssVar();
      if (!tgWebAppBound && typeof tg.onEvent === "function") {
        tg.onEvent("viewportChanged", syncTelegramViewportCssVar);
        tgWebAppBound = true;
      }
      return true;
    } catch (_) {
      return false;
    }
  }

  function triggerHaptic(type) {
    const tg = getTgWebApp();
    if (!tg || !tg.HapticFeedback) return;
    try {
      const hf = tg.HapticFeedback;
      if (type === "selection" && typeof hf.selectionChanged === "function") {
        hf.selectionChanged();
      } else if (
        (type === "success" || type === "warning" || type === "error") &&
        typeof hf.notificationOccurred === "function"
      ) {
        hf.notificationOccurred(type);
      } else if (typeof hf.impactOccurred === "function") {
        hf.impactOccurred(type || "light");
      }
    } catch (_) {}
  }

  function sanitizeExternalUrl(rawUrl) {
    if (typeof rawUrl !== "string" || !rawUrl.trim()) return null;
    try {
      const parsed = new URL(rawUrl.trim(), window.location.origin);
      if (parsed.protocol === "https:") return parsed.href;
      const isLocal =
        parsed.hostname === "127.0.0.1" || parsed.hostname === "localhost";
      if (isLocal && parsed.protocol === "http:") return parsed.href;
      return null;
    } catch (_) {
      return null;
    }
  }

  function openExternalDepositLink(url) {
    const safeHref =
      sanitizeExternalUrl(url) ||
      "https://binmaxbroker.com/deposito?utm_source=tg_autotrader&utm_medium=miniapp&amount=25";
    triggerHaptic("medium");
    try {
      const tg = getTgWebApp();
      if (tg && tg.initData && typeof tg.openLink === "function") {
        tg.openLink(safeHref);
        return;
      }
    } catch (_) {}
    window.open(safeHref, "_blank", "noopener,noreferrer");
  }

  // ============================================================================
  // DETECÇÃO AUTOMÁTICA DE IDIOMA (TELEGRAM USER -> QUERY -> NAVIGATOR -> ES)
  // ============================================================================
  function normalizeLangCode(raw) {
    if (!raw || typeof raw !== "string") return null;
    const low = raw.trim().toLowerCase();
    if (low.startsWith("pt")) return "pt";
    if (low.startsWith("en")) return "en";
    if (low.startsWith("es")) return "es";
    return null;
  }

  function extractTgWebAppDataFromUrl() {
    try {
      const rawHash = String(window.location.hash || "").replace(/^#/, "");
      if (rawHash) {
        const hp = new URLSearchParams(rawHash);
        const hVal = hp.get("tgWebAppData");
        if (hVal && hVal.trim()) return hVal.trim();
      }
    } catch (_) {}
    try {
      const sp = new URLSearchParams(window.location.search || "");
      const sVal = sp.get("tgWebAppData");
      if (sVal && sVal.trim()) return sVal.trim();
    } catch (_) {}
    return "";
  }

  function detectInitialLanguage() {
    try {
      const qLang = normalizeLangCode(new URLSearchParams(window.location.search).get("lang"));
      if (qLang) return qLang;
    } catch (_) {}

    try {
      const saved = normalizeLangCode(window.localStorage && window.localStorage.getItem(LANG_PREF_STORAGE_KEY));
      if (saved) return saved;
    } catch (_) {}

    // Padrão global estrito em Espanhol (es) — o usuário pode alternar manualmente nos botões ES | PT | EN
    return "es";
  }

  let activeLang = detectInitialLanguage();
  window.__BMX_ACTIVE_LANG__ = activeLang;
  window.TerminalI18n = { getLanguage: () => activeLang };

  function t(key, vars) {
    const dict = I18N[activeLang] || I18N.es;
    let str = dict[key] !== undefined ? dict[key] : (I18N.es[key] || key);
    if (vars && typeof vars === "object") {
      for (const [k, v] of Object.entries(vars)) {
        str = str.split(`{${k}}`).join(String(v));
      }
    }
    return str;
  }

  // ============================================================================
  // MOTOR DE ÁUDIO SINTETIZADO WEB AUDIO API (IDÊNTICO À EXTENSÃO)
  // ============================================================================
  class MiniAppSoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.seenLocks = new Set();
      this.seenSettlements = new Set();
    }

    ensureContext() {
      if (this.muted) return null;
      try {
        if (!this.ctx) {
          const AudioCtx = window.AudioContext || window.webkitAudioContext;
          if (typeof AudioCtx !== "function") return null;
          this.ctx = new AudioCtx();
        }
        if (this.ctx.state === "suspended" && typeof this.ctx.resume === "function") {
          Promise.resolve(this.ctx.resume()).catch(() => {});
        }
        return this.ctx;
      } catch (_) {
        return null;
      }
    }

    toggleMute() {
      this.muted = !this.muted;
      return this.muted;
    }

    playTone(freqHz, durationSec, type = "sine", delaySec = 0, peakGain = 0.13) {
      if (this.muted) return;
      const ctx = this.ensureContext();
      if (!ctx) return;
      try {
        const now = Number(ctx.currentTime) || 0;
        const startAt = now + Math.max(0, delaySec);
        const stopAt = startAt + durationSec;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freqHz, startAt);
        gain.gain.setValueAtTime(0.0001, startAt);
        gain.gain.linearRampToValueAtTime(peakGain, startAt + Math.min(0.018, durationSec * 0.25));
        gain.gain.exponentialRampToValueAtTime(0.0001, stopAt);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(startAt);
        osc.stop(stopAt + 0.005);
      } catch (_) {}
    }

    playLock00(isPut, execKey) {
      if (execKey && this.seenLocks.has(execKey)) return;
      if (execKey) this.seenLocks.add(execKey);
      if (isPut) {
        this.playTone(659.25, 0.08, "triangle", 0.0, 0.16);
        this.playTone(523.25, 0.08, "triangle", 0.08, 0.16);
        this.playTone(349.23, 0.20, "triangle", 0.17, 0.18);
      } else {
        this.playTone(523.25, 0.08, "triangle", 0.0, 0.16);
        this.playTone(659.25, 0.08, "triangle", 0.08, 0.16);
        this.playTone(1046.5, 0.20, "triangle", 0.17, 0.18);
      }
    }

    playSettlement(isWin, execKey) {
      if (execKey && this.seenSettlements.has(execKey)) return;
      if (execKey) this.seenSettlements.add(execKey);
      if (isWin) {
        this.playTone(587.33, 0.09, "sine", 0.0, 0.15);
        this.playTone(880.0, 0.11, "sine", 0.09, 0.16);
        this.playTone(1174.66, 0.24, "triangle", 0.20, 0.18);
      } else {
        this.playTone(329.63, 0.12, "sine", 0.0, 0.11);
        this.playTone(261.63, 0.20, "sine", 0.13, 0.11);
      }
    }
  }

  const soundEngine = new MiniAppSoundEngine();

  // ============================================================================
  // ESTADO EM MEMÓRIA (ZERO SEGREDOS EM STORAGE [RT-03])
  // ============================================================================
  let memorySessionToken = ""; // JWT em memória RAM — JAMAIS gravado em localStorage
  let sessionExpiresAtMs = 0;
  let sessionRefreshInFlight = false;
  let activeInitData = "";
  let serverClockOffsetMs = 0;
  let sseInstance = null;
  let sseReconnectTimer = null;
  let sseReconnectAttempts = 0;
  let rafId = 0;
  let configDirtyByUser = false;
  let autoSaveTimer = null;
  let paywallDismissedTemporary = false;
  let manualPaywallOpen = false;
  let vipHubManualOpen = false;
  let paywallReasonMode = ""; // "" | "REAL_GATE" | "DAILY_QUOTA"
  let selectedDepositTierUsd = 25;
  let lastWinWhisperUntilMs = 0;
  let lastWinWhisperText = "";
  let floatingWinTimer = null;

  const SETUP_CONFIRMED_KEY = "bmx_cfg_ready";
  let setupConfirmed = false;
  try {
    setupConfirmed = Boolean(window.sessionStorage && window.sessionStorage.getItem(SETUP_CONFIRMED_KEY) === "1");
  } catch (_) {}

  function markSetupConfirmed() {
    setupConfirmed = true;
    try {
      if (window.sessionStorage) window.sessionStorage.setItem(SETUP_CONFIRMED_KEY, "1");
    } catch (_) {}
  }

  function openMandatorySetupSheet(isForcedGate = false) {
    triggerHaptic(isForcedGate ? "warning" : "selection");
    syncConfigInputsFromState();
    const badge = getEl("nd-setup-step-badge");
    if (badge) {
      badge.className = `nd-setup-badge${setupConfirmed && !isForcedGate ? " is-confirmed" : ""}`;
      badge.textContent = setupConfirmed && !isForcedGate ? t("setupStepOk") : t("setupStepReq");
    }
    setTxt("nd-setup-notice", t("setupNoticeReq"));
    getEl("v2-settings-sheet")?.classList.add("is-open");
  }

  const appState = {
    authenticated: false,
    globalKillSwitch: false,
    brokerConnected: false,
    brokerEmailMasked: "",
    brokerUserId: "",
    accountCurrency: "USD",
    accountMode: "DEMO",
    explicitRealConsent: false,
    botState: "DISARMED", // DISARMED | ARMED | PAUSED_RISK | EXPIRED_TRIAL | REAUTH_REQUIRED
    statusReason: "",
    armed: false,
    tier: "TRIAL", // TRIAL | LIFETIME
    accessLevel: "FREE", // FREE | VIP
    lifetimeUnlocked: false,
    vipUnlocked: false,
    ftdConfirmed: false,
    abVariant: "A_48H", // A_48H | B_12_DAILY
    freeDailyQuota: 12,
    freeDailyUsed: 0,
    freeDailyRemaining: 12,
    dailyQuotaReached: false,
    vipMinDepositUsd: 10,
    vipGroupUrl: "",
    vipLeverageUrl: "",
    freeTrialHours: 48,
    trialStartedAtMs: Date.now(),
    trialExpiresAtMs: Date.now() + 48 * 3600 * 1000,
    trialRemainingMs: 48 * 3600 * 1000,
    trialExpired: false,
    depositUrl: "https://binmaxbroker.com/deposito?utm_source=tg_autotrader&utm_medium=miniapp&amount=25",
    demoBalanceUsd: 10000.0,
    realBalanceUsd: 0.0,
    sessionPnlUsd: 0.0,
    inFlightExposureUsd: 0.0,
    stakeUsd: 2.5,
    martingaleSteps: 0,
    martingaleFactor: 2.2,
    currentGaleStep: 0,
    nextStakeUsd: 2.5,
    stopWinUsd: 25.0,
    stopLossUsd: 15.0,
    minConfidence: 85,
    selectedSymbol: "AUTO",
    selectedStrategy: "AUTO",
    strategyLeaderboard: null,
    timeframe: "1m",
    payoutPct: 85,
    winsCount: 0,
    lossesCount: 0,
    drawsCount: 0,
    focusSymbol: "EURUSD_OTC",
    assetsMap: {
      EURUSD_OTC: {
        symbol: "EURUSD_OTC",
        displaySymbol: "EUR/USD OTC",
        lastPrice: 1.08542,
        payoutPct: 85,
        evaluation: {
          direction: "CALL",
          score: 90,
          confidence: 91,
          callScore: 76,
          putScore: 24,
          leadAgent: "SNIPER",
          consensus: "3/3",
          indicators: {
            rsi7: 22.4,
            bbZ: -2.14,
            tickVel: 1.74,
            pWin: 0.914
          }
        },
        recentCandles: [],
        currentCandle: null,
        activeSignal: null
      }
    },
    basketSymbols: ["EURUSD_OTC", "GBPUSD_OTC", "USDJPY_OTC", "AUDCAD_OTC", "VOL_50", "VOL_100"],
    executions: []
  };

  const notifiedExecutionKeys = new Set();
  const notifiedSettledKeys = new Set();

  // ============================================================================
  // DOM CACHE & HELPERS ZERO-XSS ([RT-08] 100% textContent / createElement)
  // ============================================================================
  const elCache = new Map();
  function getEl(id) {
    let el = elCache.get(id);
    if (!el) {
      el = document.getElementById(id);
      if (el) elCache.set(id, el);
    }
    return el;
  }

  function setTxt(id, value) {
    const el = getEl(id);
    if (!el) return;
    const str = String(value ?? "");
    if (el._lastTxt !== str) {
      el._lastTxt = str;
      el.textContent = str;
    }
  }

  function formatUsd(val, withSign = false) {
    const num = Number.isFinite(Number(val)) ? Number(val) : 0;
    const absStr = Math.abs(num).toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
    if (!withSign) return `$${absStr}`;
    if (num > 0.0001) return `+$${absStr}`;
    if (num < -0.0001) return `-$${absStr}`;
    return `$${absStr}`;
  }

  function formatPrice(p) {
    const num = Number(p);
    if (!Number.isFinite(num) || num <= 0) return "--";
    if (num >= 500) return num.toFixed(2);
    if (num >= 10) return num.toFixed(3);
    return num.toFixed(5);
  }

  function formatDurationClock(ms) {
    const totalSec = Math.max(0, Math.floor(Number(ms || 0) / 1000));
    const hh = String(Math.floor(totalSec / 3600)).padStart(2, "0");
    const mm = String(Math.floor((totalSec % 3600) / 60)).padStart(2, "0");
    const ss = String(totalSec % 60).padStart(2, "0");
    return `${hh}:${mm}:${ss}`;
  }

  function formatSymbolDisplay(sym) {
    const s = String(sym || "EURUSD_OTC").toUpperCase();
    if (s === "AUTO") return t("autoRadarOpt");
    if (s.startsWith("VOL_")) return s.replace("VOL_", "VOLATILITY ");
    const isOtc = s.endsWith("_OTC");
    const core = isOtc ? s.slice(0, -4) : s;
    if (core.length === 6) {
      return `${core.slice(0, 3)}/${core.slice(3)}${isOtc ? " OTC" : ""}`;
    }
    return isOtc ? `${core} OTC` : core;
  }

  function getSyncedNowMs() {
    return Date.now() + serverClockOffsetMs;
  }

  // ============================================================================
  // ODÔMETRO MECÂNICO 420ms (#hero-odometer — 1:1 COM A EXTENSÃO)
  // ============================================================================
  function renderOdometer(usdValue) {
    const container = getEl("hero-odometer");
    if (!container) return;
    const formatted = formatUsd(Math.max(0, Number(usdValue) || 0), false);
    container.setAttribute("aria-label", formatted);
    if (container._lastTxt !== formatted) {
      container._lastTxt = formatted;
      container.textContent = formatted;
    }
  }

  function buildTierDepositUrl(baseUrl, tierUsd) {
    const fallback = `https://binmaxbroker.com/deposito?utm_source=tg_autotrader&utm_medium=miniapp&amount=${tierUsd}`;
    const safe = sanitizeExternalUrl(baseUrl);
    if (!safe) return fallback;
    try {
      const u = new URL(safe);
      u.searchParams.set("amount", String(tierUsd));
      return u.href;
    } catch (_) {
      return safe;
    }
  }

  function triggerFloatingWinPop(netPnlUsd) {
    const amtStr = Math.max(0.01, Math.abs(Number(netPnlUsd) || 0)).toFixed(2);
    const msg = t("whisperWin", { amt: `$${amtStr}` });
    lastWinWhisperText = msg;
    lastWinWhisperUntilMs = Date.now() + 4200;

    const pop = getEl("v2-floating-win-pop");
    if (!pop) return;
    pop.textContent = msg;
    pop.classList.remove("is-hidden");
    if (floatingWinTimer) clearTimeout(floatingWinTimer);
    floatingWinTimer = setTimeout(() => {
      pop.classList.add("is-hidden");
    }, 1850);
  }

  // ============================================================================
  // INSTÂNCIAS DOS MOTORES DE CANVAS 60FPS (CLONE 1:1 DA EXTENSÃO)
  // ============================================================================
  const neuralEngine = window.NeuralShellEngine ? new window.NeuralShellEngine("canvas-neural") : null;
  const chartsEngine = window.TerminalChartsEngine ? new window.TerminalChartsEngine() : null;

  function renderOrderbookBars(price, callRatio) {
    const obEl = getEl("b3-orderbook");
    if (obEl) {
      if (!obEl._rowsBuilt) {
        while (obEl.firstChild) obEl.removeChild(obEl.firstChild);
        obEl._rows = [];
        for (let i = 0; i < 4; i++) {
          const isAsk = i < 2;
          const row = document.createElement("div");
          row.className = `ob-row ${isAsk ? "ob-ask" : "ob-bid"}`;
          const bar = document.createElement("div");
          bar.className = "ob-bar";
          const pSpan = document.createElement("span");
          pSpan.className = "ob-price";
          const sSpan = document.createElement("span");
          sSpan.className = "ob-size";
          row.appendChild(bar);
          row.appendChild(pSpan);
          row.appendChild(sSpan);
          obEl.appendChild(row);
          obEl._rows.push({ isAsk, bar, pSpan, sSpan });
        }
        obEl._rowsBuilt = true;
      }
      const step = price >= 100 ? 0.05 : price >= 10 ? 0.002 : 0.00004;
      for (let i = 0; i < obEl._rows.length; i++) {
        const r = obEl._rows[i];
        const offset = r.isAsk ? (2 - i) * step : -(i - 1) * step;
        const rowPrice = price + offset;
        const pct = r.isAsk
          ? Math.round(Math.max(16, Math.min(92, (1 - callRatio) * 100 + (i === 0 ? 8 : -5))))
          : Math.round(Math.max(16, Math.min(92, callRatio * 100 + (i === 2 ? 9 : -4))));
        r.bar.style.width = `${pct}%`;
        r.pSpan.textContent = formatPrice(rowPrice);
        r.sSpan.textContent = `${pct}%`;
      }
    }

    const depthEl = getEl("d2-depth-bars");
    if (depthEl && !depthEl._built) {
      while (depthEl.firstChild) depthEl.removeChild(depthEl.firstChild);
      depthEl._bars = [];
      for (let i = 0; i < 10; i++) {
        const row = document.createElement("div");
        row.className = "depth-mini-row";
        const bar = document.createElement("div");
        bar.className = "depth-mini-bar";
        bar.style.background = i < 5 ? "rgba(255, 59, 92, 0.55)" : "rgba(0, 255, 136, 0.55)";
        bar.style.width = `${30 + ((i * 17) % 60)}%`;
        row.appendChild(bar);
        depthEl.appendChild(row);
        depthEl._bars.push(bar);
      }
      depthEl._built = true;
    }
  }

  // ============================================================================
  // MARQUEES GPU LINEAR (100% textContent / createElement)
  // ============================================================================
  let topMarqueeSlots = null;
  let botMarqueeSlots = null;

  function buildMarqueeSlots(trackEl, itemCount) {
    if (!trackEl) return null;
    while (trackEl.firstChild) trackEl.removeChild(trackEl.firstChild);
    const list = [];
    for (let copy = 0; copy < 2; copy++) {
      for (let i = 0; i < itemCount; i++) {
        const sp = document.createElement("span");
        sp.className = "marquee-item";
        const sep = document.createElement("span");
        sep.className = "marquee-sep";
        sep.textContent = "·";
        trackEl.appendChild(sp);
        trackEl.appendChild(sep);
        list.push({ idx: i, el: sp });
      }
    }
    return list;
  }

  function refreshMarquees() {
    const focusAsset = appState.assetsMap[appState.focusSymbol] || Object.values(appState.assetsMap)[0];
    if (!focusAsset) return;
    const ev = focusAsset.evaluation || {};
    const isPut = ev.direction === "PUT";
    const dirTxt = isPut ? t("dirDown") : t("dirUp");

    const topItems = [
      { text: `${focusAsset.displaySymbol}: ${formatPrice(focusAsset.lastPrice)}`, cls: "marquee-item" },
      { text: `${t("neuralSigPrefix", { dir: dirTxt })} (${Math.round(ev.confidence || 88)}%)`, cls: isPut ? "marquee-item mq-down" : "marquee-item mq-up" },
      { text: `PAYOUT: ${Math.round(appState.payoutPct || 85)}%`, cls: "marquee-item" },
      { text: `MODO: ${appState.accountMode} · STAKE ${formatUsd(appState.stakeUsd)}`, cls: "marquee-item mq-warn" },
      { text: `AUTO-TRADER :00: ${appState.armed ? "ARMED ⚡" : "STANDBY"}`, cls: appState.armed ? "marquee-item mq-up" : "marquee-item" }
    ];

    const topTrack = getEl("top-marquee-track");
    if (!topMarqueeSlots && topTrack) topMarqueeSlots = buildMarqueeSlots(topTrack, topItems.length);
    if (topMarqueeSlots) {
      for (const slot of topMarqueeSlots) {
        const item = topItems[slot.idx];
        if (item) {
          slot.el.className = item.cls;
          slot.el.textContent = item.text;
        }
      }
    }

    const totalTrades = appState.winsCount + appState.lossesCount + appState.drawsCount;
    const wr = totalTrades > 0 ? ((appState.winsCount / Math.max(1, appState.winsCount + appState.lossesCount)) * 100).toFixed(1) : "87.5";
    const botItems = [
      { text: `ZERO-TOUCH CLOUD :00 · AES-256-GCM VAULT ✓`, cls: "marquee-item mq-up" },
      { text: `WIN RATE: ${wr}% (${appState.winsCount}W / ${appState.lossesCount}L)`, cls: "marquee-item" },
      { text: `STOP WIN: ${formatUsd(appState.stopWinUsd, true)} · STOP LOSS: -${formatUsd(appState.stopLossUsd)}`, cls: "marquee-item mq-warn" },
      { text: `LOD PARTICLES: ${neuralEngine ? neuralEngine.totalParticleBudget : 720} · 60FPS`, cls: "marquee-item" }
    ];

    const botTrack = getEl("bottom-marquee-track");
    if (!botMarqueeSlots && botTrack) botMarqueeSlots = buildMarqueeSlots(botTrack, botItems.length);
    if (botMarqueeSlots) {
      for (const slot of botMarqueeSlots) {
        const item = botItems[slot.idx];
        if (item) {
          slot.el.className = item.cls;
          slot.el.textContent = item.text;
        }
      }
    }
  }

  // ============================================================================
  // NORMALIZAÇÃO DE ESTADO BACKEND -> UI
  // ============================================================================
  function minorOrMajorToUsd(minorVal, majorVal, fallbackUsd) {
    if (minorVal !== undefined && minorVal !== null && Number.isFinite(Number(minorVal))) {
      return Number(minorVal) / 100;
    }
    if (majorVal !== undefined && majorVal !== null && Number.isFinite(Number(majorVal))) {
      return Number(majorVal);
    }
    return fallbackUsd;
  }

  function computeClientGaleUsd(baseUsd, galeStep, factor) {
    const baseMinor = Math.max(100, Math.round((Number(baseUsd) || 2.5) * 100));
    const step = Math.max(0, Math.min(2, Math.trunc(Number(galeStep) || 0)));
    if (step <= 0) return baseMinor / 100;
    const f = Number.isFinite(Number(factor)) && Number(factor) >= 1.5 ? Number(factor) : 2.2;
    return Math.max(baseMinor, Math.round(baseMinor * Math.pow(f, step))) / 100;
  }

  function formatGalePreviewText(baseUsd, steps, factor) {
    const st = Math.max(0, Math.min(2, Math.trunc(Number(steps) || 0)));
    const s0 = formatUsd(baseUsd);
    if (st <= 0) return t("galePreviewOff", { s0 });
    const g1 = formatUsd(computeClientGaleUsd(baseUsd, 1, factor));
    if (st === 1) return `${s0} → G1 ${g1}`;
    const g2 = formatUsd(computeClientGaleUsd(baseUsd, 2, factor));
    return `${s0} → G1 ${g1} → G2 ${g2}`;
  }

  function formatHudGaleTag(steps, factor, curStep) {
    const st = Math.max(0, Math.min(2, Math.trunc(Number(steps) || 0)));
    const cur = Math.max(0, Math.min(st, Math.trunc(Number(curStep) || 0)));
    if (st <= 0) return t("galeTagOff");
    if (cur > 0) return `GALE ${cur}/${st}`;
    const fStr = (Number(factor) || 2.2).toFixed(1);
    return st === 1 ? `1 Gale (${fStr}x)` : `2 Gales (${fStr}x)`;
  }

  function normalizeExecutionRecord(raw) {
    if (!raw || typeof raw !== "object") return null;
    const id = String(raw.executionId || raw.execution_id || raw.id || "");
    const contractId = String(raw.brokerContractId || raw.broker_contract_id || raw.contractId || id.slice(0, 10) || "--");
    const sym = String(raw.symbol || raw.asset || "EURUSD_OTC").toUpperCase();
    const rawDir = String(raw.signalDirection || raw.signal_direction || raw.direction || "CALL").toUpperCase();
    const isPut = rawDir === "PUT" || rawDir === "DOWN" || rawDir === "LOWER";
    const status = String(raw.status || "OPEN").toUpperCase();
    const stakeUsd = minorOrMajorToUsd(raw.stakeMinor ?? raw.stake_minor, raw.stakeUsd ?? raw.stake, appState.stakeUsd);
    const netPnlUsd = minorOrMajorToUsd(raw.netPnlMinor ?? raw.net_pnl_minor, raw.netPnlUsd ?? raw.netPnl ?? raw.profit, 0);
    const tsMs = Number(raw.openedAtMs || raw.opened_at_ms || raw.dispatchedAtMs || raw.dispatched_at_ms || raw.createdAt || Date.now());
    const entryPrice = Number(raw.entryPrice ?? raw.entry_price ?? 0);
    const errorCode = raw.errorCode || raw.error_code || "";
    const accountMode = raw.accountMode || raw.account_mode || appState.accountMode;
    const galeStep = Math.max(0, Math.min(2, Math.trunc(Number(raw.galeStep ?? raw.gale_step ?? 0) || 0)));
    const rawStrat = String(raw.strategyId || raw.strategy_id || "").trim().toUpperCase();
    const strategyId = ["SNIPER", "FLUXO", "QUANT", "APEX", "TRAP", "AUTO"].includes(rawStrat) ? rawStrat : "";

    return {
      id: id || `${sym}_${tsMs}`,
      contractId,
      symbol: sym,
      displaySymbol: formatSymbolDisplay(sym),
      isPut,
      status,
      stakeUsd,
      netPnlUsd,
      tsMs,
      entryPrice,
      errorCode,
      accountMode,
      galeStep,
      strategyId
    };
  }

  function applyServerStatePayload(payload, eventType = "") {
    if (!payload || typeof payload !== "object") return;

    if (Number.isFinite(Number(payload.serverTimeMs || payload.serverNowMs || payload.nowMs))) {
      const srvMs = Number(payload.serverTimeMs || payload.serverNowMs || payload.nowMs);
      serverClockOffsetMs = srvMs - Date.now();
    }

    const u = payload.user || payload.userState || payload.profile || payload;
    const cfg = payload.config || u.config || u;
    const lic = payload.license || payload.trial || u.license || u;
    const brk = payload.broker || u.broker || u;
    const stats = payload.stats || payload.session || u.stats || u;

    if (typeof brk.brokerConnected === "boolean") {
      appState.brokerConnected = brk.brokerConnected;
    } else if (brk.broker_user_id !== undefined || brk.brokerUserId !== undefined || brk.connected !== undefined) {
      appState.brokerConnected = Boolean(brk.connected ?? (brk.brokerUserId || brk.broker_user_id));
    }

    if (brk.brokerEmailMasked || brk.broker_email_masked || brk.emailMasked) {
      appState.brokerEmailMasked = String(brk.brokerEmailMasked || brk.broker_email_masked || brk.emailMasked);
    }
    if (brk.brokerUserId || brk.broker_user_id) {
      appState.brokerUserId = String(brk.brokerUserId || brk.broker_user_id);
    }
    if (brk.accountCurrency || brk.account_currency) {
      appState.accountCurrency = String(brk.accountCurrency || brk.account_currency).toUpperCase();
    }

    appState.demoBalanceUsd = minorOrMajorToUsd(
      brk.demoBalanceMinor ?? brk.demo_balance_minor ?? u.demo_balance_minor,
      brk.demoBalanceUsd ?? brk.demoBalance ?? u.demoBalance,
      appState.demoBalanceUsd
    );
    appState.realBalanceUsd = minorOrMajorToUsd(
      brk.realBalanceMinor ?? brk.real_balance_minor ?? u.real_balance_minor,
      brk.realBalanceUsd ?? brk.realBalance ?? u.realBalance,
      appState.realBalanceUsd
    );

    const hasExplicitBotState = Boolean(u.botState || u.bot_state || payload.botState);
    if (hasExplicitBotState) {
      appState.botState = String(u.botState || u.bot_state || payload.botState).toUpperCase();
    }
    if (typeof u.armed === "boolean") {
      appState.armed = u.armed;
    } else if (hasExplicitBotState) {
      appState.armed = appState.botState === "ARMED";
    }
    if (u.statusReason !== undefined || u.status_reason !== undefined) {
      appState.statusReason = String(u.statusReason ?? u.status_reason ?? "");
    }

    // [VETO-04] Reação instantânea ao Kill-Switch global / disarmAll via SSE
    if (payload.globalKillSwitch === true || payload.disarmedAll === true) {
      appState.globalKillSwitch = Boolean(payload.globalKillSwitch);
      appState.armed = false;
      appState.botState = "DISARMED";
      if (eventType === "kill_switch") {
        triggerHaptic("warning");
      }
    } else if (typeof payload.globalKillSwitch === "boolean") {
      appState.globalKillSwitch = payload.globalKillSwitch;
    }

    if (cfg.accountMode || cfg.account_mode) {
      appState.accountMode = (cfg.accountMode || cfg.account_mode) === "REAL" ? "REAL" : "DEMO";
    }
    if (cfg.explicitRealConsent !== undefined || cfg.explicit_real_consent !== undefined) {
      appState.explicitRealConsent = Boolean(cfg.explicitRealConsent ?? cfg.explicit_real_consent);
    }

    if (!configDirtyByUser) {
      appState.stakeUsd = minorOrMajorToUsd(
        cfg.stakeMinor ?? cfg.stake_minor,
        cfg.stakeUsd ?? cfg.stake,
        appState.stakeUsd
      );
      appState.stopWinUsd = minorOrMajorToUsd(
        cfg.stopWinMinor ?? cfg.stop_win_minor,
        cfg.stopWinUsd ?? cfg.stopWin,
        appState.stopWinUsd
      );
      appState.stopLossUsd = minorOrMajorToUsd(
        cfg.stopLossMinor ?? cfg.stop_loss_minor,
        cfg.stopLossUsd ?? cfg.stopLoss,
        appState.stopLossUsd
      );
      // [VETO-01] Round-trip de minConfidence
      const rawMinConf =
        u.minConfidence ??
        u.min_confidence ??
        cfg.minConfidence ??
        cfg.min_confidence ??
        payload.minConfidence;
      if (Number.isFinite(Number(rawMinConf)) && Number(rawMinConf) > 0) {
        appState.minConfidence = Math.max(70, Math.min(99, Math.round(Number(rawMinConf))));
      }
      const rawGaleSteps =
        u.martingaleSteps ??
        u.martingale_steps ??
        cfg.martingaleSteps ??
        cfg.martingale_steps;
      if (rawGaleSteps !== undefined && rawGaleSteps !== null && Number.isFinite(Number(rawGaleSteps))) {
        appState.martingaleSteps = Math.max(0, Math.min(2, Math.trunc(Number(rawGaleSteps))));
      }
      const rawGaleFactor =
        u.martingaleFactor ??
        u.martingale_factor ??
        cfg.martingaleFactor ??
        cfg.martingale_factor;
      if (rawGaleFactor !== undefined && rawGaleFactor !== null && Number.isFinite(Number(rawGaleFactor))) {
        appState.martingaleFactor = Math.max(1.5, Math.min(3.0, Number(Number(rawGaleFactor).toFixed(2))));
      }
      if (cfg.selectedSymbol || cfg.selected_symbol || cfg.symbol) {
        appState.selectedSymbol = String(cfg.selectedSymbol || cfg.selected_symbol || cfg.symbol).toUpperCase();
      }
      const rawCfgStrat = cfg.selectedStrategy || cfg.selected_strategy || cfg.strategyId || u.selectedStrategy || u.selected_strategy;
      if (rawCfgStrat) {
        const upStrat = String(rawCfgStrat).trim().toUpperCase();
        if (["AUTO", "SNIPER", "FLUXO", "QUANT", "APEX", "TRAP"].includes(upStrat)) {
          appState.selectedStrategy = upStrat;
        }
      }
      // [VETO-02] Motor :00 opera estritamente em 1M_FIXED (1m · 60s)
      appState.timeframe = "1m";
      syncConfigInputsFromState();
    }

    const rawCurGale =
      u.currentGaleStep ??
      u.current_gale_step ??
      cfg.currentGaleStep ??
      cfg.current_gale_step;
    if (rawCurGale !== undefined && rawCurGale !== null && Number.isFinite(Number(rawCurGale))) {
      appState.currentGaleStep =
        appState.martingaleSteps > 0
          ? Math.max(0, Math.min(appState.martingaleSteps, Math.trunc(Number(rawCurGale))))
          : 0;
    } else if (!appState.armed) {
      appState.currentGaleStep = 0;
    }
    appState.nextStakeUsd = minorOrMajorToUsd(
      u.nextStakeMinor ?? u.next_stake_minor,
      u.nextStakeUsd,
      computeClientGaleUsd(appState.stakeUsd, appState.currentGaleStep, appState.martingaleFactor)
    );

    // Licença / FREE <-> VIP ($10+) + Teste A/B 50/50 (A_48H vs B_12_DAILY) ([VETO-04])
    if (lic.tier) appState.tier = String(lic.tier).toUpperCase();
    if (lic.accessLevel || u.accessLevel) {
      appState.accessLevel = String(lic.accessLevel || u.accessLevel).toUpperCase() === "VIP" ? "VIP" : "FREE";
    }
    if (
      lic.lifetimeUnlocked !== undefined ||
      lic.lifetime_unlocked !== undefined ||
      lic.vipUnlocked !== undefined ||
      u.vipUnlocked !== undefined
    ) {
      appState.lifetimeUnlocked = Boolean(
        lic.vipUnlocked ?? u.vipUnlocked ?? lic.lifetimeUnlocked ?? lic.lifetime_unlocked
      );
    }
    if (lic.ftdConfirmed !== undefined || lic.ftd_confirmed !== undefined) {
      appState.ftdConfirmed = Boolean(lic.ftdConfirmed ?? lic.ftd_confirmed);
    }
    if (appState.lifetimeUnlocked || appState.tier === "LIFETIME" || appState.accessLevel === "VIP") {
      appState.tier = "LIFETIME";
      appState.accessLevel = "VIP";
      appState.lifetimeUnlocked = true;
      appState.vipUnlocked = true;
      appState.trialExpired = false;
      appState.dailyQuotaReached = false;
    } else {
      appState.accessLevel = "FREE";
      appState.vipUnlocked = false;
    }

    const incomingAb = lic.abVariant ?? u.abVariant ?? u.ab_variant ?? payload.abVariant;
    if (incomingAb === "A_48H" || incomingAb === "B_12_DAILY") {
      appState.abVariant = incomingAb;
    }
    const rawQuota = Number(lic.freeDailyQuota ?? u.freeDailyQuota ?? payload.freeDailyQuota);
    if (Number.isFinite(rawQuota) && rawQuota >= 1) {
      appState.freeDailyQuota = Math.trunc(rawQuota);
    }
    const rawUsed = Number(lic.freeDailyUsed ?? u.freeDailyUsed);
    if (Number.isFinite(rawUsed) && rawUsed >= 0) {
      appState.freeDailyUsed = Math.trunc(rawUsed);
    }
    const rawRem = Number(lic.freeDailyRemaining ?? u.freeDailyRemaining);
    if (Number.isFinite(rawRem) && rawRem >= 0) {
      appState.freeDailyRemaining = Math.trunc(rawRem);
    } else {
      appState.freeDailyRemaining = Math.max(0, appState.freeDailyQuota - appState.freeDailyUsed);
    }

    if (typeof lic.dailyQuotaReached === "boolean") {
      appState.dailyQuotaReached = lic.dailyQuotaReached && !appState.lifetimeUnlocked;
    } else {
      appState.dailyQuotaReached =
        !appState.lifetimeUnlocked &&
        appState.abVariant === "B_12_DAILY" &&
        appState.freeDailyUsed >= appState.freeDailyQuota;
    }
    if (appState.dailyQuotaReached) {
      appState.armed = false;
      if (!paywallReasonMode) paywallReasonMode = "DAILY_QUOTA";
    }

    const incomingVipMin = Number(lic.vipMinDepositUsd ?? u.vipMinDepositUsd);
    if (Number.isFinite(incomingVipMin) && incomingVipMin >= 1) {
      appState.vipMinDepositUsd = incomingVipMin;
    }
    if (payload.vipGroupUrl !== undefined || lic.vipGroupUrl !== undefined || u.vipGroupUrl !== undefined) {
      const rawGroup = payload.vipGroupUrl ?? lic.vipGroupUrl ?? u.vipGroupUrl;
      appState.vipGroupUrl = rawGroup ? sanitizeExternalUrl(rawGroup) || "" : "";
    }
    if (payload.vipLeverageUrl !== undefined || lic.vipLeverageUrl !== undefined || u.vipLeverageUrl !== undefined) {
      const rawLev = payload.vipLeverageUrl ?? lic.vipLeverageUrl ?? u.vipLeverageUrl;
      appState.vipLeverageUrl = rawLev ? sanitizeExternalUrl(rawLev) || "" : "";
    }

    const rawTrialStarted =
      lic.trialStartedAtMs ??
      lic.trial_started_at_ms ??
      u.trialStartedAtMs ??
      u.trial_started_at_ms ??
      payload.trialStartedAtMs;
    if (Number.isFinite(Number(rawTrialStarted)) && Number(rawTrialStarted) > 0) {
      appState.trialStartedAtMs = Number(rawTrialStarted);
    }

    const incomingFreeHours = Number(lic.freeTrialHours ?? payload.freeTrialHours);
    const hasExplicitExpires =
      lic.trialExpiresAtMs !== undefined || lic.trial_expires_at_ms !== undefined;
    const hasExplicitRemaining =
      (lic.trialRemainingMs !== undefined && lic.trialRemainingMs !== null) ||
      (payload.trialRemainingMs !== undefined && payload.trialRemainingMs !== null);

    if (Number.isFinite(incomingFreeHours) && incomingFreeHours > 0) {
      appState.freeTrialHours = incomingFreeHours;
    }

    if (hasExplicitExpires && Number.isFinite(Number(lic.trialExpiresAtMs ?? lic.trial_expires_at_ms))) {
      appState.trialExpiresAtMs = Number(lic.trialExpiresAtMs ?? lic.trial_expires_at_ms);
      appState.trialRemainingMs = Math.max(0, appState.trialExpiresAtMs - getSyncedNowMs());
    } else if (hasExplicitRemaining && Number.isFinite(Number(lic.trialRemainingMs ?? payload.trialRemainingMs))) {
      appState.trialRemainingMs = Math.max(0, Number(lic.trialRemainingMs ?? payload.trialRemainingMs));
      appState.trialExpiresAtMs = getSyncedNowMs() + appState.trialRemainingMs;
    } else if (
      !appState.lifetimeUnlocked &&
      Number.isFinite(incomingFreeHours) &&
      incomingFreeHours > 0 &&
      Number.isFinite(appState.trialStartedAtMs) &&
      appState.trialStartedAtMs > 0
    ) {
      // [VETO-04] Hot-update SSE trial (ex: 48h -> 24h) sem trialExpiresAtMs explícito
      appState.trialExpiresAtMs =
        appState.trialStartedAtMs + Math.round(incomingFreeHours * 3600 * 1000);
      appState.trialRemainingMs = Math.max(0, appState.trialExpiresAtMs - getSyncedNowMs());
    }

    if (appState.abVariant === "B_12_DAILY" && !appState.lifetimeUnlocked) {
      appState.trialExpired = false;
    } else if (typeof lic.trialExpired === "boolean") {
      appState.trialExpired = lic.trialExpired && !appState.lifetimeUnlocked;
    } else if (!appState.lifetimeUnlocked) {
      appState.trialExpired = appState.trialRemainingMs <= 0 || appState.botState === "EXPIRED_TRIAL";
      if (appState.trialExpired) {
        appState.armed = false;
        paywallDismissedTemporary = false;
      }
    }
    if (payload.depositUrl || lic.depositUrl || u.depositUrl) {
      const candidateUrl = sanitizeExternalUrl(payload.depositUrl || lic.depositUrl || u.depositUrl);
      if (candidateUrl) appState.depositUrl = candidateUrl;
    }

    // Estatísticas da Sessão & Exposição Pessimista Em Voo
    appState.sessionPnlUsd = minorOrMajorToUsd(
      stats.sessionPnlMinor ?? stats.session_pnl_minor ?? u.session_pnl_minor,
      stats.sessionPnlUsd ?? stats.sessionPnl,
      appState.sessionPnlUsd
    );
    appState.inFlightExposureUsd = minorOrMajorToUsd(
      stats.inFlightExposureMinor ?? stats.in_flight_exposure_minor ?? u.in_flight_exposure_minor,
      stats.inFlightExposureUsd ?? stats.inFlightExposure,
      appState.inFlightExposureUsd
    );
    if (Number.isFinite(Number(stats.winsCount ?? stats.wins_count ?? u.wins_count))) {
      appState.winsCount = Number(stats.winsCount ?? stats.wins_count ?? u.wins_count);
    }
    if (Number.isFinite(Number(stats.lossesCount ?? stats.losses_count ?? u.losses_count))) {
      appState.lossesCount = Number(stats.lossesCount ?? stats.losses_count ?? u.losses_count);
    }
    if (Number.isFinite(Number(stats.drawsCount ?? stats.draws_count ?? u.draws_count))) {
      appState.drawsCount = Number(stats.drawsCount ?? stats.draws_count ?? u.draws_count);
    }
    const incomingResetMs = Number(
      stats.sessionResetAtMs ??
        stats.session_reset_at_ms ??
        u.sessionResetAtMs ??
        u.session_reset_at_ms
    );
    if (Number.isFinite(incomingResetMs) && incomingResetMs > 0) {
      const prevResetMs = Number(appState.sessionResetAtMs) || 0;
      appState.sessionResetAtMs = incomingResetMs;
      if (incomingResetMs > prevResetMs && Array.isArray(appState.executions)) {
        appState.executions = appState.executions.filter((e) => Number(e.tsMs || 0) >= incomingResetMs);
        getEl("ftd-winstreak-toast")?.classList.remove("is-visible");
      }
    }

    // Mercado / Ativos no Radar (suporta tanto mapa direto quanto buildTerminalCompatibleSnapshot.assets)
    const openTabsArr =
      (Array.isArray(payload.basketSymbols) && payload.basketSymbols) ||
      (payload.market && Array.isArray(payload.market.openTabs) && payload.market.openTabs) ||
      (Array.isArray(payload.openTabs) && payload.openTabs);
    if (openTabsArr && openTabsArr.length > 0) {
      appState.basketSymbols = openTabsArr.map((s) => String(s).toUpperCase());
      ensureAssetSelectOptions();
    }
    const rawMarket =
      payload.market && payload.market.assets && typeof payload.market.assets === "object"
        ? payload.market.assets
        : payload.assets && typeof payload.assets === "object"
        ? payload.assets
        : payload.market || payload.radar;
    if (rawMarket && typeof rawMarket === "object") {
      const entries = Array.isArray(rawMarket)
        ? rawMarket.map((a) => [a && a.symbol, a])
        : Object.entries(rawMarket);
      for (const [k, rawAsset] of entries) {
        if (!rawAsset || typeof rawAsset !== "object") continue;
        const sym = String(rawAsset.symbol || k || "").toUpperCase();
        if (!sym || sym === "DATA" || sym === "SOURCE") continue;
        ingestMarketAsset(sym, rawAsset);
      }
    }
    const prioSym =
      (payload.market && payload.market.prioritySignalSymbol) || payload.prioritySignalSymbol;
    if (appState.selectedSymbol === "AUTO" && prioSym && appState.assetsMap[String(prioSym).toUpperCase()]) {
      appState.focusSymbol = String(prioSym).toUpperCase();
    }

    // Fita de Execuções Reais (Execution Tape)
    const rawExecs = payload.executions || payload.trades || payload.recentExecutions;
    if (Array.isArray(rawExecs)) {
      const normalized = [];
      for (const item of rawExecs) {
        const clean = normalizeExecutionRecord(item);
        if (clean) normalized.push(clean);
      }
      normalized.sort((a, b) => b.tsMs - a.tsMs);
      appState.executions = normalized.slice(0, 40);
      processExecutionSideEffects(appState.executions);
    }

    if (payload.strategyLeaderboard && typeof payload.strategyLeaderboard === "object") {
      appState.strategyLeaderboard = payload.strategyLeaderboard;
    }

    if (payload.execution || payload.trade) {
      upsertSingleExecution(payload.execution || payload.trade);
    } else if (
      (payload.executionId || payload.execution_id) &&
      (payload.symbol || payload.status || payload.contractId || payload.broker_contract_id)
    ) {
      upsertSingleExecution(payload);
    }

    renderFullHud();
  }

  function ingestMarketAsset(sym, rawAsset) {
    const prev = appState.assetsMap[sym] || {
      symbol: sym,
      displaySymbol: formatSymbolDisplay(sym),
      lastPrice: 1.08542,
      payoutPct: 85,
      evaluation: {
        direction: "CALL",
        score: 86,
        confidence: 88,
        callScore: 70,
        putScore: 30,
        leadAgent: "SNIPER",
        consensus: "3/3",
        indicators: {}
      },
      recentCandles: [],
      currentCandle: null,
      activeSignal: null
    };

    const price = Number(rawAsset.lastPrice ?? rawAsset.price ?? rawAsset.spot ?? rawAsset.close ?? prev.lastPrice);
    if (Number.isFinite(price) && price > 0) {
      const isUp = price >= prev.lastPrice;
      prev.lastPrice = price;
      if (sym === appState.focusSymbol && neuralEngine) {
        neuralEngine.notifyTick(isUp);
      }
    }
    if (Number.isFinite(Number(rawAsset.payoutPct ?? rawAsset.payout))) {
      prev.payoutPct = Number(rawAsset.payoutPct ?? rawAsset.payout);
    }
    if (rawAsset.evaluation && typeof rawAsset.evaluation === "object") {
      prev.evaluation = {
        ...prev.evaluation,
        ...rawAsset.evaluation,
        indicators: {
          ...(prev.evaluation.indicators || {}),
          ...(rawAsset.evaluation.indicators || {})
        }
      };
    } else if (rawAsset.signal || rawAsset.direction) {
      const d = String(rawAsset.direction || rawAsset.signal?.direction || "CALL").toUpperCase();
      const isPut = d === "PUT" || d === "DOWN";
      const conf = Number(rawAsset.confidence ?? rawAsset.signal?.confidence ?? prev.evaluation.confidence ?? 88);
      prev.evaluation.direction = isPut ? "PUT" : "CALL";
      prev.evaluation.confidence = conf;
      prev.evaluation.score = Number(rawAsset.score ?? conf);
      prev.evaluation.callScore = isPut ? 100 - conf : conf;
      prev.evaluation.putScore = isPut ? conf : 100 - conf;
    }

    if (Array.isArray(rawAsset.recentCandles || rawAsset.candles)) {
      prev.recentCandles = rawAsset.recentCandles || rawAsset.candles;
    }
    if (rawAsset.currentCandle) {
      prev.currentCandle = rawAsset.currentCandle;
    } else if (Number.isFinite(prev.lastPrice)) {
      const bucket = Math.floor(getSyncedNowMs() / 60000) * 60000;
      if (!prev.currentCandle || prev.currentCandle.time !== bucket) {
        if (prev.currentCandle) {
          prev.recentCandles = [...(prev.recentCandles || []).slice(-23), prev.currentCandle];
        }
        prev.currentCandle = {
          time: bucket,
          open: prev.lastPrice,
          high: prev.lastPrice,
          low: prev.lastPrice,
          close: prev.lastPrice,
          volume: 14
        };
      } else {
        prev.currentCandle.close = prev.lastPrice;
        prev.currentCandle.high = Math.max(prev.currentCandle.high, prev.lastPrice);
        prev.currentCandle.low = Math.min(prev.currentCandle.low, prev.lastPrice);
        prev.currentCandle.volume = (prev.currentCandle.volume || 12) + 1;
      }
    }

    if (rawAsset.activeSignal !== undefined) {
      prev.activeSignal = rawAsset.activeSignal;
    }
    if (rawAsset.preSignal !== undefined) {
      prev.preSignal = rawAsset.preSignal;
    }
    if (rawAsset.phase) {
      prev.phase = String(rawAsset.phase).toUpperCase();
    }
    if (Number.isFinite(Number(rawAsset.phaseProgress))) {
      prev.phaseProgress = Number(rawAsset.phaseProgress);
    }
    appState.assetsMap[sym] = prev;

    if (appState.selectedSymbol !== "AUTO" && appState.assetsMap[appState.selectedSymbol]) {
      appState.focusSymbol = appState.selectedSymbol;
    } else if (!appState.assetsMap[appState.focusSymbol]) {
      appState.focusSymbol = sym;
    }
  }

  function upsertSingleExecution(rawExec) {
    const clean = normalizeExecutionRecord(rawExec);
    if (!clean) return;
    const rawDispMs = Number(
      (rawExec && (rawExec.dispatchedAtMs || rawExec.dispatched_at_ms)) || clean.tsMs || 0
    );
    if (
      Number(appState.sessionResetAtMs) > 0 &&
      rawDispMs > 0 &&
      rawDispMs < Number(appState.sessionResetAtMs)
    ) {
      return;
    }
    const idx = appState.executions.findIndex((e) => e.id === clean.id);
    if (idx >= 0) {
      const prev = appState.executions[idx];
      appState.executions[idx] = {
        ...prev,
        ...clean,
        entryPrice: clean.entryPrice > 0 ? clean.entryPrice : prev.entryPrice,
        contractId:
          clean.contractId && clean.contractId !== "--" ? clean.contractId : prev.contractId,
        tsMs: prev.tsMs || clean.tsMs
      };
    } else {
      appState.executions.unshift(clean);
      if (appState.executions.length > 40) appState.executions.pop();
    }
    processExecutionSideEffects([appState.executions[idx >= 0 ? idx : 0]]);
  }

  function processExecutionSideEffects(execList) {
    for (const ex of execList) {
      if ((ex.status === "DISPATCHING" || ex.status === "OPEN") && !notifiedExecutionKeys.has(ex.id)) {
        notifiedExecutionKeys.add(ex.id);
        if (Date.now() - ex.tsMs < 15000) {
          triggerHaptic("heavy");
          soundEngine.playLock00(ex.isPut, ex.id);
        }
      } else if ((ex.status === "WON" || ex.status === "LOST") && !notifiedSettledKeys.has(ex.id)) {
        notifiedSettledKeys.add(ex.id);
        if (Date.now() - ex.tsMs < 95000) {
          const isWin = ex.status === "WON";
          triggerHaptic(isWin ? "success" : "warning");
          soundEngine.playSettlement(isWin, ex.id);
          if (chartsEngine) {
            chartsEngine.pushB1SparkPoint(isWin ? 0.85 : 0.35);
          }
          if (isWin) {
            triggerFloatingWinPop(ex.netPnlUsd);
            if (neuralEngine) {
              neuralEngine.triggerPulseRing(0, 0, "#E8EEF2", 90);
            }
          }
          if (isWin && ex.accountMode === "DEMO" && !appState.lifetimeUnlocked) {
            showWinStreakToast(ex);
          }
        }
      }
    }
  }

  function showWinStreakToast(winExec) {
    const toast = getEl("ftd-winstreak-toast");
    if (!toast) return;
    const wins = Math.max(1, appState.winsCount || 1);
    const estProfit = (Math.max(2.5, winExec.stakeUsd || appState.stakeUsd) * ((appState.payoutPct || 85) / 100)).toFixed(2);
    setTxt("ftd-toast-title", t("toastWinTitle", { wins }));
    setTxt("ftd-toast-body", t("toastWinBody", { profit: estProfit }));
    setTxt("ftd-toast-cta", t("toastWinCta"));
    toast.classList.add("is-visible");
  }

  // ============================================================================
  // RENDERIZAÇÃO COMPLETA DO HUD (100% DOM-SAFE / createElement + textContent)
  // ============================================================================
  function syncConfigInputsFromState() {
    const stakeInp = getEl("cfg-stake");
    if (stakeInp && document.activeElement !== stakeInp) {
      stakeInp.value = Number(appState.stakeUsd || 2.5).toFixed(2);
    }
    const swInp = getEl("cfg-stop-win");
    if (swInp && document.activeElement !== swInp) {
      swInp.value = String(Math.round(appState.stopWinUsd || 25));
    }
    const slInp = getEl("cfg-stop-loss");
    if (slInp && document.activeElement !== slInp) {
      slInp.value = String(Math.round(appState.stopLossUsd || 15));
    }
    const confSel = getEl("cfg-min-conf") || getEl("cfg-confidence");
    if (confSel && document.activeElement !== confSel) {
      const targetVal = String(Math.round(Number(appState.minConfidence) || 85));
      if (![...confSel.options].some((o) => o.value === targetVal)) {
        const dynOpt = document.createElement("option");
        dynOpt.value = targetVal;
        dynOpt.textContent = `${targetVal}%`;
        confSel.appendChild(dynOpt);
      }
      confSel.value = targetVal;
    }
    const galeFactorSel = getEl("cfg-gale-factor");
    if (galeFactorSel && document.activeElement !== galeFactorSel) {
      const fVal = (Number(appState.martingaleFactor) || 2.2).toFixed(1);
      if (![...galeFactorSel.options].some((o) => o.value === fVal)) {
        const dynOpt = document.createElement("option");
        dynOpt.value = fVal;
        dynOpt.textContent = `${fVal}x`;
        galeFactorSel.appendChild(dynOpt);
      }
      galeFactorSel.value = fVal;
    }
    ensureAssetSelectOptions();
    const assetSel = getEl("cfg-asset");
    if (assetSel && document.activeElement !== assetSel) {
      if ([...assetSel.options].some((o) => o.value === appState.selectedSymbol)) {
        assetSel.value = appState.selectedSymbol;
      }
    }
    const tfSel = getEl("cfg-timeframe");
    if (tfSel) {
      tfSel.value = "1m";
    }
    const stratSel = getEl("cfg-strategy");
    if (stratSel && document.activeElement !== stratSel) {
      if ([...stratSel.options].some((o) => o.value === appState.selectedStrategy)) {
        stratSel.value = appState.selectedStrategy;
      }
    }
    updateStrategyVolWarning();
    highlightSelectedStakeChip(appState.stakeUsd);
    highlightSelectedGaleStep(appState.martingaleSteps);
    refreshDraftGalePreview();
  }

  function highlightSelectedGaleStep(stepsVal) {
    const steps = Math.max(0, Math.min(2, Math.trunc(Number(stepsVal) || 0)));
    const hiddenInp = getEl("cfg-gale-steps");
    if (hiddenInp) hiddenInp.value = String(steps);
    document.querySelectorAll(".gale-step-chip").forEach((btn) => {
      const bSteps = Math.trunc(Number(btn.getAttribute("data-gale-steps")) || 0);
      btn.classList.toggle("is-selected", bSteps === steps);
    });
    const factorSel = getEl("cfg-gale-factor");
    if (factorSel) {
      factorSel.classList.toggle("is-hidden", steps <= 0);
    }
  }

  function refreshDraftGalePreview() {
    const baseUsd = Math.max(1, Number(getEl("cfg-stake")?.value) || appState.stakeUsd || 2.5);
    const steps = Math.max(0, Math.min(2, Math.trunc(Number(getEl("cfg-gale-steps")?.value ?? appState.martingaleSteps) || 0)));
    const factor = Math.max(1.5, Math.min(3.0, Number(getEl("cfg-gale-factor")?.value) || appState.martingaleFactor || 2.2));
    setTxt("lbl-cfg-gale-preview", formatGalePreviewText(baseUsd, steps, factor));
  }

  function ensureAssetSelectOptions() {
    const sel = getEl("cfg-asset");
    if (!sel) return;
    const existing = new Set([...sel.options].map((o) => o.value));
    const autoOpt = sel.options[0];
    if (autoOpt && autoOpt.value === "AUTO") {
      autoOpt.textContent = t("autoRadarOpt");
    }
    for (const sym of appState.basketSymbols) {
      if (!existing.has(sym)) {
        const opt = document.createElement("option");
        opt.value = sym;
        opt.textContent = formatSymbolDisplay(sym);
        sel.appendChild(opt);
        existing.add(sym);
      }
    }
  }

  function highlightSelectedStakeChip(val) {
    const chips = document.querySelectorAll(".stake-chip");
    const num = Number(val);
    chips.forEach((btn) => {
      const cVal = Number(btn.getAttribute("data-stake"));
      if (Math.abs(cVal - num) < 0.01) btn.classList.add("is-selected");
      else btn.classList.remove("is-selected");
    });
  }

  function applyStaticTranslations() {
    document.documentElement.lang = activeLang;
    window.__BMX_ACTIVE_LANG__ = activeLang;

    document.querySelectorAll("#header-lang-switcher .lang-btn").forEach((btn) => {
      if (btn.getAttribute("data-lang") === activeLang) btn.classList.add("is-active");
      else btn.classList.remove("is-active");
    });

    setTxt("brand-sub-text", t("brandSub"));
    setTxt("lbl-v2-profit-hdr", t("profitHdr"));
    setTxt("lbl-v2-hand-word", t("handWord"));
    setTxt("lbl-v2-wr-card", t("wrCardLbl"));
    setTxt("lbl-v2-sheet-title", t("sheetTitle"));
    setTxt("nd-setup-notice", t("setupNoticeReq"));
    setTxt("lbl-tier-10", t("tier10Desc"));
    setTxt("lbl-tier-25", t("tier25Desc"));
    setTxt("lbl-tier-50", t("tier50Desc"));

    setTxt("lbl-cfg-stake", t("lblStake"));
    setTxt("lbl-cfg-gale-mode", t("lblGaleMode"));
    setTxt("btn-gale-0", t("galeOffBtn"));
    setTxt("btn-gale-1", t("gale1Btn"));
    setTxt("btn-gale-2", t("gale2Btn"));
    refreshDraftGalePreview();
    setTxt("lbl-cfg-stop-win", t("lblStopWin"));
    setTxt("lbl-cfg-stop-loss", t("lblStopLoss"));
    setTxt("lbl-cfg-min-conf", t("lblMinConf"));
    setTxt("lbl-cfg-asset", t("lblAsset"));
    setTxt("lbl-cfg-strategy", t("lblStrategy"));
    const stratSelEl = getEl("cfg-strategy");
    if (stratSelEl && stratSelEl.options) {
      const optMap = {
        AUTO: t("stratOptAuto"),
        SNIPER: t("stratOptSniper"),
        FLUXO: t("stratOptFluxo"),
        APEX: t("stratOptApex"),
        TRAP: t("stratOptTrap"),
        QUANT: t("stratOptQuant"),
      };
      for (const opt of stratSelEl.options) {
        if (optMap[opt.value]) opt.textContent = optMap[opt.value];
      }
    }
    updateStrategyVolWarning();
    setTxt("btn-save-config", t("btnConfirmCfg"));
    setTxt("btn-save-and-arm", t("btnConfirmAndArm"));
    const saveStEl = getEl("cfg-save-status");
    if (saveStEl && !saveStEl.classList.contains("is-saved") && !saveStEl.classList.contains("is-err")) {
      saveStEl.textContent = setupConfirmed
        ? t("saveSaved")
        : activeLang === "pt"
        ? "PENDENTE DE CONFIRMAÇÃO"
        : activeLang === "en"
        ? "CONFIRMATION REQUIRED"
        : "PENDIENTE DE CONFIRMACIÓN";
    }

    setTxt("d2-tape-title", t("tapeTitle"));
    setTxt("btn-footer-broker", "Binmax");

    const sndBtn = getEl("btn-sound-toggle");
    if (sndBtn) sndBtn.classList.toggle("is-muted", Boolean(soundEngine.muted));

    // Modais
    setTxt("broker-modal-badge", t("brokerModalBadge"));
    setTxt("broker-modal-title", t("brokerModalTitle"));
    setTxt("broker-modal-subtitle", t("brokerModalSub"));
    setTxt("tab-broker-connect", t("tabHaveAccount"));
    setTxt("tab-broker-register", t("tabCreateAccount"));
    setTxt("lbl-login-email", t("lblEmail"));
    setTxt("lbl-login-password", t("lblPass"));
    setTxt("btn-submit-connect", t("btnConnectSubmit"));
    setTxt("lbl-reg-name", t("lblRegName"));
    setTxt("lbl-reg-email", t("lblRegEmail"));
    setTxt("lbl-reg-password", t("lblRegPass"));
    setTxt("lbl-reg-country", t("lblRegCountry"));
    setTxt("btn-submit-register", t("btnRegSubmit"));
    setTxt("lbl-onb-b-s1", t("onbStep1"));
    setTxt("lbl-onb-b-s2", t("onbStep2"));
    setTxt("lbl-onb-b-s3", t("onbStep3"));
    setTxt("lbl-onb-s-s1", t("onbStep1Ok"));
    setTxt("lbl-onb-s-s2", t("onbStep2"));
    setTxt("lbl-onb-s-s3", t("onbStep3"));
    syncOnboardingVisuals();

    setTxt("real-modal-badge", t("realBadge"));
    setTxt("btn-close-real-modal", t("realCancelTop"));
    setTxt("real-modal-title", t("realTitle"));
    setTxt("real-modal-desc", t("realDesc"));
    setTxt("lbl-rm-balance", t("realLblBal"));
    setTxt("lbl-rm-stake", t("realLblStake"));
    setTxt("lbl-chk-confirm-real", t("realChkText"));
    setTxt("btn-cancel-real-mode", t("realKeepDemo"));
    setTxt("btn-confirm-real-mode", t("realConfirmBtn"));

    setTxt("ftd-paywall-badge", t("pwBadge"));
    setTxt("ftd-paywall-live-strip", t("pwStrip"));
    setTxt("lbl-vip-quest-title", t("vipQuestTitle"));
    setTxt("lbl-vq-step1", t("vipQuestStep1"));
    setTxt("lbl-vq-step2", t("vipQuestStep2"));
    setTxt("lbl-vq-step3", t("vipQuestStep3"));
    setTxt("lbl-vip-reason-hdr", t("vipReasonHdr"));
    setTxt("lbl-vip-reason-body", t("vipReasonBody"));
    setTxt("lbl-vip-perk-1", t("vipPerk1"));
    setTxt("lbl-vip-perk-2", t("vipPerk2"));
    setTxt("lbl-vip-perk-3", t("vipPerk3"));
    setTxt("lbl-vip-perk-4", t("vipPerk4"));
    setTxt("lbl-pw-orders", t("pwOrdersLbl"));
    setTxt("lbl-pw-winrate", t("wrCardLbl"));
    setTxt("lbl-pw-pnl", t("pwResultLbl"));
    setTxt("ftd-paywall-title", t("pwTitle"));
    setTxt("ftd-paywall-sub", t("pwSub"));
    setTxt("btn-ftd-deposit-now", t("pwDepositBtn"));
    setTxt("btn-ftd-check-deposit", t("pwVerifyBtn"));

    setTxt("lbl-vip-hub-strip", t("vipHubStrip"));
    setTxt("lbl-vip-hub-title", t("vipHubTitle"));
    setTxt("lbl-vip-hub-sub", t("vipHubSub"));
    setTxt("btn-vip-go-real", t("vipHubGoReal"));
    setTxt("btn-vip-open-leverage", t("vipHubLeverage"));
    setTxt("btn-vip-open-group", t("vipHubGroup"));
    setTxt("btn-vip-topup", t("vipHubTopup"));

    ensureAssetSelectOptions();
  }

  function renderExecutionTape() {
    const tbody = getEl("tape-tbody");
    if (!tbody) return;

    const list = appState.executions;
    const sig =
      `${activeLang}:` +
      list.map((e) => `${e.id}:${e.status}:${e.netPnlUsd}:${e.contractId}:${e.galeStep || 0}:${e.strategyId || ""}`).join("|");
    if (tbody._lastSig === sig) return;
    tbody._lastSig = sig;

    while (tbody.firstChild) tbody.removeChild(tbody.firstChild);

    if (list.length === 0) {
      const empty = document.createElement("div");
      empty.className = "tape-empty-row";
      empty.textContent = t("tapeEmpty");
      tbody.appendChild(empty);
      return;
    }

    for (const ex of list.slice(0, 18)) {
      const row = document.createElement("div");
      const isOpen = ex.status === "OPEN" || ex.status === "DISPATCHING";
      row.className = `tape-row${isOpen ? " is-lock-row" : ""}${isOpen && ex.isPut ? " is-put-row" : ""}`;

      const d = new Date(ex.tsMs);
      const hh = String(d.getHours()).padStart(2, "0");
      const mm = String(d.getMinutes()).padStart(2, "0");

      const leftBox = document.createElement("div");
      leftBox.className = "v2-row-left";

      const dirBadge = document.createElement("span");
      dirBadge.className = `v2-dir-icon ${ex.isPut ? "is-down" : "is-up"}`;
      dirBadge.textContent = ex.isPut ? "↘" : "↗";

      const infoBox = document.createElement("div");
      infoBox.className = "v2-row-info";

      const titleLine = document.createElement("span");
      titleLine.className = "v2-row-title";
      const dirWord = ex.isPut ? t("dirSellWord") : t("dirBuyWord");
      const galeSuffix = ex.galeStep > 0 ? ` · G${ex.galeStep}` : "";
      titleLine.textContent = `${ex.displaySymbol} · ${dirWord}${galeSuffix}`;

      const subLine = document.createElement("span");
      subLine.className = "v2-row-sub";
      const shortCid = String(ex.contractId || "--").slice(0, 12);
      const stratDisplayMap = {
        SNIPER: "BYPASS",
        FLUXO: activeLang === "en" ? "BREACH" : "BRECHA",
        APEX: "APEX",
        TRAP: "TRAP",
        QUANT: "GHOST"
      };
      const stratBadge = ex.strategyId && ex.strategyId !== "AUTO" ? ` · ${stratDisplayMap[ex.strategyId] || ex.strategyId}` : "";
      subLine.textContent = `${hh}:${mm} · ${formatUsd(ex.stakeUsd)} · #${shortCid}${stratBadge}`;

      infoBox.appendChild(titleLine);
      infoBox.appendChild(subLine);
      leftBox.appendChild(dirBadge);
      leftBox.appendChild(infoBox);

      const rightBox = document.createElement("div");
      rightBox.className = "v2-row-right";

      const cStatus = document.createElement("span");
      if (ex.status === "DISPATCHING") {
        cStatus.className = "tr-lock";
        cStatus.textContent = t("stDispatch");
      } else if (ex.status === "OPEN") {
        cStatus.className = "tr-lock";
        cStatus.textContent = t("stOpen");
      } else if (ex.status === "WON") {
        cStatus.className = "tr-win";
        cStatus.textContent = t("stWin", { amt: Math.abs(ex.netPnlUsd).toFixed(2) });
      } else if (ex.status === "LOST") {
        cStatus.className = "tr-loss";
        cStatus.textContent = t("stLoss", { amt: Math.abs(ex.netPnlUsd || ex.stakeUsd).toFixed(2) });
      } else if (ex.status === "DRAW" || ex.status === "REFUNDED") {
        cStatus.className = "tr-draw";
        cStatus.textContent = t("stDraw");
      } else {
        cStatus.className = "tr-time";
        cStatus.textContent = t("stFailed", { code: ex.errorCode || ex.status });
      }

      rightBox.appendChild(cStatus);
      row.appendChild(leftBox);
      row.appendChild(rightBox);
      tbody.appendChild(row);
    }
  }

  function renderFullHud() {
    if (appState.armed && !setupConfirmed) {
      markSetupConfirmed();
    }

    const focusAsset = appState.assetsMap[appState.focusSymbol] || Object.values(appState.assetsMap)[0];
    const ev = (focusAsset && focusAsset.evaluation) || {};
    const ind = ev.indicators || {};
    const isPut = ev.direction === "PUT";
    const confPct = Math.round(Number(ev.confidence) || 88);
    const scorePts = Math.round(Number(ev.score) || confPct);
    const payoutPct = Math.round(Number(focusAsset?.payoutPct || appState.payoutPct || 85));
    appState.payoutPct = payoutPct;

    // 1. Floating Notch Header & Conexão Binmax (Preservando SVGs!)
    const liveDot = getEl("v2-live-dot");
    if (liveDot) {
      liveDot.classList.toggle("is-live", Boolean(appState.armed));
    }

    const brokerBadge = getEl("broker-status-badge");
    if (brokerBadge) {
      brokerBadge.className = `broker-status-badge is-hidden ${appState.brokerConnected ? "is-connected" : "is-disconnected"}`;
      brokerBadge.textContent = appState.brokerConnected ? t("brokerConnectedShort") : t("brokerDisconnectedShort");
    }

    const brokerPill = getEl("deck-broker-pill");
    if (brokerPill) {
      brokerPill.className = `nd-util-chip is-clickable${appState.brokerConnected ? " is-ok" : ""}`;
      setTxt(
        "nd-broker-txt",
        appState.brokerConnected
          ? t("brokerConnectedPill", { email: appState.brokerEmailMasked || "Binmax OK" })
          : t("brokerConnectPill")
      );
    }

    // 2. Widget Placar + Barras de Telemetria NotchPixel + Tag Martingale Ao Vivo
    const activeBalance = appState.accountMode === "REAL" ? appState.realBalanceUsd : appState.demoBalanceUsd;
    renderOdometer(activeBalance);
    const effectiveNextStakeUsd =
      appState.authenticated && appState.nextStakeUsd >= appState.stakeUsd
        ? appState.nextStakeUsd
        : appState.currentGaleStep > 0 && appState.martingaleSteps > 0
        ? computeClientGaleUsd(appState.stakeUsd, appState.currentGaleStep, appState.martingaleFactor)
        : appState.stakeUsd;
    appState.nextStakeUsd = effectiveNextStakeUsd;
    const isSteppedDownGale =
      appState.currentGaleStep > 0 && Math.abs(effectiveNextStakeUsd - appState.stakeUsd) < 0.005;
    const galeTagTxt = formatHudGaleTag(
      appState.martingaleSteps,
      appState.martingaleFactor,
      isSteppedDownGale ? 0 : appState.currentGaleStep
    );
    const galeTagEl = getEl("lbl-v2-gale-tag");
    if (galeTagEl) {
      galeTagEl.classList.toggle(
        "is-gale-recovery",
        !isSteppedDownGale && appState.currentGaleStep > 0 && appState.martingaleSteps > 0
      );
      setTxt("lbl-v2-gale-tag", galeTagTxt);
    }
    setTxt("lbl-v2-stake-top", formatUsd(effectiveNextStakeUsd));
    setTxt("lbl-v2-gear-stake", formatUsd(appState.stakeUsd));

    const profitEl = getEl("d1-val-3");
    if (profitEl) {
      profitEl.classList.toggle("is-neg", appState.sessionPnlUsd < -0.001);
      setTxt("d1-val-3", formatUsd(appState.sessionPnlUsd, true));
    }

    const totalDecided = appState.winsCount + appState.lossesCount;
    const totalAll = totalDecided + appState.drawsCount;
    const winRateNum = totalDecided > 0 ? (appState.winsCount / totalDecided) * 100 : 87.5;
    const winRatePct = winRateNum.toFixed(1);

    setTxt("val-v2-wins", String(appState.winsCount));
    setTxt("val-v2-losses", String(appState.lossesCount));
    setTxt("b1-trades", String(totalAll));
    setTxt("b1-winrate", `${winRatePct}%`);

    const barWin = getEl("nd-bar-win");
    const barLoss = getEl("nd-bar-loss");
    const barWr = getEl("nd-bar-wr");
    if (barWin) {
      barWin.style.width = totalDecided > 0 ? `${Math.max(8, Math.round((appState.winsCount / totalDecided) * 100))}%` : "0%";
    }
    if (barLoss) {
      barLoss.style.width = totalDecided > 0 ? `${Math.max(appState.lossesCount > 0 ? 8 : 0, Math.round((appState.lossesCount / totalDecided) * 100))}%` : "0%";
    }
    if (barWr) {
      barWr.style.width = `${Math.max(0, Math.min(100, winRateNum)).toFixed(1)}%`;
    }

    // 3. Checklist Obrigatório Pré-Start + Cápsula Frosted Glass Switch
    const deckEl = getEl("autotrader-control-deck");
    if (deckEl) {
      deckEl.classList.toggle("is-armed-deck", appState.armed);
      deckEl.classList.toggle("is-real-deck", appState.accountMode === "REAL");
    }

    const stepBrokerEl = getEl("nd-step-broker");
    if (stepBrokerEl) {
      stepBrokerEl.className = `nd-step-pill ${appState.brokerConnected ? "is-done" : "is-pending-req is-next-step"}`;
      setTxt("nd-lbl-step-broker", appState.brokerConnected ? t("step1BrokerDone") : t("step1BrokerIdle"));
    }

    const stepSetupEl = getEl("nd-step-setup");
    if (stepSetupEl) {
      const setupIsNext = appState.brokerConnected && !setupConfirmed && !appState.armed;
      stepSetupEl.className = `nd-step-pill ${setupConfirmed ? "is-done" : setupIsNext ? "is-pending-req is-next-step" : "is-pending-req"}`;
      setTxt(
        "nd-lbl-step-setup",
        setupConfirmed
          ? t("step2SetupDone", { stake: appState.stakeUsd.toFixed(2) })
          : t("step2SetupIdle")
      );
    }

    const armBtn = getEl("btn-toggle-arm");
    if (armBtn) {
      if (appState.armed) {
        armBtn.className = "nd-power-capsule is-armed";
        setTxt("nd-power-main-txt", t("powerActiveMain"));
        setTxt("nd-power-sub-txt", t("powerActiveSub"));
      } else if (!appState.brokerConnected) {
        armBtn.className = "nd-power-capsule is-paused is-locked-setup";
        setTxt("nd-power-main-txt", t("powerLockedBrokerMain"));
        setTxt("nd-power-sub-txt", t("powerLockedBrokerSub"));
      } else if (!setupConfirmed) {
        armBtn.className = "nd-power-capsule is-paused is-locked-setup";
        setTxt("nd-power-main-txt", t("powerLockedSetupMain"));
        setTxt("nd-power-sub-txt", t("powerLockedSetupSub"));
      } else {
        armBtn.className = "nd-power-capsule is-paused";
        setTxt("nd-power-main-txt", t("powerReadyMain"));
        setTxt(
          "nd-power-sub-txt",
          t("powerReadySub", {
            stake: effectiveNextStakeUsd.toFixed(2),
            sw: Math.round(appState.stopWinUsd),
            sl: Math.round(appState.stopLossUsd)
          })
        );
      }
    }

    // Mini-Grade de 4 KPIs no Engine Dock
    if (focusAsset) {
      setTxt("hm-asset-label", focusAsset.displaySymbol);
    }
    setTxt("hm-pout-val", `${confPct.toFixed(1)}%`);
    setTxt("hm-ask-val", `${payoutPct}%`);
    setTxt("nd-val-goals", `+$${Math.round(appState.stopWinUsd)} / -$${Math.round(appState.stopLossUsd)}`);

    const demoBtn = getEl("btn-mode-demo");
    const realBtn = getEl("btn-mode-real");
    setTxt("lbl-mode-demo", t("modeDemo"));
    setTxt("val-mode-demo", formatUsd(appState.demoBalanceUsd));
    setTxt(
      "lbl-mode-real",
      appState.accountMode === "REAL" || appState.lifetimeUnlocked ? t("modeRealActive") : t("modeRealLocked")
    );
    setTxt("val-mode-real", formatUsd(appState.realBalanceUsd));
    if (demoBtn) demoBtn.classList.toggle("is-active-demo", appState.accountMode === "DEMO");
    if (realBtn) realBtn.classList.toggle("is-active-real", appState.accountMode === "REAL");

    // 4. Palco NeuralShellEngine 2.0 + Micro-Terminais Laterais nos 6 Fios
    if (neuralEngine && focusAsset) {
      const openTabs = appState.basketSymbols.filter((s) => Boolean(appState.assetsMap[s]));
      neuralEngine.updateBlobsFromBroker(focusAsset, appState.assetsMap, openTabs);
      setTxt("nf-lod-badge", `LOD ${neuralEngine.totalParticleBudget}P`);
    }

    const rsiVal = Number(ind.rsi ?? ind.rsi7 ?? (isPut ? 78.6 : 21.8));
    const zVal = Number(ind.zScore ?? ind.bbZ ?? (isPut ? 2.16 : -2.14));
    const velVal = Number(ind.velocity ?? ind.tickVel ?? 1.72);
    setTxt("in-val-0", rsiVal.toFixed(1));
    setTxt("in-val-2", `${confPct.toFixed(1)}%`);
    setTxt("in-val-3", `${zVal >= 0 ? "+" : ""}${zVal.toFixed(2)}σ`);
    setTxt("in-val-4", `${velVal >= 0 ? "+" : ""}${velVal.toFixed(2)}/s`);
    setTxt("in-val-5", `${confPct.toFixed(1)}%`);

    const decisionPillEl = getEl("out-val-0");
    if (decisionPillEl) {
      decisionPillEl.textContent = isPut ? t("nfSell") : t("nfBuy");
      decisionPillEl.classList.toggle("is-sell", isPut);
    }
    if (focusAsset) setTxt("out-val-1", formatPrice(focusAsset.lastPrice));
    setTxt("out-val-2", `${confPct}%`);
    setTxt("out-val-3", `${ev.strategyId || ev.leadAgent || "NEURAL"} ${ev.consensus || "3/3"}`);
    setTxt("out-val-4", formatUsd(effectiveNextStakeUsd));
    setTxt("out-val-5", galeTagTxt);

    // 5. Telemetria interna
    setTxt("deck-exposure-pill", t("inFlightPill", { amt: appState.inFlightExposureUsd.toFixed(2) }));
    setTxt("d1-val-2", formatUsd(appState.inFlightExposureUsd));
    setTxt(
      "d2-val-3",
      appState.botState === "PAUSED_RISK"
        ? t("engineRiskStop")
        : appState.armed
        ? t("engineArmed")
        : t("enginePaused")
    );

    renderStrategyPillsBar();
    renderExecutionTape();
    updateBrokerConnectedSummaryModal();
    updateTimersAndPhaseBanner();
    syncPaywallModalState();
  }

  function updateStrategyVolWarning() {
    const warnEl = getEl("nd-strategy-vol-warn");
    if (!warnEl) return;
    const stratVal = String(getEl("cfg-strategy")?.value || appState.selectedStrategy || "AUTO").toUpperCase();
    const symVal = String(getEl("cfg-asset")?.value || appState.selectedSymbol || "AUTO").toUpperCase();
    const isVolWarn =
      ((stratVal === "SNIPER" || stratVal === "TRAP") && (symVal === "VOL_50" || symVal === "VOL_100")) ||
      (stratVal === "APEX" && symVal === "VOL_100");
    warnEl.classList.toggle("is-hidden", !isVolWarn);
    if (isVolWarn) {
      warnEl.textContent = t("stratVolWarn");
    }
  }

  function renderStrategyPillsBar() {
    const bar = getEl("nd-strategy-live-pills");
    if (!bar) return;

    const activeStrat = String(appState.selectedStrategy || "AUTO").toUpperCase();
    const lb = appState.strategyLeaderboard;
    const strats = (lb && lb.strategies) || {};
    const items = [
      { id: "AUTO", label: "AUTO" },
      { id: "SNIPER", label: "BYPASS" },
      { id: "FLUXO", label: activeLang === "en" ? "BREACH" : "BRECHA" },
      { id: "APEX", label: "APEX" },
      { id: "TRAP", label: "TRAP" },
      { id: "QUANT", label: "GHOST" },
    ];

    const sigParts = [activeLang, activeStrat];
    for (const item of items) {
      if (item.id === "AUTO") {
        sigParts.push("AUTO");
      } else {
        const b = strats[item.id] || {};
        const dec = Number(b.decided ?? b.total) || 0;
        const wr = dec > 0 ? `${Math.round(Number(b.winRatePct || 0))}%` : "--";
        const cb = b.circuitBreakerPaused ? "CB" : "OK";
        sigParts.push(`${item.id}:${wr}:${cb}`);
      }
    }
    const nextSig = sigParts.join("|");
    if (bar._lastSig === nextSig) return;
    bar._lastSig = nextSig;

    while (bar.firstChild) bar.removeChild(bar.firstChild);

    for (const item of items) {
      const btn = document.createElement("button");
      btn.type = "button";
      const b = item.id !== "AUTO" ? strats[item.id] || {} : {};
      const isActive = activeStrat === item.id;
      const isTripped = Boolean(b.circuitBreakerPaused);
      btn.className = `nd-strat-pill${isActive ? " is-active" : ""}${isTripped ? " is-tripped" : ""}`;
      btn.setAttribute("data-strategy", item.id);

      const nameSpan = document.createElement("span");
      nameSpan.className = "nd-strat-name";
      nameSpan.textContent = item.label;

      const wrSpan = document.createElement("span");
      wrSpan.className = "nd-strat-wr";
      if (item.id === "AUTO") {
        wrSpan.textContent = "EV+";
      } else if (isTripped) {
        wrSpan.textContent = "CB";
      } else {
        const dec = Number(b.decided ?? b.total) || 0;
        wrSpan.textContent = dec > 0 ? `${Math.round(Number(b.winRatePct || 0))}%` : "--";
      }

      btn.appendChild(nameSpan);
      btn.appendChild(wrSpan);
      btn.addEventListener("click", () => {
        triggerHaptic("selection");
        const stratSel = getEl("cfg-strategy");
        if (stratSel) stratSel.value = item.id;
        appState.selectedStrategy = item.id;
        updateStrategyVolWarning();
        renderStrategyPillsBar();
        persistConfigToServer({ selectedStrategy: item.id });
      });
      bar.appendChild(btn);
    }
  }

  // ============================================================================
  // CRONÔMETRO :00 SINCRONIZADO + SCRUBBER NOTCHPIXEL + PASSE 48H
  // ============================================================================
  function updateTimersAndPhaseBanner() {
    const nowMs = getSyncedNowMs();
    const periodSec = 60;
    const nowSec = Math.floor(nowMs / 1000);
    const remSec = periodSec - (nowSec % periodSec);
    const shortTimer = `:${String(remSec % 60).padStart(2, "0")}s`;
    const fullClock = `${String(Math.floor(remSec / 60)).padStart(2, "0")}:${String(remSec % 60).padStart(2, "0")}`;
    setTxt("in-val-1", fullClock);

    const cycleProgEl = getEl("nd-cycle-progress");
    if (cycleProgEl) {
      const pct = Math.max(2, Math.min(100, Math.round(((periodSec - remSec) / periodSec) * 100)));
      cycleProgEl.style.width = `${pct}%`;
    }

    const liveOpenExec = appState.executions.find(
      (e) => e.status === "DISPATCHING" || e.status === "OPEN"
    );
    const focusAsset = appState.assetsMap[appState.focusSymbol] || Object.values(appState.assetsMap)[0];
    const ev = (focusAsset && focusAsset.evaluation) || {};
    const assetPhase = String(focusAsset?.phase || "BUILDING").toUpperCase();
    const assetSig = focusAsset?.activeSignal || focusAsset?.preSignal || null;
    const bannerEl = getEl("neural-lock-banner");
    const contentBox = getEl("nlb-content-box");

    if (liveOpenExec || assetPhase === "LOCKED") {
      const isPut = liveOpenExec ? liveOpenExec.isPut : (assetSig?.direction || ev.direction) === "PUT";
      const isDispatch = Boolean(liveOpenExec && (liveOpenExec.status === "DISPATCHING" || remSec >= periodSec - 3));
      if (neuralEngine) {
        neuralEngine.setState(isDispatch ? "LOCK" : "LOCKED", 1 - remSec / periodSec, isPut ? "PUT" : "CALL");
      }
      if (bannerEl && contentBox) {
        bannerEl.classList.add("is-active");
        contentBox.classList.toggle("is-put", isPut);
        const symDisp = liveOpenExec ? liveOpenExec.displaySymbol : (focusAsset ? focusAsset.displaySymbol : "OTC");
        const dirWord = isPut ? t("dirSellWord").toUpperCase() : t("dirBuyWord").toUpperCase();
        const amtDisp = formatUsd(liveOpenExec ? liveOpenExec.stakeUsd : appState.stakeUsd);
        setTxt("nlb-tag-text", isDispatch ? t("lockTagFire") : t("whisperLock", { sym: symDisp, dir: dirWord, amt: amtDisp }));
        setTxt("nlb-meta-text", shortTimer);
      }
    } else if (Date.now() < lastWinWhisperUntilMs && lastWinWhisperText) {
      if (neuralEngine) {
        neuralEngine.setState("BUILDING", 1 - remSec / periodSec, "CALL");
      }
      if (bannerEl && contentBox) {
        bannerEl.classList.add("is-active");
        contentBox.classList.remove("is-put");
        setTxt("nlb-tag-text", lastWinWhisperText);
        setTxt("nlb-meta-text", "WIN");
      }
    } else if (
      assetPhase === "PRE_SIGNAL" ||
      assetPhase === "LOCK" ||
      (appState.armed && remSec <= 12)
    ) {
      const isPut = (assetSig?.direction || ev.direction) === "PUT";
      const isHardLock = assetPhase === "LOCK";
      if (neuralEngine) {
        neuralEngine.setState("LOCK", Math.max(0.15, (18 - Math.min(18, remSec)) / 18), isPut ? "PUT" : "CALL");
      }
      if (bannerEl && contentBox) {
        bannerEl.classList.add("is-active");
        contentBox.classList.toggle("is-put", isPut);
        setTxt("nlb-tag-text", isHardLock ? t("lockTagFire") : t("lockTagPre"));
        setTxt("nlb-meta-text", shortTimer);
      }
    } else {
      const isPut = ev.direction === "PUT";
      if (neuralEngine) {
        neuralEngine.setState("BUILDING", 1 - remSec / periodSec, isPut ? "PUT" : "CALL");
      }
      if (bannerEl && contentBox) {
        bannerEl.classList.remove("is-active");
        contentBox.classList.remove("is-put");
        const idleMsg = appState.armed
          ? t("whisperScan")
          : setupConfirmed
          ? t("whisperReady")
          : t("whisperIdle");
        setTxt("nlb-tag-text", idleMsg);
        setTxt("nlb-meta-text", shortTimer);
      }
    }

    // Chips do Topo (FREE 48h / FREE 12/día <-> MIEMBRO VIP) & Pílula de Dor Demo (Preservando SVGs!)
    const isVipTier = Boolean(appState.lifetimeUnlocked || appState.vipUnlocked || appState.tier === "LIFETIME");
    if (typeof document !== "undefined" && document.body) {
      document.body.classList.toggle("is-vip-tier", isVipTier);
      document.body.classList.toggle("is-vip-real", Boolean(isVipTier && appState.accountMode === "REAL"));
    }
    if (neuralEngine && typeof neuralEngine.setVipMode === "function") {
      neuralEngine.setVipMode(isVipTier);
    }

    const barEl = getEl("ftd-strategic-bar");
    const ctaBtn = getEl("ftd-bar-cta-link");
    const licBadge = getEl("license-status-badge");

    if (ctaBtn) {
      if (appState.accountMode === "REAL") {
        ctaBtn.className = "nd-pain-pill is-real-live";
        setTxt("nd-pain-txt", t("painCapsuleReal"));
      } else if (appState.lifetimeUnlocked) {
        ctaBtn.className = "nd-pain-pill is-real-live";
        setTxt("nd-pain-txt", t("ftdBarCtaVipDemo"));
      } else if (appState.sessionPnlUsd > 0.005) {
        ctaBtn.className = "nd-pain-pill is-demo-pain";
        setTxt("nd-pain-txt", t("ftdBarCtaPnl", { pnl: appState.sessionPnlUsd.toFixed(2) }));
      } else {
        ctaBtn.className = "nd-pain-pill is-demo-pain";
        setTxt("nd-pain-txt", t("ftdBarCta"));
      }
    }

    if (appState.lifetimeUnlocked || appState.tier === "LIFETIME") {
      if (barEl) barEl.className = "nd-util-chip nd-trial-chip is-lifetime";
      setTxt("ftd-bar-text", t("ftdBarLifetime"));
      if (licBadge) {
        licBadge.className = "nd-util-chip nd-vip-chip license-status-badge is-active";
        setTxt("nd-vip-txt", t("licLifetimeBadge"));
      }
    } else if (appState.abVariant === "B_12_DAILY") {
      const maxQ = Math.max(1, appState.freeDailyQuota || 12);
      const remQ = Math.max(0, appState.freeDailyRemaining);
      const isZero = remQ <= 0 || appState.dailyQuotaReached;
      if (barEl) {
        barEl.className = isZero
          ? "nd-util-chip nd-trial-chip is-critical"
          : remQ <= 3
          ? "nd-util-chip nd-trial-chip is-urgent"
          : "nd-util-chip nd-trial-chip";
        setTxt("ftd-bar-text", t(isZero ? "ftdBarDailyZero" : "ftdBarDaily", { rem: remQ, max: maxQ }));
      }
      if (licBadge) {
        licBadge.className = `nd-util-chip nd-vip-chip license-status-badge ${isZero ? "is-locked" : "is-active"}`;
        setTxt("nd-vip-txt", isZero ? t("licExpiredBadge") : t("licTrialBadge"));
      }
      if (isZero) {
        syncPaywallModalState();
      }
    } else {
      const remTrialMs = Math.max(0, appState.trialExpiresAtMs - nowMs);
      appState.trialRemainingMs = remTrialMs;
      const clockStr = formatDurationClock(remTrialMs);
      const remHours = remTrialMs / 3600000;

      if (remTrialMs <= 0) {
        appState.trialExpired = true;
      }

      if (barEl) {
        let cls = "nd-util-chip nd-trial-chip";
        let key = "ftdBarTrial";
        if (remHours <= 2) {
          cls = "nd-util-chip nd-trial-chip is-critical";
          key = "ftdBarCritical";
        } else if (remHours <= 12) {
          cls = "nd-util-chip nd-trial-chip is-urgent";
          key = "ftdBarUrgent";
        }
        barEl.className = cls;
        setTxt("ftd-bar-text", t(key, { hours: Math.round(appState.freeTrialHours || 48), clock: clockStr }));
      }
      if (licBadge) {
        licBadge.className = `nd-util-chip nd-vip-chip license-status-badge ${appState.trialExpired ? "is-locked" : "is-active"}`;
        setTxt(
          "nd-vip-txt",
          appState.trialExpired ? t("licExpiredBadge") : t("licTrialBadge", { clock: clockStr })
        );
      }

      if (appState.trialExpired) {
        syncPaywallModalState();
      }
    }
  }

  function setVipModalView(mode) {
    const isHub = mode === "VIP_HUB";
    getEl("ftd-paywall-section")?.classList.toggle("is-hidden", isHub);
    getEl("vip-unlocked-hub-section")?.classList.toggle("is-hidden", !isHub);
    setTxt("ftd-paywall-badge", isHub ? t("pwBadgeActive") : t("pwBadge"));
    if (isHub) {
      getEl("btn-close-paywall-modal")?.classList.remove("is-hidden");
    }
  }

  function populatePaywallStats() {
    const totalTrades = appState.winsCount + appState.lossesCount + appState.drawsCount;
    const decided = appState.winsCount + appState.lossesCount;
    const wr = decided > 0 ? `${((appState.winsCount / decided) * 100).toFixed(1)}%` : "87.5%";
    setTxt("val-pw-orders", String(totalTrades));
    setTxt("val-pw-winrate", wr);
    setTxt("val-pw-pnl", formatUsd(appState.sessionPnlUsd, true));

    // Barra Gamificada Zeigarnik (1/3 -> 2/3 FALTA 1 PASO)
    const questFill = getEl("nd-vip-quest-fill");
    const step1 = getEl("lbl-vq-step1");
    const step2 = getEl("lbl-vq-step2");
    if (appState.brokerConnected) {
      if (questFill) questFill.style.width = "67%";
      setTxt("lbl-vip-quest-pct", t("vipQuestLeft1"));
      step1?.classList.add("is-done");
      step2?.classList.add("is-done");
    } else {
      if (questFill) questFill.style.width = "34%";
      setTxt("lbl-vip-quest-pct", t("vipQuestLeft2"));
      step1?.classList.remove("is-done");
      step2?.classList.remove("is-done");
    }

    // Faixa contextual (Cota Diária Esgotada vs Gate Conta Real vs Padrão)
    if (appState.dailyQuotaReached || paywallReasonMode === "DAILY_QUOTA") {
      setTxt("ftd-paywall-live-strip", t("pwStripDailyOut", { max: appState.freeDailyQuota || 12 }));
    } else if (paywallReasonMode === "REAL_GATE") {
      setTxt("ftd-paywall-live-strip", t("pwStripRealGate"));
    } else {
      setTxt("ftd-paywall-live-strip", t("pwStrip"));
    }
  }

  function openVipHubOnDemand() {
    triggerHaptic("selection");
    vipHubManualOpen = true;
    manualPaywallOpen = false;
    setVipModalView("VIP_HUB");
    getEl("vip-hub-feedback")?.classList.add("is-hidden");
    getEl("ftd-paywall-modal")?.classList.add("is-open");
  }

  function openPaywallModalOnDemand(reasonMode = "") {
    if (appState.lifetimeUnlocked) {
      openVipHubOnDemand();
      return;
    }
    triggerHaptic("medium");
    if (reasonMode) paywallReasonMode = reasonMode;
    manualPaywallOpen = true;
    vipHubManualOpen = false;
    setVipModalView("PASSPORT");
    populatePaywallStats();
    const closeBtn = getEl("btn-close-paywall-modal");
    if (closeBtn) {
      closeBtn.classList.toggle("is-hidden", Boolean(appState.trialExpired && !appState.lifetimeUnlocked));
    }
    const pwModal = getEl("ftd-paywall-modal");
    if (pwModal) pwModal.classList.add("is-open");
  }

  function syncPaywallModalState() {
    const pwModal = getEl("ftd-paywall-modal");
    if (!pwModal) return;

    if (appState.lifetimeUnlocked) {
      manualPaywallOpen = false;
      if (vipHubManualOpen) {
        setVipModalView("VIP_HUB");
        pwModal.classList.add("is-open");
      } else {
        pwModal.classList.remove("is-open");
      }
      return;
    }

    vipHubManualOpen = false;
    setVipModalView("PASSPORT");
    const closeBtn = getEl("btn-close-paywall-modal");
    if (appState.trialExpired && !paywallDismissedTemporary) {
      populatePaywallStats();
      if (closeBtn) closeBtn.classList.add("is-hidden");
      pwModal.classList.add("is-open");
    } else if (appState.dailyQuotaReached && !paywallDismissedTemporary) {
      if (!paywallReasonMode) paywallReasonMode = "DAILY_QUOTA";
      populatePaywallStats();
      if (closeBtn) closeBtn.classList.remove("is-hidden");
      pwModal.classList.add("is-open");
    } else if (manualPaywallOpen) {
      populatePaywallStats();
      if (closeBtn) closeBtn.classList.remove("is-hidden");
      pwModal.classList.add("is-open");
    } else {
      pwModal.classList.remove("is-open");
    }
  }

  // ============================================================================
  // CAMADA HTTP, SLIDING REFRESH & STREAM SSE COM TICKET SINGLE-USE ([RT-01/07/10])
  // ============================================================================
  function resolveTelegramInitData() {
    const tg = getTgWebApp();
    if (tg && typeof tg.initData === "string" && tg.initData.trim().length > 0) {
      return tg.initData.trim();
    }
    // [VETO-05] Fallback oficial tgWebAppData em location.hash / location.search (async SDK)
    const urlTgData = extractTgWebAppDataFromUrl();
    if (urlTgData) {
      return urlTgData;
    }
    const host = window.location.hostname;
    if (host === "127.0.0.1" || host === "localhost") {
      try {
        const sp = new URLSearchParams(window.location.search);
        const devData = sp.get("dev_init_data");
        if (devData && devData.trim().length > 0) return devData.trim();
      } catch (_) {}
    }
    return "";
  }

  // <BMX-API-ERRORS-BEGIN>
  // Bloco PURO (sem DOM): testado via vm em suites/bot-offline-s2-client.test.js
  const API_FAILURE_CODE_RE = /^[A-Za-z0-9_]{1,64}$/;
  function classifyApiFailure(x) {
    if (!x || typeof x !== "object") return "UNKNOWN";
    if (x.code === "NETWORK_ERROR" || x.code === "TIMEOUT") return x.code;
    if (x.name === "AbortError") return "TIMEOUT";
    if (typeof x.status !== "number") return x.name === "TypeError" ? "NETWORK_ERROR" : "UNKNOWN";
    const raw = x.data && typeof x.data.error === "string" ? x.data.error : "";
    if (raw && API_FAILURE_CODE_RE.test(raw)) return raw.toUpperCase();
    const s = x.status;
    if (s === 502 || s === 503 || s === 504 || (s >= 520 && s <= 530)) return "GATEWAY";
    if (s >= 500) return "SERVER_ERROR";
    if (s === 401) return "UNAUTHORIZED";
    if (s === 429) return "RATE_LIMITED";
    return s > 0 ? "HTTP_" + s : "NETWORK_ERROR";
  }
  function humanizeApiError(code, tFn) {
    const safe = API_FAILURE_CODE_RE.test(String(code || "")) ? String(code) : "UNKNOWN";
    const key = "apiErr_" + safe;
    const txt = tFn(key);
    if (txt && txt !== key) return txt;
    return tFn("apiErrGeneric") + " (" + safe + ")";
  }
  // <BMX-API-ERRORS-END>

  function resolveTrustedApiOrigin() {
    try {
      if (typeof window === "undefined" || !window.location) return "";
      const params = new URLSearchParams(window.location.search || "");
      const raw = String(params.get("api") || "").trim().replace(/\/+$/, "");
      if (!raw) return "";
      if (/^https:\/\/[a-z0-9-]+\.(?:serveousercontent\.com|serveo\.net|trycloudflare\.com)$/i.test(raw)) {
        return raw;
      }
    } catch (_) {}
    return "";
  }

  const RESOLVED_API_ORIGIN = resolveTrustedApiOrigin();
  const API_TIMEOUT_MS = 12000;

  async function apiRequest(method, path, bodyObj = null, timeoutMs = API_TIMEOUT_MS) {
    const headers = {
      Accept: "application/json"
    };
    if (memorySessionToken) {
      headers.Authorization = `Bearer ${memorySessionToken}`;
    } else if (activeInitData) {
      headers["X-Telegram-Init-Data"] = activeInitData;
    }
    const apiBase = typeof RESOLVED_API_ORIGIN === "string" ? RESOLVED_API_ORIGIN : "";
    const opts = {
      method,
      headers,
      credentials: apiBase ? "omit" : "same-origin"
    };
    if (bodyObj !== null) {
      headers["Content-Type"] = "application/json";
      opts.body = JSON.stringify(bodyObj);
    }

    // Timeout + erro de rede viram exceção TIPADA (code NETWORK_ERROR|TIMEOUT): quem chama já tem try/catch.
    const ctrl = typeof AbortController === "function" ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs) : null;
    if (ctrl) opts.signal = ctrl.signal;
    try {
      let res;
      try {
        const fullUrl = apiBase && path.startsWith("/") ? `${apiBase}${path}` : path;
        res = await fetch(fullUrl, opts);
      } catch (e) {
        const netErr = new Error("API_UNREACHABLE");
        netErr.code = e && e.name === "AbortError" ? "TIMEOUT" : "NETWORK_ERROR";
        throw netErr;
      }
      let data = null;
      try {
        data = await res.json();
      } catch (_) {
        data = {};
      }
      return { ok: res.ok, status: res.status, data };
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  async function apiRequestWithFallback(candidates, bodyObj = null) {
    let lastResp = { ok: false, status: 0, data: {} };
    for (let i = 0; i < candidates.length; i++) {
      const [method, path] = candidates[i];
      lastResp = await apiRequest(method, path, bodyObj);
      if (lastResp.status !== 404 && lastResp.status !== 405) {
        return lastResp;
      }
    }
    return lastResp;
  }

  function recordSessionTokenFromPayload(d) {
    if (!d || typeof d !== "object") return;
    const tok = d.sessionToken || d.token || d.jwt || (d.session && d.session.token) || "";
    if (tok) {
      memorySessionToken = String(tok);
    }
    const expAt = Number(d.expiresAtMs || (d.session && d.session.expiresAtMs));
    const expIn = Number(d.expiresInSec || (d.session && d.session.expiresInSec));
    if (Number.isFinite(expAt) && expAt > 0) {
      sessionExpiresAtMs = expAt;
    } else if (Number.isFinite(expIn) && expIn > 0) {
      sessionExpiresAtMs = getSyncedNowMs() + expIn * 1000;
    } else if (tok) {
      sessionExpiresAtMs = getSyncedNowMs() + 7200 * 1000;
    }
  }

  async function refreshSessionTokenIfNeeded(force = false) {
    if (!appState.authenticated || !memorySessionToken || sessionRefreshInFlight) {
      return false;
    }
    const remainingMs = sessionExpiresAtMs > 0 ? sessionExpiresAtMs - getSyncedNowMs() : 0;
    if (!force && remainingMs > 20 * 60 * 1000) {
      return true;
    }
    sessionRefreshInFlight = true;
    try {
      const resp = await apiRequest("POST", "/at/v1/session/refresh", {});
      if (resp.ok && resp.data) {
        recordSessionTokenFromPayload(resp.data);
        return true;
      }
      return false;
    } catch (_) {
      return false;
    } finally {
      sessionRefreshInFlight = false;
    }
  }

  async function authenticateTelegramSession() {
    if (appState.authenticated && memorySessionToken) return true;
    activeInitData = resolveTelegramInitData();
    if (!activeInitData) {
      setTxt("fc-source-tag", "LOCAL PREVIEW");
      return false;
    }

    setTxt("fc-source-tag", "AUTH...");
    try {
      const resp = await apiRequest("POST", "/at/v1/auth/telegram", {
        initData: activeInitData,
        lang: activeLang
      });
      if (!resp.ok) {
        setTxt("fc-source-tag", `AUTH ${resp.status}`);
        return false;
      }
      const d = resp.data || {};
      recordSessionTokenFromPayload(d);
      appState.authenticated = true;
      applyServerStatePayload(d.state || d, "auth");
      setTxt("fc-source-tag", "AUTH OK");
      return true;
    } catch (_) {
      setTxt("fc-source-tag", "OFFLINE");
      return false;
    }
  }

  async function fetchFullState() {
    try {
      const resp = await apiRequest("GET", "/at/v1/state");
      if (resp.ok && resp.data) {
        appState.authenticated = true;
        applyServerStatePayload(resp.data.state || resp.data);
        return true;
      }
    } catch (_) {}
    return false;
  }

  function closeSseCleanly() {
    if (sseReconnectTimer) {
      clearTimeout(sseReconnectTimer);
      sseReconnectTimer = null;
    }
    if (sseInstance) {
      try {
        sseInstance.close();
      } catch (_) {}
      sseInstance = null;
    }
  }

  function scheduleSseReconnect() {
    if (document.hidden) return;
    if (sseReconnectTimer) return;
    const baseDelay = Math.min(15000, 850 * Math.pow(2, Math.min(sseReconnectAttempts, 4)));
    const jitter = Math.floor(Math.random() * 450);
    sseReconnectAttempts += 1;
    sseReconnectTimer = setTimeout(() => {
      sseReconnectTimer = null;
      connectRealtimeSseStream();
    }, baseDelay + jitter);
  }

  async function connectRealtimeSseStream() {
    if (!appState.authenticated || document.hidden) return;
    closeSseCleanly();

    try {
      // [RT-07] Ticket efêmero single-use — ZERO JWT na URL!
      const ticketResp = await apiRequest("POST", "/at/v1/sse-ticket", {});
      if (!ticketResp.ok || !ticketResp.data || !ticketResp.data.ticket) {
        scheduleSseReconnect();
        return;
      }

      const ticket = String(ticketResp.data.ticket);
      const streamBase = RESOLVED_API_ORIGIN || "";
      const es = new EventSource(`${streamBase}/at/v1/stream?ticket=${encodeURIComponent(ticket)}`);
      sseInstance = es;

      const handleIncomingEvent = (ev) => {
        if (!ev || !ev.data) return;
        try {
          const parsed = JSON.parse(ev.data);
          applyServerStatePayload(parsed.state || parsed.payload || parsed, ev.type || "message");
        } catch (_) {}
      };

      es.onopen = () => {
        sseReconnectAttempts = 0;
        setTxt("fc-source-tag", "SSE LIVE :00");
        setTxt("d2-feed-mode", "SSE STREAM");
      };

      es.onmessage = handleIncomingEvent;

      const namedEvents = [
        "state",
        "user_state",
        "snapshot",
        "market",
        "market_snapshot",
        "market_tick",
        "tick",
        "signal",
        "execution",
        "trade",
        "trade_opened",
        "trade_settled",
        "trade_aborted",
        "settlement",
        "balance",
        "trial",
        "bot_state",
        "notification",
        "kill_switch"
      ];
      for (const evtName of namedEvents) {
        es.addEventListener(evtName, handleIncomingEvent);
      }

      es.onerror = () => {
        // Fecha imediatamente para não reusar ticket single-use já consumido!
        closeSseCleanly();
        setTxt("fc-source-tag", "RECONNECT...");
        scheduleSseReconnect();
      };
    } catch (_) {
      scheduleSseReconnect();
    }
  }

  // ============================================================================
  // AÇÕES DO USUÁRIO: DECK TÁTICO, MODAIS DE SEGURANÇA REAL, BROKER & FTD
  // ============================================================================
  function readDraftConfigFromInputs() {
    const stakeVal = Math.max(1, Number(getEl("cfg-stake")?.value) || 2.5);
    const stopWinVal = Math.max(0, Number(getEl("cfg-stop-win")?.value) || 0);
    const stopLossVal = Math.max(0, Number(getEl("cfg-stop-loss")?.value) || 0);
    const confEl = getEl("cfg-min-conf") || getEl("cfg-confidence");
    const minConfVal = Math.max(70, Math.min(99, Math.round(Number(confEl?.value) || 85)));
    const galeStepsVal = Math.max(0, Math.min(2, Math.trunc(Number(getEl("cfg-gale-steps")?.value ?? 0) || 0)));
    const galeFactorVal = Math.max(1.5, Math.min(3.0, Number((Number(getEl("cfg-gale-factor")?.value) || 2.2).toFixed(2))));
    const symVal = String(getEl("cfg-asset")?.value || "AUTO").toUpperCase();
    const rawStratVal = String(getEl("cfg-strategy")?.value || appState.selectedStrategy || "AUTO").toUpperCase();
    const stratVal = ["AUTO", "SNIPER", "FLUXO", "QUANT", "APEX", "TRAP"].includes(rawStratVal) ? rawStratVal : "AUTO";
    // [VETO-02] Trava M1 estrita (1M_FIXED · 60s)
    return {
      stakeUsd: Number(stakeVal.toFixed(2)),
      stopWinUsd: Number(stopWinVal.toFixed(2)),
      stopLossUsd: Number(stopLossVal.toFixed(2)),
      minConfidence: minConfVal,
      martingaleSteps: galeStepsVal,
      martingaleFactor: galeFactorVal,
      selectedSymbol: symVal,
      selectedStrategy: stratVal,
      timeframe: "1m"
    };
  }

  async function persistConfigToServer(overrideFields = {}) {
    const draft = readDraftConfigFromInputs();
    if (overrideFields.selectedStrategy) {
      const ovStrat = String(overrideFields.selectedStrategy).trim().toUpperCase();
      if (["AUTO", "SNIPER", "FLUXO", "QUANT", "APEX", "TRAP"].includes(ovStrat)) {
        draft.selectedStrategy = ovStrat;
      }
    }
    const nextMode = overrideFields.accountMode || appState.accountMode;
    const nextConsent =
      overrideFields.explicitRealConsent !== undefined
        ? Boolean(overrideFields.explicitRealConsent)
        : appState.explicitRealConsent;

    const statusEl = getEl("cfg-save-status");
    if (overrideFields.markSetupConfirmed && (draft.stakeUsd < 1 || draft.stopWinUsd < 1 || draft.stopLossUsd < 1)) {
      if (statusEl) {
        statusEl.className = "cfg-save-status is-err";
        statusEl.textContent = t("realErrStops");
      }
      return { ok: false, status: 422, error: "MANDATORY_STOPS_REQUIRED" };
    }

    if (statusEl) {
      statusEl.className = "cfg-save-status";
      statusEl.textContent = t("saveSaving");
    }

    const payload = {
      accountMode: nextMode,
      explicitRealConsent: nextConsent,
      stake: draft.stakeUsd,
      stakeUsd: draft.stakeUsd,
      stakeMinor: Math.round(draft.stakeUsd * 100),
      stopWin: draft.stopWinUsd,
      stopWinUsd: draft.stopWinUsd,
      stopWinMinor: Math.round(draft.stopWinUsd * 100),
      stopLoss: draft.stopLossUsd,
      stopLossUsd: draft.stopLossUsd,
      stopLossMinor: Math.round(draft.stopLossUsd * 100),
      minConfidence: draft.minConfidence,
      martingaleSteps: draft.martingaleSteps,
      martingaleFactor: draft.martingaleFactor,
      selectedSymbol: draft.selectedSymbol,
      symbol: draft.selectedSymbol,
      selectedStrategy: draft.selectedStrategy,
      timeframe: "1m",
      durationSeconds: 60
    };

    const didConfigMutate =
      nextMode !== appState.accountMode ||
      Math.abs(draft.stakeUsd - Number(appState.stakeUsd || 0)) > 0.005 ||
      Math.abs(draft.stopWinUsd - Number(appState.stopWinUsd || 0)) > 0.005 ||
      Math.abs(draft.stopLossUsd - Number(appState.stopLossUsd || 0)) > 0.005 ||
      draft.minConfidence !== Number(appState.minConfidence || 85) ||
      draft.martingaleSteps !== Number(appState.martingaleSteps || 0) ||
      Math.abs(draft.martingaleFactor - Number(appState.martingaleFactor || 2.2)) > 0.005 ||
      draft.selectedSymbol !== String(appState.selectedSymbol || "AUTO").toUpperCase() ||
      draft.selectedStrategy !== String(appState.selectedStrategy || "AUTO").toUpperCase();

    if (!appState.authenticated) {
      Object.assign(appState, draft, {
        accountMode: nextMode,
        explicitRealConsent: nextConsent
      });
      if (didConfigMutate) {
        appState.sessionPnlUsd = 0;
        appState.winsCount = 0;
        appState.lossesCount = 0;
        appState.drawsCount = 0;
        appState.currentGaleStep = 0;
        appState.executions = [];
        appState.sessionResetAtMs = Date.now();
      } else if (draft.martingaleSteps <= 0 || appState.currentGaleStep > draft.martingaleSteps) {
        appState.currentGaleStep = 0;
      }
      if (overrideFields.markSetupConfirmed) {
        markSetupConfirmed();
      }
      if (draft.selectedSymbol !== "AUTO" && appState.assetsMap[draft.selectedSymbol]) {
        appState.focusSymbol = draft.selectedSymbol;
      }
      configDirtyByUser = false;
      if (statusEl) {
        statusEl.className = "cfg-save-status is-saved";
        statusEl.textContent = t("saveSaved");
      }
      renderFullHud();
      return { ok: true };
    }

    try {
      const resp = await apiRequestWithFallback(
        [
          ["POST", "/at/v1/config"],
          ["PUT", "/at/v1/config"],
          ["PATCH", "/at/v1/config"],
          ["POST", "/at/v1/bot/config"]
        ],
        payload
      );
      if (resp.ok) {
        // [VETO-03] Só muta appState após confirmação 200 OK do servidor!
        configDirtyByUser = false;
        if (overrideFields.markSetupConfirmed) {
          markSetupConfirmed();
        }
        Object.assign(appState, draft, {
          accountMode: nextMode,
          explicitRealConsent: nextConsent
        });
        if (draft.selectedSymbol !== "AUTO" && appState.assetsMap[draft.selectedSymbol]) {
          appState.focusSymbol = draft.selectedSymbol;
        }
        if (resp.data) applyServerStatePayload(resp.data.state || resp.data, "config");
        if (statusEl) {
          statusEl.className = "cfg-save-status is-saved";
          statusEl.textContent = t("saveSaved");
        }
        renderFullHud();
        return { ok: true, status: resp.status, data: resp.data };
      }

      const httpFailCode = classifyApiFailure(resp);
      // [VETO-03] Rollback visual imediato em rejeição 400/403/422; em GATEWAY (502/503/504) preserva o draft do usuário.
      if (httpFailCode !== "GATEWAY") {
        configDirtyByUser = false;
        syncConfigInputsFromState();
        renderFullHud();
      }
      if (statusEl) {
        statusEl.className = "cfg-save-status is-err";
        statusEl.textContent = humanizeApiError(httpFailCode, t);
      }
      return { ok: false, status: resp.status, error: resp.data?.error };
    } catch (err) {
      const failCode = classifyApiFailure(err);
      // Queda de rede/timeout: NÃO desfaz o que o usuário digitou (nada foi rejeitado pelo servidor).
      if (failCode !== "NETWORK_ERROR" && failCode !== "TIMEOUT") {
        configDirtyByUser = false;
        syncConfigInputsFromState();
        renderFullHud();
      } else {
        // O servidor pode ter aplicado antes do corte: reconcilia (evita diverg?ncia DEMO/REAL na UI).
        fetchFullState().catch(() => {});
      }
      if (statusEl) {
        statusEl.className = "cfg-save-status is-err";
        statusEl.textContent = humanizeApiError(failCode, t);
      }
      return { ok: false, status: 0, error: failCode };
    }
  }

  // Trava anti duplo-clique: no máximo 1 arm/disarm em voo.
  let toggleArmInFlight = false;
  async function handleToggleArm() {
    if (toggleArmInFlight) return "BUSY";
    toggleArmInFlight = true;
    try {
      return await handleToggleArmInner();
    } finally {
      toggleArmInFlight = false;
    }
  }

  // Retorna "OK" (armou/desarmou), "ERROR_INLINE" (erro mostrado no cfg-save-status) ou undefined (outro fluxo/modal).
  async function handleToggleArmInner() {
    triggerHaptic("medium");
    if ((appState.trialExpired || appState.dailyQuotaReached) && !appState.lifetimeUnlocked) {
      paywallDismissedTemporary = false;
      if (appState.dailyQuotaReached) paywallReasonMode = "DAILY_QUOTA";
      syncPaywallModalState();
      return;
    }

    if (!appState.armed && !appState.brokerConnected) {
      openBrokerModal(t("brokerNeedConnectBeforeArm"), true);
      return;
    }

    // Trava Obrigatória Pré-Start: o cliente DEVE confirmar sua configuração antes de ligar a IA!
    if (!appState.armed && !setupConfirmed) {
      openMandatorySetupSheet(true);
      return;
    }

    const targetArmed = !appState.armed;
    if (targetArmed && (!setupConfirmed || configDirtyByUser)) {
      // [VETO-03] Aborta imediatamente se persistConfigToServer() falhar (ex: 422)!
      const cfgRes = await persistConfigToServer();
      if (!cfgRes || !cfgRes.ok) {
        triggerHaptic("error");
        return;
      }
    }

    if (!appState.authenticated) {
      appState.armed = targetArmed;
      appState.botState = targetArmed ? "ARMED" : "DISARMED";
      renderFullHud();
      return;
    }

    const candidates = targetArmed
      ? [
          ["POST", "/at/v1/bot/arm"],
          ["POST", "/at/v1/arm"],
          ["POST", "/at/v1/bot/toggle"]
        ]
      : [
          ["POST", "/at/v1/bot/disarm"],
          ["POST", "/at/v1/disarm"],
          ["POST", "/at/v1/kill-switch"],
          ["POST", "/at/v1/bot/toggle"]
        ];

    let resp;
    try {
      resp = await apiRequestWithFallback(candidates, {
        armed: targetArmed,
        accountMode: appState.accountMode,
        explicitRealConsent: appState.explicitRealConsent
      });
    } catch (err) {
      // Sem estado "armed" otimista: o servidor não confirmou.
      triggerHaptic("error");
      const armFailCode = classifyApiFailure(err);
      if (armFailCode === "NETWORK_ERROR" || armFailCode === "TIMEOUT") {
        fetchFullState().catch(() => {}); // o servidor pode ter armado antes do corte
      }
      const failEl = getEl("cfg-save-status");
      if (failEl) {
        failEl.className = "cfg-save-status is-err";
        failEl.textContent = humanizeApiError(classifyApiFailure(err), t);
      }
      renderFullHud();
      return "ERROR_INLINE";
    }

    if (resp.ok) {
      appState.armed = targetArmed;
      appState.botState = targetArmed ? "ARMED" : "DISARMED";
      if (resp.data) applyServerStatePayload(resp.data.state || resp.data, "arm");
      triggerHaptic(targetArmed ? "success" : "light");
      renderFullHud();
      return "OK";
    }

    const errCode = String(resp.data?.error || "").toUpperCase();
    const isBrokerAuthErr =
      ["BROKER_NOT_CONNECTED", "REAUTH_REQUIRED", "BROKER_REAUTH_REQUIRED"].includes(errCode) ||
      resp.status === 401 ||
      resp.status === 412;
    const isDailyQuotaErr = errCode === "DAILY_FREE_QUOTA_REACHED";
    const isVipRealErr = errCode === "VIP_DEPOSIT_REQUIRED_FOR_REAL";
    const isTrialErr =
      ["TRIAL_EXPIRED", "TRIAL_EXPIRED_FTD_REQUIRED"].includes(errCode) ||
      (resp.status === 402 && !isDailyQuotaErr) ||
      (resp.status === 403 && errCode.includes("TRIAL"));

    if (isBrokerAuthErr) {
      appState.armed = false;
      renderFullHud();
      openBrokerModal(t("brokerNeedConnectBeforeArm"), true);
    } else if (isDailyQuotaErr || isVipRealErr) {
      if (resp.data?.depositUrl) {
        const safeUrl = sanitizeExternalUrl(resp.data.depositUrl);
        if (safeUrl) appState.depositUrl = safeUrl;
      }
      appState.armed = false;
      if (isDailyQuotaErr) appState.dailyQuotaReached = true;
      paywallDismissedTemporary = false;
      renderFullHud();
      openPaywallModalOnDemand(isDailyQuotaErr ? "DAILY_QUOTA" : "REAL_GATE");
    } else if (isTrialErr) {
      if (resp.data?.depositUrl) {
        const safeUrl = sanitizeExternalUrl(resp.data.depositUrl);
        if (safeUrl) appState.depositUrl = safeUrl;
      }
      appState.armed = false;
      appState.botState = "EXPIRED_TRIAL";
      appState.trialExpired = true;
      paywallDismissedTemporary = false;
      renderFullHud();
      syncPaywallModalState();
    } else {
      triggerHaptic("error");
      const statusEl = getEl("cfg-save-status");
      if (statusEl) {
        statusEl.className = "cfg-save-status is-err";
        statusEl.textContent = humanizeApiError(classifyApiFailure(resp), t);
      }
      renderFullHud();
      return "ERROR_INLINE";
    }
  }

  async function handleImmediateKillSwitch() {
    // Parada imediata em 1 toque (<10ms UI + disparo HTTP imediato)
    triggerHaptic("warning");
    appState.armed = false;
    appState.botState = "DISARMED";
    renderFullHud();

    if (!appState.authenticated) return;
    const statusEl = getEl("cfg-save-status");
    try {
      const resp = await apiRequestWithFallback(
        [
          ["POST", "/at/v1/kill-switch"],
          ["POST", "/at/v1/bot/kill-switch"],
          ["POST", "/at/v1/bot/disarm"],
          ["POST", "/at/v1/disarm"]
        ],
        { armed: false, reason: "USER_KILL_SWITCH" }
      );
      if (resp && resp.ok && resp.data) {
        applyServerStatePayload(resp.data.state || resp.data);
      } else {
        triggerHaptic("error");
        if (statusEl) {
          statusEl.className = "cfg-save-status is-err";
          statusEl.textContent = humanizeApiError(classifyApiFailure(resp), t);
        }
        await fetchFullState().catch(() => {});
        renderFullHud();
      }
    } catch (err) {
      triggerHaptic("error");
      if (statusEl) {
        statusEl.className = "cfg-save-status is-err";
        statusEl.textContent = humanizeApiError(classifyApiFailure(err), t);
      }
      await fetchFullState().catch(() => {});
      renderFullHud();
    }
  }

  // ============================================================================
  // MODAL DE SEGURANÇA CONTA REAL ([RT-05] STAKE <= 10% + [RT-11] CONSENT + VIP GATE)
  // ============================================================================
  function openRealModeConfirmModal() {
    triggerHaptic("warning");
    if (!appState.brokerConnected) {
      openBrokerModal(t("brokerNeedConnectBeforeArm"), true);
      return;
    }

    // Gate Estrito FREE -> VIP: usuário FREE não opera em REAL; abre Passaporte VIP Gamificado
    if (!appState.lifetimeUnlocked) {
      getEl("v2-settings-sheet")?.classList.remove("is-open");
      openPaywallModalOnDemand("REAL_GATE");
      return;
    }

    const draft = readDraftConfigFromInputs();
    const realBal = Math.max(0, Number(appState.realBalanceUsd) || 0);
    const maxSafeStake = Number((realBal * 0.1).toFixed(2));
    const pctOfReal = realBal > 0 ? (draft.stakeUsd / realBal) * 100 : 100;
    const exceedsCap = realBal <= 0 || draft.stakeUsd > maxSafeStake + 0.001;

    setTxt("val-rm-balance", formatUsd(realBal));
    const stakeCell = getEl("val-rm-stake");
    if (stakeCell) {
      stakeCell.className = `rrs-val ${exceedsCap ? "is-danger" : "is-ok"}`;
      stakeCell.textContent =
        realBal > 0
          ? `${formatUsd(draft.stakeUsd)} (${pctOfReal.toFixed(1)}%)`
          : `${formatUsd(draft.stakeUsd)} (>10%)`;
    }
    setTxt("val-rm-stopwin", formatUsd(draft.stopWinUsd, true));
    setTxt("val-rm-stoploss", `-${formatUsd(draft.stopLossUsd)}`);

    const autofixBtn = getEl("btn-rm-autofix-stake");
    if (autofixBtn) {
      if (realBal >= 10 && draft.stakeUsd > maxSafeStake + 0.001) {
        const safeAmt = Math.max(1, Math.floor(maxSafeStake * 2) / 2).toFixed(2);
        autofixBtn.textContent = t("realAutofixBtn", { amt: safeAmt });
        autofixBtn.dataset.safeStake = safeAmt;
        autofixBtn.classList.remove("is-hidden");
      } else {
        autofixBtn.classList.add("is-hidden");
      }
    }

    const chk = getEl("chk-confirm-real-risk");
    if (chk) chk.checked = false;
    const fb = getEl("real-modal-feedback");
    if (fb) fb.classList.add("is-hidden");

    const modal = getEl("real-mode-confirm-modal");
    if (modal) modal.classList.add("is-open");
  }

  function closeRealModeConfirmModal() {
    const modal = getEl("real-mode-confirm-modal");
    if (modal) modal.classList.remove("is-open");
  }

  async function confirmSwitchToRealMode() {
    const fb = getEl("real-modal-feedback");
    const showErr = (msg) => {
      triggerHaptic("error");
      if (fb) {
        fb.textContent = msg;
        fb.classList.remove("is-hidden");
      }
    };

    const draft = readDraftConfigFromInputs();
    const realBal = Math.max(0, Number(appState.realBalanceUsd) || 0);
    if (realBal <= 0) {
      showErr(t("realErrNoBalance"));
      return;
    }
    if (draft.stopWinUsd <= 0 || draft.stopLossUsd <= 0) {
      showErr(t("realErrStops"));
      return;
    }
    const maxSafeStake = Number((realBal * 0.1).toFixed(2));
    if (draft.stakeUsd > maxSafeStake + 0.001) {
      showErr(
        t("realErrStakeCap", {
          stake: draft.stakeUsd.toFixed(2),
          max: maxSafeStake.toFixed(2)
        })
      );
      return;
    }
    const chk = getEl("chk-confirm-real-risk");
    if (!chk || !chk.checked) {
      showErr(t("realErrConsent"));
      return;
    }

    const res = await persistConfigToServer({
      accountMode: "REAL",
      explicitRealConsent: true
    });
    if (res.ok) {
      triggerHaptic("success");
      closeRealModeConfirmModal();
      renderFullHud();
    } else {
      showErr(humanizeApiError(classifyApiFailure({ status: res.status || 0, data: { error: res.error } }), t));
    }
  }

  // ============================================================================
  // MODAL DE CONEXÃO / REGISTRO BINMAX (#broker-connect-modal — [RT-03] SAFE)
  // ============================================================================
  function updateBrokerConnectedSummaryModal() {
    const box = getEl("broker-connected-summary");
    if (!box) return;
    if (appState.brokerConnected) {
      box.classList.remove("is-hidden");
      setTxt("val-bcb-email", appState.brokerEmailMasked || "AES-256-GCM");
      setTxt("val-bcb-demo", formatUsd(appState.demoBalanceUsd));
      setTxt("val-bcb-real", formatUsd(appState.realBalanceUsd));
    } else {
      box.classList.add("is-hidden");
    }
  }

  function getTelegramFirstNameSafe() {
    const tg = getTgWebApp();
    const raw = tg?.initDataUnsafe?.user?.first_name || tg?.initDataUnsafe?.user?.username || "";
    const clean = String(raw || "").trim().replace(/\s+/g, " ");
    return clean ? clean.slice(0, 20) : "";
  }

  function syncOnboardingVisuals() {
    const tgName = getTelegramFirstNameSafe();
    setTxt(
      "onb-tg-instant-txt",
      tgName ? t("onbTgConnectedNamed", { name: tgName }) : t("onbTgConnected")
    );
    const regNameEl = getEl("inp-reg-name");
    if (regNameEl && !regNameEl.value && tgName) {
      regNameEl.value = tgName;
    }
    const b1 = getEl("onb-b-step1");
    if (b1) {
      b1.className = `onb-step ${appState.brokerConnected ? "is-done" : "is-current"}`;
    }
  }

  let onboardingAutoOpened = false;
  function maybeAutoOpenOnboarding() {
    if (onboardingAutoOpened || !appState.authenticated) return;
    onboardingAutoOpened = true;
    const anyModalOpen = Boolean(
      getEl("broker-connect-modal")?.classList.contains("is-open") ||
        getEl("v2-settings-sheet")?.classList.contains("is-open") ||
        getEl("ftd-paywall-modal")?.classList.contains("is-open") ||
        getEl("real-confirm-modal")?.classList.contains("is-open")
    );
    if (anyModalOpen) return;

    if (!appState.brokerConnected) {
      openBrokerModal("", false);
    } else if (!setupConfirmed && !appState.armed) {
      openMandatorySetupSheet(false);
    }
  }

  function openBrokerModal(customMessage = "", isWarn = false) {
    triggerHaptic("light");
    updateBrokerConnectedSummaryModal();
    syncOnboardingVisuals();
    const fb = getEl("broker-modal-feedback");
    if (fb) {
      fb.className = `lg-feedback${isWarn ? " is-err" : ""}`;
      fb.textContent = customMessage || t("brokerVaultNote");
    }
    const modal = getEl("broker-connect-modal");
    if (modal) modal.classList.add("is-open");
  }

  function closeBrokerModal() {
    const p1 = getEl("inp-login-password");
    const p2 = getEl("inp-reg-password");
    if (p1) p1.value = "";
    if (p2) p2.value = "";
    const modal = getEl("broker-connect-modal");
    if (modal) modal.classList.remove("is-open");
  }

  function switchBrokerModalTab(mode) {
    triggerHaptic("selection");
    const isReg = mode === "register";
    const tabConn = getEl("tab-broker-connect");
    const tabReg = getEl("tab-broker-register");
    const formConn = getEl("form-broker-connect");
    const formReg = getEl("form-broker-register");

    if (tabConn) {
      tabConn.classList.toggle("is-active", !isReg);
      tabConn.setAttribute("aria-selected", String(!isReg));
    }
    if (tabReg) {
      tabReg.classList.toggle("is-active", isReg);
      tabReg.setAttribute("aria-selected", String(isReg));
    }
    if (formConn) formConn.classList.toggle("is-hidden", isReg);
    if (formReg) formReg.classList.toggle("is-hidden", !isReg);
  }

  async function submitBrokerAuth(endpoint, payload, passwordInputEl, submitBtnEl) {
    // [RT-03] Limpa imediatamente a senha do DOM — jamais persiste em storage!
    if (passwordInputEl) passwordInputEl.value = "";

    const fb = getEl("broker-modal-feedback");
    if (fb) {
      fb.className = "lg-feedback";
      fb.textContent = t("brokerConnecting");
    }
    if (submitBtnEl) submitBtnEl.disabled = true;

    try {
      const resp = await apiRequest("POST", endpoint, payload, 30000);
      if (resp.ok) {
        triggerHaptic("success");
        appState.brokerConnected = true;
        if (resp.data) applyServerStatePayload(resp.data.state || resp.data);
        const shouldContinueToSetup = !setupConfirmed && !appState.armed;
        if (fb) {
          fb.className = "lg-feedback is-ok";
          fb.textContent = shouldContinueToSetup ? t("onbBrokerDoneOpeningSetup") : t("brokerConnectOk");
        }
        renderFullHud();
        setTimeout(() => {
          closeBrokerModal();
          if (shouldContinueToSetup) {
            openMandatorySetupSheet(false);
          }
        }, 550);
      } else {
        triggerHaptic("error");
        if (fb) {
          fb.className = "lg-feedback is-err";
          fb.textContent = humanizeApiError(classifyApiFailure(resp), t);
        }
      }
    } catch (err) {
      triggerHaptic("error");
      if (fb) {
        fb.className = "lg-feedback is-err";
        fb.textContent = humanizeApiError(classifyApiFailure(err), t);
      }
    } finally {
      if (submitBtnEl) submitBtnEl.disabled = false;
    }
  }

  // ============================================================================
  // VERIFICAÇÃO DE DEPÓSITO FTD PÓS-48H (POST /at/v1/ftd/verify)
  // ============================================================================
  async function verifyFtdActivation() {
    triggerHaptic("medium");
    const fb = getEl("ftd-paywall-feedback");
    const btn = getEl("btn-ftd-check-deposit");
    if (fb) {
      fb.className = "lg-feedback";
      fb.textContent = t("pwVerifying");
      fb.classList.remove("is-hidden");
    }
    if (btn) btn.disabled = true;

    try {
      const resp = await apiRequest("POST", "/at/v1/ftd/verify", {}, 30000);
      if (resp.data) applyServerStatePayload(resp.data.state || resp.data);

      const unlocked = Boolean(
        appState.lifetimeUnlocked ||
          appState.tier === "LIFETIME" ||
          resp.data?.lifetimeUnlocked ||
          resp.data?.ftdConfirmed
      );

      if (resp.ok && unlocked) {
        appState.lifetimeUnlocked = true;
        appState.tier = "LIFETIME";
        appState.trialExpired = false;
        triggerHaptic("success");
        soundEngine.playSettlement(true, "ftd_lifetime_unlock");
        if (fb) {
          fb.className = "lg-feedback is-ok";
          fb.textContent = t("pwVerifiedOk");
        }
        renderFullHud();
        setTimeout(() => {
          const pwModal = getEl("ftd-paywall-modal");
          if (pwModal) pwModal.classList.remove("is-open");
        }, 900);
      } else {
        triggerHaptic("warning");
        if (fb) {
          fb.className = "lg-feedback is-err";
          fb.textContent = String(resp.data?.message || t("pwVerifyPending"));
        }
      }
    } catch (_) {
      if (fb) {
        fb.className = "lg-feedback is-err";
        fb.textContent = t("pwVerifyPending");
      }
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  // ============================================================================
  // LOOP 60FPS COM VISIBILITY THROTTLING ESTRITO ([RT-09] ZERO CPU EM BACKGROUND)
  // ============================================================================
  function renderFrame60Fps(nowMs) {
    if (document.hidden) {
      rafId = 0;
      return;
    }
    if (neuralEngine) neuralEngine.render(nowMs);
    if (chartsEngine) chartsEngine.renderAll(nowMs);
    rafId = window.requestAnimationFrame(renderFrame60Fps);
  }

  function startAnimationLoop() {
    if (document.hidden || rafId) return;
    rafId = window.requestAnimationFrame(renderFrame60Fps);
  }

  function stopAnimationLoop() {
    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  // ============================================================================
  // BINDING DE EVENTOS DA UI
  // ============================================================================
  function bindUiEvents() {
    // Seletor de Idioma ES | PT | EN
    document.querySelectorAll("#header-lang-switcher .lang-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const next = normalizeLangCode(btn.getAttribute("data-lang"));
        if (!next || !SUPPORTED_LANGS.includes(next)) return;
        triggerHaptic("selection");
        activeLang = next;
        try {
          if (window.localStorage) window.localStorage.setItem(LANG_PREF_STORAGE_KEY, activeLang);
        } catch (_) {}
        topMarqueeSlots = null;
        botMarqueeSlots = null;
        applyStaticTranslations();
        renderFullHud();
      });
    });

    // Abrir Modal Conexão Binmax (incluindo Passo 1 do Checklist)
    ["broker-status-badge", "deck-broker-pill", "btn-footer-broker", "nd-step-broker"].forEach((id) => {
      const el = getEl(id);
      if (el) el.addEventListener("click", () => openBrokerModal());
    });
    getEl("btn-close-broker-modal")?.addEventListener("click", closeBrokerModal);
    getEl("tab-broker-connect")?.addEventListener("click", () => switchBrokerModalTab("connect"));
    getEl("tab-broker-register")?.addEventListener("click", () => switchBrokerModalTab("register"));

    getEl("form-broker-connect")?.addEventListener("submit", (ev) => {
      ev.preventDefault();
      const email = String(getEl("inp-login-email")?.value || "").trim();
      const passEl = getEl("inp-login-password");
      const password = String(passEl?.value || "");
      if (!email || !password) return;
      submitBrokerAuth("/at/v1/broker/connect", { email, password }, passEl, getEl("btn-submit-connect"));
    });

    getEl("form-broker-register")?.addEventListener("submit", (ev) => {
      ev.preventDefault();
      const name = String(getEl("inp-reg-name")?.value || "").trim();
      const email = String(getEl("inp-reg-email")?.value || "").trim();
      const passEl = getEl("inp-reg-password");
      const password = String(passEl?.value || "");
      const country = String(getEl("inp-reg-country")?.value || "MX").toUpperCase();
      if (!name || !email || password.length < 6) return;
      submitBrokerAuth(
        "/at/v1/broker/register",
        { name, fullName: name, email, password, country, currency: "USD" },
        passEl,
        getEl("btn-submit-register")
      );
    });

    // Deck Tático: Armar / Pausar & Kill-Switch 1-Toque
    getEl("btn-toggle-arm")?.addEventListener("click", handleToggleArm);
    getEl("btn-kill-switch")?.addEventListener("click", handleImmediateKillSwitch);

    // Chaveamento Blindado DEMO vs REAL
    getEl("btn-mode-demo")?.addEventListener("click", async () => {
      if (appState.accountMode === "DEMO") return;
      triggerHaptic("selection");
      await persistConfigToServer({ accountMode: "DEMO" });
    });

    getEl("btn-mode-real")?.addEventListener("click", () => {
      if (appState.accountMode === "REAL") return;
      openRealModeConfirmModal();
    });

    getEl("btn-close-real-modal")?.addEventListener("click", closeRealModeConfirmModal);
    getEl("btn-cancel-real-mode")?.addEventListener("click", closeRealModeConfirmModal);
    getEl("btn-confirm-real-mode")?.addEventListener("click", confirmSwitchToRealMode);
    getEl("btn-rm-autofix-stake")?.addEventListener("click", (ev) => {
      const safeVal = Number(ev.currentTarget?.dataset?.safeStake || 1);
      const stakeInp = getEl("cfg-stake");
      if (stakeInp) stakeInp.value = safeVal.toFixed(2);
      highlightSelectedStakeChip(safeVal);
      openRealModeConfirmModal();
    });

    // Chips rápidos de Stake ($1, $2.50, $5, $10), Martingale (OFF / 1G / 2G) & Auto-Save
    document.querySelectorAll(".stake-chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        triggerHaptic("selection");
        configDirtyByUser = true;
        const val = Number(chip.getAttribute("data-stake")) || 2.5;
        const inp = getEl("cfg-stake");
        if (inp) inp.value = val.toFixed(2);
        highlightSelectedStakeChip(val);
        refreshDraftGalePreview();
        scheduleAutoSaveConfig();
      });
    });

    document.querySelectorAll(".gale-step-chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        triggerHaptic("selection");
        configDirtyByUser = true;
        const steps = Math.max(0, Math.min(2, Math.trunc(Number(chip.getAttribute("data-gale-steps")) || 0)));
        highlightSelectedGaleStep(steps);
        refreshDraftGalePreview();
        scheduleAutoSaveConfig();
      });
    });

    getEl("cfg-stake")?.addEventListener("input", () => {
      refreshDraftGalePreview();
    });

    ["cfg-stake", "cfg-gale-factor", "cfg-stop-win", "cfg-stop-loss", "cfg-min-conf", "cfg-asset", "cfg-strategy", "cfg-timeframe"].forEach((id) => {
      const el = getEl(id);
      if (!el) return;
      el.addEventListener("change", () => {
        configDirtyByUser = true;
        if (id === "cfg-stake") highlightSelectedStakeChip(el.value);
        if (id === "cfg-stake" || id === "cfg-gale-factor") refreshDraftGalePreview();
        if (id === "cfg-asset" || id === "cfg-strategy") updateStrategyVolWarning();
        scheduleAutoSaveConfig();
      });
    });

    getEl("btn-save-config")?.addEventListener("click", async () => {
      triggerHaptic("light");
      if (autoSaveTimer) {
        clearTimeout(autoSaveTimer);
        autoSaveTimer = null;
      }
      const res = await persistConfigToServer({ markSetupConfirmed: true });
      if (res && res.ok) {
        setTimeout(() => {
          getEl("v2-settings-sheet")?.classList.remove("is-open");
        }, 220);
      }
    });

    getEl("btn-save-and-arm")?.addEventListener("click", async () => {
      triggerHaptic("medium");
      if (autoSaveTimer) {
        clearTimeout(autoSaveTimer);
        autoSaveTimer = null;
      }
      const res = await persistConfigToServer({ markSetupConfirmed: true });
      if (res && res.ok) {
        let armOutcome;
        if (!appState.armed) {
          armOutcome = await handleToggleArm();
        }
        // Em erro inline o sheet permanece aberto para o usuário ler a causa.
        if (armOutcome !== "ERROR_INLINE" && armOutcome !== "BUSY") {
          getEl("v2-settings-sheet")?.classList.remove("is-open");
        }
      }
    });

    // Modal / Sheet de Configuração Obrigatória (Abrir / Fechar)
    ["btn-open-settings-drawer", "nd-step-setup"].forEach((id) => {
      getEl(id)?.addEventListener("click", () => openMandatorySetupSheet(false));
    });
    getEl("btn-close-settings-drawer")?.addEventListener("click", () => {
      getEl("v2-settings-sheet")?.classList.remove("is-open");
    });
    getEl("v2-settings-sheet")?.addEventListener("click", (ev) => {
      if (ev.target && ev.target.id === "v2-settings-sheet") {
        ev.currentTarget.classList.remove("is-open");
      }
    });

    // Escada de 3 Bancas no Paywall ($10 / $25 / $50+)
    document.querySelectorAll("#v2-ftd-tiers .v2-tier-btn").forEach((tierBtn) => {
      tierBtn.addEventListener("click", () => {
        triggerHaptic("selection");
        const amt = Number(tierBtn.getAttribute("data-deposit")) || 25;
        selectedDepositTierUsd = amt;
        document.querySelectorAll("#v2-ftd-tiers .v2-tier-btn").forEach((b) => {
          const bAmt = Number(b.getAttribute("data-deposit")) || 0;
          b.classList.toggle("is-recommended", bAmt === amt);
          b.classList.toggle("is-selected-tier", bAmt === amt);
        });
      });
    });

    // CTAs de Conversão FREE -> VIP ($10+) & Hub Exclusivo do Membro VIP
    getEl("ftd-bar-cta-link")?.addEventListener("click", () => {
      if (appState.accountMode === "REAL") {
        openVipHubOnDemand();
        return;
      }
      if (appState.lifetimeUnlocked && appState.realBalanceUsd > 0) {
        openRealModeConfirmModal();
      } else if (appState.lifetimeUnlocked) {
        openVipHubOnDemand();
      } else {
        openPaywallModalOnDemand();
      }
    });
    getEl("ftd-strategic-bar")?.addEventListener("click", () => {
      if (appState.lifetimeUnlocked) {
        openVipHubOnDemand();
      } else {
        openPaywallModalOnDemand(appState.dailyQuotaReached ? "DAILY_QUOTA" : "");
      }
    });
    getEl("ftd-toast-cta")?.addEventListener("click", () => {
      getEl("ftd-winstreak-toast")?.classList.remove("is-visible");
      openPaywallModalOnDemand("REAL_GATE");
    });
    getEl("ftd-toast-close")?.addEventListener("click", () => {
      getEl("ftd-winstreak-toast")?.classList.remove("is-visible");
    });
    getEl("license-status-badge")?.addEventListener("click", () => {
      if (appState.lifetimeUnlocked) {
        openVipHubOnDemand();
      } else if (appState.trialExpired) {
        paywallDismissedTemporary = false;
        syncPaywallModalState();
      } else {
        openPaywallModalOnDemand(appState.dailyQuotaReached ? "DAILY_QUOTA" : "");
      }
    });
    getEl("btn-close-paywall-modal")?.addEventListener("click", () => {
      if (appState.trialExpired && !appState.lifetimeUnlocked) return;
      manualPaywallOpen = false;
      vipHubManualOpen = false;
      if (appState.dailyQuotaReached && !appState.lifetimeUnlocked) {
        paywallDismissedTemporary = true;
      }
      getEl("ftd-paywall-modal")?.classList.remove("is-open");
    });

    getEl("btn-ftd-deposit-now")?.addEventListener("click", () => {
      const targetUrl = buildTierDepositUrl(appState.depositUrl, selectedDepositTierUsd);
      openExternalDepositLink(targetUrl);
    });
    getEl("btn-ftd-check-deposit")?.addEventListener("click", verifyFtdActivation);

    // Ações do Hub Exclusivo do Membro VIP (#vip-unlocked-hub-section)
    const showVipHubMsg = (msg) => {
      const fb = getEl("vip-hub-feedback");
      if (fb) {
        fb.className = "lg-feedback is-ok";
        fb.textContent = msg;
        fb.classList.remove("is-hidden");
      }
    };
    getEl("btn-vip-go-real")?.addEventListener("click", () => {
      vipHubManualOpen = false;
      getEl("ftd-paywall-modal")?.classList.remove("is-open");
      if (appState.accountMode === "REAL") {
        openMandatorySetupSheet(false);
      } else {
        openRealModeConfirmModal();
      }
    });
    getEl("btn-vip-open-leverage")?.addEventListener("click", () => {
      if (appState.vipLeverageUrl) {
        openExternalDepositLink(appState.vipLeverageUrl);
      } else {
        triggerHaptic("light");
        showVipHubMsg(t("vipLinkPendingMsg"));
      }
    });
    getEl("btn-vip-open-group")?.addEventListener("click", () => {
      if (appState.vipGroupUrl) {
        openExternalDepositLink(appState.vipGroupUrl);
      } else {
        triggerHaptic("light");
        showVipHubMsg(t("vipLinkPendingMsg"));
      }
    });
    getEl("btn-vip-topup")?.addEventListener("click", () => {
      const targetUrl = buildTierDepositUrl(appState.depositUrl, 25);
      openExternalDepositLink(targetUrl);
    });

    // Som & Resync (Preservando ícone SVG!)
    getEl("btn-sound-toggle")?.addEventListener("click", () => {
      const muted = soundEngine.toggleMute();
      getEl("btn-sound-toggle")?.classList.toggle("is-muted", Boolean(muted));
    });

    getEl("btn-reset-cycle")?.addEventListener("click", async () => {
      triggerHaptic("light");
      await fetchFullState();
      if (!sseInstance) connectRealtimeSseStream();
    });

    // Visibility Throttling, Sliding Refresh (<20m) & Resync Imediato ([RT-09] / [VETO-05])
    document.addEventListener("visibilitychange", async () => {
      if (document.hidden) {
        stopAnimationLoop();
      } else {
        startAnimationLoop();
        if (appState.authenticated) {
          await refreshSessionTokenIfNeeded(false);
          await fetchFullState();
          if (!sseInstance || sseInstance.readyState === EventSource.CLOSED) {
            connectRealtimeSseStream();
          }
        }
      }
    });

    window.addEventListener("beforeunload", () => {
      stopAnimationLoop();
      closeSseCleanly();
    });
  }

  function scheduleAutoSaveConfig() {
    if (autoSaveTimer) clearTimeout(autoSaveTimer);
    autoSaveTimer = setTimeout(() => {
      autoSaveTimer = null;
      persistConfigToServer();
    }, 650);
  }

  // ============================================================================
  // BOOTSTRAP DO MINI-APP
  // ============================================================================
  let connectBackendPromise = null;
  async function tryConnectBackendSession() {
    if (appState.authenticated) return true;
    if (connectBackendPromise) return connectBackendPromise;
    connectBackendPromise = (async () => {
      try {
        const authed = await authenticateTelegramSession();
        if (authed) {
          await fetchFullState();
          maybeAutoOpenOnboarding();
          await connectRealtimeSseStream();
          return true;
        }
        return false;
      } finally {
        connectBackendPromise = null;
      }
    })();
    return connectBackendPromise;
  }

  async function bootstrapMiniApp() {
    initTelegramWebApp();
    applyStaticTranslations();
    syncConfigInputsFromState();
    bindUiEvents();
    renderFullHud();
    startAnimationLoop();

    // [VETO-05] Caso telegram-web-app.js (async) termine de carregar após o boot inicial
    const tgScriptEl = document.getElementById("bmx-tg-webapp-sdk");
    if (tgScriptEl && !getTgWebApp()) {
      tgScriptEl.addEventListener(
        "load",
        async () => {
          initTelegramWebApp();
          const detected = detectInitialLanguage();
          if (detected && detected !== activeLang) {
            activeLang = detected;
            topMarqueeSlots = null;
            botMarqueeSlots = null;
            applyStaticTranslations();
            renderFullHud();
          }
          await tryConnectBackendSession();
        },
        { once: true }
      );
    }

    // Tick de 1s para relógio UTC, contagem :00, barra FTD 48h e Area Budget
    setInterval(() => {
      if (document.hidden) return;
      updateTimersAndPhaseBanner();
      if (chartsEngine) {
        const hasOpen = appState.executions.some((e) => e.status === "OPEN" || e.status === "DISPATCHING");
        chartsEngine.stepAreaBudget(hasOpen);
      }
    }, 1000);

    // [VETO-05] Sliding Session Refresh a cada 45 minutos para manter sessão viva > 2h
    setInterval(() => {
      if (appState.authenticated) {
        refreshSessionTokenIfNeeded(true);
      }
    }, 45 * 60 * 1000);

    await tryConnectBackendSession();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootstrapMiniApp, { once: true });
  } else {
    bootstrapMiniApp();
  }
})();
