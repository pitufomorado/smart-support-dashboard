(function () {
  "use strict";

  const STAGES = ["Diagnóstico", "En reparación", "Esperando refacción", "Listo"];
  const CLIENT_STEPS = ["Cotizado", "Esperando respuesta", "Agendado"];
  const HOUR = 60 * 60 * 1000;
  const MINUTE = 60 * 1000;
  const DIAL_LENGTH = 389.6;
  const CHAMBA_LENGTH = 289;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const nowReal = Date.now();
  const pointer = { x: window.innerWidth / 2, y: 180, active: false };
  const fx = { particles: [], bursts: [] };
  const swarm = { pulses: [], look: "equipos" };

  const CREW = [
    { name: "Téc. Raúl Méndez", role: "Pantallas" },
    { name: "Téc. Iván Soto", role: "Baterías" },
    { name: "Asist. Camila Ríos", role: "Citas" },
    { name: "Asist. Bruno Paredes", role: "Mensajes" },
  ];

  const LOG_POOL = [
    "Raúl tiene el cautín listo en mesa",
    "Camila revisa la ruta de Juriquilla",
    "Iván prepara la estación de baterías",
    "Bruno vigila TikTok y WhatsApp",
    "El núcleo del taller sigue en línea",
    "Citas del día dentro de 9:00 a 18:00",
    "Semáforos calculados por horas sin avance",
    "Garantía de 60 días visible en tarjetas",
  ];

  const state = {
    tab: "equipos",
    stageFilter: "todas",
    lightFilter: "todos",
    channelFilter: "todos",
    stepFilter: "todos",
    timeOffsetMs: 0,
    liveMode: true,
    celebratingId: null,
    log: [],
    devices: [
      device("eq-01", "Apple", "iPhone 14 Pro", "Pantalla estrellada y táctil intermitente", "En reparación", 8, 6),
      device("eq-02", "Apple", "iPhone 11", "No carga; el puerto se siente flojo", "Diagnóstico", 20, 18),
      device("eq-03", "Apple", "iPad 9.ª generación", "Toques fantasma en la esquina inferior", "Esperando refacción", 36, 30),
      device("eq-04", "Samsung", "Galaxy A54", "Batería inflada y se calienta al cargar", "En reparación", 60, 52),
      device("eq-05", "Samsung", "Galaxy S22", "Cámara trasera borrosa después de una caída", "Diagnóstico", 10, 4),
      device("eq-06", "Redmi", "Note 13", "No enciende; solo vibra al conectar el cargador", "Esperando refacción", 40, 26),
      device("eq-07", "Oppo", "Reno 10", "Micrófono no capta audio en llamadas", "En reparación", 55, 50),
      device("eq-08", "Apple", "iPhone 15", "Face ID falla con poca luz", "Listo", 28, 2),
      device("eq-09", "Motorola", "Edge 40", "Se reinicia solo al abrir la cámara", "Diagnóstico", 32, 28),
      device("eq-10", "Huawei", "P30 Lite", "Puerto de carga flojo y carga intermitente", "En reparación", 16, 12),
      device("eq-11", "Apple", "iPad Air 5", "No reconoce el Apple Pencil", "Diagnóstico", 6, 5),
      device("eq-12", "Samsung", "Galaxy Tab S8", "Pantalla con líneas verticales", "Esperando refacción", 70, 54),
    ],
    appointments: [
      cita("cita-01", "09:00", "10:00", "María Fernanda López", "iPhone 13", "Av. Universidad 210, Centro Sur, Querétaro", "En camino"),
      cita("cita-02", "10:30", "11:30", "Jorge Ramírez", "Samsung Galaxy A34", "Blvd. Bernardo Quintana 1840, Juriquilla, Querétaro", "Confirmada"),
      cita("cita-03", "12:00", "13:00", "Ana Sofía Méndez", "iPad Air", "Calle 5 de Mayo 88, Centro Histórico, Querétaro", "Confirmada"),
      cita("cita-04", "14:00", "15:00", "Luis Alberto Cruz", "Redmi Note 12", "Av. Constituyentes 450, El Pueblito, Corregidora", "Pendiente"),
      cita("cita-05", "16:30", "17:30", "Karla Hernández", "Oppo A78", "Paseo de la República 3200, Jurica, Querétaro", "Confirmada"),
      cita("cita-06", "17:30", "18:00", "Diego Morales", "iPhone SE 2022", "Av. Pie de la Cuesta 120, San Pablo, Querétaro", "En sitio"),
    ],
    messages: [
      mensaje("msg-01", "tiktok", "@vale.qro", "Hola, ¿reparan Face ID de iPhone 12 en Juriquilla? Me urge para mañana.", 12),
      mensaje("msg-02", "whatsapp", "Paola Núñez", "Buenas tardes, se me cayó el Redmi y ya no prende. ¿Pueden pasar hoy a Centro Sur?", 22),
      mensaje("msg-03", "tiktok", "@tecno.sanjuandelrio", "Vi su video del cambio de batería. ¿Cuánto tardan en un Samsung A54?", 48),
      mensaje("msg-04", "whatsapp", "Héctor Salinas", "Sigo esperando la cotización del iPad. ¿Ya tienen el precio de la pantalla?", 95),
      mensaje("msg-05", "tiktok", "@repara.fan.qro", "Mandé DM hace rato y nadie contesta. ¿Sí dan servicio a domicilio en El Marqués?", 150),
      mensaje("msg-06", "whatsapp", "Lucía Ortega", "El Oppo ya quedó, pero quiero saber si la garantía cubre el micrófono otra vez.", 18),
      mensaje("msg-07", "whatsapp", "Andrés Villaseñor", "¿A qué hora llegan? Tengo cita y no me han confirmado la ventana.", 190),
    ],
    clients: [
      cliente("cli-01", "María Fernanda López", "Cambio de pantalla de iPhone 13 a domicilio", "Téc. Raúl Méndez", "Agendado"),
      cliente("cli-02", "Paola Núñez", "Diagnóstico de Redmi que no enciende", "Asist. Camila Ríos", "Esperando respuesta"),
      cliente("cli-03", "Héctor Salinas", "Cotización de pantalla para iPad 9.ª gen", "Asist. Camila Ríos", "Cotizado"),
      cliente("cli-04", "Jorge Ramírez", "Cambio de batería Galaxy A34 en Juriquilla", "Téc. Iván Soto", "Agendado"),
      cliente("cli-05", "Karla Hernández", "Reparación de centro de carga Oppo A78", "Téc. Raúl Méndez", "Esperando respuesta"),
      cliente("cli-06", "Andrés Villaseñor", "Revisión de iPhone 12 que se reinicia", "Asist. Bruno Paredes", "Cotizado"),
      cliente("cli-07", "Lucía Ortega", "Seguimiento de garantía de micrófono Oppo", "Téc. Iván Soto", "Esperando respuesta"),
      cliente("cli-08", "Diego Morales", "Limpieza y puerto de carga iPhone SE", "Téc. Raúl Méndez", "Agendado"),
    ],
  };

  function device(id, brand, model, issue, stage, enteredHoursAgo, idleHours) {
    return {
      id: id,
      brand: brand,
      model: model,
      issue: issue,
      stage: stage,
      enteredAt: nowReal - enteredHoursAgo * HOUR,
      lastProgressAt: nowReal - idleHours * HOUR,
    };
  }

  function cita(id, start, end, client, equipment, address, status) {
    return { id: id, start: start, end: end, client: client, equipment: equipment, address: address, status: status };
  }

  function mensaje(id, channel, user, summary, unansweredMinutes) {
    return {
      id: id,
      channel: channel,
      user: user,
      summary: summary,
      receivedAt: nowReal - unansweredMinutes * MINUTE,
      responded: false,
    };
  }

  function cliente(id, name, request, attendant, step) {
    return { id: id, name: name, request: request, attendant: attendant, step: step };
  }

  function simulatedNow() {
    return Date.now() + state.timeOffsetMs;
  }

  function hoursWithoutProgress(item) {
    if (item.stage === "Listo") return 0;
    return Math.max(0, (simulatedNow() - item.lastProgressAt) / HOUR);
  }

  function trafficLight(item) {
    const hours = hoursWithoutProgress(item);
    if (hours > 48) return "rojo";
    if (hours > 24) return "naranja";
    return "verde";
  }

  function unansweredMinutes(item) {
    return Math.max(0, (simulatedNow() - item.receivedAt) / MINUTE);
  }

  function messageMood(item) {
    const minutes = unansweredMinutes(item);
    if (minutes >= 120) return "enojado";
    if (minutes >= 30) return "molesto";
    return "tranquilo";
  }

  function formatHours(hours) {
    if (hours < 1) return Math.round(hours * 60) + " min";
    const whole = Math.floor(hours);
    const mins = Math.round((hours - whole) * 60);
    if (mins === 0) return whole + (whole === 1 ? " hora" : " horas");
    return whole + " h " + mins + " min";
  }

  function formatMinutes(minutes) {
    if (minutes < 60) return Math.round(minutes) + " min";
    const hours = Math.floor(minutes / 60);
    const mins = Math.round(minutes % 60);
    if (mins === 0) return hours + (hours === 1 ? " hora" : " horas");
    return hours + " h " + mins + " min";
  }

  function formatDate(ts) {
    return new Intl.DateTimeFormat("es-MX", {
      timeZone: "America/Mexico_City",
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(ts));
  }

  function clockStamp(ts) {
    return new Intl.DateTimeFormat("es-MX", {
      timeZone: "America/Mexico_City",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(ts));
  }

  function warrantyInfo(item) {
    const expires = item.enteredAt + 60 * 24 * HOUR;
    const remainingDays = Math.max(0, Math.ceil((expires - simulatedNow()) / (24 * HOUR)));
    return { remainingDays: remainingDays };
  }

  function lightLabel(light) {
    if (light === "rojo") return "Rojo · más de 48 h";
    if (light === "naranja") return "Naranja · más de 24 h";
    return "Verde · en tiempo";
  }

  function moodCopy(mood) {
    if (mood === "enojado") return "Enojado · más de 2 h sin respuesta";
    if (mood === "molesto") return "Molesto · más de 30 min sin respuesta";
    return "Tranquilo · menos de 30 min";
  }

  function pendingMessages() {
    return state.messages.filter(function (item) { return !item.responded; });
  }

  function workshopStats() {
    const lights = { verde: 0, naranja: 0, rojo: 0 };
    const stages = { "Diagnóstico": 0, "En reparación": 0, "Esperando refacción": 0, "Listo": 0 };
    let activos = 0;
    state.devices.forEach(function (item) {
      lights[trafficLight(item)] += 1;
      stages[item.stage] += 1;
      if (item.stage !== "Listo") activos += 1;
    });
    const pending = pendingMessages();
    const angry = pending.filter(function (item) { return messageMood(item) === "enojado"; }).length;
    const annoyed = pending.filter(function (item) { return messageMood(item) === "molesto"; }).length;
    const alertScore = Math.min(100, lights.rojo * 16 + lights.naranja * 7 + angry * 10 + annoyed * 4);
    return {
      activos: activos,
      reparaciones: stages["En reparación"] + stages["Listo"],
      citas: state.appointments.length,
      mensajes: pending.length,
      verde: lights.verde,
      naranja: lights.naranja,
      rojo: lights.rojo,
      stages: stages,
      alertScore: alertScore,
    };
  }

  function botSvg(mood) {
    const palette = {
      tranquilo: { body: "#39ff88", cheek: "#1fbf68", eye: "#062214", mouth: "M27 48c5 7 17 7 22 0" },
      molesto: { body: "#ff9f1c", cheek: "#d47a00", eye: "#2a1600", mouth: "M28 51h20" },
      enojado: { body: "#ff3b5c", cheek: "#c41838", eye: "#2a0610", mouth: "M27 53c5-7 17-7 22 0" },
      celebrando: { body: "#39ff88", cheek: "#1fbf68", eye: "#062214", mouth: "M26 47c6 9 18 9 24 0" },
    };
    const p = palette[mood] || palette.tranquilo;
    const brows = mood === "tranquilo" || mood === "celebrando"
      ? '<path d="M24 29c3-2 8-2 11 0M41 29c3-2 8-2 11 0" fill="none" stroke="' + p.eye + '" stroke-width="2" stroke-linecap="round"/>'
      : mood === "molesto"
        ? '<path d="M23 28l12 4M53 28l-12 4" stroke="' + p.eye + '" stroke-width="2.5" stroke-linecap="round"/>'
        : '<path d="M22 27l13 6M54 27l-13 6" stroke="' + p.eye + '" stroke-width="2.7" stroke-linecap="round"/>';
    const extras = mood === "enojado"
      ? '<circle class="spark" cx="22" cy="14" r="2.2" fill="#ffe08a"/><circle class="spark" cx="56" cy="12" r="1.8" fill="#fff4f6"/><ellipse class="smoke" cx="48" cy="10" rx="4" ry="2.4" fill="rgba(255,255,255,0.35)"/>'
      : mood === "molesto"
        ? '<path class="sweat" d="M60 22c0 3-2.4 5-2.4 5S55 25 55 22a2.5 2.5 0 1 1 5 0z" fill="#7ad7ff"/>'
        : mood === "celebrando"
          ? '<circle class="spark" cx="18" cy="18" r="2" fill="#fff7b0"/><circle class="spark" cx="60" cy="16" r="2.2" fill="#22e6ff"/>'
          : '<circle cx="60" cy="17" r="2.2" fill="#d9ffe8"/>';

    return (
      '<svg class="bot ' + mood + '" viewBox="0 0 76 76" role="img" aria-label="Botito ' + mood + '">' +
        '<ellipse cx="38" cy="70" rx="16" ry="3.2" fill="rgba(0,0,0,0.28)"/>' +
        '<rect class="bot-body" x="12" y="16" width="52" height="46" rx="18" fill="' + p.body + '"/>' +
        '<rect x="19" y="24" width="38" height="28" rx="12" fill="rgba(7,10,18,0.16)"/>' +
        '<g class="eye"><ellipse cx="30" cy="37" rx="5" ry="5.4" fill="#f7fbff"/><circle class="pupil" cx="30.6" cy="37.4" r="2.5" fill="' + p.eye + '"/></g>' +
        '<g class="eye"><ellipse cx="46" cy="37" rx="5" ry="5.4" fill="#f7fbff"/><circle class="pupil" cx="46.6" cy="37.4" r="2.5" fill="' + p.eye + '"/></g>' +
        brows +
        '<path d="' + p.mouth + '" fill="none" stroke="' + p.eye + '" stroke-width="2.4" stroke-linecap="round"/>' +
        '<circle cx="22" cy="45" r="2.5" fill="' + p.cheek + '" opacity="0.75"/>' +
        '<circle cx="54" cy="45" r="2.5" fill="' + p.cheek + '" opacity="0.75"/>' +
        '<g class="antenna"><rect x="34" y="8" width="8" height="10" rx="3" fill="' + p.body + '"/><circle cx="38" cy="7" r="3.4" fill="' + p.body + '"/></g>' +
        extras +
      "</svg>"
    );
  }

  function stageProgress(stage) {
    return { "Diagnóstico": 25, "En reparación": 50, "Esperando refacción": 75, "Listo": 100 }[stage] || 0;
  }

  function nextStage(stage) {
    const index = STAGES.indexOf(stage);
    return STAGES[Math.min(index + 1, STAGES.length - 1)];
  }

  function linkSvg(mood) {
    return (
      '<svg class="bot-link ' + mood + '" viewBox="0 0 68 54" aria-hidden="true">' +
        '<path d="M4 40 C 22 40, 28 14, 64 12"/>' +
        '<circle cx="64" cy="12" r="2.4" fill="currentColor"/>' +
      "</svg>"
    );
  }

  function ensureOdometer(el, digits) {
    if (el.dataset.ready === "1" && el.children.length === digits) return;
    el.innerHTML = "";
    for (let i = 0; i < digits; i += 1) {
      const windowEl = document.createElement("span");
      windowEl.className = "odo-window";
      const reel = document.createElement("span");
      reel.className = "odo-reel";
      for (let n = 0; n <= 9; n += 1) {
        const cell = document.createElement("b");
        cell.textContent = String(n);
        reel.appendChild(cell);
      }
      windowEl.appendChild(reel);
      el.appendChild(windowEl);
    }
    el.dataset.ready = "1";
  }

  function setOdometer(el, value) {
    const text = String(Math.max(0, Math.round(value))).padStart(2, "0");
    ensureOdometer(el, text.length);
    Array.prototype.forEach.call(el.querySelectorAll(".odo-reel"), function (reel, index) {
      const digit = Number(text.charAt(index));
      reel.style.transform = "translateY(" + (-digit * 38) + "px)";
    });
    el.setAttribute("aria-label", String(value));
  }

  function pushLog(text) {
    state.log.unshift({ time: clockStamp(simulatedNow()), text: text });
    state.log = state.log.slice(0, 7);
    renderLog();
  }

  function renderLog() {
    const list = document.getElementById("live-log");
    list.innerHTML = state.log.map(function (item) {
      return "<li><time>" + item.time + "</time><span>" + item.text + "</span></li>";
    }).join("");
  }

  function renderCrew() {
    document.getElementById("crew-row").innerHTML = CREW.map(function (person) {
      return '<span class="crew-chip"><i></i>' + person.name + " · " + person.role + "</span>";
    }).join("");
  }

  function renderDial(score) {
    const card = document.querySelector(".dial-card");
    const arc = document.getElementById("dial-arc");
    const level = score >= 70 ? "critico" : score >= 38 ? "alerta" : "estable";
    card.dataset.level = level;
    arc.style.strokeDashoffset = String(DIAL_LENGTH - (DIAL_LENGTH * score) / 100);
    document.getElementById("dial-score").textContent = String(score);
    document.getElementById("dial-label").textContent =
      level === "critico" ? "Crítico" : level === "alerta" ? "Atención" : "Estable";
    document.getElementById("dial-copy").textContent =
      level === "critico"
        ? "Hay equipos en rojo o mensajes con más de 2 horas sin respuesta."
        : level === "alerta"
          ? "Conviene revisar naranjas y mensajes que ya pasaron 30 minutos."
          : "El taller va en tiempo y los mensajes recientes siguen en verde.";
  }

  function renderStageChart(stages) {
    const max = Math.max.apply(null, STAGES.map(function (stage) { return stages[stage]; }).concat([1]));
    document.getElementById("stage-chart").innerHTML = STAGES.map(function (stage) {
      const count = stages[stage];
      const width = Math.round((count / max) * 100);
      return (
        '<div class="stage-bar"><span>' + stage + "</span><i><b style=\"width:" + width + '%"></b></i><strong>' +
        count + "</strong></div>"
      );
    }).join("");
  }

  function updateClock() {
    const now = new Date(simulatedNow());
    document.getElementById("live-clock").textContent = new Intl.DateTimeFormat("es-MX", {
      timeZone: "America/Mexico_City",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    }).format(now);
    document.getElementById("live-date").textContent = new Intl.DateTimeFormat("es-MX", {
      timeZone: "America/Mexico_City",
      weekday: "long",
      day: "numeric",
      month: "long",
    }).format(now);
  }

  function updateSimStatus() {
    const el = document.getElementById("sim-status");
    el.textContent = state.timeOffsetMs === 0
      ? "Reloj en tiempo real"
      : "Reloj simulado adelantado " + formatHours(state.timeOffsetMs / HOUR);
  }

  function filteredDevices() {
    return state.devices.filter(function (item) {
      const stageOk = state.stageFilter === "todas" || item.stage === state.stageFilter;
      const lightOk = state.lightFilter === "todos" || trafficLight(item) === state.lightFilter;
      return stageOk && lightOk;
    });
  }

  function filteredMessages() {
    return pendingMessages().filter(function (item) {
      return state.channelFilter === "todos" || item.channel === state.channelFilter;
    });
  }

  function filteredClients() {
    return state.clients.filter(function (item) {
      return state.stepFilter === "todos" || item.step === state.stepFilter;
    });
  }

  function renderCounters() {
    const stats = workshopStats();
    ["activos", "reparaciones", "citas", "mensajes", "verde", "naranja", "rojo"].forEach(function (key) {
      const el = document.querySelector('[data-counter="' + key + '"]');
      if (el) setOdometer(el, stats[key]);
    });
    renderDial(stats.alertScore);
    renderStageChart(stats.stages);
    renderOrbit(stats);
    renderChamba(stats);
  }

  function renderOrbit(stats) {
    const pending = pendingMessages();
    document.getElementById("orbit-equipos").textContent = String(stats.activos);
    document.getElementById("orbit-citas").textContent = String(stats.citas);
    document.getElementById("orbit-tiktok").textContent = String(pending.filter(function (item) { return item.channel === "tiktok"; }).length);
    document.getElementById("orbit-whatsapp").textContent = String(pending.filter(function (item) { return item.channel === "whatsapp"; }).length);
  }

  function renderChamba(stats) {
    const score = stats.alertScore;
    const level = score >= 70 ? "turbo" : score >= 38 ? "alerta" : "estable";
    const dial = document.getElementById("chamba-dial");
    dial.dataset.level = level;
    document.getElementById("chamba-arc").style.strokeDashoffset = String(CHAMBA_LENGTH - (CHAMBA_LENGTH * score) / 100);
    document.getElementById("chamba-score").textContent = String(score);
    document.getElementById("chamba-mode").textContent = !state.liveMode ? "EN PAUSA" : level === "turbo" ? "MODO TURBO" : level === "alerta" ? "CHAMBA ALTA" : "MODO SUAVE";
    document.getElementById("boss-bot").classList.toggle("is-alert", stats.rojo > 0 || pendingMessages().some(function (item) { return messageMood(item) === "enojado"; }));
    swarm.look = stats.rojo > 0 ? "equipos" : pendingMessages().some(function (item) { return item.channel === "tiktok" && messageMood(item) !== "tranquilo"; }) ? "tiktok" : pendingMessages().length ? "whatsapp" : "citas";
  }

  function renderDevices() {
    const grid = document.getElementById("equipos-grid");
    const items = filteredDevices();
    document.getElementById("equipos-count").textContent = items.length + (items.length === 1 ? " equipo" : " equipos");
    if (!items.length) {
      grid.innerHTML = '<div class="empty-state glass">No hay equipos con esos filtros.</div>';
      return;
    }
    grid.innerHTML = items.map(function (item) {
      const light = trafficLight(item);
      const warranty = warrantyInfo(item);
      const idle = hoursWithoutProgress(item);
      const options = STAGES.map(function (stage) {
        return '<option value="' + stage + '"' + (stage === item.stage ? " selected" : "") + ">" + stage + "</option>";
      }).join("");
      return (
        '<article class="device-card glass" data-light="' + light + '" data-id="' + item.id + '">' +
          '<div class="card-kicker"><span class="brand-pill">' + item.brand + '</span><span class="light-pill ' + light + '">' + lightLabel(light) + "</span></div>" +
          "<h3>" + item.model + "</h3>" +
          '<p class="issue">' + item.issue + "</p>" +
          '<ul class="meta-list">' +
            "<li>Etapa actual: <strong>" + item.stage + "</strong></li>" +
            "<li>Ingreso: <strong>" + formatDate(item.enteredAt) + "</strong></li>" +
            "<li>Horas sin avance: <strong>" + (item.stage === "Listo" ? "Listo para entrega" : formatHours(idle)) + "</strong></li>" +
          "</ul>" +
          '<div class="meta-row"><span class="warranty-pill">Garantía de 60 días · ' + warranty.remainingDays + " días restantes</span></div>" +
          '<div class="progress-track" aria-hidden="true"><i style="width:' + stageProgress(item.stage) + '%"></i></div>' +
          '<div class="card-actions">' +
            '<button type="button" class="btn btn-cyan advance-btn" data-advance-stage="' + item.id + '"' + (item.stage === "Listo" ? " disabled" : "") + ">" +
              (item.stage === "Listo" ? "Equipo listo" : "Avanzar etapa →") +
            "</button>" +
          "</div>" +
          '<label class="filter-title" for="stage-' + item.id + '">Cambiar etapa</label>' +
          '<select class="stage-select" id="stage-' + item.id + '" data-stage-id="' + item.id + '">' + options + "</select>" +
        "</article>"
      );
    }).join("");
  }

  function statusClass(status) {
    return status.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, "-");
  }

  function renderAppointments() {
    document.getElementById("citas-count").textContent =
      state.appointments.length + (state.appointments.length === 1 ? " cita" : " citas");
    document.getElementById("citas-list").innerHTML = state.appointments.map(function (item) {
      return (
        '<li class="cita-card glass">' +
          '<div class="cita-time">' + item.start + " – " + item.end + "<span>Ventana a domicilio</span></div>" +
          "<div><h3>" + item.client + '</h3><p class="issue">' + item.equipment + '</p><ul class="meta-list"><li>' + item.address + "</li></ul></div>" +
          '<span class="status-pill ' + statusClass(item.status) + '">' + item.status + "</span>" +
        "</li>"
      );
    }).join("");
  }

  function renderMessages() {
    const grid = document.getElementById("mensajes-grid");
    const items = filteredMessages();
    document.getElementById("mensajes-count").textContent = items.length + (items.length === 1 ? " pendiente" : " pendientes");
    if (!items.length) {
      grid.innerHTML = '<div class="empty-state glass">No hay mensajes pendientes en este canal.</div>';
      return;
    }
    grid.innerHTML = items.map(function (item) {
      const celebrating = state.celebratingId === item.id;
      const mood = celebrating ? "celebrando" : messageMood(item);
      const channelLabel = item.channel === "tiktok" ? "TikTok · @reparaiphone" : "WhatsApp";
      return (
        '<article class="message-card glass' + (celebrating ? " is-celebrating" : "") + '" data-mood="' + (celebrating ? "tranquilo" : mood) + '" data-id="' + item.id + '">' +
          '<div class="bot-stage">' +
            '<div class="bot-wrap ' + (celebrating ? "tranquilo" : mood) + '">' + botSvg(mood) + "</div>" +
            linkSvg(mood) +
          "</div>" +
          "<div>" +
            '<div class="card-kicker"><span class="channel-pill ' + item.channel + '">' + channelLabel + '</span><span class="light-pill ' +
              (celebrating || mood === "tranquilo" ? "verde" : mood === "molesto" ? "naranja" : "rojo") + '">' + (celebrating ? "Atendido · celebración" : moodCopy(mood)) + "</span></div>" +
            "<h3>" + item.user + "</h3>" +
            '<p class="msg-summary">' + item.summary + "</p>" +
            '<ul class="meta-list"><li>Sin respuesta: <strong>' + formatMinutes(unansweredMinutes(item)) + "</strong></li></ul>" +
            '<div class="message-actions"><button type="button" class="btn btn-green" data-respond="' + item.id + '"' + (celebrating ? " disabled" : "") + ">Atender ahora</button></div>" +
          "</div>" +
        "</article>"
      );
    }).join("");
  }

  function renderClients() {
    const grid = document.getElementById("clientes-grid");
    const items = filteredClients();
    document.getElementById("clientes-count").textContent = items.length + (items.length === 1 ? " cliente" : " clientes");
    if (!items.length) {
      grid.innerHTML = '<div class="empty-state glass">No hay clientes en ese paso.</div>';
      return;
    }
    grid.innerHTML = items.map(function (item) {
      const steps = CLIENT_STEPS.map(function (step) {
        return '<button type="button" class="step-btn' + (step === item.step ? " is-active" : "") + '" data-client-id="' + item.id + '" data-step="' + step + '">' + step + "</button>";
      }).join("");
      return (
        '<article class="client-card glass" data-id="' + item.id + '">' +
          '<div class="card-kicker"><span class="brand-pill">Cliente</span></div>' +
          "<h3>" + item.name + "</h3>" +
          '<p class="client-request">' + item.request + "</p>" +
          '<ul class="meta-list"><li>Atiende: <strong>' + item.attendant + "</strong></li></ul>" +
          '<div class="required-step"><span>Paso obligatorio</span><div class="step-row">' + steps + "</div>" +
            (item.step !== "Agendado" ? '<div class="card-actions"><button type="button" class="btn btn-cyan" data-next-client="' + item.id + '">Siguiente paso →</button></div>' : "") +
          "</div>" +
        "</article>"
      );
    }).join("");
  }

  function renderAll() {
    updateClock();
    updateSimStatus();
    renderCounters();
    renderDevices();
    renderAppointments();
    renderMessages();
    renderClients();
  }

  function setTab(tab) {
    state.tab = tab;
    document.querySelectorAll(".tab").forEach(function (btn) {
      btn.classList.toggle("is-active", btn.dataset.tab === tab);
    });
    document.querySelectorAll(".panel").forEach(function (panel) {
      const active = panel.dataset.panel === tab;
      panel.classList.toggle("is-active", active);
      panel.hidden = !active;
    });
    if (tab === "equipos") renderDevices();
    if (tab === "citas") renderAppointments();
    if (tab === "mensajes") renderMessages();
    if (tab === "clientes") renderClients();
  }

  function bindEvents() {
    document.querySelectorAll(".tab").forEach(function (btn) {
      btn.addEventListener("click", function () { setTab(btn.dataset.tab); });
    });

    document.getElementById("stage-filters").addEventListener("click", function (event) {
      const btn = event.target.closest("[data-stage]");
      if (!btn) return;
      state.stageFilter = btn.dataset.stage;
      document.querySelectorAll("#stage-filters .chip").forEach(function (chip) {
        chip.classList.toggle("is-active", chip === btn);
      });
      renderDevices();
    });

    document.getElementById("light-filters").addEventListener("click", function (event) {
      const btn = event.target.closest("[data-light]");
      if (!btn) return;
      state.lightFilter = btn.dataset.light;
      document.querySelectorAll("#light-filters .chip").forEach(function (chip) {
        chip.classList.toggle("is-active", chip === btn);
      });
      renderDevices();
    });

    document.getElementById("channel-filters").addEventListener("click", function (event) {
      const btn = event.target.closest("[data-channel]");
      if (!btn) return;
      state.channelFilter = btn.dataset.channel;
      document.querySelectorAll("#channel-filters .chip").forEach(function (chip) {
        chip.classList.toggle("is-active", chip === btn);
      });
      renderMessages();
    });

    document.getElementById("step-filters").addEventListener("click", function (event) {
      const btn = event.target.closest("[data-step]");
      if (!btn) return;
      state.stepFilter = btn.dataset.step;
      document.querySelectorAll("#step-filters .chip").forEach(function (chip) {
        chip.classList.toggle("is-active", chip === btn);
      });
      renderClients();
    });

    document.getElementById("equipos-grid").addEventListener("change", function (event) {
      const select = event.target.closest("[data-stage-id]");
      if (!select) return;
      applyDeviceStage(select.dataset.stageId, select.value, event.target);
    });

    document.getElementById("equipos-grid").addEventListener("click", function (event) {
      const btn = event.target.closest("[data-advance-stage]");
      if (!btn) return;
      const item = state.devices.find(function (deviceItem) { return deviceItem.id === btn.dataset.advanceStage; });
      if (!item || item.stage === "Listo") return;
      applyDeviceStage(item.id, nextStage(item.stage), btn);
    });

    document.getElementById("mensajes-grid").addEventListener("click", function (event) {
      const btn = event.target.closest("[data-respond]");
      if (!btn) return;
      attendMessage(btn.dataset.respond, btn);
    });

    document.getElementById("clientes-grid").addEventListener("click", function (event) {
      const nextBtn = event.target.closest("[data-next-client]");
      if (nextBtn) {
        const item = state.clients.find(function (clientItem) { return clientItem.id === nextBtn.dataset.nextClient; });
        if (!item) return;
        const index = CLIENT_STEPS.indexOf(item.step);
        applyClientStep(item.id, CLIENT_STEPS[Math.min(index + 1, CLIENT_STEPS.length - 1)], nextBtn);
        return;
      }
      const btn = event.target.closest("[data-client-id]");
      if (!btn) return;
      applyClientStep(btn.dataset.clientId, btn.dataset.step, btn);
    });

    document.querySelectorAll("[data-orbit]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const orbit = btn.dataset.orbit;
        pulseOrbit(orbit);
        if (orbit === "equipos" || orbit === "citas") setTab(orbit);
        if (orbit === "tiktok" || orbit === "whatsapp") {
          setTab("mensajes");
          state.channelFilter = orbit;
          document.querySelectorAll("#channel-filters .chip").forEach(function (chip) {
            chip.classList.toggle("is-active", chip.dataset.channel === orbit);
          });
          renderMessages();
        }
      });
    });

    document.getElementById("live-toggle").addEventListener("click", function () {
      state.liveMode = !state.liveMode;
      this.classList.toggle("is-on", state.liveMode);
      this.setAttribute("aria-pressed", state.liveMode ? "true" : "false");
      this.textContent = state.liveMode ? "Taller en vivo: suave" : "Taller en vivo: pausa";
      pushLog(state.liveMode ? "Modo Taller en vivo activado" : "Modo Taller en vivo en pausa");
      renderCounters();
    });

    document.getElementById("fire-event").addEventListener("click", function () {
      fireLiveEvent(true);
    });

    document.querySelectorAll("[data-advance]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.timeOffsetMs += Number(btn.dataset.advance) * MINUTE;
        pushLog("Reloj simulado +" + btn.textContent.replace("+", ""));
        renderAll();
      });
    });

    document.getElementById("reset-sim").addEventListener("click", function () {
      state.timeOffsetMs = 0;
      pushLog("Reloj simulado reiniciado");
      renderAll();
    });
  }

  function applyDeviceStage(id, stage, sourceEl) {
    const item = state.devices.find(function (deviceItem) { return deviceItem.id === id; });
    if (!item) return;
    const becameReady = item.stage !== "Listo" && stage === "Listo";
    item.stage = stage;
    item.lastProgressAt = simulatedNow();
    pushLog(item.model + " pasó a " + item.stage);
    pulseOrbit("equipos");
    flashCard(sourceEl);
    if (becameReady) burstFrom(sourceEl, "listo");
    renderCounters();
    renderDevices();
  }

  function attendMessage(id, sourceEl) {
    const item = state.messages.find(function (messageItem) { return messageItem.id === id; });
    if (!item || item.responded || state.celebratingId) return;
    state.celebratingId = id;
    pulseOrbit(item.channel);
    burstFrom(sourceEl, "mensaje");
    renderMessages();
    window.setTimeout(function () {
      item.responded = true;
      state.celebratingId = null;
      pushLog("Atendido: " + item.user);
      renderCounters();
      renderMessages();
    }, reduceMotion ? 80 : 720);
  }

  function applyClientStep(id, step, sourceEl) {
    const item = state.clients.find(function (clientItem) { return clientItem.id === id; });
    if (!item) return;
    item.step = step;
    pushLog(item.name + " quedó en " + item.step);
    flashCard(sourceEl);
    burstFrom(sourceEl, "cliente");
    renderClients();
  }

  function flashCard(sourceEl) {
    const card = sourceEl && sourceEl.closest("article, .orbit-node");
    if (!card) return;
    card.classList.remove("is-flash");
    void card.offsetWidth;
    card.classList.add("is-flash");
  }

  function pulseOrbit(name) {
    swarm.pulses.push({ name: name, born: performance.now() });
    const node = document.querySelector('[data-orbit="' + name + '"]');
    if (!node) return;
    node.classList.add("is-hot");
    window.setTimeout(function () { node.classList.remove("is-hot"); }, 900);
  }

  function burstFrom(sourceEl, kind) {
    const rect = sourceEl ? sourceEl.getBoundingClientRect() : { left: window.innerWidth / 2, top: 180, width: 0, height: 0 };
    const origin = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    const targetEl = document.querySelector('[data-counter="mensajes"]') || document.getElementById("boss-bot");
    const targetRect = targetEl.getBoundingClientRect();
    const target = { x: targetRect.left + targetRect.width / 2, y: targetRect.top + targetRect.height / 2 };
    const icons = kind === "listo" ? ["★", "✓", "📱"] : kind === "mensaje" ? ["✦", "💬", "★"] : ["✓", "★", "✦"];
    for (let i = 0; i < 14; i += 1) {
      fx.bursts.push({
        x: origin.x,
        y: origin.y,
        tx: target.x + (Math.random() - 0.5) * 30,
        ty: target.y + (Math.random() - 0.5) * 18,
        vx: (Math.random() - 0.5) * 4,
        vy: -Math.random() * 3 - 1,
        life: 1,
        icon: icons[i % icons.length],
        color: i % 3 === 0 ? "#39ff88" : i % 3 === 1 ? "#22e6ff" : "#ff3ad8",
      });
    }
  }

  function fireLiveEvent(manual) {
    const pending = pendingMessages();
    const roll = Math.random();
    if (roll < 0.34 && pending.length < 11) {
      const samples = [
        { channel: "tiktok", user: "@mila.jurica", summary: "¿Me cambian la batería del iPhone XR hoy en Jurica?" },
        { channel: "whatsapp", user: "Sofía Rangel", summary: "El Galaxy A15 se quedó en logo. ¿Pueden pasar a Candiles?" },
        { channel: "tiktok", user: "@fix.centro", summary: "Vi el video de Face ID. ¿Atienden en el Centro Histórico?" },
        { channel: "whatsapp", user: "Marco Peña", summary: "Ya tengo el Redmi listo para diagnóstico a domicilio." },
      ];
      const sample = samples[Math.floor(Math.random() * samples.length)];
      state.messages.unshift(mensaje("msg-live-" + Date.now(), sample.channel, sample.user, sample.summary, 1));
      pulseOrbit(sample.channel);
      pushLog("Nuevo mensaje de " + sample.user);
    } else if (roll < 0.68) {
      const candidates = state.devices.filter(function (item) { return item.stage !== "Listo"; });
      if (candidates.length) {
        const item = candidates[Math.floor(Math.random() * candidates.length)];
        applyDeviceStage(item.id, nextStage(item.stage), document.getElementById("boss-bot"));
        return;
      }
    } else if (manual) {
      const urgent = state.devices.find(function (item) { return item.stage !== "Listo" && trafficLight(item) !== "verde"; })
        || state.devices.find(function (item) { return item.stage !== "Listo"; });
      if (urgent) {
        applyDeviceStage(urgent.id, nextStage(urgent.stage), document.getElementById("boss-bot"));
        return;
      }
      pulseOrbit("citas");
      pushLog("Evento manual: el núcleo revisó las citas del día");
    } else {
      pulseOrbit(Math.random() > 0.5 ? "citas" : "equipos");
      pushLog("Pulso en vivo del taller");
    }
    renderCounters();
    renderMessages();
    renderDevices();
  }

  function startBackground() {
    const canvas = document.getElementById("bg-canvas");
    const ctx = canvas.getContext("2d");
    const particles = [];
    let width = 0;
    let height = 0;
    let frame = 0;

    function resize() {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    }

    function seed() {
      particles.length = 0;
      const count = Math.min(70, Math.floor((width * height) / 28000));
      for (let i = 0; i < count; i += 1) {
        particles.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 0.28,
          vy: (Math.random() - 0.5) * 0.28,
          r: Math.random() * 1.4 + 0.4,
        });
      }
    }

    function draw() {
      ctx.clearRect(0, 0, width, height);
      const cx = width * 0.72;
      const cy = height * 0.18;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(frame * 0.0015);
      for (let ring = 0; ring < 3; ring += 1) {
        ctx.beginPath();
        ctx.strokeStyle = ring === 1 ? "rgba(255,58,216,0.12)" : "rgba(34,230,255,0.12)";
        ctx.lineWidth = 1;
        ctx.ellipse(0, 0, 90 + ring * 38, 34 + ring * 16, 0.4, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();

      particles.forEach(function (p, i) {
        if (pointer.active) {
          const dx = pointer.x - p.x;
          const dy = pointer.y - p.y;
          const dist = Math.sqrt(dx * dx + dy * dy) || 1;
          if (dist < 140) {
            p.vx += (dx / dist) * 0.015;
            p.vy += (dy / dist) * 0.015;
          }
        }
        p.vx *= 0.98;
        p.vy *= 0.98;
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0 || p.x > width) p.vx *= -1;
        if (p.y < 0 || p.y > height) p.vy *= -1;
        ctx.beginPath();
        ctx.fillStyle = i % 3 === 0 ? "rgba(57,255,136,0.55)" : i % 3 === 1 ? "rgba(34,230,255,0.5)" : "rgba(255,58,216,0.4)";
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
        for (let j = i + 1; j < particles.length; j += 1) {
          const q = particles[j];
          const dx = p.x - q.x;
          const dy = p.y - q.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 110) {
            ctx.strokeStyle = "rgba(34,230,255," + (0.12 * (1 - dist / 110)) + ")";
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            ctx.stroke();
          }
        }
      });

      frame += 1;
      if (!reduceMotion) requestAnimationFrame(draw);
    }

    resize();
    seed();
    draw();
    window.addEventListener("resize", function () {
      resize();
      seed();
      if (reduceMotion) draw();
    });
  }

  function startSwarmAndFx() {
    const swarmCanvas = document.getElementById("swarm-canvas");
    const swarmCtx = swarmCanvas.getContext("2d");
    const fxCanvas = document.getElementById("fx-canvas");
    const fxCtx = fxCanvas.getContext("2d");
    const stage = document.getElementById("swarm-stage");

    function resize() {
      const rect = stage.getBoundingClientRect();
      swarmCanvas.width = Math.max(1, Math.floor(rect.width));
      swarmCanvas.height = Math.max(1, Math.floor(rect.height));
      fxCanvas.width = window.innerWidth;
      fxCanvas.height = window.innerHeight;
    }

    function nodeCenter(name) {
      const node = document.querySelector('[data-orbit="' + name + '"]');
      const stageRect = stage.getBoundingClientRect();
      const rect = node.getBoundingClientRect();
      return {
        x: rect.left - stageRect.left + rect.width / 2,
        y: rect.top - stageRect.top + rect.height / 2,
      };
    }

    function drawSwarm(now) {
      const w = swarmCanvas.width;
      const h = swarmCanvas.height;
      swarmCtx.clearRect(0, 0, w, h);
      const origin = { x: w / 2, y: h / 2 - 6 };
      ["equipos", "citas", "tiktok", "whatsapp"].forEach(function (name, index) {
        const end = nodeCenter(name);
        const cx = (origin.x + end.x) / 2 + (index % 2 === 0 ? -28 : 28);
        const cy = (origin.y + end.y) / 2 + (index < 2 ? -18 : 18);
        swarmCtx.beginPath();
        swarmCtx.moveTo(origin.x, origin.y);
        swarmCtx.quadraticCurveTo(cx, cy, end.x, end.y);
        swarmCtx.strokeStyle = index % 2 ? "rgba(255,58,216,0.45)" : "rgba(34,230,255,0.5)";
        swarmCtx.lineWidth = 2;
        swarmCtx.stroke();

        const t = ((now / 900) + index * 0.22) % 1;
        const px = (1 - t) * (1 - t) * origin.x + 2 * (1 - t) * t * cx + t * t * end.x;
        const py = (1 - t) * (1 - t) * origin.y + 2 * (1 - t) * t * cy + t * t * end.y;
        swarmCtx.beginPath();
        swarmCtx.fillStyle = index % 2 ? "#ff3ad8" : "#39ff88";
        swarmCtx.arc(px, py, 3.2, 0, Math.PI * 2);
        swarmCtx.fill();
      });

      swarm.pulses = swarm.pulses.filter(function (pulse) { return now - pulse.born < 900; });
      swarm.pulses.forEach(function (pulse) {
        const end = nodeCenter(pulse.name);
        const t = (now - pulse.born) / 900;
        swarmCtx.beginPath();
        swarmCtx.strokeStyle = "rgba(57,255,136," + (1 - t) + ")";
        swarmCtx.lineWidth = 4;
        swarmCtx.moveTo(origin.x, origin.y);
        swarmCtx.lineTo(origin.x + (end.x - origin.x) * t, origin.y + (end.y - origin.y) * t);
        swarmCtx.stroke();
      });
    }

    function drawFx() {
      fxCtx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);
      fx.bursts = fx.bursts.filter(function (p) { return p.life > 0; });
      fx.bursts.forEach(function (p) {
        p.x += (p.tx - p.x) * 0.08 + p.vx * 0.2;
        p.y += (p.ty - p.y) * 0.08 + p.vy * 0.2;
        p.life -= 0.02;
        fxCtx.globalAlpha = Math.max(0, p.life);
        fxCtx.fillStyle = p.color;
        fxCtx.font = "16px sans-serif";
        fxCtx.fillText(p.icon, p.x, p.y);
        fxCtx.globalAlpha = 1;
      });
    }

    function updateBossGaze() {
      const boss = document.getElementById("boss-bot");
      const rect = boss.getBoundingClientRect();
      let lookX = pointer.x;
      let lookY = pointer.y;
      if (!pointer.active) {
        const node = document.querySelector('[data-orbit="' + swarm.look + '"]');
        if (node) {
          const n = node.getBoundingClientRect();
          lookX = n.left + n.width / 2;
          lookY = n.top + n.height / 2;
        }
      }
      const dx = Math.max(-4, Math.min(4, (lookX - (rect.left + rect.width / 2)) / 28));
      const dy = Math.max(-3, Math.min(3, (lookY - (rect.top + rect.height / 2)) / 28));
      document.querySelectorAll(".boss-pupil").forEach(function (pupil) {
        pupil.style.transform = "translate(" + dx + "px," + dy + "px)";
      });
    }

    function loop(now) {
      drawSwarm(now);
      drawFx();
      updateBossGaze();
      if (!reduceMotion) requestAnimationFrame(loop);
    }

    resize();
    if (reduceMotion) {
      drawSwarm(0);
      updateBossGaze();
    } else {
      requestAnimationFrame(loop);
    }
    window.addEventListener("resize", resize);
  }

  ["Tablero en línea con datos simulados", "Semáforos calculados por horas sin avance", "Citas del día cargadas · 9:00 a 18:00"].forEach(function (text, index) {
    state.log.push({ time: clockStamp(nowReal - (3 - index) * MINUTE), text: text });
  });

  bindEvents();
  renderCrew();
  renderLog();
  renderAll();
  startBackground();
  startSwarmAndFx();
  window.addEventListener("pointermove", function (event) {
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    pointer.active = true;
  });
  window.addEventListener("pointerleave", function () { pointer.active = false; });
  setInterval(updateClock, 1000);
  setInterval(function () {
    const active = document.activeElement;
    const editing = active && (active.tagName === "SELECT" || active.tagName === "BUTTON");
    renderCounters();
    if (editing || state.celebratingId) return;
    if (state.tab === "equipos") renderDevices();
    if (state.tab === "mensajes") renderMessages();
  }, 30000);
  setInterval(function () {
    pulseOrbit(["equipos", "citas", "tiktok", "whatsapp"][Math.floor(Math.random() * 4)]);
  }, 2800);
  setInterval(function () {
    if (!state.liveMode) return;
    fireLiveEvent(false);
  }, 9000);
  setInterval(function () {
    if (!state.liveMode) return;
    const text = LOG_POOL[Math.floor(Math.random() * LOG_POOL.length)];
    pushLog(text);
  }, 7000);
})();
