(function () {
  "use strict";

  const STAGES = ["Diagnóstico", "En reparación", "Esperando refacción", "Listo", "Entregado"];
  const HOUR = 3600000;
  const MINUTE = 60000;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const bootAt = Date.now();
  const SERVICE_PRICE = {
    Pantalla: 1800,
    Batería: 2000,
    Pila: 2500,
    Tapa: 1300,
    "Centro de carga": 1400,
  };

  const BOTS = [
    { id: "jefe", label: "JEFE", color: "pearl", role: "Núcleo" },
    { id: "dx", label: "DIAGNÓSTICO", color: "cyan", role: "Diagnóstico" },
    { id: "pantallas", label: "PANTALLAS", color: "blue", role: "Pantallas" },
    { id: "baterias", label: "BATERÍAS", color: "yellow", role: "Baterías" },
    { id: "domicilio", label: "DOMICILIO", color: "mint", role: "Citas" },
    { id: "tiktok", label: "TIKTOK", color: "purple", role: "TikTok" },
    { id: "whatsapp", label: "WHATSAPP", color: "lime", role: "WhatsApp" },
    { id: "urgentes", label: "URGENTES", color: "coral", role: "Urgencias" },
    { id: "garantia", label: "GARANTÍA", color: "orange", role: "Garantía" },
    { id: "caja", label: "CAJA", color: "gold", role: "Caja" },
  ];

  const nowReal = Date.now();

  function device(id, brand, model, short, issue, stage, cat, enteredH, idleH, price) {
    return {
      id: id, brand: brand, model: model, short: short, issue: issue, stage: stage, cat: cat,
      enteredAt: nowReal - enteredH * HOUR, lastProgressAt: nowReal - idleH * HOUR, price: price,
    };
  }

  function cita(id, hora, client, phone, deviceName, service, price, paid) {
    return {
      id: id, hora: hora, client: client, phone: phone, device: deviceName,
      service: service, price: price, paid: !!paid,
    };
  }

  function mensaje(id, user, phone, deviceName, issue, comment, hoursWaiting) {
    return {
      id: id, user: user, phone: phone, device: deviceName, issue: issue, comment: comment,
      receivedAt: nowReal - hoursWaiting * HOUR, responded: false,
    };
  }

  const state = {
    liveMode: true,
    selectedCitaId: null,
    selectedWaId: null,
    streak: 6,
    mxn: 2000,
    startMxn: 2000,
    repairsDone: 1,
    monitorTick: 0,
    flights: [],
    mesaDirty: true,
    reticleId: "cita-01",
    yankLock: false,
    log: [],
    latency: Array.from({ length: 24 }, function () { return 8 + Math.random() * 18; }),
    load: [
      { name: "Pantallas", value: 72 },
      { name: "Baterías", value: 54 },
      { name: "Carga", value: 41 },
      { name: "Domicilio", value: 63 },
      { name: "Mensajes", value: 48 },
    ],
    devices: [
      device("eq-01", "Apple", "iPhone 15 Pro", "15P", "Pantalla con mancha y táctil fantasma", "En reparación", "PANTALLA", 9, 6, 1890),
      device("eq-02", "Samsung", "Galaxy S24", "S24", "Batería se descarga en 3 horas", "Diagnóstico", "BATERÍA", 14, 11, 980),
      device("eq-03", "Redmi", "Note 13 Pro+", "N13", "No carga; puerto flojo", "En reparación", "CARGA", 20, 16, 720),
      device("eq-04", "Apple", "iPad Air", "IPAD", "Apple Pencil no responde", "Esperando refacción", "IPAD", 30, 27, 1450),
      device("eq-05", "Oppo", "Reno 10", "RENO", "Micrófono mudo en llamadas", "En reparación", "PANTALLA", 18, 12, 640),
      device("eq-06", "Apple", "iPhone 14 Pro", "14P", "Face ID falla con poca luz", "Listo", "PANTALLA", 26, 2, 1290),
      device("eq-07", "Samsung", "Galaxy A54", "A54", "Se mojó y no enciende", "Diagnóstico", "MOJADO", 52, 50, 860),
      device("eq-08", "Motorola", "Edge 40", "E40", "Reinicios al abrir cámara", "En reparación", "BATERÍA", 28, 25, 770),
    ],
    appointments: [
      cita("cita-01", "09:00", "María Fernanda López", "442 118 3301", "iPhone 13", "Pantalla", 1800, false),
      cita("cita-02", "10:30", "Jorge Ramírez", "442 267 4418", "Samsung S23", "Pila", 2500, false),
      cita("cita-03", "12:00", "Ana Sofía Méndez", "442 390 5520", "iPad Air 5", "Tapa", 1300, false),
      cita("cita-04", "14:00", "Luis Alberto Cruz", "442 551 7734", "Redmi Note 13 Pro+", "Centro de carga", 1400, false),
      cita("cita-05", "16:30", "Karla Hernández", "442 704 9182", "iPhone 14 Pro Max", "Batería", 2000, true),
    ],
    messages: [
      mensaje("wa-01", "Paola Núñez", "442 267 8810", "Redmi Note 13 Pro+", "Pantalla", "Se me cayó el Redmi y la pantalla quedó estrellada. ¿Pueden pasar hoy?", 1.6),
      mensaje("wa-02", "Héctor Salinas", "442 551 0938", "iPad Air 5", "Tapa", "La tapa del iPad se abrió y ya no cierra bien. ¿Tienen refacción?", 5.4),
      mensaje("wa-03", "Lucía Ortega", "442 812 4490", "Galaxy S24", "Batería", "La batería se infló y el teléfono ya no cierra. Me urge.", 9.2),
      mensaje("wa-04", "Andrés Villaseñor", "442 933 1506", "iPhone 13", "Centro de carga", "No carga aunque cambie el cable. ¿Van a Centro Sur?", 18.5),
      mensaje("wa-05", "Sofía Rangel", "442 288 4109", "iPhone 14 Pro Max", "Pila", "La pila dura menos de dos horas. ¿Cuánto sale el cambio?", 28.0),
    ],
  };

  const LOG_POOL = [
    "Raúl calibra el cautín en mesa de pantallas",
    "Camila confirma ruta a Juriquilla",
    "Iván mide voltaje de batería S23",
    "Citas dentro de 9:00 a 18:00",
    "Garantía de 60 días visible en equipos",
    "Radar domicilio barre colonias de Qro",
    "Núcleo del taller sigue en línea",
  ];

  function $(id) { return document.getElementById(id); }

  function hoursIdle(item) {
    if (item.stage === "Listo" || item.stage === "Entregado") return 0;
    return Math.max(0, (Date.now() - item.lastProgressAt) / HOUR);
  }

  function traffic(item) {
    const h = hoursIdle(item);
    if (h > 48) return "rojo";
    if (h > 24) return "naranja";
    return "verde";
  }

  function unanswered(item) {
    return Math.max(0, (Date.now() - item.receivedAt) / MINUTE);
  }

  function waitHours(item) { return unanswered(item) / 60; }

  function mood(item) {
    const hours = waitHours(item);
    if (hours > 24) return "enojado";
    if (hours >= 4) return "molesto";
    return "tranquilo";
  }

  function messageLight(item) {
    const current = mood(item);
    if (current === "enojado") return "rojo";
    if (current === "molesto") return "naranja";
    return "verde";
  }

  function formatWait(item) {
    const mins = unanswered(item);
    if (mins < 60) return Math.round(mins) + " min";
    const hours = mins / 60;
    if (hours < 24) return (Math.round(hours * 10) / 10) + " h";
    return (Math.round((hours / 24) * 10) / 10) + " d";
  }

  function pendingMessages() {
    return state.messages.filter(function (m) { return !m.responded; });
  }

  function activeDevices() {
    return state.devices.filter(function (d) { return d.stage !== "Entregado"; });
  }

  function radarCitas() {
    return state.appointments.slice(0, 8);
  }

  function objetivoTotal() {
    return state.appointments.reduce(function (sum, item) { return sum + item.price; }, 0);
  }

  function cobradoTotal() {
    return state.appointments.reduce(function (sum, item) { return sum + (item.paid ? item.price : 0); }, 0);
  }

  function formatMxn(n) {
    return "$" + Math.round(n).toLocaleString("es-MX");
  }

  function clockStamp(ts) {
    return new Intl.DateTimeFormat("es-MX", {
      timeZone: "America/Mexico_City",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    }).format(new Date(ts));
  }

  function pad(n) { return String(n).padStart(2, "0"); }

  function idleVars(index) {
    const delay = ((index * 0.41) % 2.6).toFixed(2);
    const dur = (3.1 + (index % 5) * 0.38).toFixed(2);
    const glanceDelay = ((index * 0.27) % 1.8).toFixed(2);
    const glanceDur = (2.8 + (index % 4) * 0.45).toFixed(2);
    return "--idle-delay:" + delay + "s;--idle-dur:" + dur + "s;--glance-delay:" + glanceDelay + "s;--glance-dur:" + glanceDur + "s";
  }

  function pushLog(text) {
    state.log.push({ time: clockStamp(Date.now()), text: text });
    state.log = state.log.slice(-18);
    renderLog();
  }

  function renderLog() {
    $("shop-log").innerHTML = state.log.map(function (item) {
      return "<li><time>" + item.time + "</time>" + item.text + "</li>";
    }).join("");
  }

  function orbHtml(color, withFace) {
    return (
      '<div class="orb-bot" data-color="' + color + '">' +
        '<div class="orb-sphere"><span class="orb-shine"></span><span class="orb-face">' +
        '<span class="orb-eye left"></span><span class="orb-eye right"></span>' +
        (withFace ? '<span class="orb-brow left"></span><span class="orb-brow right"></span><span class="orb-mouth"></span>' : "") +
        "</span></div>" +
      "</div>"
    );
  }

  function renderMesa() {
    $("mesa-slots").innerHTML = BOTS.map(function (bot) {
      const away = state.flights.some(function (f) { return f.botId === bot.id; });
      return (
        '<button type="button" class="mesa-slot' + (away ? " is-away" : "") + '" data-bot="' + bot.id + '" title="' + bot.role + '">' +
          '<span class="slot-hole">' + orbHtml(bot.color) + "</span>" +
          "<b>" + bot.label + "</b>" +
        "</button>"
      );
    }).join("");
    const awayCount = state.flights.length;
    $("mesa-status").textContent = awayCount ? awayCount + " en vuelo" : BOTS.length + " en puesto";
  }

  function renderLoad() {
    $("load-sliders").innerHTML = state.load.map(function (row) {
      return (
        '<div class="load-row"><span>' + row.name + '</span><div class="load-track"><b style="width:' + row.value + '%"></b><i style="left:' + row.value + '%"></i></div><strong>' + row.value + "</strong></div>"
      );
    }).join("");
    $("load-traced").textContent = state.load.filter(function (r) { return r.value > 50; }).length + " / " + state.load.length;
  }

  function renderTickets() {
    const items = activeDevices().slice(0, 8);
    $("ticket-total").textContent = items.length + " tx";
    $("ticket-feed").innerHTML = items.map(function (item) {
      const light = traffic(item);
      const cls = light === "rojo" ? "bad" : light === "naranja" ? "warn" : "ok";
      const hue = light === "rojo" ? "#ff4d5e" : light === "naranja" ? "#ff9a2e" : "#3dff86";
      return (
        "<li><span class=\"tag\" style=\"background:" + hue + "\">" + item.short.slice(0, 2) + "</span><span>" + item.model + " · " + item.stage + '</span><span class="' + cls + '">' +
        (item.stage === "Listo" ? "LISTO" : Math.round(hoursIdle(item)) + "h") + "</span></li>"
      );
    }).join("");
  }

  function renderStages() {
    const counts = {};
    STAGES.forEach(function (s) { counts[s] = 0; });
    state.devices.forEach(function (d) { counts[d.stage] += 1; });
    $("stage-pills").innerHTML = STAGES.filter(function (s) { return s !== "Entregado"; }).map(function (s) {
      return "<span>" + s + " " + counts[s] + "</span>";
    }).join("");
    $("nucleus-meta").textContent = (1.1 + Math.random() * 0.3).toFixed(1) + "k pulsos · " + state.appointments.length + " citas";
  }

  function flankPositions(count, w, h) {
    const cx = w / 2;
    const cy = h / 2 + 6;
    const leftCount = Math.ceil(count / 2);
    const rightCount = count - leftCount;
    const pts = [];
    function column(n, side) {
      for (let i = 0; i < n; i += 1) {
        const t = n === 1 ? 0.5 : i / (n - 1);
        pts.push({
          x: cx + side * Math.min(w * 0.34, 168),
          y: cy - 78 + t * 156,
        });
      }
    }
    column(leftCount, -1);
    column(rightCount, 1);
    return pts;
  }

  function renderNodes() {
    const stage = $("radar-stage");
    const rect = stage.getBoundingClientRect();
    const items = radarCitas();
    const pts = flankPositions(items.length, rect.width, rect.height);
    $("radar-nodes").innerHTML = items.map(function (item, i) {
      const p = pts[i];
      const color = item.paid ? "gold" : "mint";
      return (
        '<button type="button" class="cita-botcito' + (state.selectedCitaId === item.id ? " is-open" : "") + (item.paid ? " is-paid" : "") + '" data-cita="' + item.id + '" data-node="' + item.id + '" style="left:' + p.x + "px;top:" + p.y + "px;" + idleVars(i) + '">' +
          orbHtml(color, true) +
          "<b>" + item.device + "</b>" +
          '<i class="cita-badge">✓</i>' +
        "</button>"
      );
    }).join("");
  }

  function renderOps() {
    const items = activeDevices();
    $("ops-count").textContent = items.length + " equipos";
    $("ops-list").innerHTML = items.map(function (item) {
      const light = traffic(item);
      const color = light === "rojo" ? "#ff4d5e" : light === "naranja" ? "#ff9a2e" : "#3dff86";
      return (
        '<article class="ops-row" data-id="' + item.id + '">' +
          '<div class="ops-icon" style="background:' + color + '">' + item.short.slice(0, 2) + "</div>" +
          '<div class="ops-copy"><strong>' + item.brand + " " + item.model + "</strong><span>" + item.issue + " · " + item.stage + '</span><span class="warranty-mini">Garantía 60 días</span></div>' +
          '<div class="ops-metric"><b style="color:' + color + '">' + (item.stage === "Listo" ? "LISTO" : Math.round(hoursIdle(item)) + " h") + "</b><span>" + light + "</span></div>" +
          '<button type="button" class="btn btn-green" data-advance="' + item.id + '">' + (item.stage === "Listo" ? "Entregar" : "Avanzar →") + "</button>" +
        "</article>"
      );
    }).join("");
  }

  function renderWhatsApp() {
    const items = pendingMessages();
    $("wa-count").textContent = items.length + " pendientes";
    $("wa-list").innerHTML = items.map(function (item, i) {
      const m = mood(item);
      const light = messageLight(item);
      const color = m === "enojado" ? "coral" : m === "molesto" ? "orange" : "mint";
      return (
        '<button type="button" class="botcito' + (state.selectedWaId === item.id ? " is-open" : "") + '" data-wa="' + item.id + '" data-mood="' + m + '" data-light="' + light + '" style="' + idleVars(i + 3) + '">' +
          orbHtml(color, true) +
          "<b>" + item.device + "</b>" +
        "</button>"
      );
    }).join("") || '<p class="dim" style="padding:8px">No hay mensajes de WhatsApp en espera.</p>';
  }

  function renderObjetivo() {
    const total = objetivoTotal();
    const cobrado = cobradoTotal();
    const pct = total ? Math.round((cobrado / total) * 100) : 0;
    $("objetivo-count").textContent = state.appointments.length + (state.appointments.length === 1 ? " cita hoy" : " citas hoy");
    $("objetivo-total").textContent = formatMxn(total) + " MXN";
    $("objetivo-cobrado").textContent = formatMxn(cobrado) + " MXN";
    $("objetivo-pct").textContent = pct + "%";
    $("objetivo-fill").style.width = pct + "%";
    $("objetivo-list").innerHTML = state.appointments.map(function (item) {
      return (
        '<li class="' + (item.paid ? "is-paid" : "") + '">' +
          "<span>" + item.device + " · " + item.service + "</span>" +
          "<b>" + formatMxn(item.price) + "</b>" +
          '<button type="button" class="btn ' + (item.paid ? "btn-ghost" : "btn-green") + '" data-collect="' + item.id + '"' + (item.paid ? " disabled" : "") + ">" +
            (item.paid ? "Cobrado" : "Cobrar") +
          "</button>" +
        "</li>"
      );
    }).join("");
  }

  function ensureOdo(value) {
    const el = $("caja-mxn");
    const digits = String(Math.max(0, Math.round(value)));
    const formatted = digits.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    if (el.dataset.pattern !== formatted) {
      el.innerHTML = '<span class="odo-prefix">$</span>' + formatted.split("").map(function (ch) {
        if (ch === ",") return '<span class="odo-comma">,</span>';
        let reel = "";
        for (let n = 0; n <= 9; n += 1) reel += "<b>" + n + "</b>";
        return '<span class="odo-window"><span class="odo-reel">' + reel + "</span></span>";
      }).join("");
      el.dataset.pattern = formatted;
    }
    const reels = el.querySelectorAll(".odo-reel");
    const nums = digits.split("");
    reels.forEach(function (reel, i) {
      reel.style.transform = "translateY(" + (-Number(nums[i]) * 32) + "px)";
    });
  }

  function renderCaja() {
    state.mxn = cobradoTotal();
    ensureOdo(state.mxn);
    $("header-mxn").textContent = formatMxn(state.mxn);
    $("caja-delta").textContent = "+" + formatMxn(Math.max(0, state.mxn - state.startMxn)) + " cobrado hoy";
    const paidCount = state.appointments.filter(function (item) { return item.paid; }).length;
    $("caja-meta").textContent = paidCount + " cobradas · 9:00–18:00";
    $("streak-count").textContent = String(state.streak);
  }

  function renderGaugesMeta() {
    const loadAvg = Math.round(state.load.reduce(function (s, r) { return s + r.value; }, 0) / state.load.length);
    const delayed = activeDevices().filter(function (d) { return traffic(d) !== "verde"; }).length;
    const punctual = Math.max(42, 96 - delayed * 8);
    $("gauge-load-val").textContent = loadAvg + "%";
    $("gauge-punctual-val").textContent = punctual + "%";
    $("gauge-load").dataset.value = String(loadAvg);
    $("gauge-punctual").dataset.value = String(punctual);
    $("radar-blips").textContent = state.appointments.length + " citas";
    const next = state.appointments.find(function (item) { return !item.paid; }) || state.appointments[0];
    $("next-cita").textContent = next ? "siguiente · " + next.hora + " " + next.device : "siguiente · —";
    $("latency-readout").textContent = "dx " + Math.round(state.latency[state.latency.length - 1]) + " · rsp " + Math.round(6 + Math.random() * 8);
  }

  function renderCitaModal() {
    const item = state.appointments.find(function (c) { return c.id === state.selectedCitaId; });
    const modal = $("cita-modal");
    if (!item) {
      modal.hidden = true;
      return;
    }
    modal.hidden = false;
    $("cita-modal-device").textContent = item.device;
    $("cita-modal-name").textContent = item.client;
    $("cita-modal-phone").textContent = item.phone;
    $("cita-modal-hora").textContent = item.hora;
    $("cita-modal-service").textContent = item.service;
    $("cita-modal-price").textContent = formatMxn(item.price) + " MXN";
    $("cita-modal-status").textContent = item.paid ? "Cobrada" : "Confirmada · pendiente de cobro";
    $("cita-collect").disabled = item.paid;
    $("cita-collect").dataset.collect = item.id;
  }

  function renderWaModal() {
    const item = state.messages.find(function (m) { return m.id === state.selectedWaId && !m.responded; });
    const modal = $("wa-modal");
    if (!item) {
      modal.hidden = true;
      return;
    }
    modal.hidden = false;
    $("wa-modal-name").textContent = item.user;
    $("wa-modal-comment").textContent = item.comment;
    $("wa-modal-phone").textContent = item.phone;
    $("wa-modal-device").textContent = item.device;
    $("wa-modal-issue").textContent = item.issue;
    $("wa-modal-wait").textContent = formatWait(item) + " · " + messageLight(item);
    $("wa-confirm").dataset.wa = item.id;
  }

  function renderAll() {
    renderMesa();
    renderLoad();
    renderTickets();
    renderStages();
    renderNodes();
    renderOps();
    renderWhatsApp();
    renderObjetivo();
    renderCaja();
    renderGaugesMeta();
    renderCitaModal();
    renderWaModal();
    renderLog();
  }

  function nextStage(stage) {
    const i = STAGES.indexOf(stage);
    return STAGES[Math.min(i + 1, STAGES.length - 1)];
  }

  function showBanner(title, meta) {
    const overlay = $("event-overlay");
    $("event-banner").textContent = title;
    $("callout-tl").textContent = meta.tl || "DX · TALLER QRO";
    $("callout-tr").textContent = meta.tr || "SEMÁFORO · EN VIVO";
    $("callout-bl").textContent = meta.bl || "DOMICILIO · 9:00–18:00";
    $("callout-br").textContent = meta.br || "GARANTÍA · 60 DÍAS";
    overlay.hidden = false;
    window.setTimeout(function () { overlay.hidden = true; }, reduceMotion ? 400 : 2000);
  }

  function launchBot(botId, pill, target) {
    if (state.flights.some(function (f) { return f.botId === botId; })) return;
    const bot = BOTS.find(function (b) { return b.id === botId; }) || BOTS[0];
    const slot = document.querySelector('[data-bot="' + bot.id + '"] .slot-hole');
    const radar = $("radar-stage").getBoundingClientRect();
    const from = slot ? slot.getBoundingClientRect() : { left: 80, top: 80, width: 34, height: 34 };
    const dest = target || { x: radar.left + radar.width * 0.5, y: radar.top + radar.height * 0.42 };
    state.flights.push({
      botId: bot.id,
      color: bot.color,
      pill: pill || bot.label,
      x0: from.left + from.width / 2,
      y0: from.top + from.height / 2,
      x1: dest.x,
      y1: dest.y,
      born: performance.now(),
      dur: reduceMotion ? 200 : 2400,
    });
    state.mesaDirty = true;
    renderMesa();
  }

  function nodeCenter(id) {
    const node = document.querySelector('[data-node="' + id + '"]');
    if (!node) {
      const radar = $("radar-stage").getBoundingClientRect();
      return { x: radar.left + radar.width / 2, y: radar.top + radar.height * 0.4 };
    }
    const r = node.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }

  function spawnBadge(text, color, nodeId) {
    const stage = $("radar-stage").getBoundingClientRect();
    const c = nodeCenter(nodeId);
    const el = document.createElement("div");
    el.className = "alert-badge " + color;
    el.textContent = text;
    el.style.left = (c.x - stage.left) + "px";
    el.style.top = (c.y - stage.top) + "px";
    $("radar-badges").appendChild(el);
    window.setTimeout(function () { el.remove(); }, 1800);
  }

  function playHandYank(citaId) {
    const target = document.querySelector('[data-cita="' + citaId + '"]');
    const hand = $("boss-hand");
    const boss = $("boss-bot");
    const stage = $("radar-stage");
    if (!target || !hand || !boss || !stage) return;
    const stageRect = stage.getBoundingClientRect();
    const bossRect = boss.getBoundingClientRect();
    const targetRect = target.getBoundingClientRect();
    const x0 = bossRect.left + bossRect.width / 2 - stageRect.left;
    const y0 = bossRect.top + bossRect.height / 2 - stageRect.top;
    const x1 = targetRect.left + targetRect.width / 2 - stageRect.left;
    const y1 = targetRect.top + targetRect.height / 2 - stageRect.top;
    const dx = x0 - x1;
    const dy = y0 - y1;
    const dist = Math.max(36, Math.hypot(x1 - x0, y1 - y0) - 28);
    const angle = Math.atan2(y1 - y0, x1 - x0) * 180 / Math.PI;
    hand.style.left = x0 + "px";
    hand.style.top = y0 + "px";
    hand.style.setProperty("--reach", dist + "px");
    hand.style.setProperty("--angle", angle + "deg");
    target.style.setProperty("--yank-x", dx * 0.42 + "px");
    target.style.setProperty("--yank-y", dy * 0.42 + "px");
    hand.classList.remove("is-yanking");
    target.classList.remove("is-yanked");
    void hand.offsetWidth;
    hand.classList.add("is-yanking");
    target.classList.add("is-yanked");
    state.yankLock = true;
    window.setTimeout(function () {
      hand.classList.remove("is-yanking");
      target.classList.remove("is-yanked");
      state.yankLock = false;
    }, reduceMotion ? 80 : 1100);
  }

  function collectCita(id) {
    const item = state.appointments.find(function (c) { return c.id === id; });
    if (!item || item.paid) return;
    item.paid = true;
    state.repairsDone += 1;
    state.streak += 1;
    pushLog("Cobrado " + item.device + " · " + item.service + " · " + formatMxn(item.price));
    launchBot("caja", "+" + formatMxn(item.price), nodeCenter(item.id));
    showBanner("¡REPARACIÓN COBRADA!", { tl: item.client, tr: item.device, bl: item.service, br: formatMxn(item.price) + " MXN" });
    renderAll();
    playHandYank(item.id);
  }

  function confirmWhatsApp(id) {
    const item = state.messages.find(function (m) { return m.id === id; });
    if (!item || item.responded) return;
    item.responded = true;
    const price = SERVICE_PRICE[item.issue] || 1500;
    const hora = ["09:30", "11:00", "13:00", "15:30", "17:00"][state.appointments.length % 5];
    const newId = "cita-wa-" + Date.now();
    state.appointments.push(cita(newId, hora, item.user, item.phone, item.device, item.issue, price, false));
    state.selectedWaId = null;
    pushLog("WhatsApp confirmado · " + item.user + " · " + item.device);
    launchBot("whatsapp", "CITA HOY", nodeCenter(newId));
    showBanner("¡CITA CONFIRMADA!", { tl: item.user, tr: item.device, bl: hora, br: item.issue });
    renderAll();
    window.setTimeout(function () { playHandYank(newId); }, 40);
  }

  function advanceDevice(id) {
    const item = state.devices.find(function (d) { return d.id === id; });
    if (!item || item.stage === "Entregado") return;
    item.stage = nextStage(item.stage);
    item.lastProgressAt = Date.now();
    pushLog(item.model + " pasó a " + item.stage);
    launchBot(item.cat === "PANTALLA" ? "pantallas" : item.cat === "BATERÍA" ? "baterias" : "dx", item.short, nodeCenter(state.reticleId));
    if (item.stage === "Listo") showBanner("¡LISTO PARA ENTREGA!", { tl: item.model, tr: "ETAPA · LISTO", bl: "TALLER · QRO", br: "GARANTÍA · 60 DÍAS" });
    renderAll();
  }

  function fireEvent(manual) {
    if (manual) {
      window.setTimeout(function () {
        if ($("event-overlay").hidden) {
          showBanner("¡EVENTO DEL TALLER!", { tl: "NÚCLEO · QRO", tr: "EN VIVO", bl: "DOMICILIO · 9:00–18:00", br: "GARANTÍA · 60 DÍAS" });
        }
      }, 40);
    }
    const roll = Math.random();
    if (roll < 0.4) {
      const samples = [
        { user: "Mila Jurica", phone: "442 145 7782", device: "iPhone XR", issue: "Batería", comment: "¿Cambian batería de iPhone XR hoy en Jurica?" },
        { user: "Sofía Rangel", phone: "442 288 4109", device: "Galaxy A15", issue: "Pantalla", comment: "Galaxy A15 en logo. ¿Pasan a Candiles?" },
        { user: "Iván Centro", phone: "442 619 3304", device: "iPhone 12", issue: "Centro de carga", comment: "El iPhone 12 ya no carga. ¿Atienden en el Centro?" },
      ];
      const sample = samples[Math.floor(Math.random() * samples.length)];
      state.messages.unshift(mensaje("wa-live-" + Date.now(), sample.user, sample.phone, sample.device, sample.issue, sample.comment, 0.2));
      pushLog("Nuevo WhatsApp de " + sample.user);
      launchBot("whatsapp", "NUEVO WA", nodeCenter(state.reticleId));
      if (manual) showBanner("¡NUEVO WHATSAPP!", { tl: sample.user, tr: sample.device, bl: "MENSAJE EN ESPERA", br: "TALLER · QRO" });
      renderAll();
      return;
    }
    const pending = activeDevices().filter(function (d) { return d.stage !== "Listo"; });
    const item = pending[Math.floor(Math.random() * pending.length)];
    if (item) {
      advanceDevice(item.id);
      return;
    }
    const citaItem = state.appointments[Math.floor(Math.random() * state.appointments.length)];
    spawnBadge("CITA " + citaItem.hora, "gold", citaItem.id);
    playHandYank(citaItem.id);
    if (manual) showBanner("¡CITA " + citaItem.hora + "!", { tl: citaItem.client, tr: citaItem.device, bl: citaItem.service, br: "9:00–18:00" });
    renderAll();
  }

  function updateClock() {
    const now = new Date();
    $("live-clock").textContent = new Intl.DateTimeFormat("es-MX", {
      timeZone: "America/Mexico_City",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    }).format(now);
    const elapsed = Math.floor((Date.now() - bootAt) / 1000);
    $("live-uptime").textContent = pad(Math.floor(elapsed / 3600)) + ":" + pad(Math.floor((elapsed % 3600) / 60)) + ":" + pad(elapsed % 60) + " / 24h";
    state.monitorTick = (state.monitorTick + 1) % 3;
    $("monitor-label").textContent = "monitoreando" + ".".repeat(state.monitorTick + 1);
    $("nucleus-status").textContent = state.liveMode ? "vigilando" + ".".repeat(state.monitorTick + 1) : "en pausa";
  }

  function bind() {
    $("live-toggle").addEventListener("click", function () {
      state.liveMode = !state.liveMode;
      this.classList.toggle("is-on", state.liveMode);
      this.setAttribute("aria-pressed", state.liveMode ? "true" : "false");
      this.textContent = state.liveMode ? "Modo en vivo" : "Pausado";
      pushLog(state.liveMode ? "Modo en vivo activado" : "Modo en vivo en pausa");
    });
    $("fire-event").addEventListener("click", function () { fireEvent(true); });

    $("radar-nodes").addEventListener("click", function (event) {
      const btn = event.target.closest("[data-cita]");
      if (!btn) return;
      state.selectedCitaId = btn.dataset.cita;
      state.reticleId = btn.dataset.cita;
      renderNodes();
      renderCitaModal();
      playHandYank(btn.dataset.cita);
      launchBot("jefe", "CITA", nodeCenter(btn.dataset.cita));
    });

    $("mesa-slots").addEventListener("click", function (event) {
      const btn = event.target.closest("[data-bot]");
      if (!btn) return;
      const bot = BOTS.find(function (b) { return b.id === btn.dataset.bot; });
      launchBot(bot.id, bot.label, nodeCenter(state.reticleId));
      pushLog(bot.label + " salió de la mesa");
    });

    $("ops-list").addEventListener("click", function (event) {
      const adv = event.target.closest("[data-advance]");
      if (adv) advanceDevice(adv.dataset.advance);
    });

    $("wa-list").addEventListener("click", function (event) {
      const btn = event.target.closest("[data-wa]");
      if (!btn) return;
      state.selectedWaId = btn.dataset.wa;
      renderWhatsApp();
      renderWaModal();
    });

    $("objetivo-list").addEventListener("click", function (event) {
      const btn = event.target.closest("[data-collect]");
      if (btn) collectCita(btn.dataset.collect);
    });

    $("cita-collect").addEventListener("click", function () {
      if (this.dataset.collect) collectCita(this.dataset.collect);
    });
    $("cita-modal-close").addEventListener("click", function () {
      state.selectedCitaId = null;
      $("cita-modal").hidden = true;
      renderNodes();
    });
    $("cita-modal").addEventListener("click", function (event) {
      if (event.target === this) {
        state.selectedCitaId = null;
        this.hidden = true;
      }
    });

    $("wa-confirm").addEventListener("click", function () {
      if (this.dataset.wa) confirmWhatsApp(this.dataset.wa);
    });
    $("wa-modal-close").addEventListener("click", function () {
      state.selectedWaId = null;
      $("wa-modal").hidden = true;
      renderWhatsApp();
    });
    $("wa-modal").addEventListener("click", function (event) {
      if (event.target === this) {
        state.selectedWaId = null;
        this.hidden = true;
      }
    });
  }

  function fitCanvas(canvas, cssW, cssH) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.floor(cssW * dpr));
    canvas.height = Math.max(1, Math.floor(cssH * dpr));
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return ctx;
  }

  function startLoops() {
    const bg = $("bg-canvas");
    const radar = $("radar-canvas");
    const flight = $("flight-canvas");
    const mini = $("mini-radar-canvas");
    const wave = $("brainwave-canvas");
    const latency = $("latency-canvas");
    const gLoad = $("gauge-load");
    const gPun = $("gauge-punctual");
    const particles = [];
    const blips = [];
    let frame = 0;
    let needleLoad = 40;
    let needlePun = 80;

    for (let i = 0; i < 48; i += 1) {
      particles.push({ x: Math.random(), y: Math.random(), r: Math.random() * 1.4 + 0.3, a: Math.random() });
    }
    for (let i = 0; i < 5; i += 1) {
      blips.push({ a: Math.random() * Math.PI * 2, r: 0.2 + Math.random() * 0.7, life: Math.random() });
    }

    function resize() {
      bg.width = window.innerWidth;
      bg.height = window.innerHeight;
      const stage = $("radar-stage").getBoundingClientRect();
      fitCanvas(radar, stage.width, stage.height);
      fitCanvas(flight, stage.width, stage.height);
      const miniBox = mini.parentElement.getBoundingClientRect();
      fitCanvas(mini, miniBox.width, miniBox.height);
      const waveBox = wave.parentElement.getBoundingClientRect();
      fitCanvas(wave, waveBox.width || 160, waveBox.height || 22);
      fitCanvas(latency, latency.clientWidth || 180, 52);
      fitCanvas(gLoad, gLoad.clientWidth || 90, 62);
      fitCanvas(gPun, gPun.clientWidth || 90, 62);
      renderNodes();
    }

    function drawBg() {
      const ctx = bg.getContext("2d");
      ctx.clearRect(0, 0, bg.width, bg.height);
      particles.forEach(function (p) {
        p.y -= 0.0007;
        if (p.y < 0) p.y = 1;
        ctx.fillStyle = "rgba(126, 214, 196," + (0.08 + p.a * 0.16) + ")";
        ctx.beginPath();
        ctx.arc(p.x * bg.width, p.y * bg.height, p.r, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    function drawRadar(now) {
      const ctx = radar.getContext("2d");
      const w = radar.clientWidth;
      const h = radar.clientHeight;
      ctx.clearRect(0, 0, w, h);
      const cx = w / 2;
      const cy = h / 2 + 4;
      const breath = 0.2 + Math.sin(now / 1600) * 0.05;
      for (let i = 1; i <= 4; i += 1) {
        ctx.beginPath();
        ctx.strokeStyle = i % 2 ? "rgba(110, 214, 206," + (breath + 0.08) + ")" : "rgba(126, 196, 168," + breath + ")";
        ctx.lineWidth = i === 4 ? 1.4 : 1;
        ctx.setLineDash(i === 2 ? [4, 6] : []);
        ctx.arc(cx, cy, Math.min(w, h) * 0.12 * i, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.setLineDash([]);

      const items = radarCitas();
      const pts = flankPositions(items.length, w, h);
      ctx.strokeStyle = "rgba(110, 214, 206, 0.28)";
      ctx.lineWidth = 1;
      pts.forEach(function (p) {
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
      });

      const target = items.findIndex(function (d) { return d.id === state.reticleId; });
      if (target >= 0) {
        const p = pts[target];
        const s = 18 + Math.sin(now / 180) * 2;
        ctx.strokeStyle = "#8ee0d4";
        ctx.lineWidth = 1.6;
        ctx.shadowColor = "#8ee0d4";
        ctx.shadowBlur = 8;
        ctx.strokeRect(p.x - s, p.y - s, s * 2, s * 2);
        ctx.shadowBlur = 0;
      }
    }

    function drawFlights(now) {
      const ctx = flight.getContext("2d");
      ctx.clearRect(0, 0, flight.clientWidth, flight.clientHeight);
      const stage = $("radar-stage").getBoundingClientRect();
      const ghosts = $("flight-ghosts");
      ghosts.innerHTML = "";
      const before = state.flights.length;
      state.flights = state.flights.filter(function (f) { return now - f.born < f.dur; });
      if (before !== state.flights.length) state.mesaDirty = true;
      state.flights.forEach(function (f) {
        const t = Math.min(1, (now - f.born) / f.dur);
        const go = t < 0.45 ? t / 0.45 : t < 0.7 ? 1 : 1 - (t - 0.7) / 0.3;
        const ease = go < 0.5 ? 2 * go * go : 1 - Math.pow(-2 * go + 2, 2) / 2;
        const x = f.x0 + (f.x1 - f.x0) * ease;
        const y = f.y0 + (f.y1 - f.y0) * ease - Math.sin(ease * Math.PI) * 70;
        ctx.beginPath();
        ctx.strokeStyle = "rgba(142, 224, 212, 0.55)";
        ctx.lineWidth = 2;
        ctx.moveTo(f.x0 - stage.left, f.y0 - stage.top);
        ctx.quadraticCurveTo((f.x0 + x) / 2 - stage.left, Math.min(f.y0, y) - stage.top - 50, x - stage.left, y - stage.top);
        ctx.stroke();
        const ghost = document.createElement("div");
        ghost.className = "flying-bot";
        ghost.style.left = x + "px";
        ghost.style.top = y + "px";
        ghost.innerHTML = orbHtml(f.color);
        ghosts.appendChild(ghost);
        const pill = document.createElement("div");
        pill.className = "flight-pill";
        pill.style.left = x + "px";
        pill.style.top = y + "px";
        pill.textContent = f.pill;
        ghosts.appendChild(pill);
      });
      if (state.mesaDirty) {
        state.mesaDirty = false;
        renderMesa();
      }
    }

    function drawMini(now) {
      const ctx = mini.getContext("2d");
      const w = mini.clientWidth;
      const h = mini.clientHeight;
      ctx.clearRect(0, 0, w, h);
      const cx = w / 2;
      const cy = h / 2;
      const r = Math.min(w, h) / 2 - 2;
      ctx.strokeStyle = "rgba(110, 214, 206, 0.28)";
      ctx.beginPath(); ctx.arc(cx, cy, r * 0.66, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx, cy, r * 0.33, 0, Math.PI * 2); ctx.stroke();
      blips.forEach(function (b) {
        ctx.fillStyle = "rgba(142, 224, 212, 0.55)";
        ctx.beginPath();
        ctx.arc(cx + Math.cos(b.a) * b.r * r, cy + Math.sin(b.a) * b.r * r, 2.2, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    function drawWave(now) {
      const ctx = wave.getContext("2d");
      const w = wave.clientWidth;
      const h = wave.clientHeight;
      ctx.clearRect(0, 0, w, h);
      ctx.beginPath();
      for (let x = 0; x < w; x += 2) {
        const y = h / 2 + Math.sin(x * 0.08 + now * 0.006) * 6 + Math.sin(x * 0.2 + now * 0.01) * 2;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = "#8ee0d4";
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }

    function drawLatency() {
      const ctx = latency.getContext("2d");
      const w = latency.clientWidth;
      const h = latency.clientHeight;
      ctx.clearRect(0, 0, w, h);
      const n = state.latency.length;
      const bw = w / n;
      state.latency.forEach(function (v, i) {
        const bh = (v / 32) * (h - 4);
        ctx.fillStyle = i % 2 ? "rgba(110, 214, 206, 0.72)" : "rgba(214, 176, 106, 0.7)";
        ctx.fillRect(i * bw + 1, h - bh, Math.max(2, bw - 2), bh);
      });
    }

    function drawGauge(canvas, needle) {
      const ctx = canvas.getContext("2d");
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      ctx.clearRect(0, 0, w, h);
      const cx = w / 2;
      const cy = h - 6;
      const r = Math.min(w / 2 - 6, h - 10);
      ctx.beginPath();
      ctx.strokeStyle = "rgba(255,255,255,0.08)";
      ctx.lineWidth = 7;
      ctx.arc(cx, cy, r, Math.PI, 0);
      ctx.stroke();
      const grd = ctx.createLinearGradient(cx - r, cy, cx + r, cy);
      grd.addColorStop(0, "#6fbf9a");
      grd.addColorStop(0.6, "#d6b06a");
      grd.addColorStop(1, "#d9897a");
      ctx.strokeStyle = grd;
      ctx.beginPath();
      ctx.arc(cx, cy, r, Math.PI, 0);
      ctx.stroke();
      const a = Math.PI + (needle / 100) * Math.PI;
      ctx.strokeStyle = "#e7d7b0";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a) * (r - 4), cy + Math.sin(a) * (r - 4));
      ctx.stroke();
    }

    function loop(now) {
      frame += 1;
      drawBg();
      drawRadar(now);
      drawFlights(now);
      drawMini(now);
      drawWave(now);
      drawLatency();
      const loadTarget = Number($("gauge-load").dataset.value || 50);
      const punTarget = Number($("gauge-punctual").dataset.value || 80);
      needleLoad += (loadTarget - needleLoad) * 0.08 + (Math.random() - 0.5) * 1.8;
      needlePun += (punTarget - needlePun) * 0.08 + (Math.random() - 0.5) * 1.4;
      drawGauge(gLoad, needleLoad);
      drawGauge(gPun, needlePun);
      if (!reduceMotion) requestAnimationFrame(loop);
    }

    resize();
    window.addEventListener("resize", resize);
    if (reduceMotion) loop(0);
    else requestAnimationFrame(loop);

    window.setInterval(function () {
      state.latency.push(8 + Math.random() * 20);
      if (state.latency.length > 24) state.latency.shift();
      renderWhatsApp();
      renderOps();
    }, 1200);

    window.setInterval(function () {
      const items = radarCitas();
      if (!items.length) return;
      state.reticleId = items[Math.floor(Math.random() * items.length)].id;
    }, 850);

    window.setInterval(function () {
      if (!state.liveMode || state.yankLock) return;
      const items = radarCitas();
      if (!items.length) return;
      playHandYank(items[Math.floor(Math.random() * items.length)].id);
    }, 7800);

    window.setInterval(function () {
      state.load.forEach(function (row) {
        row.value = Math.max(18, Math.min(96, row.value + Math.round((Math.random() - 0.5) * 10)));
      });
      renderLoad();
      renderGaugesMeta();
      renderTickets();
    }, 1800);

    window.setInterval(function () {
      if (!state.liveMode) return;
      pushLog(LOG_POOL[Math.floor(Math.random() * LOG_POOL.length)]);
    }, 2600);

    window.setInterval(function () {
      if (!state.liveMode) return;
      fireEvent(false);
    }, 17000);

    window.setInterval(function () {
      if (!state.liveMode) return;
      const idleBot = BOTS[Math.floor(Math.random() * BOTS.length)];
      launchBot(idleBot.id, idleBot.label, nodeCenter(state.reticleId));
    }, 5200);
  }

  ["Tablero en línea con datos simulados", "Citas confirmadas del día cargadas", "WhatsApp en espera · semáforo 0–4 h / 4–24 h / >24 h"].forEach(function (text, i) {
    state.log.push({ time: clockStamp(nowReal - (3 - i) * MINUTE), text: text });
  });

  bind();
  renderAll();
  updateClock();
  startLoops();
  window.setInterval(updateClock, 1000);
})();
