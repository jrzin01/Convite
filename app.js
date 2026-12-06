/**
 * ============================================================
 * LÓGICA PRINCIPAL DO SITE DE CONVITE
 * Todas as mensagens e textos são lidos de CONFIG (config.js).
 * ============================================================
 */
document.addEventListener("DOMContentLoaded", () => {
  const SESSION_KEY = "romantic_invite_state_v1";

  // Estado salvo durante a sessão
  const state = loadSessionState() || {
    currentStep: 0,
    accepted: false,
    timePeriod: "",
    specificTime: "",
    selectedDateISO: "",
    dateFlexible: false,
    dateTypeId: "",
    notes: ""
  };

  /* ----------------------------------------------------------
     1. INICIALIZAÇÃO DA MOLDURA FLORAL E TEXTOS VIA CONFIG
     ---------------------------------------------------------- */
  cloneCornerFlorals();
  populateTextsFromConfig();

  /* ----------------------------------------------------------
     2. EFEITOS VISUAIS EM CANVAS (PÉTALAS, BRILHOS, CORAÇÕES)
     ---------------------------------------------------------- */
  const effects = initCanvasEffects();

  /* ----------------------------------------------------------
     3. MÚSICA INSTRUMENTAL OPCIONAL (WEB AUDIO API)
     ---------------------------------------------------------- */
  const musicController = initMusicPlayer();

  /* ----------------------------------------------------------
     4. NAVEGAÇÃO ENTRE ETAPAS & PERSISTÊNCIA NA SESSÃO
     ---------------------------------------------------------- */
  const stepPanels = document.querySelectorAll(".step-panel");
  const stepIndicator = document.getElementById("step-indicator");
  const stepDots = document.querySelectorAll(".step-dot");

  function saveState() {
    try {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(state));
    } catch (_) {
      // Ignora caso sessionStorage esteja indisponível
    }
  }

  function loadSessionState() {
    try {
      const raw = sessionStorage.getItem(SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (_) {
      return null;
    }
  }

  function goToStep(stepNumber) {
    state.currentStep = stepNumber;
    saveState();

    stepPanels.forEach((panel) => panel.classList.remove("active"));
    const targetPanel = document.getElementById(`step-${stepNumber}`);
    if (targetPanel) {
      targetPanel.classList.add("active");
    }

    // Atualiza indicador de progresso nas etapas de planejamento (2 a 5)
    if (stepNumber >= 2 && stepNumber <= 5) {
      stepIndicator.classList.remove("hidden");
      stepDots.forEach((dot) => {
        const dotStep = Number(dot.dataset.step);
        dot.classList.toggle("active", dotStep === stepNumber);
        dot.classList.toggle("done", dotStep < stepNumber);
      });
    } else {
      stepIndicator.classList.add("hidden");
    }

    // Oculta o botão NÃO se sair da tela inicial
    if (stepNumber !== 0) {
      btnNo.style.display = "none";
      teaseToast.classList.remove("visible");
    } else {
      btnNo.style.display = "inline-flex";
    }

    // Efeitos especiais nas telas de celebração e resumo final
    if (stepNumber === 1) {
      effects.triggerHeartsCelebration();
    } else if (stepNumber === 6) {
      renderSummary();
      effects.triggerFinalSparkleWave();
    }

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // Botões "Voltar" presentes nas etapas
  document.querySelectorAll(".btn-back").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = Number(btn.dataset.target);
      goToStep(target);
    });
  });

  /* ----------------------------------------------------------
     5. ETAPA 0: BOTÃO SIM & BOTÃO NÃO QUE FOGE
     ---------------------------------------------------------- */
  const btnYes = document.getElementById("btn-yes");
  const btnNo = document.getElementById("btn-no");
  const btnNoPlaceholder = document.getElementById("btn-no-placeholder");
  const teaseToast = document.getElementById("tease-toast");

  let lastNoMessageIndex = -1;
  let toastTimeout = null;
  let hasNoEscaped = false;
  let lastEscapeTimestamp = 0;

  btnYes.addEventListener("click", () => {
    state.accepted = true;
    saveState();

    goToStep(1);

    // Inicia barra de transição suave e avança após alguns segundos
    const loader = document.querySelector(".transition-loader");
    loader.classList.remove("running");
    void loader.offsetWidth;
    loader.classList.add("running");

    // Inicia a música suavemente caso ainda não esteja ligada
    if (!musicController.isPlaying()) {
      musicController.start();
    }

    setTimeout(() => {
      // Só avança automaticamente se ainda estiver na tela de celebração
      if (state.currentStep === 1) {
        goToStep(2);
      }
    }, 3200);
  });

  function getRandomNoMessage() {
    const list = CONFIG.mensagensNao || [];
    if (!list.length) return "";
    if (list.length === 1) return list[0];
    let idx;
    do {
      idx = Math.floor(Math.random() * list.length);
    } while (idx === lastNoMessageIndex);
    lastNoMessageIndex = idx;
    return list[idx];
  }

  function showTeaseMessage(btnX, btnY, btnW, btnH) {
    const msg = getRandomNoMessage();
    if (!msg) return;

    teaseToast.textContent = msg;
    teaseToast.classList.remove("visible");

    const rect = teaseToast.getBoundingClientRect();
    const toastW = rect.width || 210;
    const toastH = rect.height || 40;
    const pad = 12;

    let left = btnX + btnW / 2 - toastW / 2;
    left = Math.max(pad, Math.min(window.innerWidth - toastW - pad, left));

    let top = btnY - toastH - 12;
    if (top < pad) {
      top = btnY + btnH + 12;
    }
    if (top + toastH > window.innerHeight - pad) {
      top = window.innerHeight - toastH - pad;
    }

    teaseToast.style.left = `${left}px`;
    teaseToast.style.top = `${top}px`;

    void teaseToast.offsetWidth;
    teaseToast.classList.add("visible");

    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
      teaseToast.classList.remove("visible");
    }, 2200);
  }

  function moveNoButtonAway(event) {
    if (event) {
      event.preventDefault();
      event.stopPropagation();
    }

    const now = Date.now();
    if (now - lastEscapeTimestamp < 90) return;
    lastEscapeTimestamp = now;

    const rect = btnNo.getBoundingClientRect();

    if (!hasNoEscaped) {
      hasNoEscaped = true;
      btnNoPlaceholder.classList.add("active");
      btnNo.style.left = `${rect.left}px`;
      btnNo.style.top = `${rect.top}px`;
      btnNo.classList.add("escaped");
      document.body.appendChild(btnNo);
      void btnNo.offsetWidth;
    }

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const margin = 18;
    const topSafe = 66;

    const maxX = Math.max(margin, vw - rect.width - margin);
    const maxY = Math.max(topSafe, vh - rect.height - margin);

    let newX, newY;
    let tries = 0;
    do {
      newX = margin + Math.random() * (maxX - margin);
      newY = topSafe + Math.random() * (maxY - topSafe);
      tries++;
    } while (
      tries < 12 &&
      Math.hypot(newX - rect.left, newY - rect.top) < Math.min(vw, vh) * 0.24
    );

    newX = Math.max(margin, Math.min(maxX, newX));
    newY = Math.max(topSafe, Math.min(maxY, newY));

    btnNo.style.left = `${newX}px`;
    btnNo.style.top = `${newY}px`;

    showTeaseMessage(newX, newY, rect.width, rect.height);
  }

  btnNo.addEventListener("mouseenter", moveNoButtonAway);
  btnNo.addEventListener("touchstart", moveNoButtonAway, { passive: false });
  btnNo.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "mouse") moveNoButtonAway(e);
  });
  btnNo.addEventListener("click", moveNoButtonAway);

  window.addEventListener("resize", () => {
    if (!hasNoEscaped || state.currentStep !== 0) return;
    const rect = btnNo.getBoundingClientRect();
    const margin = 16;
    btnNo.style.left = `${Math.max(margin, Math.min(window.innerWidth - rect.width - margin, rect.left))}px`;
    btnNo.style.top = `${Math.max(margin, Math.min(window.innerHeight - rect.height - margin, rect.top))}px`;
  });

  /* ----------------------------------------------------------
     6. ETAPA 2: ESCOLHA DO HORÁRIO
     ---------------------------------------------------------- */
  const timeOptionsContainer = document.getElementById("time-options");
  const specificTimeInput = document.getElementById("specific-time-input");
  const btnNextTime = document.getElementById("btn-next-time");

  function renderTimeOptions() {
    timeOptionsContainer.innerHTML = "";
    CONFIG.horario.opcoes.forEach((opt) => {
      const card = document.createElement("button");
      card.type = "button";
      card.className = "option-card";
      if (state.timePeriod === opt.id) card.classList.add("selected");

      card.innerHTML = `
        <span class="option-card-title">${opt.label}</span>
        <span class="option-card-sub">${opt.detalhe}</span>
      `;

      card.addEventListener("click", () => {
        state.timePeriod = opt.id;
        saveState();
        renderTimeOptions();
        validateTimeStep();
      });

      timeOptionsContainer.appendChild(card);
    });
  }

  specificTimeInput.value = state.specificTime || "";
  specificTimeInput.addEventListener("input", () => {
    state.specificTime = specificTimeInput.value.trim();
    saveState();
    validateTimeStep();
  });

  function validateTimeStep() {
    btnNextTime.disabled = !(state.timePeriod || state.specificTime);
  }

  btnNextTime.addEventListener("click", () => goToStep(3));
  renderTimeOptions();
  validateTimeStep();

  /* ----------------------------------------------------------
     7. ETAPA 3: CALENDÁRIO INTERATIVO + OPÇÃO FLEXÍVEL
     ---------------------------------------------------------- */
  const calPrev = document.getElementById("cal-prev");
  const calNext = document.getElementById("cal-next");
  const calMonthLabel = document.getElementById("cal-month-label");
  const calDaysGrid = document.getElementById("calendar-days");
  const btnFlexibleDate = document.getElementById("btn-flexible-date");
  const btnNextDate = document.getElementById("btn-next-date");

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  let viewYear = today.getFullYear();
  let viewMonth = today.getMonth();

  // Se já houver uma data salva, abre o calendário no mês correspondente
  if (state.selectedDateISO) {
    const saved = parseISODate(state.selectedDateISO);
    if (saved && saved >= today) {
      viewYear = saved.getFullYear();
      viewMonth = saved.getMonth();
    }
  }

  function toISODate(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  function parseISODate(iso) {
    if (!iso) return null;
    const [y, m, d] = iso.split("-").map(Number);
    return new Date(y, m - 1, d);
  }

  function renderCalendar() {
    const monthFormatter = new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric" });
    calMonthLabel.textContent = monthFormatter.format(new Date(viewYear, viewMonth, 1));

    // Impede navegar para meses anteriores ao atual
    const isCurrentMonth = viewYear === today.getFullYear() && viewMonth === today.getMonth();
    calPrev.disabled = isCurrentMonth;

    calDaysGrid.innerHTML = "";

    const firstDayWeekday = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

    for (let i = 0; i < firstDayWeekday; i++) {
      const empty = document.createElement("span");
      empty.className = "cal-day empty";
      calDaysGrid.appendChild(empty);
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const dateObj = new Date(viewYear, viewMonth, day);
      const iso = toISODate(dateObj);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "cal-day";
      btn.textContent = day;

      // Bloqueia datas passadas (mantém hoje e datas futuras disponíveis)
      if (dateObj < today) {
        btn.disabled = true;
      }

      if (iso === toISODate(today)) {
        btn.classList.add("today");
      }

      if (!state.dateFlexible && state.selectedDateISO === iso) {
        btn.classList.add("selected");
      }

      btn.addEventListener("click", () => {
        state.selectedDateISO = iso;
        state.dateFlexible = false;
        saveState();
        updateDateStepUI();
      });

      calDaysGrid.appendChild(btn);
    }
  }

  function updateDateStepUI() {
    btnFlexibleDate.classList.toggle("selected", state.dateFlexible);
    renderCalendar();
    btnNextDate.disabled = !(state.dateFlexible || state.selectedDateISO);
  }

  calPrev.addEventListener("click", () => {
    if (viewMonth === 0) {
      viewMonth = 11;
      viewYear--;
    } else {
      viewMonth--;
    }
    renderCalendar();
  });

  calNext.addEventListener("click", () => {
    if (viewMonth === 11) {
      viewMonth = 0;
      viewYear++;
    } else {
      viewMonth++;
    }
    renderCalendar();
  });

  btnFlexibleDate.addEventListener("click", () => {
    state.dateFlexible = !state.dateFlexible;
    if (state.dateFlexible) {
      state.selectedDateISO = "";
    }
    saveState();
    updateDateStepUI();
  });

  btnNextDate.addEventListener("click", () => goToStep(4));
  updateDateStepUI();

  /* ----------------------------------------------------------
     8. ETAPA 4: TIPO DE ENCONTRO (COM ILUSTRAÇÕES ELEGANTES)
     ---------------------------------------------------------- */
  const dateTypeContainer = document.getElementById("date-type-options");
  const btnNextType = document.getElementById("btn-next-type");

  const typeIllustrations = {
    jantar: `<svg class="type-illustration" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
      <path d="M16 7v11a5 5 0 0 0 5 5h0a5 5 0 0 0 5-5V7"/>
      <path d="M21 23v18M16 41h10"/>
      <path d="M33 7v34M33 7c3 4 3 10 0 14"/>
    </svg>`,
    "ar-livre": `<svg class="type-illustration" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="34" cy="13" r="4.5"/>
      <path d="M9 36c6-9 14-14 23-14 4 0 8 1 11 3"/>
      <path d="M18 29c0-8 5-14 5-14s5 6 5 14"/>
      <path d="M6 39h36"/>
    </svg>`,
    cafe: `<svg class="type-illustration" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
      <path d="M11 20h20v9a10 10 0 0 1-10 10h0a10 10 0 0 1-10-10v-9z"/>
      <path d="M31 22h3a4 4 0 0 1 0 8h-3"/>
      <path d="M9 41h24"/>
      <path d="M17 14c0-2 2-3 2-5M23 14c0-2 2-3 2-5"/>
    </svg>`,
    divertido: `<svg class="type-illustration" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="24" cy="23" r="13"/>
      <path d="M24 10v26M11 23h26M15 14l18 18M33 14L15 32"/>
      <path d="M16 40l8-11 8 11"/>
    </svg>`,
    surpresa: `<svg class="type-illustration" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
      <rect x="9" y="20" width="30" height="20" rx="2"/>
      <path d="M7 15h34v5H7z"/>
      <path d="M24 15v25"/>
      <path d="M24 15c-4-6-10-5-10-1s6 1 10 1zm0 0c4-6 10-5 10-1s-6 1-10 1z"/>
    </svg>`
  };

  function renderDateTypes() {
    dateTypeContainer.innerHTML = "";
    CONFIG.tipoEncontro.opcoes.forEach((opt) => {
      const card = document.createElement("button");
      card.type = "button";
      card.className = "type-card";
      if (state.dateTypeId === opt.id) card.classList.add("selected");

      card.innerHTML = `
        ${typeIllustrations[opt.id] || ""}
        <span class="type-card-title">${opt.titulo}</span>
        <span class="type-card-desc">${opt.descricao}</span>
      `;

      card.addEventListener("click", () => {
        state.dateTypeId = opt.id;
        saveState();
        renderDateTypes();
        btnNextType.disabled = false;
      });

      dateTypeContainer.appendChild(card);
    });

    btnNextType.disabled = !state.dateTypeId;
  }

  btnNextType.addEventListener("click", () => goToStep(5));
  renderDateTypes();

  /* ----------------------------------------------------------
     9. ETAPA 5: PERGUNTA PERSONALIZADA
     ---------------------------------------------------------- */
  const notesTextarea = document.getElementById("notes-textarea");
  const btnConfirmAll = document.getElementById("btn-confirm-all");

  notesTextarea.value = state.notes || "";
  notesTextarea.addEventListener("input", () => {
    state.notes = notesTextarea.value;
    saveState();
  });

  saveState();
  });

  btnConfirmAll.addEventListener("click", () => {
    state.notes = notesTextarea.value.trim();
    saveState();
    goToStep(6);
  });

  /* ----------------------------------------------------------
     10. ETAPA 6: RENDERIZAÇÃO DO RESUMO FINAL
     ---------------------------------------------------------- */
  function renderSummary() {
    // Dia
    let diaTexto = CONFIG.dia.opcaoFlexivel;
    if (!state.dateFlexible && state.selectedDateISO) {
      const d = parseISODate(state.selectedDateISO);
      diaTexto = new Intl.DateTimeFormat("pt-BR", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric"
      }).format(d);
      diaTexto = diaTexto.charAt(0).toUpperCase() + diaTexto.slice(1);
    }

    // Horário
    const periodObj = CONFIG.horario.opcoes.find((o) => o.id === state.timePeriod);
    let horarioTexto = periodObj ? periodObj.label : "";
    if (state.specificTime) {
      horarioTexto = horarioTexto
        ? `${horarioTexto} — ${state.specificTime}`
        : state.specificTime;
    }

    // Tipo de encontro
    const typeObj = CONFIG.tipoEncontro.opcoes.find((o) => o.id === state.dateTypeId);
    const tipoTexto = typeObj ? typeObj.titulo : "";

    // Observações
    const obsTexto = state.notes ? state.notes : CONFIG.resumo.semObservacoes;

    document.getElementById("val-summary-dia").textContent = diaTexto;
    document.getElementById("val-summary-horario").textContent = horarioTexto;
    document.getElementById("val-summary-tipo").textContent = tipoTexto;
    document.getElementById("val-summary-obs").textContent = obsTexto;
  }

  /* ----------------------------------------------------------
     RESTAURA A ETAPA SALVA SE RECARREGAR A PÁGINA NA SESSÃO
     ---------------------------------------------------------- */
  if (state.currentStep && state.currentStep > 0) {
    // Se estava na transição de celebração, vai direto ao planejamento
    const initialStep = state.currentStep === 1 ? 2 : state.currentStep;
    goToStep(initialStep);
  }

  /* ----------------------------------------------------------
     FUNÇÕES AUXILIARES: PREENCHIMENTO DO CONFIG & FLORES
     ---------------------------------------------------------- */
  function formatText(template) {
    return template
      .replace(/\{nomeGarota\}/g, CONFIG.nomeGarota)
      .replace(/\{nomeRemetente\}/g, CONFIG.nomeRemetente);
  }

  function populateTextsFromConfig() {
    document.getElementById("greeting-text").textContent = formatText(CONFIG.saudacaoInicial);
    document.getElementById("subtitle-text").textContent = formatText(CONFIG.subtituloConvite);
    document.getElementById("main-question-text").textContent = formatText(CONFIG.mensagemConvite);
    document.getElementById("btn-yes").textContent = CONFIG.textoBotaoSim;
    document.getElementById("btn-no").textContent = CONFIG.textoBotaoNao;
    document.getElementById("sender-signature").textContent = formatText(CONFIG.resumo.assinatura);

    document.getElementById("accepted-message").textContent = formatText(CONFIG.mensagemAceitou);
    document.getElementById("accepted-subtitle").textContent = formatText(CONFIG.subtituloAceitou);

    document.getElementById("time-title").textContent = CONFIG.horario.titulo;
    document.getElementById("specific-time-label").textContent = CONFIG.horario.labelHorarioEspecifico;
    document.getElementById("specific-time-input").placeholder = CONFIG.horario.placeholderHorarioEspecifico;

    document.getElementById("date-title").textContent = CONFIG.dia.titulo;
    document.getElementById("btn-flexible-date").textContent = CONFIG.dia.opcaoFlexivel;

    document.getElementById("type-title").textContent = CONFIG.tipoEncontro.titulo;

    document.getElementById("notes-title").textContent = CONFIG.observacoes.titulo;
    document.getElementById("notes-subtitle").textContent = CONFIG.observacoes.subtitulo;
    document.getElementById("notes-textarea").placeholder = CONFIG.observacoes.placeholder;
    document.getElementById("btn-confirm-all").textContent = CONFIG.observacoes.textoBotaoConfirmar;

    document.getElementById("summary-title").textContent = CONFIG.resumo.titulo;
    document.getElementById("label-summary-dia").textContent = CONFIG.resumo.labels.dia;
    document.getElementById("label-summary-horario").textContent = CONFIG.resumo.labels.horario;
    document.getElementById("label-summary-tipo").textContent = CONFIG.resumo.labels.tipo;
    document.getElementById("
    // Dia
    let diaTexto = CONFIG.dia.opcaoFlexivel;
    if (!state.dateFlexible && state.selectedDateISO) {
      const d = parseISODate(state.selectedDateISO);
      diaTexto = new Intl.DateTimeFormat("pt-BR", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric"
      }).format(d);
      diaTexto = diaTexto.charAt(0).toUpperCase() + diaTexto.slice(1);
    }

    // Horário
    const periodObj = CONFIG.horario.opcoes.find((o) => o.id === state.timePeriod);
    let horarioTexto = periodObj ? periodObj.label : "";
    if (state.specificTime) {
      horarioTexto = horarioTexto
        ? `${horarioTexto} — ${state.specificTime}`
        : state.specificTime;
    }

    // Tipo de encontro
    const typeObj = CONFIG.tipoEncontro.opcoes.find((o) => o.id === state.dateTypeId);
    const tipoTexto = typeObj ? typeObj.titulo : "";

    // Observações
    const obsTexto = state.notes ? state.notes : CONFIG.resumo.semObservacoes;

    document.getElementById("val-summary-dia").textContent = diaTexto;
    document.getElementById("val-summary-horario").textContent = horarioTexto;
    document.getElementById("val-summary-tipo").textContent = tipoTexto;
    document.getElementById("val-summary-obs").textContent = obsTexto;
  }

  /* ----------------------------------------------------------
     RESTAURA A ETAPA SALVA SE RECARREGAR A PÁGINA NA SESSÃO
     ---------------------------------------------------------- */
  if (state.currentStep && state.currentStep > 0) {
    // Se estava na transição de celebração, vai direto ao planejamento
    const initialStep = state.currentStep === 1 ? 2 : state.currentStep;
    goToStep(initialStep);
  }

  /* ----------------------------------------------------------
     FUNÇÕES AUXILIARES: PREENCHIMENTO DO CONFIG & FLORES
     ---------------------------------------------------------- */
  function formatText(template) {
    return template
      .replace(/\{nomeGarota\}/g, CONFIG.nomeGarota)
      .replace(/\{nomeRemetente\}/g, CONFIG.nomeRemetente);
  }

  function populateTextsFromConfig() {
    document.getElementById("greeting-text").textContent = formatText(CONFIG.saudacaoInicial);
    document.getElementById("subtitle-text").textContent = formatText(CONFIG.subtituloConvite);
    document.getElementById("main-question-text").textContent = formatText(CONFIG.mensagemConvite);
    document.getElementById("btn-yes").textContent = CONFIG.textoBotaoSim;
    document.getElementById("btn-no").textContent = CONFIG.textoBotaoNao;
    document.getElementById("sender-signature").textContent = formatText(CONFIG.resumo.assinatura);

    document.getElementById("accepted-message").textContent = formatText(CONFIG.mensagemAceitou);
    document.getElementById("accepted-subtitle").textContent = formatText(CONFIG.subtituloAceitou);

    document.getElementById("time-title").textContent = CONFIG.horario.titulo;
    document.getElementById("specific-time-label").textContent = CONFIG.horario.labelHorarioEspecifico;
    document.getElementById("specific-time-input").placeholder = CONFIG.horario.placeholderHorarioEspecifico;

    document.getElementById("date-title").textContent = CONFIG.dia.titulo;
    document.getElementById("btn-flexible-date").textContent = CONFIG.dia.opcaoFlexivel;

    document.getElementById("type-title").textContent = CONFIG.tipoEncontro.titulo;

    document.getElementById("notes-title").textContent = CONFIG.observacoes.titulo;
    document.getElementById("notes-subtitle").textContent = CONFIG.observacoes.subtitulo;
    document.getElementById("notes-textarea").placeholder = CONFIG.observacoes.placeholder;
    document.getElementById("btn-confirm-all").textContent = CONFIG.observacoes.textoBotaoConfirmar;

    document.getElementById("summary-title").textContent = CONFIG.resumo.titulo;
    document.getElementById("label-summary-dia").textContent = CONFIG.resumo.labels.dia;
    document.getElementById("label-summary-horario").textContent = CONFIG.resumo.labels.horario;
    document.getElementById("label-summary-tipo").textContent = CONFIG.resumo.labels.tipo;
    document.getElementById("label-summary-obs").textContent = CONFIG.resumo.labels.observacoes;
    document.getElementById("summary-final-message").textContent = formatText(CONFIG.resumo.mensagemFinal);
    document.getElementById("summary-signature").textContent = formatText(CONFIG.resumo.assinatura);
  }

  function cloneCornerFlorals() {
    const template = document.getElementById("floral-template");
    document.querySelectorAll(".corner-flower").forEach((svg) => {
      svg.innerHTML = template.innerHTML;
    });
  }

  /* ----------------------------------------------------------
     CANVAS DE PÉTALAS, BRILHOS E CORAÇÕES
     ---------------------------------------------------------- */
  function initCanvasEffects() {
    const canvas = document.getElementById("effects-canvas");
    const ctx = canvas.getContext("2d");
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    window.addEventListener("resize", () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    });

    const petalPalette = [
      "rgba(180, 32, 58, 0.65)",
      "rgba(130, 18, 40, 0.68)",
      "rgba(242, 188, 202, 0.62)",
      "rgba(224, 134, 158, 0.58)"
    ];

    class Petal {
      constructor() {
        this.reset(true);
      }
      reset(initial = false) {
        this.x = Math.random() * width;
        this.y = initial ? Math.random() * height : -20;
        this.size = 6 + Math.random() * 8;
        this.speedY = 0.45 + Math.random() * 0.75;
        this.speedX = (Math.random() - 0.5) * 0.45;
        this.angle = Math.random() * Math.PI * 2;
        this.spin = (Math.random() - 0.5) * 0.02;
        this.tick = Math.random() * 100;
        this.flip = Math.random() * Math.PI;
        this.color = petalPalette[Math.floor(Math.random() * petalPalette.length)];
      }
      update() {
        this.tick += 1;
        this.y += this.speedY;
        this.x += this.speedX + Math.sin(this.tick * 0.02) * 0.5;
        this.angle += this.spin;
        this.flip += 0.022;
        if (this.y > height + 25) this.reset(false);
      }
      draw() {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.angle);
        ctx.scale(1, Math.cos(this.flip) * 0.6 + 0.4);
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.moveTo(0, -this.size);
        ctx.bezierCurveTo(this.size * 0.9, -this.size * 0.55, this.size * 0.9, this.size * 0.55, 0, this.size);
        ctx.bezierCurveTo(-this.size * 0.9, this.size * 0.55, -this.size * 0.9, -this.size * 0.55, 0, -this.size);
        ctx.fill();
        ctx.restore();
      }
    }

    class Sparkle {
      constructor() {
        this.x = Math.random() * width;
        this.y = Math.random() * height;
        this.r = 0.8 + Math.random() * 1.7;
        this.alpha = Math.random() * 0.7;
        this.delta = (0.005 + Math.random() * 0.01) * (Math.random() < 0.5 ? 1 : -1);
      }
      update() {
        this.alpha += this.delta;
        this.y -= 0.14;
        if (this.alpha <= 0 || this.alpha >= 0.8) this.delta *= -1;
        if (this.y < -10) {
          this.y = height + 10;
          this.x = Math.random() * width;
        }
      }
      draw() {
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, this.alpha));
        ctx.fillStyle = "#f4e2a1";
        ctx.shadowColor = "#d4af37";
        ctx.shadowBlur = 7;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    class FloatingHeart {
      constructor(x, y) {
        this.x = x;
        this.y = y;
        this.size = 8 + Math.random() * 10;
        this.vx = (Math.random() - 0.5) * 1.8;
        this.vy = -(1.2 + Math.random() * 2.2);
        this.alpha = 0.9;
        this.color = Math.random() < 0.5 ? "#c91e3d" : "#e88da1";
      }
      update() {
        this.x += this.vx;
        this.y += this.vy;
        this.alpha -= 0.007;
      }
      draw() {
        if (this.alpha <= 0) return;
        ctx.save();
        ctx.globalAlpha = Math.max(0, this.alpha);
        ctx.translate(this.x, this.y);
        ctx.fillStyle = this.color;
        const s = this.size * 0.5;
        ctx.beginPath();
        ctx.moveTo(0, s * 0.6);
        ctx.bezierCurveTo(s * 1.2, -s * 0.6, s * 1.7, s * 0.9, 0, s * 2);
        ctx.bezierCurveTo(-s * 1.7, s * 0.9, -s * 1.2, -s * 0.6, 0, s * 0.6);
        ctx.fill();
        ctx.restore();
      }
    }

    const petals = Array.from({ length: 20 }, () => new Petal());
    const sparkles = Array.from({ length: 28 }, () => new Sparkle());
    let hearts = [];

    function loop() {
      ctx.clearRect(0, 0, width, height);
      sparkles.forEach((s) => { s.update(); s.draw(); });
      petals.forEach((p) => { p.update(); p.draw(); });

      hearts = hearts.filter((h) => h.alpha > 0.02);
      hearts.forEach((h) => { h.update(); h.draw(); });

      requestAnimationFrame(loop);
    }
    loop();

    return {
      triggerHeartsCelebration() {
        for (let i = 0; i < 32; i++) {
          hearts.push(new FloatingHeart(width * (0.25 + Math.random() * 0.5), height * (0.4 + Math.random() * 0.3)));
        }
      },
      triggerFinalSparkleWave() {
        for (let i = 0; i < 16; i++) {
          sparkles.push(new Sparkle());
        }
      }
    };
  }

  /* ----------------------------------------------------------
     MÚSICA INSTRUMENTAL ROMÂNTICA OPCIONAL
     ---------------------------------------------------------- */
  function initMusicPlayer() {
    const toggleBtn = document.getElementById("music-toggle");
    const label = document.getElementById("music-label");
    let audioCtx = null;
    let masterGain = null;
    let playing = false;
    let timer = null;
    let step = 0;

    const NOTES = {
      F3: 174.61, Bb3: 233.08, C4: 261.63, D4: 293.66,
      F4: 349.23, G4: 392.00, A4: 440.00, Bb4: 466.16,
      C5: 523.25, D5: 587.33, E5: 659.25
    };

    const sequence = [
      { bass: NOTES.F3, melody: NOTES.A4 }, { melody: NOTES.C5 }, { melody: NOTES.E5 }, { melody: NOTES.C5 },
      { bass: NOTES.D4, melody: NOTES.F4 }, { melody: NOTES.A4 }, { melody: NOTES.D5 }, { melody: NOTES.C5 },
      { bass: NOTES.Bb3, melody: NOTES.D5 }, { melody: NOTES.F4 }, { melody: NOTES.Bb4 }, { melody: NOTES.A4 },
      { bass: NOTES.C4, melody: NOTES.G4 }, { melody: NOTES.C5 }, { melody: NOTES.E5 }, { melody: NOTES.G4 }
    ];

    function setupAudio() {
      if (audioCtx) return;
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      audioCtx = new AudioContextClass();

      masterGain = audioCtx.createGain();
      masterGain.gain.value = 0.0001;

      const filter = audioCtx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 1700;

      const delay = audioCtx.createDelay();
      delay.delayTime.value = 0.35;
      const feedback = audioCtx.createGain();
      feedback.gain.value = 0.3;

      filter.connect(masterGain);
      filter.connect(delay);
      delay.connect(feedback);
      feedback.connect(delay);
      delay.connect(masterGain);

      masterGain.connect(audioCtx.destination);
      masterGain._input = filter;
    }

    function playNote(freq, dur, vol, type) {
      if (!audioCtx || !playing) return;
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(vol, now + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(masterGain._input);
      osc.start(now);
      osc.stop(now + dur + 0.05);
    }

    function tick() {
      if (!playing) return;
      const item = sequence[step % sequence.length];
      if (item.bass) playNote(item.bass, 2.5, 0.13, "sine");
      if (item.melody) playNote(item.melody, 1.5, 0.14, "triangle");
      step++;
      timer = setTimeout(tick, 560);
    }

    function start() {
      setupAudio();
      if (audioCtx.state === "suspended") audioCtx.resume();
      playing = true;
      masterGain.gain.setTargetAtTime(0.5, audioCtx.currentTime, 0.25);
      toggleBtn.classList.add("playing");
      label.textContent = "Música: On";
      clearTimeout(timer);
      tick();
    }

    function stop() {
      playing = false;
      clearTimeout(timer);
      if (audioCtx && masterGain) {
        masterGain.gain.setTargetAtTime(0.0001, audioCtx.currentTime, 0.2);
      }
      toggleBtn.classList.remove("playing");
      label.textContent = "Música: Off";
    }

    toggleBtn.addEventListener("click", () => (playing ? stop() : start()));

    return {
      start,
      stop,
      isPlaying: () => playing
    };
  }
});
