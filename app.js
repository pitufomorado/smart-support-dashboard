(function () {
  "use strict";

  const STAGES = ["Diagnóstico", "En reparación", "Esperando refacción", "Listo"];
  const CLIENT_STEPS = ["Cotizado", "Esperando respuesta", "Agendado"];
  const HOUR = 60 * 60 * 1000;
  const MINUTE = 60 * 1000;

  const nowReal = Date.now();

  const state = {
    tab: "equipos",
    stageFilter: "todas",
    lightFilter: "todos",
    channelFilter: "todos",
    stepFilter: "todos",
    timeOffsetMs: 0,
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
      id,
      brand,
      model,
      issue,
      stage,
      enteredAt: nowReal - enteredHoursAgo * HOUR,
      lastProgressAt: nowReal - idleHours * HOUR,
    };
  }

  function cita(id, start, end, client, equipment, address, status) {
    return { id, start, end, client, equipment, address, status };
  }

  function mensaje(id, channel, user, summary, unansweredMinutes) {
    return {
      id,
      channel,
      user,
      summary,
      receivedAt: nowReal - unansweredMinutes * MINUTE,
      responded: false,
    };
  }

  function cliente(id, name, request, attendant, step) {
    return { id, name, request, attendant, step };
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

  function warrantyInfo(item) {
    const expires = item.enteredAt + 60 * 24 * HOUR;
    const remainingMs = expires - simulatedNow();
    const remainingDays = Math.max(0, Math.ceil(remainingMs / (24 * HOUR)));
    return {
      label: "Garantía de 60 días",
      remainingDays,
      expiresLabel: new Intl.DateTimeFormat("es-MX", {
        timeZone: "America/Mexico_City",
        day: "2-digit",
        month: "short",
        year: "numeric",
      }).format(new Date(expires)),
    };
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

  function botSvg(mood) {
    const palette = {
      tranquilo: { body: "#39ff88", cheek: "#1fbf68", eye: "#062214", mouth: "M28 46c4 6 16 6 20 0" },
      molesto: { body: "#ff9f1c", cheek: "#d47a00", eye: "#2a1600", mouth: "M28 50h20" },
      enojado: { body: "#ff3b5c", cheek: "#c41838", eye: "#2a0610", mouth: "M28 52c4-6 16-6 20 0" },
    };
    const p = palette[mood];
    const brows =
      mood === "tranquilo"
        ? ""
        : mood === "molesto"
          ? '<path d="M24 28l10 3M52 28l-10 3" stroke="' + p.eye + '" stroke-width="2.4" stroke-linecap="round"/>'
          : '<path d="M23 27l12 5M53 27l-12 5" stroke="' + p.eye + '" stroke-width="2.6" stroke-linecap="round"/>';
    const extras =
      mood === "enojado"
        ? '<circle cx="58" cy="18" r="3.2" fill="#fff4f6"/><circle cx="58" cy="18" r="1.6" fill="#ff3b5c"/>'
        : "";

    return (
      '<svg class="bot ' + mood + '" viewBox="0 0 76 76" role="img" aria-label="Botito ' + mood + '">' +
        '<ellipse cx="38" cy="70" rx="16" ry="3.2" fill="rgba(0,0,0,0.28)"/>' +
        '<rect class="bot-body" x="12" y="16" width="52" height="46" rx="16" fill="' + p.body + '"/>' +
        '<rect x="20" y="24" width="36" height="26" rx="10" fill="rgba(7,10,18,0.18)"/>' +
        '<circle class="eye" cx="30" cy="36" r="4.1" fill="' + p.eye + '"/>' +
        '<circle class="eye" cx="46" cy="36" r="4.1" fill="' + p.eye + '"/>' +
        brows +
        '<path d="' + p.mouth + '" fill="none" stroke="' + p.eye + '" stroke-width="2.4" stroke-linecap="round"/>' +
        '<circle cx="22" cy="44" r="2.4" fill="' + p.cheek + '" opacity="0.7"/>' +
        '<circle cx="54" cy="44" r="2.4" fill="' + p.cheek + '" opacity="0.7"/>' +
        '<rect x="34" y="8" width="8" height="10" rx="3" fill="' + p.body + '"/>' +
        '<circle cx="38" cy="7" r="3.4" fill="' + p.body + '"/>' +
        extras +
      "</svg>"
    );
  }

  function animateCounter(el, nextValue) {
    const start = Number(el.dataset.current || 0);
    const end = Number(nextValue);
    if (start === end) {
      el.textContent = String(end);
      el.dataset.current = String(end);
      return;
    }
    const duration = 520;
    const started = performance.now();

    function frame(now) {
      const t = Math.min(1, (now - started) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const value = Math.round(start + (end - start) * eased);
      el.textContent = String(value);
      if (t < 1) {
        requestAnimationFrame(frame);
      } else {
        el.dataset.current = String(end);
      }
    }

    requestAnimationFrame(frame);
  }

  function updateClock() {
    const now = new Date(simulatedNow());
    const time = new Intl.DateTimeFormat("es-MX", {
      timeZone: "America/Mexico_City",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    }).format(now);
    const date = new Intl.DateTimeFormat("es-MX", {
      timeZone: "America/Mexico_City",
      weekday: "long",
      day: "numeric",
      month: "long",
    }).format(now);
    document.getElementById("live-clock").textContent = time;
    document.getElementById("live-date").textContent = date;
  }

  function updateSimStatus() {
    const el = document.getElementById("sim-status");
    if (state.timeOffsetMs === 0) {
      el.textContent = "Reloj en tiempo real";
      return;
    }
    const hours = state.timeOffsetMs / HOUR;
    el.textContent = "Reloj simulado adelantado " + formatHours(hours);
  }

  function filteredDevices() {
    return state.devices.filter(function (item) {
      const stageOk = state.stageFilter === "todas" || item.stage === state.stageFilter;
      const lightOk = state.lightFilter === "todos" || trafficLight(item) === state.lightFilter;
      return stageOk && lightOk;
    });
  }

  function pendingMessages() {
    return state.messages.filter(function (item) {
      return !item.responded;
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
    const lights = { verde: 0, naranja: 0, rojo: 0 };
    let activos = 0;
    state.devices.forEach(function (item) {
      const light = trafficLight(item);
      lights[light] += 1;
      if (item.stage !== "Listo") activos += 1;
    });

    const values = {
      activos: activos,
      verde: lights.verde,
      naranja: lights.naranja,
      rojo: lights.rojo,
      citas: state.appointments.length,
      mensajes: pendingMessages().length,
    };

    Object.keys(values).forEach(function (key) {
      const el = document.querySelector('[data-counter="' + key + '"]');
      if (el) animateCounter(el, values[key]);
    });
  }

  function renderDevices() {
    const grid = document.getElementById("equipos-grid");
    const items = filteredDevices();
    document.getElementById("equipos-count").textContent =
      items.length + (items.length === 1 ? " equipo" : " equipos");

    if (!items.length) {
      grid.innerHTML = '<div class="empty-state glass">No hay equipos con esos filtros.</div>';
      return;
    }

    grid.innerHTML = items
      .map(function (item) {
        const light = trafficLight(item);
        const warranty = warrantyInfo(item);
        const idle = hoursWithoutProgress(item);
        const options = STAGES.map(function (stage) {
          return '<option value="' + stage + '"' + (stage === item.stage ? " selected" : "") + ">" + stage + "</option>";
        }).join("");

        return (
          '<article class="device-card glass" data-light="' + light + '" data-id="' + item.id + '">' +
            '<div class="card-kicker">' +
              '<span class="brand-pill">' + item.brand + "</span>" +
              '<span class="light-pill ' + light + '">' + lightLabel(light) + "</span>" +
            "</div>" +
            "<h3>" + item.model + "</h3>" +
            '<p class="issue">' + item.issue + "</p>" +
            '<ul class="meta-list">' +
              "<li>Etapa actual: <strong>" + item.stage + "</strong></li>" +
              "<li>Ingreso: <strong>" + formatDate(item.enteredAt) + "</strong></li>" +
              "<li>Horas sin avance: <strong>" + (item.stage === "Listo" ? "Listo para entrega" : formatHours(idle)) + "</strong></li>" +
            "</ul>" +
            '<div class="meta-row">' +
              '<span class="warranty-pill">' + warranty.label + " · " + warranty.remainingDays + " días restantes</span>" +
            "</div>" +
            '<label class="filter-title" for="stage-' + item.id + '">Cambiar etapa</label>' +
            '<select class="stage-select" id="stage-' + item.id + '" data-stage-id="' + item.id + '">' + options + "</select>" +
          "</article>"
        );
      })
      .join("");
  }

  function statusClass(status) {
    return status
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/\s+/g, "-");
  }

  function renderAppointments() {
    const list = document.getElementById("citas-list");
    document.getElementById("citas-count").textContent =
      state.appointments.length + (state.appointments.length === 1 ? " cita" : " citas");

    list.innerHTML = state.appointments
      .map(function (item) {
        return (
          '<li class="cita-card glass">' +
            '<div class="cita-time">' + item.start + " – " + item.end + "<span>Ventana a domicilio</span></div>" +
            "<div>" +
              "<h3>" + item.client + "</h3>" +
              '<p class="issue">' + item.equipment + "</p>" +
              '<ul class="meta-list"><li>' + item.address + "</li></ul>" +
            "</div>" +
            '<span class="status-pill ' + statusClass(item.status) + '">' + item.status + "</span>" +
          "</li>"
        );
      })
      .join("");
  }

  function renderMessages() {
    const grid = document.getElementById("mensajes-grid");
    const items = filteredMessages();
    document.getElementById("mensajes-count").textContent =
      items.length + (items.length === 1 ? " pendiente" : " pendientes");

    if (!items.length) {
      grid.innerHTML = '<div class="empty-state glass">No hay mensajes pendientes en este canal.</div>';
      return;
    }

    grid.innerHTML = items
      .map(function (item) {
        const mood = messageMood(item);
        const channelLabel = item.channel === "tiktok" ? "TikTok · @reparaiphone" : "WhatsApp";
        return (
          '<article class="message-card glass" data-mood="' + mood + '" data-id="' + item.id + '">' +
            '<div class="bot-wrap">' + botSvg(mood) + "</div>" +
            "<div>" +
              '<div class="card-kicker">' +
                '<span class="channel-pill ' + item.channel + '">' + channelLabel + "</span>" +
                '<span class="light-pill ' + (mood === "enojado" ? "rojo" : mood === "molesto" ? "naranja" : "verde") + '">' +
                  moodCopy(mood) +
                "</span>" +
              "</div>" +
              "<h3>" + item.user + "</h3>" +
              '<p class="msg-summary">' + item.summary + "</p>" +
              '<ul class="meta-list"><li>Sin respuesta: <strong>' + formatMinutes(unansweredMinutes(item)) + "</strong></li></ul>" +
              '<div class="message-actions">' +
                '<button type="button" class="btn btn-green" data-respond="' + item.id + '">Marcar como respondido</button>' +
              "</div>" +
            "</div>" +
          "</article>"
        );
      })
      .join("");
  }

  function renderClients() {
    const grid = document.getElementById("clientes-grid");
    const items = filteredClients();
    document.getElementById("clientes-count").textContent =
      items.length + (items.length === 1 ? " cliente" : " clientes");

    if (!items.length) {
      grid.innerHTML = '<div class="empty-state glass">No hay clientes en ese paso.</div>';
      return;
    }

    grid.innerHTML = items
      .map(function (item) {
        const steps = CLIENT_STEPS.map(function (step) {
          return (
            '<button type="button" class="step-btn' + (step === item.step ? " is-active" : "") +
            '" data-client-id="' + item.id + '" data-step="' + step + '">' + step + "</button>"
          );
        }).join("");

        return (
          '<article class="client-card glass" data-id="' + item.id + '">' +
            '<div class="card-kicker"><span class="brand-pill">Cliente</span></div>' +
            "<h3>" + item.name + "</h3>" +
            '<p class="client-request">' + item.request + "</p>" +
            '<ul class="meta-list"><li>Atiende: <strong>' + item.attendant + "</strong></li></ul>" +
            '<div class="required-step">' +
              "<span>Paso obligatorio</span>" +
              '<div class="step-row">' + steps + "</div>" +
            "</div>" +
          "</article>"
        );
      })
      .join("");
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
  }

  function bindEvents() {
    document.querySelectorAll(".tab").forEach(function (btn) {
      btn.addEventListener("click", function () {
        setTab(btn.dataset.tab);
      });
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
      const item = state.devices.find(function (deviceItem) {
        return deviceItem.id === select.dataset.stageId;
      });
      if (!item) return;
      item.stage = select.value;
      item.lastProgressAt = simulatedNow();
      renderCounters();
      renderDevices();
    });

    document.getElementById("mensajes-grid").addEventListener("click", function (event) {
      const btn = event.target.closest("[data-respond]");
      if (!btn) return;
      const item = state.messages.find(function (messageItem) {
        return messageItem.id === btn.dataset.respond;
      });
      if (!item) return;
      item.responded = true;
      renderCounters();
      renderMessages();
    });

    document.getElementById("clientes-grid").addEventListener("click", function (event) {
      const btn = event.target.closest("[data-client-id]");
      if (!btn) return;
      const item = state.clients.find(function (clientItem) {
        return clientItem.id === btn.dataset.clientId;
      });
      if (!item) return;
      item.step = btn.dataset.step;
      renderClients();
    });

    document.querySelectorAll("[data-advance]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.timeOffsetMs += Number(btn.dataset.advance) * MINUTE;
        renderAll();
      });
    });

    document.getElementById("reset-sim").addEventListener("click", function () {
      state.timeOffsetMs = 0;
      renderAll();
    });
  }

  bindEvents();
  renderAll();
  setInterval(updateClock, 1000);
  setInterval(function () {
    const active = document.activeElement;
    const editing = active && (active.tagName === "SELECT" || active.tagName === "BUTTON");
    renderCounters();
    if (editing) return;
    if (state.tab === "equipos") renderDevices();
    if (state.tab === "mensajes") renderMessages();
  }, 30000);
})();
