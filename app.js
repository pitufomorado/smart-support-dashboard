(function () {
  "use strict";

  const STAGES = ["Diagnóstico", "En reparación", "Esperando refacción", "Listo", "Entregado"];
  const CATS = ["PANTALLA", "BATERÍA", "CARGA", "MOJADO", "IPAD"];
  const HOUR = 3600000;
  const MINUTE = 60000;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const bootAt = Date.now();
  const pointer = { x: window.innerWidth / 2, y: 220 };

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
      spark: seedSpark(idleH > 24 ? 0.35 : 0.7),
    };
  }

  function cita(id, start, end, client, equipment, barrio, status) {
    return { id: id, start: start, end: end, client: client, equipment: equipment, barrio: barrio, status: status, spark: seedSpark(0.55) };
  }

  function mensaje(id, channel, user, summary, mins) {
    return { id: id, channel: channel, user: user, summary: summary, receivedAt: nowReal - mins * MINUTE, responded: false, spark: seedSpark(mins > 30 ? 0.3 : 0.75) };
  }

  function seedSpark(base) {
    const pts = [];
    let v = base;
    for (let i = 0; i < 18; i += 1) {
      v = Math.max(0.08, Math.min(0.95, v + (Math.random() - 0.48) * 0.12));
      pts.push(v);
    }
    return pts;
  }

  const state = {
    liveMode: true,
    opsTab: "equipos",
    selectedId: null,
    streak: 6,
    mxn: 8640,
    startMxn: 8640,
    repairsDone: 7,
    readyCount: 2,
    laserPassed: 11,
    monitorTick: 0,
    eventLock: false,
    lastBannerAt: 0,
    flights: [],
    mesaDirty: true,
    badges: [],
    reticleId: "eq-01",
    inspectOpen: false,
    log: [],
    chart: [42, 48, 45, 53, 60, 58, 66, 71, 69, 78, 84, 80, 90, 96, 102, 110],
    latency: Array.from({ length: 24 }, function () { return 8 + Math.random() * 18; }),
    bins: { PANTALLA: 46, BATERÍA: 38, CARGA: 29, MOJADO: 18, IPAD: 33 },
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
      device("eq-09", "Apple", "iPhone 11", "IP11", "Centro de carga intermitente", "Listo", "CARGA", 22, 1, 690),
      device("eq-10", "Huawei", "P30 Lite", "P30", "Pantalla con líneas verticales", "Esperando refacción", "PANTALLA", 40, 36, 910),
    ],
    appointments: [
      cita("cita-01", "09:00", "10:00", "María Fernanda López", "iPhone 13", "Centro Sur", "En camino"),
      cita("cita-02", "10:30", "11:30", "Jorge Ramírez", "Galaxy A34", "Juriquilla", "Confirmada"),
      cita("cita-03", "12:00", "13:00", "Ana Sofía Méndez", "iPad Air", "Centro Histórico", "Confirmada"),
      cita("cita-04", "14:00", "15:00", "Luis Alberto Cruz", "Redmi Note 12", "El Pueblito", "Pendiente"),
      cita("cita-05", "16:30", "17:30", "Karla Hernández", "Oppo A78", "Jurica", "Confirmada"),
      cita("cita-06", "17:30", "18:00", "Diego Morales", "iPhone SE", "San Pablo", "En sitio"),
    ],
    messages: [
      mensaje("msg-01", "tiktok", "@vale.qro", "¿Reparan Face ID de iPhone 12 en Juriquilla?", 12),
      mensaje("msg-02", "whatsapp", "Paola Núñez", "El Redmi ya no prende. ¿Pasan a Centro Sur?", 22),
      mensaje("msg-03", "tiktok", "@tecno.sjr", "¿Cuánto tardan en batería de un A54?", 48),
      mensaje("msg-04", "whatsapp", "Héctor Salinas", "Sigo esperando cotización de pantalla de iPad.", 95),
      mensaje("msg-05", "tiktok", "@repara.fan", "Nadie contesta. ¿Van a El Marqués?", 150),
      mensaje("msg-06", "whatsapp", "Lucía Ortega", "¿La garantía cubre otra vez el micrófono?", 18),
      mensaje("msg-07", "whatsapp", "Andrés Villaseñor", "Tengo cita y no confirman la ventana.", 190),
    ],
  };

  const LOG_POOL = [
    "Raúl calibra el cautín en mesa de pantallas",
    "Camila confirma ruta a Juriquilla",
    "Iván mide voltaje de batería S24",
    "Bruno revisa bandeja de TikTok",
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

  function mood(item) {
    const m = unanswered(item);
    if (m >= 120) return "enojado";
    if (m >= 30) return "molesto";
    return "tranquilo";
  }

  function pendingMessages() {
    return state.messages.filter(function (m) { return !m.responded; });
  }

  function activeDevices() {
    return state.devices.filter(function (d) { return d.stage !== "Entregado"; });
  }

  function radarDevices() {
    return activeDevices().slice(0, 8);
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

  function orbHtml(color) {
    return (
      '<div class="orb-bot" data-color="' + color + '">' +
        '<div class="orb-sphere"><span class="orb-shine"></span><span class="orb-eye left"></span><span class="orb-eye right"></span></div>' +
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
    $("nucleus-meta").textContent = (1.1 + Math.random() * 0.3).toFixed(1) + "k pulsos · " + activeDevices().length + " equipos";
  }

  function nodePositions(count, w, h) {
    const cx = w / 2;
    const cy = h / 2 + 4;
    const rx = Math.min(w, h) * 0.36;
    const ry = Math.min(w, h) * 0.34;
    const pts = [];
    for (let i = 0; i < count; i += 1) {
      const a = -Math.PI / 2 + (i / count) * Math.PI * 2;
      pts.push({ x: cx + Math.cos(a) * rx, y: cy + Math.sin(a) * ry });
    }
    return pts;
  }

  function renderNodes() {
    const stage = $("radar-stage");
    const rect = stage.getBoundingClientRect();
    const items = radarDevices();
    const pts = nodePositions(items.length, rect.width, rect.height);
    $("radar-nodes").innerHTML = items.map(function (item, i) {
      const p = pts[i];
      return (
        '<button type="button" class="radar-node' + (state.selectedId === item.id ? " is-selected" : "") + '" data-node="' + item.id + '" data-light="' + traffic(item) + '" style="left:' + p.x + "px;top:" + p.y + 'px">' +
          "<small>" + item.short + "</small><em>" + item.model + "</em>" +
        "</button>"
      );
    }).join("");
  }

  function renderInspect() {
    const item = state.devices.find(function (d) { return d.id === state.selectedId; });
    const card = $("inspect-card");
    if (!state.inspectOpen || !item || item.stage === "Entregado") {
      card.hidden = true;
      return;
    }
    card.hidden = false;
    $("inspect-title").textContent = item.brand + " " + item.model;
    $("inspect-meta").textContent = item.stage + " · " + (item.stage === "Listo" ? "listo entrega" : Math.round(hoursIdle(item)) + " h sin avance") + " · garantía 60 días";
    $("inspect-issue").textContent = item.issue;
    $("inspect-advance").disabled = item.stage === "Entregado";
    $("inspect-advance").textContent = item.stage === "Listo" ? "Entregar →" : "Avanzar etapa →";
  }

  function renderLaserBins() {
    $("laser-bins").innerHTML = CATS.map(function (cat) {
      const val = state.bins[cat];
      const hot = val > 62;
      return '<div class="laser-bin' + (hot ? " hot" : "") + '"><span>' + cat + '</span><i style="height:' + Math.min(100, val) + '%"></i><b>' + val + "</b></div>";
    }).join("");
    $("laser-meta").textContent = Object.keys(state.bins).reduce(function (s, k) { return s + state.bins[k]; }, 0) + " en cola";
    $("laser-passed").textContent = state.laserPassed + " pasaron";
  }

  function sparkCanvas(row, pts, color) {
    const canvas = row.querySelector("canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const w = canvas.width = 92;
    const h = canvas.height = 28;
    ctx.clearRect(0, 0, w, h);
    ctx.beginPath();
    pts.forEach(function (v, i) {
      const x = (i / (pts.length - 1)) * w;
      const y = h - v * (h - 4) - 2;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.6;
    ctx.shadowColor = color;
    ctx.shadowBlur = 6;
    ctx.stroke();
  }

  function renderOps() {
    const list = $("ops-list");
    let html = "";
    if (state.opsTab === "equipos") {
      const items = activeDevices();
      $("ops-count").textContent = items.length + " equipos";
      html = items.map(function (item) {
        const light = traffic(item);
        const color = light === "rojo" ? "#ff4d5e" : light === "naranja" ? "#ff9a2e" : "#3dff86";
        return (
          '<article class="ops-row" data-id="' + item.id + '">' +
            '<div class="ops-icon" style="background:' + color + '">' + item.short.slice(0, 2) + "</div>" +
            '<div class="ops-copy"><strong>' + item.brand + " " + item.model + "</strong><span>" + item.issue + " · " + item.stage + '</span><span class="warranty-mini">Garantía 60 días</span></div>' +
            "<canvas></canvas>" +
            '<div class="ops-metric"><b style="color:' + color + '">' + (item.stage === "Listo" ? "LISTO" : Math.round(hoursIdle(item)) + " h") + "</b><span>" + light + "</span></div>" +
            '<button type="button" class="btn btn-green" data-advance="' + item.id + '">' + (item.stage === "Listo" ? "Entregar" : "Avanzar →") + "</button>" +
          "</article>"
        );
      }).join("");
    } else if (state.opsTab === "citas") {
      $("ops-count").textContent = state.appointments.length + " citas";
      html = state.appointments.map(function (item) {
        return (
          '<article class="ops-row" data-id="' + item.id + '">' +
            '<div class="ops-icon" style="background:#f0c14b">Q</div>' +
            '<div class="ops-copy"><strong>' + item.client + "</strong><span>" + item.equipment + " · " + item.barrio + " · " + item.start + "–" + item.end + "</span><span>Horario domicilio 9:00–18:00</span></div>" +
            "<canvas></canvas>" +
            '<div class="ops-metric"><b>' + item.start + "</b><span>" + item.status + "</span></div>" +
            '<button type="button" class="btn btn-gold" data-cita="' + item.id + '">Avanzar →</button>' +
          "</article>"
        );
      }).join("");
    } else {
      const items = pendingMessages();
      $("ops-count").textContent = items.length + " pendientes";
      html = items.map(function (item) {
        const m = mood(item);
        const color = m === "enojado" ? "coral" : m === "molesto" ? "orange" : "mint";
        const wait = Math.round(unanswered(item));
        return (
          '<article class="ops-row" data-id="' + item.id + '">' +
            '<div class="mood-orb">' + orbHtml(color) + "</div>" +
            '<div class="ops-copy"><strong>' + item.user + " · " + (item.channel === "tiktok" ? "TikTok" : "WhatsApp") + "</strong><span>" + item.summary + "</span><span>" + m + " · " + wait + " min</span></div>" +
            "<canvas></canvas>" +
            '<div class="ops-metric"><b>' + wait + "m</b><span>" + m + "</span></div>" +
            '<button type="button" class="btn btn-green" data-attend="' + item.id + '">Atender</button>' +
          "</article>"
        );
      }).join("") || '<p class="dim" style="padding:8px">No hay mensajes pendientes.</p>';
    }
    list.innerHTML = html;
    const rows = list.querySelectorAll(".ops-row");
    rows.forEach(function (row) {
      const id = row.dataset.id;
      let pts = seedSpark(0.5);
      let color = "#3dff86";
      if (state.opsTab === "equipos") {
        const item = state.devices.find(function (d) { return d.id === id; });
        if (item) {
          pts = item.spark;
          const light = traffic(item);
          color = light === "rojo" ? "#ff4d5e" : light === "naranja" ? "#ff9a2e" : "#3dff86";
        }
      } else if (state.opsTab === "citas") {
        const item = state.appointments.find(function (d) { return d.id === id; });
        if (item) pts = item.spark;
        color = "#f0c14b";
      } else {
        const item = state.messages.find(function (d) { return d.id === id; });
        if (item) {
          pts = item.spark;
          const m = mood(item);
          color = m === "enojado" ? "#ff4d5e" : m === "molesto" ? "#ff9a2e" : "#3dff86";
        }
      }
      sparkCanvas(row, pts, color);
    });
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
      reel.style.transform = "translateY(" + (-Number(nums[i]) * 42) + "px)";
    });
  }

  function renderCaja() {
    ensureOdo(state.mxn);
    $("header-mxn").textContent = formatMxn(state.mxn);
    $("caja-delta").textContent = "+" + formatMxn(state.mxn - state.startMxn) + " desde el arranque";
    $("caja-meta").textContent = state.repairsDone + " reparaciones · " + state.readyCount + " listas · horario 9:00–18:00";
    $("caja-mult").textContent = (1 + (state.mxn - state.startMxn) / Math.max(state.startMxn, 1)).toFixed(2) + "×";
    $("streak-count").textContent = String(state.streak);
    $("caja-ticker").innerHTML = activeDevices().slice(0, 8).map(function (d) {
      const pct = d.stage === "Listo" ? 100 : d.stage === "Esperando refacción" ? 75 : d.stage === "En reparación" ? 50 : 25;
      return "<span>" + d.short + " <b>" + pct + "%</b> · " + d.stage + "</span>";
    }).join("");
    const ready = state.devices.filter(function (d) { return d.stage === "Listo"; }).length;
    state.readyCount = ready;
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
    const next = state.appointments[0];
    $("next-cita").textContent = next ? "siguiente · " + next.start + " " + next.barrio : "siguiente · —";
    $("latency-readout").textContent = "dx " + Math.round(state.latency[state.latency.length - 1]) + " · rsp " + Math.round(6 + Math.random() * 8);
  }

  function renderAll() {
    renderMesa();
    renderLoad();
    renderTickets();
    renderStages();
    renderNodes();
    renderInspect();
    renderLaserBins();
    renderOps();
    renderCaja();
    renderGaugesMeta();
    renderLog();
  }

  function nextStage(stage) {
    const i = STAGES.indexOf(stage);
    return STAGES[Math.min(i + 1, STAGES.length - 1)];
  }

  function bumpChart(amount) {
    const last = state.chart[state.chart.length - 1] || 80;
    state.chart.push(last + amount);
    if (state.chart.length > 28) state.chart.shift();
  }

  function bumpSparks() {
    function step(arr) {
      arr.push(Math.max(0.08, Math.min(0.95, arr[arr.length - 1] + (Math.random() - 0.48) * 0.14)));
      if (arr.length > 18) arr.shift();
    }
    state.devices.forEach(function (d) { step(d.spark); });
    state.appointments.forEach(function (d) { step(d.spark); });
    state.messages.forEach(function (d) { step(d.spark); });
    state.latency.push(8 + Math.random() * 20);
    if (state.latency.length > 24) state.latency.shift();
  }

  function showBanner(title, meta) {
    const overlay = $("event-overlay");
    $("event-banner").textContent = title;
    $("callout-tl").textContent = meta.tl || "DX · TALLER QRO";
    $("callout-tr").textContent = meta.tr || "SEMÁFORO · EN VIVO";
    $("callout-bl").textContent = meta.bl || "DOMICILIO · 9:00–18:00";
    $("callout-br").textContent = meta.br || "GARANTÍA · 60 DÍAS";
    overlay.hidden = false;
    state.lastBannerAt = Date.now();
    window.setTimeout(function () { overlay.hidden = true; }, reduceMotion ? 400 : 2000);
  }

  function botByRole(kind) {
    if (kind === "mensaje-tiktok") return "tiktok";
    if (kind === "mensaje-whatsapp") return "whatsapp";
    if (kind === "cita") return "domicilio";
    if (kind === "urgente") return "urgentes";
    if (kind === "entrega") return "caja";
    if (kind === "garantia") return "garantia";
    if (kind === "pantalla") return "pantallas";
    if (kind === "bateria") return "baterias";
    if (kind === "dx") return "dx";
    return "jefe";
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

  function advanceDevice(id, banner) {
    const item = state.devices.find(function (d) { return d.id === id; });
    if (!item || item.stage === "Entregado") return;
    const wasUrgent = traffic(item) !== "verde";
    const prev = item.stage;
    item.stage = nextStage(item.stage);
    item.lastProgressAt = Date.now();
    pushLog(item.model + " pasó a " + item.stage);
    spawnBadge(item.stage === "Listo" ? "LISTO ENTREGA" : item.stage === "Entregado" ? "ENTREGADO" : "AVANCE " + item.short, item.stage === "Listo" || item.stage === "Entregado" ? "green" : "gold", item.id);
    const kind = item.cat === "PANTALLA" ? "pantalla" : item.cat === "BATERÍA" ? "bateria" : wasUrgent ? "urgente" : "dx";
    launchBot(botByRole(kind), item.short + " · " + item.stage, nodeCenter(item.id));
    if (item.stage === "Entregado") {
      state.mxn += item.price;
      state.repairsDone += 1;
      state.streak += 1;
      bumpChart(8 + Math.random() * 10);
      launchBot("caja", "+$" + item.price, nodeCenter(item.id));
      if (banner !== false) {
        showBanner("¡EQUIPO ENTREGADO!", { tl: item.model, tr: "CAJA · +$" + item.price, bl: "RACHA · " + state.streak, br: "GARANTÍA · 60 DÍAS" });
      }
    } else if (item.stage === "Listo") {
      bumpChart(3);
      if (banner !== false) showBanner("¡LISTO PARA ENTREGA!", { tl: item.model, tr: "ETAPA · LISTO", bl: prev, br: "GARANTÍA · 60 DÍAS" });
    } else if (wasUrgent && banner !== false) {
      showBanner("¡URGENTE >48H ATENDIDA!", { tl: item.model, tr: "SEMÁFORO · ATENDIDO", bl: item.stage, br: "TALLER · QRO" });
    }
    if (state.selectedId === id && item.stage === "Entregado") {
      const next = activeDevices()[0];
      state.selectedId = next ? next.id : null;
    }
    renderAll();
  }

  function attendMessage(id) {
    const item = state.messages.find(function (m) { return m.id === id; });
    if (!item || item.responded) return;
    const angry = mood(item) !== "tranquilo";
    item.responded = true;
    pushLog("Atendido: " + item.user);
    launchBot(item.channel === "tiktok" ? "tiktok" : "whatsapp", "ATENDIDO", nodeCenter(state.selectedId));
    if (angry) {
      showBanner("¡MENSAJE URGENTE ATENDIDO!", { tl: item.user, tr: item.channel.toUpperCase(), bl: "MOOD · CALMA", br: "TALLER · QRO" });
    }
    renderAll();
  }

  function advanceCita(id) {
    const item = state.appointments.find(function (c) { return c.id === id; });
    if (!item) return;
    const order = ["Pendiente", "Confirmada", "En camino", "En sitio", "Cerrada"];
    const i = order.indexOf(item.status);
    item.status = order[Math.min(i + 1, order.length - 1)];
    pushLog("Cita " + item.client + " · " + item.status);
    spawnBadge("CITA " + item.start, "gold", state.selectedId);
    launchBot("domicilio", item.barrio, nodeCenter(state.selectedId));
    if (item.status === "En camino") {
      showBanner("¡CITA EN CAMINO!", { tl: item.client, tr: item.start, bl: item.barrio, br: "DOMICILIO QRO" });
    }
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
    if (roll < 0.28) {
      const samples = [
        { channel: "tiktok", user: "@mila.jurica", summary: "¿Cambian batería de iPhone XR hoy en Jurica?" },
        { channel: "whatsapp", user: "Sofía Rangel", summary: "Galaxy A15 en logo. ¿Pasan a Candiles?" },
        { channel: "tiktok", user: "@fix.centro", summary: "¿Atienden Face ID en el Centro?" },
      ];
      const sample = samples[Math.floor(Math.random() * samples.length)];
      state.messages.unshift(mensaje("msg-live-" + Date.now(), sample.channel, sample.user, sample.summary, 1));
      pushLog("Nuevo mensaje de " + sample.user);
      spawnBadge(sample.channel === "tiktok" ? "NUEVO TIKTOK" : "NUEVO WA", "gold", state.selectedId);
      launchBot(sample.channel === "tiktok" ? "tiktok" : "whatsapp", "NUEVO MSG", nodeCenter(state.selectedId || state.reticleId));
      if (manual) showBanner("¡NUEVO MENSAJE!", { tl: sample.user, tr: sample.channel.toUpperCase(), bl: "MESA DE BOTS", br: "TALLER · QRO" });
      renderAll();
      return;
    }
    if (roll < 0.55) {
      const pending = activeDevices().filter(function (d) { return d.stage !== "Listo"; });
      const item = pending[Math.floor(Math.random() * pending.length)] || activeDevices()[0];
      if (item) {
        spawnBadge("NUEVO " + item.short, "green", item.id);
        advanceDevice(item.id, manual);
        return;
      }
    }
    if (roll < 0.78) {
      const urgent = activeDevices().find(function (d) { return traffic(d) !== "verde"; });
      if (urgent) {
        spawnBadge("URGENTE >48h", "red", urgent.id);
        launchBot("urgentes", "URGENTE", nodeCenter(urgent.id));
        advanceDevice(urgent.id, true);
        return;
      }
    }
    const citaItem = state.appointments[Math.floor(Math.random() * state.appointments.length)];
    spawnBadge("CITA " + citaItem.start, "orange", state.selectedId);
    launchBot("domicilio", "CITA " + citaItem.start, nodeCenter(state.selectedId || state.reticleId));
    pushLog("Radar domicilio: " + citaItem.barrio);
    if (manual) showBanner("¡CITA " + citaItem.start + "!", { tl: citaItem.client, tr: citaItem.equipment, bl: citaItem.barrio, br: "9:00–18:00" });
    renderAll();
    if (manual && $("event-overlay").hidden) {
      showBanner("¡EVENTO DEL TALLER!", { tl: "NÚCLEO · QRO", tr: "EN VIVO", bl: "DOMICILIO · 9:00–18:00", br: "GARANTÍA · 60 DÍAS" });
    }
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
    $("inspect-advance").addEventListener("click", function () {
      if (state.selectedId) advanceDevice(state.selectedId, true);
    });
    $("inspect-close").addEventListener("click", function () {
      state.inspectOpen = false;
      $("inspect-card").hidden = true;
    });

    $("radar-nodes").addEventListener("click", function (event) {
      const btn = event.target.closest("[data-node]");
      if (!btn) return;
      state.selectedId = btn.dataset.node;
      state.reticleId = btn.dataset.node;
      state.inspectOpen = true;
      renderNodes();
      renderInspect();
      launchBot("jefe", "INSPECT", nodeCenter(state.selectedId));
    });

    $("mesa-slots").addEventListener("click", function (event) {
      const btn = event.target.closest("[data-bot]");
      if (!btn) return;
      const bot = BOTS.find(function (b) { return b.id === btn.dataset.bot; });
      launchBot(bot.id, bot.label, nodeCenter(state.selectedId));
      pushLog(bot.label + " salió de la mesa");
    });

    document.querySelectorAll("[data-ops-tab]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.opsTab = btn.dataset.opsTab;
        document.querySelectorAll("[data-ops-tab]").forEach(function (tab) {
          const on = tab === btn;
          tab.classList.toggle("is-active", on);
          tab.setAttribute("aria-selected", on ? "true" : "false");
        });
        renderOps();
      });
    });

    $("ops-list").addEventListener("click", function (event) {
      const adv = event.target.closest("[data-advance]");
      if (adv) { advanceDevice(adv.dataset.advance, true); return; }
      const att = event.target.closest("[data-attend]");
      if (att) { attendMessage(att.dataset.attend); return; }
      const citaBtn = event.target.closest("[data-cita]");
      if (citaBtn) advanceCita(citaBtn.dataset.cita);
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
    const laser = $("laser-canvas");
    const caja = $("caja-chart");
    const wave = $("brainwave-canvas");
    const latency = $("latency-canvas");
    const gLoad = $("gauge-load");
    const gPun = $("gauge-punctual");
    const particles = [];
    const laserBits = [];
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
      const laserBox = $("laser-stage").getBoundingClientRect();
      fitCanvas(laser, laserBox.width, laserBox.height);
      const cajaBox = caja.parentElement.getBoundingClientRect();
      fitCanvas(caja, cajaBox.width, cajaBox.height);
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
        ctx.fillStyle = "rgba(240,193,75," + (0.15 + p.a * 0.25) + ")";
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
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(now * 0.00012);
      for (let i = 1; i <= 4; i += 1) {
        ctx.beginPath();
        ctx.strokeStyle = i % 2 ? "rgba(240,193,75,0.28)" : "rgba(240,193,75,0.14)";
        ctx.lineWidth = i === 4 ? 1.4 : 1;
        ctx.setLineDash(i === 2 ? [4, 6] : []);
        ctx.arc(0, 0, Math.min(w, h) * 0.12 * i, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.setLineDash([]);
      for (let t = 0; t < 36; t += 1) {
        const a = (t / 36) * Math.PI * 2;
        ctx.strokeStyle = "rgba(240,193,75,0.35)";
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * Math.min(w, h) * 0.46, Math.sin(a) * Math.min(w, h) * 0.46);
        ctx.lineTo(Math.cos(a) * Math.min(w, h) * 0.49, Math.sin(a) * Math.min(w, h) * 0.49);
        ctx.stroke();
      }
      ctx.restore();

      const items = radarDevices();
      const pts = nodePositions(items.length, w, h);
      ctx.strokeStyle = "rgba(61,255,134,0.28)";
      ctx.lineWidth = 1;
      pts.forEach(function (p, i) {
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
        const q = pts[(i + 2) % pts.length];
        ctx.strokeStyle = "rgba(240,193,75,0.18)";
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(q.x, q.y);
        ctx.stroke();
        ctx.strokeStyle = "rgba(61,255,134,0.28)";
      });

      const target = items.findIndex(function (d) { return d.id === state.reticleId; });
      if (target >= 0) {
        const p = pts[target];
        const s = 16 + Math.sin(now / 180) * 2;
        ctx.strokeStyle = "#f0c14b";
        ctx.lineWidth = 1.6;
        ctx.shadowColor = "#f0c14b";
        ctx.shadowBlur = 8;
        ctx.strokeRect(p.x - s, p.y - s, s * 2, s * 2);
        ctx.shadowBlur = 0;
      }
    }

    function drawFlights(now) {
      const ctx = flight.getContext("2d");
      const w = flight.clientWidth;
      const h = flight.clientHeight;
      ctx.clearRect(0, 0, w, h);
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
        const lx0 = f.x0 - stage.left;
        const ly0 = f.y0 - stage.top;
        const lx = x - stage.left;
        const ly = y - stage.top;
        ctx.beginPath();
        ctx.strokeStyle = "rgba(240,193,75,0.7)";
        ctx.lineWidth = 2;
        ctx.moveTo(lx0, ly0);
        ctx.quadraticCurveTo((lx0 + lx) / 2, Math.min(ly0, ly) - 50, lx, ly);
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
      ctx.strokeStyle = "rgba(61,255,134,0.25)";
      ctx.beginPath(); ctx.arc(cx, cy, r * 0.66, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx, cy, r * 0.33, 0, Math.PI * 2); ctx.stroke();
      const ang = now * 0.0022;
      const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(ang);
      ctx.fillStyle = "rgba(61,255,134,0.18)";
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, r, -0.5, 0.05);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#3dff86";
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(r, 0);
      ctx.stroke();
      ctx.restore();
      blips.forEach(function (b) {
        b.life -= 0.004;
        if (b.life <= 0) { b.a = Math.random() * Math.PI * 2; b.r = 0.2 + Math.random() * 0.7; b.life = 1; }
        ctx.fillStyle = "rgba(61,255,134," + b.life + ")";
        ctx.beginPath();
        ctx.arc(cx + Math.cos(b.a) * b.r * r, cy + Math.sin(b.a) * b.r * r, 2.2, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    function drawLaser() {
      const ctx = laser.getContext("2d");
      const w = laser.clientWidth;
      const h = laser.clientHeight;
      ctx.clearRect(0, 0, w, h);
      const thresh = h * 0.42;
      ctx.setLineDash([5, 5]);
      ctx.strokeStyle = "rgba(240,193,75,0.55)";
      ctx.beginPath();
      ctx.moveTo(8, thresh);
      ctx.lineTo(w - 8, thresh);
      ctx.stroke();
      ctx.setLineDash([]);
      if (laserBits.length < 18 && Math.random() > 0.4) {
        const cat = Math.floor(Math.random() * CATS.length);
        laserBits.push({
          x: ((cat + 0.5) / CATS.length) * w + (Math.random() - 0.5) * 18,
          y: 8,
          vy: 1.4 + Math.random() * 1.6,
          bad: Math.random() > 0.72,
          cat: cat,
        });
      }
      for (let i = laserBits.length - 1; i >= 0; i -= 1) {
        const p = laserBits[i];
        p.y += p.vy;
        if (p.bad) {
          ctx.strokeStyle = "#ff4d5e";
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(p.x - 3, p.y - 3); ctx.lineTo(p.x + 3, p.y + 3);
          ctx.moveTo(p.x + 3, p.y - 3); ctx.lineTo(p.x - 3, p.y + 3);
          ctx.stroke();
        } else {
          ctx.fillStyle = "#3dff86";
          ctx.shadowColor = "#3dff86";
          ctx.shadowBlur = 8;
          ctx.beginPath();
          ctx.arc(p.x, p.y, 2.4, 0, Math.PI * 2);
          ctx.fill();
          ctx.shadowBlur = 0;
        }
        if (p.y > h * 0.55) {
          const key = CATS[p.cat];
          state.bins[key] = Math.max(8, Math.min(96, state.bins[key] + (p.bad ? 3 : 1) - 1));
          if (!p.bad) state.laserPassed += 1;
          laserBits.splice(i, 1);
        }
      }
    }

    function drawCaja() {
      const ctx = caja.getContext("2d");
      const w = caja.clientWidth;
      const h = caja.clientHeight;
      ctx.clearRect(0, 0, w, h);
      const pts = state.chart;
      const max = Math.max.apply(null, pts) * 1.12;
      const min = Math.min.apply(null, pts) * 0.86;
      ctx.beginPath();
      pts.forEach(function (v, i) {
        const x = (i / (pts.length - 1)) * (w - 8) + 4;
        const y = h - ((v - min) / (max - min || 1)) * (h - 16) - 8;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.lineTo(w - 4, h);
      ctx.lineTo(4, h);
      ctx.closePath();
      const fill = ctx.createLinearGradient(0, 0, 0, h);
      fill.addColorStop(0, "rgba(240,193,75,0.38)");
      fill.addColorStop(1, "rgba(240,193,75,0.02)");
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.beginPath();
      pts.forEach(function (v, i) {
        const x = (i / (pts.length - 1)) * (w - 8) + 4;
        const y = h - ((v - min) / (max - min || 1)) * (h - 16) - 8;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.strokeStyle = "#f0c14b";
      ctx.lineWidth = 2.2;
      ctx.shadowColor = "#f0c14b";
      ctx.shadowBlur = 10;
      ctx.stroke();
      ctx.shadowBlur = 0;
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
      ctx.strokeStyle = "#3dff86";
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
        ctx.fillStyle = i % 2 ? "rgba(61,255,134,0.8)" : "rgba(240,193,75,0.8)";
        ctx.fillRect(i * bw + 1, h - bh, Math.max(2, bw - 2), bh);
      });
    }

    function drawGauge(canvas, value, needle) {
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
      grd.addColorStop(0, "#3dff86");
      grd.addColorStop(0.6, "#f0c14b");
      grd.addColorStop(1, "#ff4d5e");
      ctx.strokeStyle = grd;
      ctx.beginPath();
      ctx.arc(cx, cy, r, Math.PI, 0);
      ctx.stroke();
      const a = Math.PI + (needle / 100) * Math.PI;
      ctx.strokeStyle = "#ffe08a";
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
      if (frame % 2 === 0) drawLaser();
      drawCaja();
      drawWave(now);
      drawLatency();
      const loadTarget = Number($("gauge-load").dataset.value || 50);
      const punTarget = Number($("gauge-punctual").dataset.value || 80);
      needleLoad += (loadTarget - needleLoad) * 0.08 + (Math.random() - 0.5) * 1.8;
      needlePun += (punTarget - needlePun) * 0.08 + (Math.random() - 0.5) * 1.4;
      drawGauge(gLoad, loadTarget, needleLoad);
      drawGauge(gPun, punTarget, needlePun);
      if (!reduceMotion) requestAnimationFrame(loop);
    }

    resize();
    window.addEventListener("resize", resize);
    if (reduceMotion) loop(0);
    else requestAnimationFrame(loop);

    window.setInterval(function () {
      renderLaserBins();
      bumpSparks();
      if (state.opsTab) renderOps();
    }, 900);

    window.setInterval(function () {
      const items = radarDevices();
      if (!items.length) return;
      const pick = items[Math.floor(Math.random() * items.length)];
      state.reticleId = pick.id;
    }, 850);

    window.setInterval(function () {
      if (!state.liveMode) return;
      const items = radarDevices();
      if (!items.length) return;
      const pick = items[Math.floor(Math.random() * items.length)];
      const light = traffic(pick);
      if (pick.stage === "Listo") spawnBadge("LISTO ENTREGA", "green", pick.id);
      else if (light === "rojo") spawnBadge("URGENTE >48h", "red", pick.id);
      else if (Math.random() > 0.5) spawnBadge("NUEVO " + pick.model.split(" ")[0], "gold", pick.id);
      else spawnBadge("CITA 4:30 PM", "orange", pick.id);
    }, 3200);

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

  ["Tablero en línea con datos simulados", "Semáforos por horas sin avance", "Citas cargadas · 9:00 a 18:00"].forEach(function (text, i) {
    state.log.push({ time: clockStamp(nowReal - (3 - i) * MINUTE), text: text });
  });

  bind();
  renderAll();
  updateClock();
  startLoops();
  window.setInterval(updateClock, 1000);
  window.addEventListener("pointermove", function (e) {
    pointer.x = e.clientX;
    pointer.y = e.clientY;
  });
})();
