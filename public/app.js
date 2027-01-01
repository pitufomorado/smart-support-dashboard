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

  function cita(id, ventana, client, phone, deviceName, service, price, paid) {
    return {
      id: id, hora: ventana, ventana: ventana, client: client, phone: phone, device: deviceName,
      service: service, price: price, paid: !!paid,
    };
  }

  function mensaje(id, channel, user, phone, deviceName, issue, comment, hoursWaiting) {
    return {
      id: id, channel: channel, user: user, phone: phone, device: deviceName, issue: issue, comment: comment,
      receivedAt: nowReal - hoursWaiting * HOUR, responded: false,
    };
  }

  const state = {
    liveMode: true,
    selectedCitaId: null,
    selectedFutureId: null,
    selectedWaId: null,
    streak: 0,
    mxn: 0,
    startMxn: 0,
    repairsDone: 0,
    reparacionesMesManual: null,
    monitorTick: 0,
    flights: [],
    mesaDirty: true,
    reticleId: "real-hoy-01",
    yankLock: false,
    citaModalVisible: false,
    soundOn: true,
    log: [],
    latency: Array.from({ length: 24 }, function () { return 8 + Math.random() * 18; }),
    load: [
      { name: "Pantallas", value: 72 },
      { name: "Baterías", value: 54 },
      { name: "Carga", value: 41 },
      { name: "Domicilio", value: 63 },
      { name: "Mensajes", value: 48 },
    ],
    devices: [],
    appointments: [
      cita("real-hoy-01", "Hoy · mié 23 dic", "Sin nombre", "—", "iPhone 11", "Cambio de display y batería", null, false),
      cita("real-hoy-02", "Hoy · mié 23 dic", "Sin nombre", "—", "iPhone 14 Pro Max", "Reparación · servicio por detallar", null, false),
      cita("real-hoy-03", "Hoy · mié 23 dic", "Sin nombre", "—", "Samsung Galaxy S24 Ultra", "Reparación · servicio por detallar", null, false),
      cita("real-hoy-04", "Hoy · mié 23 dic", "Sin nombre", "—", "iPhone 13 Pro Max", "Reparación · servicio por detallar", null, false),
      cita("real-hoy-05", "Hoy · mié 23 dic", "Sin nombre", "—", "iPhone 13", "Reparación · servicio por detallar", null, false),
    ],
    selectedDayId: null,
    futureDays: [
      {
        id: "manana",
        pill: "Mañana",
        citas: [
          cita("real-manana-01", "jue 24 dic", "Sin nombre", "—", "iPhone 13", "Cambio de batería", null, false),
        ],
      },
    ],
    warranties: [],
    pendientes: [],
    parts: [],
    messages: [],
    clientBookings: [],
    reviews: [],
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

  const MANUAL_STORE_KEY = "ssd-manual-clients-v1";
  const BOARD_STORE_KEY = "ssd-board-v2";
  const SEED_VERSION_KEY = "ssd-seed-version";
  const SEED_VERSION = "real-citas-2026-12-23";
  const UNKNOWN_CLIENT = "Sin nombre";
  const UNKNOWN_PHONE = "—";
  const TODAY_WINDOW = "Hoy · mié 23 dic";
  const TOMORROW_WINDOW = "jue 24 dic";

  function escapeHtml(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function cssEscape(value) {
    const text = String(value == null ? "" : value);
    if (window.CSS && typeof window.CSS.escape === "function") return window.CSS.escape(text);
    return text.replace(/[^A-Za-z0-9_-]/g, "\\$&");
  }

  function isManualId(id) {
    return String(id || "").indexOf("man-") !== -1;
  }

  function emptyManualStore() {
    return {
      appointments: [],
      futureDays: [],
      warranties: [],
      pendientes: [],
      parts: [],
      messages: [],
    };
  }

  function readManualStore() {
    try {
      const raw = window.localStorage.getItem(MANUAL_STORE_KEY);
      if (!raw) return emptyManualStore();
      const parsed = JSON.parse(raw);
      const store = emptyManualStore();
      ["appointments", "futureDays", "warranties", "pendientes", "parts", "messages"].forEach(function (key) {
        if (Array.isArray(parsed[key])) store[key] = parsed[key];
      });
      return store;
    } catch (err) {
      return emptyManualStore();
    }
  }

  function writeManualStore(store) {
    try {
      window.localStorage.setItem(MANUAL_STORE_KEY, JSON.stringify(store));
    } catch (err) {}
    syncResetDemo();
  }

  function snapshotManualStore() {
    const store = emptyManualStore();
    store.appointments = state.appointments.filter(function (item) { return isManualId(item.id); });
    state.futureDays.forEach(function (day) {
      const citas = day.citas.filter(function (item) { return isManualId(item.id); });
      if (citas.length) store.futureDays.push({ id: day.id, pill: day.pill, citas: citas });
    });
    store.warranties = state.warranties.filter(function (item) { return isManualId(item.id); });
    store.pendientes = state.pendientes.filter(function (item) { return isManualId(item.id); });
    store.parts = state.parts.filter(function (item) { return isManualId(item.id); });
    store.messages = state.messages.filter(function (item) { return isManualId(item.id); });
    return store;
  }

  function snapshotBoard() {
    return {
      appointments: state.appointments.slice(),
      futureDays: state.futureDays.map(function (day) {
        return { id: day.id, pill: day.pill, citas: (day.citas || []).slice() };
      }),
      warranties: state.warranties.slice(),
      pendientes: state.pendientes.slice(),
      parts: state.parts.slice(),
    messages: state.messages.slice(),
    clientBookings: (state.clientBookings || []).slice(),
    reviews: (state.reviews || []).slice(),
    streak: state.streak,
    repairsDone: state.repairsDone,
    reparacionesMesManual: state.reparacionesMesManual,
  };
}

  function readBoardStore() {
    try {
      const raw = window.localStorage.getItem(BOARD_STORE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return null;
      return parsed;
    } catch (err) {
      return null;
    }
  }

  function writeBoardStore(store) {
    try {
      window.localStorage.setItem(BOARD_STORE_KEY, JSON.stringify(store));
      window.localStorage.setItem(SEED_VERSION_KEY, SEED_VERSION);
    } catch (err) {}
    syncResetDemo();
  }

  let boardRevision = 0;
  let saveChain = Promise.resolve();
  let applyingRemote = false;

  function api(path, options) {
    return fetch(path, Object.assign({
      credentials: "same-origin",
      headers: { "content-type": "application/json" },
    }, options || {})).then(function (res) {
      return res.json().then(function (body) {
        if (!res.ok) {
          const error = new Error((body && body.error) || "Error de red");
          error.status = res.status;
          error.body = body;
          throw error;
        }
        return body;
      });
    });
  }

  function applyRemoteState(payload) {
    if (!payload || !payload.board) return;
    applyingRemote = true;
    boardRevision = payload.revision || boardRevision;
    applyBoardStore(payload.board);
    applyingRemote = false;
    syncResetDemo();
  }

  function persistManuals() {
    if (applyingRemote) return saveChain;
    const snapshot = snapshotBoard();
    saveChain = saveChain.then(function () {
      return api("/api/state", {
        method: "PUT",
        body: JSON.stringify({ revision: boardRevision, board: snapshot }),
      }).then(function (saved) {
        boardRevision = saved.revision;
      }).catch(function (error) {
        if (error.status === 409 && error.body) {
          applyRemoteState(error.body);
          renderAll();
          return;
        }
        showToast("No se pudo guardar en el servidor");
      });
    });
    return saveChain;
  }

  function hasManualEntries(store) {
    const data = store || snapshotManualStore();
    return data.appointments.length + data.futureDays.length + data.warranties.length +
      data.pendientes.length + data.parts.length + data.messages.length > 0;
  }

  function boardDiffersFromSeed() {
    const seedIds = ["real-hoy-01", "real-hoy-02", "real-hoy-03", "real-hoy-04", "real-hoy-05"];
    if (state.appointments.length !== seedIds.length) return true;
    for (let i = 0; i < seedIds.length; i += 1) {
      const item = state.appointments[i];
      if (!item || item.id !== seedIds[i] || item.paid) return true;
    }
    const manana = state.futureDays.find(function (day) { return day.id === "manana"; });
    if (!manana || manana.citas.length !== 1 || manana.citas[0].id !== "real-manana-01") return true;
    if (state.futureDays.some(function (day) { return day.id !== "manana" && day.citas && day.citas.length; })) return true;
    return state.warranties.length + state.pendientes.length + state.parts.length + state.messages.length > 0;
  }

  function syncResetDemo() {
    const show = hasManualEntries() || boardDiffersFromSeed();
    ["reset-demo", "alta-reset-demo"].forEach(function (id) {
      const el = $(id);
      if (el) el.hidden = !show;
    });
  }

  function mergeById(list, extras) {
    extras.forEach(function (item) {
      if (!item || !item.id) return;
      if (!list.some(function (current) { return current.id === item.id; })) list.push(item);
    });
  }

  function applyManualStore(store) {
    const data = store || readManualStore();
    mergeById(state.appointments, (data.appointments || []).filter(function (item) { return isManualId(item && item.id); }));
    (data.futureDays || []).forEach(function (day) {
      const citas = (day.citas || []).filter(function (item) { return isManualId(item && item.id); });
      if (!citas.length) return;
      const target = ensureFutureDay(day.id, day.pill);
      mergeById(target.citas, citas);
    });
    mergeById(state.warranties, (data.warranties || []).filter(function (item) { return isManualId(item && item.id); }));
    mergeById(state.pendientes, (data.pendientes || []).filter(function (item) { return isManualId(item && item.id); }));
    mergeById(state.parts, (data.parts || []).filter(function (item) { return isManualId(item && item.id); }));
    (data.messages || []).forEach(function (item) {
      if (!item || !item.id || !isManualId(item.id)) return;
      if (state.messages.some(function (current) { return current.id === item.id; })) return;
      if (item.responded) return;
      state.messages.unshift(item);
    });
    syncResetDemo();
  }

  function applyBoardStore(store) {
    if (!store || !Array.isArray(store.appointments)) return false;
    state.appointments = store.appointments;
    if (Array.isArray(store.futureDays)) state.futureDays = store.futureDays;
    if (Array.isArray(store.warranties)) state.warranties = store.warranties;
    if (Array.isArray(store.pendientes)) state.pendientes = store.pendientes;
    if (Array.isArray(store.parts)) state.parts = store.parts;
    if (Array.isArray(store.messages)) state.messages = store.messages;
    if (Array.isArray(store.clientBookings)) state.clientBookings = store.clientBookings;
    if (Array.isArray(store.reviews)) state.reviews = store.reviews;
    if (typeof store.streak === "number") state.streak = store.streak;
    if (typeof store.repairsDone === "number") state.repairsDone = store.repairsDone;
    state.reparacionesMesManual = Number.isInteger(store.reparacionesMesManual) && store.reparacionesMesManual > 0
      ? store.reparacionesMesManual
      : null;
    return true;
  }

  function realSeedState() {
    return {
      appointments: [
        cita("real-hoy-01", TODAY_WINDOW, UNKNOWN_CLIENT, UNKNOWN_PHONE, "iPhone 11", "Cambio de display y batería", null, false),
        cita("real-hoy-02", TODAY_WINDOW, UNKNOWN_CLIENT, UNKNOWN_PHONE, "iPhone 14 Pro Max", "Reparación · servicio por detallar", null, false),
        cita("real-hoy-03", TODAY_WINDOW, UNKNOWN_CLIENT, UNKNOWN_PHONE, "Samsung Galaxy S24 Ultra", "Reparación · servicio por detallar", null, false),
        cita("real-hoy-04", TODAY_WINDOW, UNKNOWN_CLIENT, UNKNOWN_PHONE, "iPhone 13 Pro Max", "Reparación · servicio por detallar", null, false),
        cita("real-hoy-05", TODAY_WINDOW, UNKNOWN_CLIENT, UNKNOWN_PHONE, "iPhone 13", "Reparación · servicio por detallar", null, false),
      ],
      futureDays: [
        {
          id: "manana",
          pill: "Mañana",
          citas: [
            cita("real-manana-01", TOMORROW_WINDOW, UNKNOWN_CLIENT, UNKNOWN_PHONE, "iPhone 13", "Cambio de batería", null, false),
          ],
        },
      ],
      warranties: [],
      pendientes: [],
      parts: [],
    messages: [],
    clientBookings: [],
    reviews: [],
    streak: 0,
    repairsDone: 0,
  };
}

  function applyRealSeed() {
    const seed = realSeedState();
    state.appointments = seed.appointments;
    state.futureDays = seed.futureDays;
    state.warranties = seed.warranties;
    state.pendientes = seed.pendientes;
    state.parts = seed.parts;
    state.messages = seed.messages;
    state.devices = [];
    state.streak = 0;
    state.repairsDone = 0;
    state.mxn = 0;
    state.startMxn = 0;
  }

  function userIsEditing() {
    const modal = $("alta-modal");
    if (modal && !modal.hidden) return true;
    const active = document.activeElement;
    if (!active) return false;
    const tag = String(active.tagName || "").toLowerCase();
    return tag === "input" || tag === "textarea" || tag === "select" || active.isContentEditable;
  }

  function boardLooksLikeSeed(board) {
    if (!board || !Array.isArray(board.appointments) || board.appointments.length !== 5) return false;
    const ids = ["real-hoy-01", "real-hoy-02", "real-hoy-03", "real-hoy-04", "real-hoy-05"];
    for (let i = 0; i < ids.length; i += 1) {
      if (!board.appointments[i] || board.appointments[i].id !== ids[i]) return false;
    }
    return !(board.messages && board.messages.length);
  }

  function bootBoard() {
    return api("/api/state").then(function (payload) {
      applyRemoteState(payload);
      let version = null;
      try { version = window.localStorage.getItem(SEED_VERSION_KEY); } catch (err) {}
      if (boardLooksLikeSeed(payload.board)) {
        const oldManuals = readManualStore();
        const localBoard = version === SEED_VERSION ? readBoardStore() : null;
        if (localBoard && Array.isArray(localBoard.appointments)) {
          applyBoardStore(localBoard);
        }
        applyManualStore(oldManuals);
        persistManuals();
      }
      try {
        window.localStorage.removeItem(MANUAL_STORE_KEY);
        window.localStorage.removeItem(BOARD_STORE_KEY);
        window.localStorage.removeItem(SEED_VERSION_KEY);
      } catch (err) {}
    }).catch(function () {
      applyRealSeed();
      showToast("No se pudo leer el servidor; se muestran las citas reales locales");
    });
  }

  function refreshFromServer() {
    if (userIsEditing()) return Promise.resolve();
    return api("/api/state").then(function (payload) {
      if (!payload || payload.revision === boardRevision) return;
      applyRemoteState(payload);
      renderAll();
    }).catch(function () {});
  }

  function startLiveSync() {
    window.setInterval(refreshFromServer, 12000);
    if (!window.EventSource) return;
    try {
      const source = new EventSource("/api/events");
      source.addEventListener("state", function () { refreshFromServer(); });
    } catch (err) {}
  }

  function resetDemoData() {
    api("/api/reset", { method: "POST", body: "{}" }).then(function () {
      window.location.reload();
    }).catch(function () {
      showToast("No se pudo restablecer el tablero");
    });
  }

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

  function formatMessageWhen(item) {
    const stamp = item.fecha || item.receivedAt;
    const when = new Intl.DateTimeFormat("es-MX", {
      timeZone: "America/Mexico_City",
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(stamp));
    const kind = item.tipo === "dm" ? "DM" : item.channel === "tiktok" ? "comentario" : "";
    return (kind ? kind + " · " : "") + when + " · " + formatWait(item);
  }

  function pendingMessages() {
    return state.messages.filter(function (m) { return !m.responded; });
  }

  function activeDevices() {
    return state.devices.filter(function (d) { return d.stage !== "Entregado"; });
  }

  function radarCitas() {
    return state.appointments;
  }

  function haloItems() {
    const items = [];
    state.futureDays.forEach(function (day) {
      day.citas.forEach(function (item) {
        items.push({
          id: item.id,
          kind: "future",
          badge: day.pill,
          day: day.pill,
          ventana: item.ventana,
          client: item.client,
          phone: item.phone,
          device: item.device,
          service: item.service,
          price: item.price,
          notes: "Cita confirmada · " + item.service + " · " + (item.ventana || item.day),
        });
      });
    });
    state.warranties.forEach(function (item) {
      items.push({
        id: item.id,
        kind: "garantia",
        badge: "Garantía",
        day: "Garantía",
        ventana: item.days + (item.days === 1 ? " día" : " días"),
        client: item.client,
        phone: item.phone,
        device: item.device,
        service: "Garantía de 60 días",
        price: null,
        notes: item.note,
      });
    });
    state.pendientes.forEach(function (item) {
      items.push({
        id: item.id,
        kind: "pendiente",
        badge: "Pendiente",
        day: "Pendiente",
        ventana: "Seguimiento",
        client: item.client,
        phone: item.phone,
        device: item.device,
        service: "Pendiente del taller",
        price: null,
        notes: item.note,
      });
    });
    return items;
  }

  function shortDevice(name) {
    return String(name || "")
      .replace(" Pro Max", "")
      .replace(" Pro+", "")
      .replace(" Pro", "")
      .replace(" Air 5", " Air");
  }

  function hasPrice(price) {
    return price != null && price !== "" && !isNaN(Number(price));
  }

  function hasClientName(name) {
    const text = String(name || "").trim();
    return !!text && text !== UNKNOWN_PHONE && text !== UNKNOWN_CLIENT;
  }

  function clientLabel(item) {
    return hasClientName(item && item.client) ? item.client : UNKNOWN_CLIENT;
  }

  function cardTitle(item) {
    return hasClientName(item && item.client) ? item.client : (item.device || UNKNOWN_CLIENT);
  }

  function phoneLabel(phone) {
    const text = String(phone || "").trim();
    return text && text !== UNKNOWN_PHONE ? text : UNKNOWN_PHONE;
  }

  function priceLabel(price) {
    return hasPrice(price) ? formatMxn(price) : "Precio por confirmar";
  }

  function cobradoTotal() {
    return state.appointments.reduce(function (sum, item) {
      return sum + (item.paid && hasPrice(item.price) ? Number(item.price) : 0);
    }, 0);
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
    const list = $("shop-log");
    if (!list) return;
    list.innerHTML = state.log.map(function (item) {
      return "<li><time>" + escapeHtml(item.time) + "</time>" + escapeHtml(item.text) + "</li>";
    }).join("");
  }

  function brandTone(deviceName) {
    const name = String(deviceName || "").toLowerCase();
    if (name.indexOf("ipad") !== -1) return "violet";
    if (name.indexOf("iphone") !== -1) return "sapphire";
    if (name.indexOf("samsung") !== -1 || name.indexOf("galaxy") !== -1) return "jade";
    if (name.indexOf("redmi") !== -1 || name.indexOf("xiaomi") !== -1) return "amber";
    return "mint";
  }

  function orbHtml(color, withFace) {
    return (
      '<div class="orb-bot" data-color="' + escapeHtml(color) + '">' +
        '<div class="orb-sphere"><span class="orb-shine"></span><span class="orb-face">' +
        '<span class="orb-eye left"></span><span class="orb-eye right"></span>' +
        (withFace ? '<span class="orb-brow left"></span><span class="orb-brow right"></span><span class="orb-mouth"></span>' : "") +
        "</span></div>" +
      "</div>"
    );
  }

  function renderClientCards() {
    const items = state.appointments;
    const mid = Math.ceil(items.length / 2);
    function cardHtml(item, index) {
      const tone = brandTone(item.device);
      return (
        '<article class="client-card tone-' + escapeHtml(tone) + (item.paid ? " is-paid" : "") + (state.selectedCitaId === item.id ? " is-open" : "") + '" data-cita-card="' + escapeHtml(item.id) + '">' +
          '<div class="client-card-bot" style="' + idleVars(index) + '">' + orbHtml(tone, true) + "<b>" + escapeHtml(item.device) + "</b></div>" +
          '<div class="client-card-copy">' +
            "<strong>" + escapeHtml(cardTitle(item)) + "</strong>" +
            "<span>" + escapeHtml(phoneLabel(item.phone)) + "</span>" +
            "<span>" + escapeHtml(item.ventana) + "</span>" +
            "<span>" + escapeHtml(item.service) + " · " + escapeHtml(priceLabel(item.price)) + "</span>" +
          "</div>" +
          '<button type="button" class="btn ' + (item.paid ? "btn-ghost" : "btn-green") + '" data-collect="' + escapeHtml(item.id) + '"' + (item.paid ? " disabled" : "") + ">" +
            (item.paid ? "Cobrado" : "Cobrar") +
          "</button>" +
        "</article>"
      );
    }
    $("client-rail-left").innerHTML = items.map(cardHtml).join("");
  }

  function renderPartsWait() {
    const list = $("parts-wait-list");
    if (!list) return;
    $("parts-wait-count").textContent = state.parts.length + (state.parts.length === 1 ? " equipo" : " equipos");
    list.innerHTML = state.parts.map(function (item) {
      return (
        '<article class="parts-wait-card" data-part="' + escapeHtml(item.id) + '">' +
          "<strong>" + escapeHtml(cardTitle(item)) + "</strong>" +
          "<span>" + escapeHtml(item.device) + "</span>" +
          "<em>" + escapeHtml(item.note) + "</em>" +
          '<button type="button" class="btn btn-green" data-part-ready="' + escapeHtml(item.id) + '">Refacción conseguida</button>' +
        "</article>"
      );
    }).join("") || '<p class="dim">No hay equipos esperando refacción.</p>';
  }

  function showToast(text) {
    const toast = $("shop-toast");
    if (!toast) return;
    toast.hidden = false;
    toast.textContent = text;
    toast.classList.remove("is-on");
    void toast.offsetWidth;
    toast.classList.add("is-on");
    window.setTimeout(function () {
      toast.classList.remove("is-on");
      toast.hidden = true;
    }, reduceMotion ? 400 : 1800);
  }

  function ensureFutureDay(dayId, pill) {
    let day = state.futureDays.find(function (item) { return item.id === dayId; });
    if (!day) {
      day = { id: dayId, pill: pill, citas: [] };
      state.futureDays.push(day);
    }
    return day;
  }

  function promotePart(id) {
    const index = state.parts.findIndex(function (item) { return item.id === id; });
    if (index < 0) return;
    const item = state.parts[index];
    state.parts.splice(index, 1);
    const day = ensureFutureDay(item.dayId, item.day);
    const citaId = "fut-" + item.id;
    day.citas.push(cita(citaId, item.ventana, item.client, item.phone, item.device, item.service, item.price, false));
    pushLog("Refacción conseguida · " + item.client + " · " + item.part);
    persistManuals();
    renderAll();
    showToast("Refacción conseguida · " + item.client + " pasa al halo de " + item.day);
    window.requestAnimationFrame(function () {
      const bot = document.querySelector('[data-future="' + cssEscape(citaId) + '"]');
      if (bot) {
        bot.classList.add("is-promoted");
        window.setTimeout(function () { bot.classList.remove("is-promoted"); }, 1200);
      }
    });
  }

  function takeHaloItem(id) {
    for (let d = 0; d < state.futureDays.length; d += 1) {
      const day = state.futureDays[d];
      const idx = day.citas.findIndex(function (item) { return item.id === id; });
      if (idx >= 0) {
        const item = day.citas[idx];
        day.citas.splice(idx, 1);
        return {
          client: item.client,
          phone: item.phone,
          device: item.device,
          service: item.service,
          price: item.price,
          ventana: item.ventana,
        };
      }
    }
    const gIdx = state.warranties.findIndex(function (item) { return item.id === id; });
    if (gIdx >= 0) {
      const item = state.warranties[gIdx];
      state.warranties.splice(gIdx, 1);
      return {
        client: item.client,
        phone: item.phone,
        device: item.device,
        service: "Garantía",
        price: 0,
        ventana: "09:00 – 12:00",
      };
    }
    const pIdx = state.pendientes.findIndex(function (item) { return item.id === id; });
    if (pIdx >= 0) {
      const item = state.pendientes[pIdx];
      state.pendientes.splice(pIdx, 1);
      return {
        client: item.client,
        phone: item.phone,
        device: item.device,
        service: "Diagnóstico",
        price: 0,
        ventana: "10:00 – 13:00",
      };
    }
    return null;
  }

  function promoteHaloToToday(id) {
    const item = takeHaloItem(id);
    if (!item) return;
    const newId = "cita-" + id;
    state.appointments.push(cita(newId, item.ventana || TODAY_WINDOW, item.client, item.phone, item.device, item.service, hasPrice(item.price) ? item.price : null, false));
    closeFuturePopover();
    persistManuals();
    pushLog("Pasó a hoy · " + clientLabel(item) + " · " + item.device);
    renderAll();
    showToast((hasClientName(item.client) ? item.client : item.device) + " ya está en las citas de hoy");
    window.requestAnimationFrame(function () {
      playHandYank(newId);
    });
  }

  function ringPositions(count, w, h) {
    const cx = w / 2;
    const cy = h / 2;
    const radius = Math.max(72, Math.min(w, h) * 0.36);
    const pts = [];
    for (let i = 0; i < count; i += 1) {
      const angle = -Math.PI / 2 + (i * 2 * Math.PI) / Math.max(count, 1);
      pts.push({
        x: cx + Math.cos(angle) * radius,
        y: cy + Math.sin(angle) * radius,
      });
    }
    return pts;
  }

  function renderNodes() {
    const stage = $("radar-stage");
    const rect = stage.getBoundingClientRect();
    stage.classList.toggle("is-compact", rect.width > 0 && rect.width < 240);
    const items = radarCitas();
    const pts = ringPositions(items.length, rect.width, rect.height);
    $("radar-nodes").innerHTML = items.map(function (item, i) {
      const p = pts[i];
      const color = brandTone(item.device);
      return (
        '<button type="button" class="cita-botcito tone-' + escapeHtml(color) + (state.selectedCitaId === item.id ? " is-open" : "") + (item.paid ? " is-paid" : "") + '" data-cita="' + escapeHtml(item.id) + '" data-node="' + escapeHtml(item.id) + '" style="left:' + p.x + "px;top:" + p.y + "px;" + idleVars(i) + '">' +
          orbHtml(color, true) +
          "<b>" + escapeHtml(item.device) + "</b>" +
          '<i class="cita-badge">✓</i>' +
        "</button>"
      );
    }).join("");
    window.requestAnimationFrame(function () {
      drawFiberLinks();
      renderFutureHalo();
    });
  }

  function fitRadarStage() {
    const wrap = $("arena-wrap");
    const stage = $("radar-stage");
    if (!wrap || !stage) return;
    const box = wrap.getBoundingClientRect();
    if (box.width < 40 || box.height < 40) return;
    const portrait = window.innerWidth <= 900;
    const sideHalo = portrait || box.width > box.height * 1.2;
    const maxSize = sideHalo
      ? Math.min(box.height - 20, box.width - (portrait ? 112 : 208), window.innerWidth >= 1280 ? 392 : 344)
      : Math.min(box.width - 20, box.height - 132, 352);
    const size = Math.max(168, Math.floor(maxSize));
    stage.style.width = size + "px";
    stage.style.height = size + "px";
  }

  function haloPositions(count, wrapW, wrapH, radarSize) {
    const cx = wrapW / 2;
    const cy = wrapH / 2;
    const portrait = window.innerWidth <= 900;
    const sideHalo = portrait || wrapW > wrapH * 1.2;
    const pts = [];
    if (sideHalo) {
      const leftCount = Math.ceil(count / 2);
      const rightCount = count - leftCount;
      const sideX = Math.max(38, cx - radarSize / 2 - 62);
      const rightX = Math.min(wrapW - 38, cx + radarSize / 2 + 62);
      function stack(n, x) {
        for (let i = 0; i < n; i += 1) {
          const t = n === 1 ? 0.5 : i / (n - 1);
          pts.push({ x: x, y: 28 + t * Math.max(80, wrapH - 56) });
        }
      }
      stack(leftCount, sideX);
      stack(rightCount, rightX);
      return pts;
    }
    const topCount = Math.ceil(count / 2);
    const bottomCount = count - topCount;
    const radius = radarSize / 2 + 48;
    function arc(n, startDeg, endDeg) {
      for (let i = 0; i < n; i += 1) {
        const t = n === 1 ? 0.5 : (i + 0.5) / n;
        const deg = startDeg + (endDeg - startDeg) * t;
        const rad = (deg * Math.PI) / 180;
        pts.push({
          x: Math.min(wrapW - 42, Math.max(42, cx + Math.cos(rad) * radius)),
          y: Math.min(wrapH - 42, Math.max(34, cy + Math.sin(rad) * radius)),
        });
      }
    }
    arc(topCount, 206, 334);
    arc(bottomCount, 26, 154);
    return pts;
  }

  function renderFutureHalo() {
    const wrap = $("arena-wrap");
    const halo = $("future-halo");
    const stage = $("radar-stage");
    if (!wrap || !halo || !stage) return;
    const wrapBox = wrap.getBoundingClientRect();
    const radarBox = stage.getBoundingClientRect();
    const items = haloItems();
    const pts = haloPositions(items.length, wrapBox.width, wrapBox.height, radarBox.width);
    halo.innerHTML = items.map(function (item, i) {
      const p = pts[i] || { x: wrapBox.width / 2, y: 24 };
      const color = brandTone(item.device);
      return (
        '<button type="button" class="future-botcito kind-' + escapeHtml(item.kind) + " tone-" + escapeHtml(color) + (state.selectedFutureId === item.id ? " is-open" : "") + '" data-future="' + escapeHtml(item.id) + '" style="left:' + p.x + "px;top:" + p.y + "px;" + idleVars(i + 8) + '">' +
          orbHtml(color, true) +
          '<span class="future-pill">' + escapeHtml(item.badge) + "</span>" +
        "</button>"
      );
    }).join("");
  }

  function findFutureCita(id) {
    return haloItems().find(function (item) { return item.id === id; }) || null;
  }

  function closeFuturePopover() {
    state.selectedFutureId = null;
    const pop = $("future-popover");
    if (pop) pop.hidden = true;
    document.querySelectorAll(".future-botcito.is-open").forEach(function (el) {
      el.classList.remove("is-open");
    });
  }

  function openFuturePopover(id, anchor) {
    const item = findFutureCita(id);
    const pop = $("future-popover");
    if (!item || !pop) return;
    state.selectedFutureId = id;
    state.selectedCitaId = null;
    state.citaModalVisible = false;
    $("cita-modal").hidden = true;
    pop.hidden = false;
    $("future-pop-kicker").textContent = item.badge + (item.kind === "future" ? " · Cita confirmada" : " · Seguimiento");
    $("future-pop-device").textContent = item.device;
    $("future-pop-name").textContent = clientLabel(item);
    $("future-pop-when").textContent = item.kind === "future" ? item.day + " · " + item.ventana : item.ventana;
    $("future-pop-equipo").textContent = item.device;
    $("future-pop-service").textContent = item.service;
    $("future-pop-price").textContent = hasPrice(item.price) ? formatMxn(item.price) + " MXN" : "Precio por confirmar";
    $("future-pop-notes").textContent = item.notes || "—";
    const box = (anchor || document.querySelector('[data-future="' + cssEscape(id) + '"]')).getBoundingClientRect();
    const width = 248;
    const left = Math.min(window.innerWidth - width - 12, Math.max(12, box.left + box.width / 2 - width / 2));
    const top = Math.min(window.innerHeight - 210, Math.max(12, box.bottom + 8));
    pop.style.left = left + "px";
    pop.style.top = top + "px";
    renderFutureHalo();
  }

  function drawFiberLinks() {
    const svg = $("fiber-links");
    const row = $("command-stage");
    if (!svg || !row) return;
    const box = row.getBoundingClientRect();
    if (box.width < 8 || box.height < 8) return;
    svg.setAttribute("viewBox", "0 0 " + box.width + " " + box.height);
    svg.innerHTML = state.appointments.map(function (item) {
      const bot = document.querySelector('[data-cita="' + cssEscape(item.id) + '"]');
      const card = document.querySelector('[data-cita-card="' + cssEscape(item.id) + '"]');
      if (!bot || !card) return "";
      const b = bot.getBoundingClientRect();
      const c = card.getBoundingClientRect();
      const x1 = b.left + b.width / 2 - box.left;
      const y1 = b.top + b.height / 2 - box.top;
      const leftSide = c.left < box.left + box.width / 2;
      const x2 = (leftSide ? c.right : c.left) - box.left;
      const y2 = c.top + c.height / 2 - box.top;
      const mx = (x1 + x2) / 2;
      const tone = brandTone(item.device);
      const d = "M" + x1 + " " + y1 + " C " + mx + " " + y1 + ", " + mx + " " + y2 + ", " + x2 + " " + y2;
      return '<path class="fiber-glow tone-' + tone + '" d="' + d + '"/><path class="fiber-link tone-' + tone + '" d="' + d + '"/>';
    }).join("");
  }

  function channelShort(channel) {
    if (channel === "tiktok") return "TikTok";
    if (channel === "instagram") return "IG";
    return "WA";
  }

  function shortDeviceLabel(name) {
    return String(name || "").replace(" Pro+", "+").replace(" Pro Max", " Pro");
  }

  function messageBotHtml(item, i) {
    const light = messageLight(item);
    const color = light === "rojo" ? "coral" : light === "naranja" ? "orange" : "mint";
    return (
      '<button type="button" class="botcito wait-orb' + (state.selectedWaId === item.id ? " is-open" : "") + '" data-wa="' + escapeHtml(item.id) + '" data-light="' + escapeHtml(light) + '" data-mood="' + escapeHtml(mood(item)) + '" style="' + idleVars(i + 3) + '" aria-pressed="' + (state.selectedWaId === item.id ? "true" : "false") + '">' +
        orbHtml(color, true) +
        "<b>" + escapeHtml(item.user || shortDeviceLabel(item.device)) + " · " + escapeHtml(channelShort(item.channel)) + "</b>" +
      "</button>"
    );
  }

  function suggestedReplies(item) {
    const priceBit = hasPrice(item.price) ? " queda en " + formatMxn(item.price) + "." : ".";
    return [
      "Hola " + item.user.split(" ")[0] + ", la " + String(item.issue || "reparación").toLowerCase() + " de " + item.device + priceBit + " ¿Te late hoy de 15:00 a 18:00?",
      "¿Me confirmas el modelo exacto de tu " + item.device + " y la colonia en Querétaro?",
      "Sí, vamos a domicilio. ¿Te confirmo la cita y te paso la ventana de llegada?",
    ];
  }

  function renderReplyPanel() {
    const items = pendingMessages();
    if (!items.length) {
      state.selectedWaId = null;
      $("reply-name").textContent = "Sin mensajes en espera";
      $("reply-channel").textContent = "—";
      $("reply-device").textContent = "—";
      $("reply-wait").textContent = "—";
      $("reply-comment").textContent = "Cuando llegue un mensaje real de TikTok, aparece aquí.";
      $("reply-chips").innerHTML = "";
      $("reply-box").value = "";
      $("reply-confirm").disabled = true;
      return;
    }
    if (!state.selectedWaId || !items.some(function (item) { return item.id === state.selectedWaId; })) {
      state.selectedWaId = items[0].id;
    }
    const item = items.find(function (m) { return m.id === state.selectedWaId; });
    $("reply-confirm").disabled = false;
    $("reply-name").textContent = item.user;
    $("reply-channel").textContent = item.channel === "tiktok" ? "TikTok" : item.channel === "instagram" ? "Instagram" : "WhatsApp";
    $("reply-channel").className = "channel-pill " + item.channel;
    $("reply-device").textContent = item.device;
    $("reply-wait").textContent = formatMessageWhen(item);
    $("reply-comment").textContent = item.comment;
    $("reply-chips").innerHTML = suggestedReplies(item).map(function (text, i) {
      return '<button type="button" class="reply-chip" data-reply-chip="' + i + '">' + escapeHtml(text) + "</button>";
    }).join("");
    if ($("reply-box").dataset.for !== item.id) {
      $("reply-box").value = "";
      $("reply-box").dataset.for = item.id;
    }
  }

  const waitRoam = {
    bots: {},
    hoverId: null,
    focusId: null,
    tapId: null,
    tapUntil: 0,
    raf: 0,
    last: 0,
    running: false,
  };

  function waitSpeed(item) {
    const hours = waitHours(item);
    if (hours > 24) return 46;
    if (hours >= 4) return 32;
    return 22;
  }

  function roamIsMobile() {
    return window.innerWidth <= 900;
  }

  function measureWaitBounds() {
    const zone = $("msg-lzone");
    const roam = $("msg-l-roam");
    if (!zone || !roam) return null;
    const rect = roam.getBoundingClientRect();
    if (rect.width < 40 || rect.height < 40) return null;
    const pad = 8;
    if (roamIsMobile()) {
      return {
        mobile: true,
        w: rect.width,
        h: rect.height,
        box: { l: pad, t: pad, r: rect.width - pad, b: rect.height - pad },
      };
    }
    const stage = $("command-stage");
    const styles = getComputedStyle(stage);
    const arm = parseFloat(styles.getPropertyValue("--l-arm")) || 236;
    const foot = parseFloat(styles.getPropertyValue("--l-foot")) || 176;
    const head = zone.querySelector(".msg-l-head");
    const legend = zone.querySelector(".msg-l-legend");
    let headerBottom = 10;
    if (head) headerBottom = Math.max(headerBottom, head.getBoundingClientRect().bottom - rect.top + 4);
    if (legend) headerBottom = Math.max(headerBottom, legend.getBoundingClientRect().bottom - rect.top + 4);
    return {
      mobile: false,
      w: rect.width,
      h: rect.height,
      arm: {
        l: Math.max(pad, rect.width - arm + pad),
        t: Math.max(pad, headerBottom),
        r: rect.width - pad,
        b: rect.height - pad,
      },
      foot: {
        l: pad,
        t: Math.max(pad, rect.height - foot + pad),
        r: rect.width - pad,
        b: rect.height - pad,
      },
    };
  }

  function pointInRect(x, y, rect) {
    return x >= rect.l && x <= rect.r && y >= rect.t && y <= rect.b;
  }

  function closestOnRect(x, y, rect) {
    return {
      x: Math.max(rect.l, Math.min(rect.r, x)),
      y: Math.max(rect.t, Math.min(rect.b, y)),
    };
  }

  function insetRect(rect, radius) {
    return {
      l: rect.l + radius,
      t: rect.t + radius,
      r: Math.max(rect.l + radius, rect.r - radius),
      b: Math.max(rect.t + radius, rect.b - radius),
    };
  }

  function allowedRects(bounds, radius) {
    if (!bounds) return [];
    if (bounds.mobile) return [insetRect(bounds.box, radius)];
    return [insetRect(bounds.arm, radius), insetRect(bounds.foot, radius)];
  }

  function constrainToL(bot, bounds) {
    const rects = allowedRects(bounds, bot.radius);
    if (!rects.length) return false;
    for (let i = 0; i < rects.length; i += 1) {
      if (pointInRect(bot.x, bot.y, rects[i])) return false;
    }
    let best = closestOnRect(bot.x, bot.y, rects[0]);
    let bestDist = (best.x - bot.x) * (best.x - bot.x) + (best.y - bot.y) * (best.y - bot.y);
    let bestRect = rects[0];
    for (let i = 1; i < rects.length; i += 1) {
      const candidate = closestOnRect(bot.x, bot.y, rects[i]);
      const dist = (candidate.x - bot.x) * (candidate.x - bot.x) + (candidate.y - bot.y) * (candidate.y - bot.y);
      if (dist < bestDist) {
        best = candidate;
        bestDist = dist;
        bestRect = rects[i];
      }
    }
    const hitX = bot.x !== best.x;
    const hitY = bot.y !== best.y;
    bot.x = best.x;
    bot.y = best.y;
    if (hitX) bot.vx *= -0.72;
    if (hitY) bot.vy *= -0.72;
    if (!hitX && !hitY) {
      if (Math.abs(bot.x - bestRect.l) < 0.6 || Math.abs(bot.x - bestRect.r) < 0.6) bot.vx *= -0.72;
      if (Math.abs(bot.y - bestRect.t) < 0.6 || Math.abs(bot.y - bestRect.b) < 0.6) bot.vy *= -0.72;
    }
    bot.angle = Math.atan2(bot.vy, bot.vx);
    return true;
  }

  function seedWaitBot(id, index, total, bounds) {
    const item = state.messages.find(function (m) { return m.id === id; });
    const rects = allowedRects(bounds, 34);
    const pool = [];
    rects.forEach(function (rect) {
      const cols = Math.max(2, Math.floor((rect.r - rect.l) / 78));
      const rows = Math.max(2, Math.floor((rect.b - rect.t) / 70));
      for (let r = 0; r < rows; r += 1) {
        for (let c = 0; c < cols; c += 1) {
          pool.push({
            x: rect.l + ((c + 0.5) / cols) * (rect.r - rect.l),
            y: rect.t + ((r + 0.5) / rows) * (rect.b - rect.t),
          });
        }
      }
    });
    const preferFoot = !bounds.mobile && rects.length > 1 && index % 2 === 1;
    const regionPool = [];
    const region = preferFoot ? rects[1] : rects[0];
    const cols = Math.max(2, Math.floor((region.r - region.l) / 78));
    const rows = Math.max(2, Math.floor((region.b - region.t) / 70));
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        regionPool.push({
          x: region.l + ((c + 0.5) / cols) * (region.r - region.l),
          y: region.t + ((r + 0.5) / rows) * (region.b - region.t),
        });
      }
    }
    const spot = regionPool.length
      ? regionPool[Math.floor(index / 2) % regionPool.length]
      : (pool.length ? pool[index % pool.length] : { x: (bounds.w || 80) * 0.7, y: (bounds.h || 80) * 0.4 });
    const angle = (index / Math.max(total, 1)) * Math.PI * 2 + 0.4;
    return {
      id: id,
      x: spot.x,
      y: spot.y,
      vx: Math.cos(angle) * 12,
      vy: Math.sin(angle) * 12,
      angle: angle,
      turn: (index % 2 === 0 ? 1 : -1) * 0.55,
      radius: 34,
      bob: index * 0.7,
      speed: item ? waitSpeed(item) : 24,
    };
  }

  function applyWaitBotPose(bot, now, paused) {
    const el = document.querySelector('[data-wa="' + cssEscape(bot.id) + '"]');
    if (!el) return;
    const bob = reduceMotion || paused ? 0 : Math.sin(now / 420 + bot.bob) * 3.2;
    const tilt = reduceMotion || paused ? 0 : Math.max(-9, Math.min(9, bot.vx * 0.18));
    el.style.transform = "translate(" + (bot.x - el.offsetWidth / 2) + "px," + (bot.y - el.offsetHeight / 2 + bob) + "px) rotate(" + tilt + "deg)";
    const gazeX = paused ? 0 : Math.max(-2.4, Math.min(2.4, bot.vx * 0.08));
    const gazeY = paused ? 0 : Math.max(-2.2, Math.min(2.2, bot.vy * 0.08));
    el.querySelectorAll(".orb-eye").forEach(function (eye) {
      eye.style.transform = "translate(" + gazeX + "px," + gazeY + "px)";
    });
    el.classList.toggle("is-paused", !!paused);
  }

  function waitBotPaused(id) {
    if (waitRoam.hoverId === id || waitRoam.focusId === id) return true;
    return waitRoam.tapId === id && performance.now() < waitRoam.tapUntil;
  }

  function syncWaitBots() {
    const items = pendingMessages();
    const roam = $("msg-l-roam");
    if (!roam) return;
    $("msg-count").textContent = items.length + (items.length === 1 ? " pendiente" : " pendientes");
    const keep = {};
    items.forEach(function (item) { keep[item.id] = true; });
    Object.keys(waitRoam.bots).forEach(function (id) {
      if (!keep[id]) delete waitRoam.bots[id];
    });
    Array.prototype.slice.call(roam.querySelectorAll("[data-wa]")).forEach(function (el) {
      if (!keep[el.dataset.wa]) el.remove();
    });
    const bounds = measureWaitBounds();
    items.forEach(function (item, index) {
      let el = roam.querySelector('[data-wa="' + cssEscape(item.id) + '"]');
      if (!el) {
        roam.insertAdjacentHTML("beforeend", messageBotHtml(item, index));
        el = roam.querySelector('[data-wa="' + cssEscape(item.id) + '"]');
      } else {
        const light = messageLight(item);
        const color = light === "rojo" ? "coral" : light === "naranja" ? "orange" : "mint";
        el.dataset.light = light;
        el.dataset.mood = mood(item);
        el.classList.toggle("is-open", state.selectedWaId === item.id);
        el.setAttribute("aria-pressed", state.selectedWaId === item.id ? "true" : "false");
        const orb = el.querySelector(".orb-bot");
        if (orb) orb.dataset.color = color;
        const label = el.querySelector("b");
        if (label) label.textContent = (item.user || shortDeviceLabel(item.device)) + " · " + channelShort(item.channel);
      }
      if (!waitRoam.bots[item.id] && bounds) {
        waitRoam.bots[item.id] = seedWaitBot(item.id, index, items.length, bounds);
      } else if (waitRoam.bots[item.id]) {
        waitRoam.bots[item.id].speed = waitSpeed(item);
        if (el) {
          waitRoam.bots[item.id].radius = Math.max(30, Math.min(el.offsetWidth, el.offsetHeight) * 0.46);
        }
      }
      if (waitRoam.bots[item.id] && bounds) constrainToL(waitRoam.bots[item.id], bounds);
      if (waitRoam.bots[item.id]) applyWaitBotPose(waitRoam.bots[item.id], performance.now(), waitBotPaused(item.id) || reduceMotion);
    });
    if (!items.length) roam.innerHTML = '<p class="dim" style="padding:12px">Esperando mensajes reales de TikTok.</p>';
    renderReplyPanel();
  }

  function stepWaitRoam(now) {
    const bounds = measureWaitBounds();
    const ids = Object.keys(waitRoam.bots);
    const dt = Math.min(0.034, Math.max(0.008, (now - (waitRoam.last || now)) / 1000));
    waitRoam.last = now;
    if (!bounds) return;
    ids.forEach(function (id) {
      const bot = waitRoam.bots[id];
      const paused = waitBotPaused(id);
      if (paused || reduceMotion) {
        bot.vx *= 0.78;
        bot.vy *= 0.78;
      } else {
        bot.angle += bot.turn * dt;
        if (Math.random() < 0.55 * dt) bot.turn = (Math.random() - 0.5) * 1.8;
        if (!bounds.mobile && Math.random() < 0.18 * dt) {
          const rects = allowedRects(bounds, bot.radius);
          const target = rects[Math.floor(Math.random() * rects.length)];
          if (target) {
            const tx = target.l + Math.random() * Math.max(8, target.r - target.l);
            const ty = target.t + Math.random() * Math.max(8, target.b - target.t);
            bot.angle = Math.atan2(ty - bot.y, tx - bot.x);
          }
        }
        const desiredVx = Math.cos(bot.angle) * bot.speed;
        const desiredVy = Math.sin(bot.angle) * bot.speed;
        bot.vx += (desiredVx - bot.vx) * Math.min(1, 2.4 * dt);
        bot.vy += (desiredVy - bot.vy) * Math.min(1, 2.4 * dt);
        ids.forEach(function (otherId) {
          if (otherId === id) return;
          const other = waitRoam.bots[otherId];
          const dx = bot.x - other.x;
          const dy = bot.y - other.y;
          const dist = Math.hypot(dx, dy) || 0.001;
          const minDist = bot.radius + other.radius + 18;
          if (dist < minDist) {
            const overlap = minDist - dist;
            bot.x += (dx / dist) * overlap * 0.28;
            bot.y += (dy / dist) * overlap * 0.28;
            const push = (overlap / minDist) * 64;
            bot.vx += (dx / dist) * push * dt * 10;
            bot.vy += (dy / dist) * push * dt * 10;
          }
        });
        bot.x += bot.vx * dt;
        bot.y += bot.vy * dt;
        constrainToL(bot, bounds);
      }
      applyWaitBotPose(bot, now, paused);
    });
  }

  function startWaitRoam() {
    if (waitRoam.running) return;
    waitRoam.running = true;
    function loop(now) {
      if (!reduceMotion) stepWaitRoam(now);
      waitRoam.raf = window.requestAnimationFrame(loop);
    }
    if (reduceMotion) {
      syncWaitBots();
    } else {
      waitRoam.raf = window.requestAnimationFrame(loop);
    }
    window.addEventListener("resize", function () {
      const bounds = measureWaitBounds();
      Object.keys(waitRoam.bots).forEach(function (id) {
        if (bounds) constrainToL(waitRoam.bots[id], bounds);
        applyWaitBotPose(waitRoam.bots[id], performance.now(), waitBotPaused(id) || reduceMotion);
      });
    });
  }

  function renderWhatsApp() {
    syncWaitBots();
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
    const monthInput = $("reparaciones-mes");
    if (monthInput && document.activeElement !== monthInput) {
      monthInput.value = state.reparacionesMesManual ? String(state.reparacionesMesManual) : "";
    }
  }


  function renderCitaModal() {
    const item = state.appointments.find(function (c) { return c.id === state.selectedCitaId; });
    const modal = $("cita-modal");
    if (!item || !state.citaModalVisible) {
      modal.hidden = true;
      return;
    }
    modal.hidden = false;
    $("cita-modal-device").textContent = item.device;
    $("cita-modal-name").textContent = clientLabel(item);
    $("cita-modal-phone").textContent = phoneLabel(item.phone);
    $("cita-modal-hora").textContent = item.ventana;
    $("cita-modal-service").textContent = item.service;
    $("cita-modal-price").textContent = hasPrice(item.price) ? formatMxn(item.price) + " MXN" : "Precio por confirmar";
    $("cita-modal-status").textContent = item.paid ? "Cobrada" : "Confirmada · pendiente de cobro";
    $("cita-collect").disabled = item.paid;
    $("cita-collect").dataset.collect = item.id;
  }

  function renderWaModal() {
    const modal = $("wa-modal");
    if (modal) modal.hidden = true;
  }

  function pendingClientBookings() {
    return (state.clientBookings || []).filter(function (item) { return item.status === "pendiente"; });
  }

  function pendingReviews() {
    return (state.reviews || []).filter(function (item) { return item.status === "pendiente"; });
  }

  function renderClientInbox() {
    const list = $("client-booking-list");
    const count = $("client-booking-count");
    if (!list || !count) return;
    const items = pendingClientBookings();
    count.textContent = String(items.length);
    list.innerHTML = items.map(function (item) {
      const price = item.price == null ? "Precio a cotizar" : formatMxn(item.price);
      return (
        '<article class="client-booking-card" data-booking="' + escapeHtml(item.id) + '">' +
          "<strong>Nueva cita por confirmar</strong>" +
          "<span>" + escapeHtml(item.brand + " " + item.model) + " · " + escapeHtml(item.repair) + "</span>" +
          "<span>" + escapeHtml(item.option || "Precio a cotizar") + " · " + escapeHtml(price) + "</span>" +
          "<span>" + escapeHtml(item.day + " · " + (item.rangeLabel || item.range)) + "</span>" +
          "<span>" + escapeHtml(item.name) + " · " + escapeHtml(item.phone) + "</span>" +
          (item.mapsUrl ? '<a href="' + escapeHtml(item.mapsUrl) + '" target="_blank" rel="noopener">Ubicación</a>' : "") +
          '<div class="row-actions">' +
            '<button type="button" class="btn btn-green" data-booking-confirm="' + escapeHtml(item.id) + '">Confirmar</button>' +
            '<button type="button" class="btn btn-gold" data-booking-move="' + escapeHtml(item.id) + '">Reprogramar</button>' +
            '<button type="button" class="btn btn-ghost" data-booking-cancel="' + escapeHtml(item.id) + '">Cancelar</button>' +
          "</div>" +
        "</article>"
      );
    }).join("") || '<p class="dim">No hay citas de clientes por confirmar.</p>';
  }

  function renderReviewModeration() {
    const list = $("review-mod-list");
    const count = $("review-mod-count");
    if (!list || !count) return;
    const items = pendingReviews();
    count.textContent = String(items.length);
    list.innerHTML = items.map(function (item) {
      return (
        '<article class="review-mod-card" data-review="' + escapeHtml(item.id) + '">' +
          "<strong>" + escapeHtml(item.name || "Cliente") + " · " + escapeHtml(String(item.stars)) + " estrellas</strong>" +
          "<span>" + escapeHtml(item.comment) + "</span>" +
          '<div class="row-actions">' +
            '<button type="button" class="btn btn-green" data-review-approve="' + escapeHtml(item.id) + '">Aprobar</button>' +
            '<button type="button" class="btn btn-gold" data-review-reject="' + escapeHtml(item.id) + '">Rechazar</button>' +
            '<button type="button" class="btn btn-ghost" data-review-delete="' + escapeHtml(item.id) + '">Borrar</button>' +
          "</div>" +
        "</article>"
      );
    }).join("") || '<p class="dim">No hay reseñas pendientes.</p>';
  }

  function refreshBoardFromApi() {
    return api("/api/state").then(function (payload) {
      applyRemoteState(payload);
      renderAll();
    });
  }

  function renderAll() {
    renderClientCards();
    renderClientInbox();
    renderReviewModeration();
    renderPartsWait();
    fitRadarStage();
    renderNodes();
    renderWhatsApp();
    renderCaja();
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

  function launchBot() {}

  function nodeCenter(id) {
    const node = document.querySelector('[data-node="' + cssEscape(id) + '"]');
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
    const target = document.querySelector('[data-cita="' + cssEscape(citaId) + '"]');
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
    const span = Math.hypot(x1 - x0, y1 - y0);
    const angleRad = Math.atan2(y1 - y0, x1 - x0);
    const start = Math.min(52, span * 0.34);
    const dist = Math.max(42, span - start - 22);
    const angle = angleRad * 180 / Math.PI;
    hand.style.left = (x0 + Math.cos(angleRad) * start) + "px";
    hand.style.top = (y0 + Math.sin(angleRad) * start) + "px";
    hand.style.setProperty("--reach", dist + "px");
    hand.style.setProperty("--angle", angle + "deg");
    target.style.setProperty("--yank-x", dx * 0.42 + "px");
    target.style.setProperty("--yank-y", dy * 0.42 + "px");
    hand.classList.remove("is-yanking");
    target.classList.remove("is-yanked");
    void hand.offsetWidth;
    hand.classList.add("is-yanking");
    target.classList.add("is-yanked");
    showRepairBadge(citaId);
    state.yankLock = true;
    window.setTimeout(function () {
      hand.classList.remove("is-yanking");
      target.classList.remove("is-yanked");
      hideRepairBadge();
      state.yankLock = false;
    }, reduceMotion ? 80 : 1100);
  }

  function showRepairBadge(citaId) {
    const item = state.appointments.find(function (c) { return c.id === citaId; });
    const badge = $("repair-badge");
    if (!item || !badge) return;
    const tablet = /ipad/i.test(item.device);
    badge.hidden = false;
    badge.classList.toggle("is-tablet", tablet);
    badge.classList.remove("is-repairing");
    void badge.offsetWidth;
    badge.classList.add("is-repairing");
    $("repair-badge-label").textContent = tablet ? "iPad" : "Phone";
  }

  function hideRepairBadge() {
    const badge = $("repair-badge");
    if (!badge) return;
    badge.hidden = true;
    badge.classList.remove("is-repairing");
  }

  function collectCita(id) {
    const item = state.appointments.find(function (c) { return c.id === id; });
    if (!item || item.paid) return;
    item.paid = true;
    item.paidAt = new Date().toISOString();
    state.repairsDone += 1;
    state.streak += 1;
    pushLog("Cobrado " + item.device + " · " + item.service + " · " + priceLabel(item.price));
    launchBot("caja", hasPrice(item.price) ? "+" + formatMxn(item.price) : "COBRADO", nodeCenter(item.id));
    persistManuals();
    renderAll();
    playHandYank(item.id);
    pulseVault();
    window.setTimeout(function () {
      showBanner("¡REPARACIÓN COBRADA!", { tl: clientLabel(item), tr: item.device, bl: item.service, br: hasPrice(item.price) ? formatMxn(item.price) + " MXN" : "PRECIO POR CONFIRMAR" });
    }, reduceMotion ? 80 : 900);
  }

  function playKaChing() {
    if (!state.soundOn) return;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      const ctx = playKaChing.ctx || new Ctx();
      playKaChing.ctx = ctx;
      if (ctx.state === "suspended") ctx.resume();
      const now = ctx.currentTime;
      function tone(freq, start, dur, type, gain) {
        const osc = ctx.createOscillator();
        const amp = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, now + start);
        amp.gain.setValueAtTime(0.0001, now + start);
        amp.gain.exponentialRampToValueAtTime(gain, now + start + 0.012);
        amp.gain.exponentialRampToValueAtTime(0.0001, now + start + dur);
        osc.connect(amp);
        amp.connect(ctx.destination);
        osc.start(now + start);
        osc.stop(now + start + dur + 0.02);
      }
      tone(1244, 0, 0.16, "triangle", 0.07);
      tone(1661, 0.045, 0.2, "sine", 0.055);
      tone(2093, 0.09, 0.26, "triangle", 0.045);
      const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.07), ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i += 1) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / data.length, 3);
      const noise = ctx.createBufferSource();
      const filter = ctx.createBiquadFilter();
      const amp = ctx.createGain();
      noise.buffer = buffer;
      filter.type = "highpass";
      filter.frequency.value = 2200;
      amp.gain.value = 0.035;
      noise.connect(filter);
      filter.connect(amp);
      amp.connect(ctx.destination);
      noise.start(now + 0.02);
    } catch (err) {}
  }

  function burstBills() {
    const vault = $("caja-vault");
    if (!vault) return;
    const box = vault.getBoundingClientRect();
    const layer = document.createElement("div");
    layer.className = "bill-burst";
    layer.style.left = (box.left + box.width * 0.28) + "px";
    layer.style.top = (box.top + 8) + "px";
    for (let i = 0; i < 8; i += 1) {
      const bill = document.createElement("i");
      bill.textContent = "$";
      bill.style.setProperty("--dx", ((i % 2 ? 1 : -1) * (10 + i * 7)) + "px");
      bill.style.setProperty("--rot", (i * 26 - 90) + "deg");
      bill.style.animationDelay = (i * 0.045) + "s";
      layer.appendChild(bill);
    }
    document.body.appendChild(layer);
    window.setTimeout(function () { layer.remove(); }, reduceMotion ? 120 : 1400);
  }

  function pulseVault() {
    const vault = $("caja-vault");
    if (!vault) return;
    vault.classList.remove("is-locking");
    void vault.offsetWidth;
    vault.classList.add("is-locking");
    playKaChing();
    burstBills();
    window.setTimeout(function () { vault.classList.remove("is-locking"); }, reduceMotion ? 80 : 1400);
  }

  function pullConfirmedBot(citaId, fromRect, tone) {
    const target = document.querySelector('[data-cita="' + cssEscape(citaId) + '"]');
    const hand = $("boss-hand");
    const boss = $("boss-bot");
    const stage = $("radar-stage");
    if (!target || !hand || !boss || !stage || !fromRect) {
      playHandYank(citaId);
      return;
    }
    const stageRect = stage.getBoundingClientRect();
    const bossRect = boss.getBoundingClientRect();
    const dest = target.getBoundingClientRect();
    const x0 = bossRect.left + bossRect.width / 2;
    const y0 = bossRect.top + bossRect.height / 2;
    const x1 = fromRect.left + fromRect.width / 2;
    const y1 = fromRect.top + fromRect.height / 2;
    const angleRad = Math.atan2(y1 - y0, x1 - x0);
    const span = Math.hypot(x1 - x0, y1 - y0);
    hand.style.left = (x0 - stageRect.left + Math.cos(angleRad) * 36) + "px";
    hand.style.top = (y0 - stageRect.top + Math.sin(angleRad) * 36) + "px";
    hand.style.setProperty("--reach", Math.max(80, span - 48) + "px");
    hand.style.setProperty("--angle", (angleRad * 180 / Math.PI) + "deg");
    hand.classList.remove("is-yanking");
    void hand.offsetWidth;
    hand.classList.add("is-yanking", "is-reaching-out");
    target.classList.add("is-arriving");

    const flyer = document.createElement("div");
    flyer.className = "pull-flyer";
    flyer.innerHTML = orbHtml(tone, true);
    flyer.style.left = (x1 - 23) + "px";
    flyer.style.top = (y1 - 23) + "px";
    document.body.appendChild(flyer);
    window.requestAnimationFrame(function () {
      flyer.style.left = (dest.left + dest.width / 2 - 23) + "px";
      flyer.style.top = (dest.top + 4) + "px";
      flyer.style.transform = "scale(0.92)";
    });
    window.setTimeout(function () {
      flyer.remove();
      target.classList.remove("is-arriving");
      hand.classList.remove("is-yanking", "is-reaching-out");
      playHandYank(citaId);
    }, reduceMotion ? 80 : 920);
  }

  function confirmWhatsApp(id) {
    const item = state.messages.find(function (m) { return m.id === id; });
    if (!item || item.responded) return;
    const source = document.querySelector('[data-wa="' + cssEscape(id) + '"]');
    const fromRect = source ? source.getBoundingClientRect() : null;
    const tone = brandTone(item.device);
    item.responded = true;
    const price = hasPrice(item.price) ? item.price : null;
    const ventana = TODAY_WINDOW;
    const newId = (isManualId(item.id) ? "man-cita-msg-" : "cita-msg-") + Date.now();
    state.appointments.push(cita(newId, ventana, item.user, item.phone, item.device, item.issue, price, false));
    state.selectedWaId = null;
    $("reply-box").dataset.for = "";
    persistManuals();
    pushLog((item.channel === "tiktok" ? "TikTok" : item.channel === "instagram" ? "Instagram" : "WhatsApp") + " confirmado · " + item.user + " · " + item.device);
    renderAll();
    window.requestAnimationFrame(function () {
      pullConfirmedBot(newId, fromRect, tone);
    });
    window.setTimeout(function () {
      showBanner("¡CITA CONFIRMADA!", { tl: item.user, tr: item.device, bl: ventana, br: item.issue });
    }, reduceMotion ? 100 : 1200);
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

  function fireEvent() {
    return;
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
  }

  function originChannel(origin) {
    if (origin === "TikTok") return "tiktok";
    if (origin === "Instagram") return "instagram";
    return "whatsapp";
  }

  function normalizeVentana(value) {
    const text = String(value || "").trim() || "11:00 - 14:00";
    return text.replace(/\s*[-–]\s*/, " – ");
  }

  function inferPrice(service, raw) {
    if (raw !== "" && raw != null && !isNaN(Number(raw))) return Math.max(0, Math.round(Number(raw)));
    return null;
  }

  function slugDay(pill) {
    const known = { "Mañana": "manana", "Jue 24": "jue24", "Vie 25": "vie25", "Mié 23": "mie23" };
    if (known[pill]) return known[pill];
    return "man-day-" + String(pill || "dia").toLowerCase().replace(/[^a-z0-9áéíóúñ]+/gi, "-").replace(/^-|-$/g, "");
  }

  function selectedAltaStage() {
    const checked = document.querySelector('#alta-form input[name="stage"]:checked');
    return checked ? checked.value : "today";
  }

  function selectedHaloTag() {
    const on = document.querySelector("#alta-halo-pills .alta-pill.is-on");
    return on ? on.dataset.haloTag : "Mañana";
  }

  function syncAltaStageFields() {
    const stage = selectedAltaStage();
    document.querySelectorAll("[data-stage-extra]").forEach(function (el) {
      el.hidden = el.getAttribute("data-stage-extra") !== stage;
    });
    const custom = selectedHaloTag() === "custom";
    const wrap = $("alta-custom-wrap");
    if (wrap) wrap.hidden = !(stage === "halo" && custom);
  }

  function showAltaError(text) {
    const el = $("alta-error");
    if (!el) return;
    el.hidden = !text;
    el.textContent = text || "";
  }

  function resetAltaForm() {
    const form = $("alta-form");
    if (!form) return;
    form.reset();
    $("alta-ventana").value = "11:00 - 14:00";
    document.querySelectorAll("#alta-halo-pills .alta-pill").forEach(function (btn, i) {
      btn.classList.toggle("is-on", i === 0);
    });
    showAltaError("");
    syncAltaStageFields();
    syncResetDemo();
  }

  function openAltaModal() {
    const modal = $("alta-modal");
    if (!modal) return;
    closeFuturePopover();
    state.citaModalVisible = false;
    if ($("cita-modal")) $("cita-modal").hidden = true;
    resetAltaForm();
    modal.hidden = false;
    window.setTimeout(function () { $("alta-name").focus(); }, 20);
  }

  function closeAltaModal() {
    const modal = $("alta-modal");
    if (modal) modal.hidden = true;
    showAltaError("");
  }

  function readAltaForm() {
    const name = $("alta-name").value.trim();
    const phone = $("alta-phone").value.trim() || "—";
    const origin = $("alta-origin").value;
    const deviceName = $("alta-device").value.trim();
    const service = $("alta-service").value.trim();
    const price = inferPrice(service, $("alta-price").value.trim());
    if (!name) return { error: "Escribe el nombre del cliente." };
    if (!deviceName) return { error: "Escribe el equipo o modelo." };
    if (!service) return { error: "Escribe qué necesita o la reparación." };
    return {
      name: name,
      phone: phone,
      origin: origin,
      device: deviceName,
      service: service,
      price: price,
      stage: selectedAltaStage(),
      ventana: normalizeVentana($("alta-ventana").value),
      haloTag: selectedHaloTag(),
      customDay: $("alta-custom-day").value.trim(),
      partNote: $("alta-part-note").value.trim(),
      comment: $("alta-comment").value.trim(),
    };
  }

  function addManualClient(data) {
    const stamp = Date.now();
    if (data.stage === "today") {
      const id = "man-cita-" + stamp;
      state.appointments.push(cita(id, data.ventana, data.name, data.phone, data.device, data.service, data.price, false));
      persistManuals();
      closeAltaModal();
      pushLog("Alta manual · " + data.name + " · cita de hoy");
      renderAll();
      showToast(data.name + " ya está en las citas de hoy");
      window.requestAnimationFrame(function () { playHandYank(id); });
      return;
    }
    if (data.stage === "halo") {
      let tag = data.haloTag === "custom" ? data.customDay : data.haloTag;
      if (!tag) {
        showAltaError("Elige un día o escribe el día personalizado.");
        return;
      }
      if (tag === "Garantía") {
        state.warranties.push({
          id: "man-gar-" + stamp,
          device: data.device,
          client: data.name,
          phone: data.phone,
          days: 1,
          note: data.service + " · alta manual · " + data.origin,
        });
      } else if (tag === "Pendiente") {
        state.pendientes.push({
          id: "man-pen-" + stamp,
          device: data.device,
          client: data.name,
          phone: data.phone,
          note: data.service + " · alta manual · " + data.origin,
        });
      } else {
        const day = ensureFutureDay(slugDay(tag), tag);
        day.citas.push(cita("man-fut-" + stamp, data.ventana, data.name, data.phone, data.device, data.service, data.price, false));
      }
      persistManuals();
      closeAltaModal();
      pushLog("Alta manual · " + data.name + " · halo " + tag);
      renderAll();
      showToast(data.name + " quedó en el halo · " + tag);
      return;
    }
    if (data.stage === "part") {
      const note = data.partNote || (data.service + " · encargada");
      state.parts.push({
        id: "man-part-" + stamp,
        part: data.service,
        device: data.device,
        client: data.name,
        phone: data.phone,
        eta: "Mañana",
        dayId: "manana",
        day: "Mañana",
        ventana: data.ventana,
        service: data.service,
        price: data.price,
        note: note,
      });
      persistManuals();
      closeAltaModal();
      pushLog("Alta manual · " + data.name + " · esperando refacción");
      renderAll();
      showToast(data.name + " quedó en Esperando refacción");
      return;
    }
    const channel = originChannel(data.origin);
    const comment = data.comment || ("Alta manual · " + data.service + " de " + data.device + " · " + data.origin);
    const msg = mensaje("man-msg-" + stamp, channel, data.name, data.phone, data.device, data.service, comment, 0.05);
    msg.price = data.price;
    msg.origin = data.origin;
    state.messages.unshift(msg);
    state.selectedWaId = msg.id;
    persistManuals();
    closeAltaModal();
    pushLog("Alta manual · " + data.name + " · mensaje en espera");
    renderAll();
    showToast(data.name + " ya está en la zona L");
  }

  function bindAltaManual() {
    const openBtn = $("nuevo-cliente");
    const modal = $("alta-modal");
    const form = $("alta-form");
    if (!openBtn || !modal || !form) return;
    openBtn.addEventListener("click", openAltaModal);
    $("alta-close").addEventListener("click", closeAltaModal);
    $("alta-cancel").addEventListener("click", closeAltaModal);
    modal.addEventListener("click", function (event) {
      if (event.target === modal) closeAltaModal();
    });
    form.addEventListener("change", function (event) {
      if (event.target && event.target.name === "stage") syncAltaStageFields();
    });
    $("alta-halo-pills").addEventListener("click", function (event) {
      const btn = event.target.closest("[data-halo-tag]");
      if (!btn) return;
      document.querySelectorAll("#alta-halo-pills .alta-pill").forEach(function (el) {
        el.classList.toggle("is-on", el === btn);
      });
      syncAltaStageFields();
    });
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      const data = readAltaForm();
      if (data.error) {
        showAltaError(data.error);
        return;
      }
      addManualClient(data);
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && modal && !modal.hidden) closeAltaModal();
    });
    ["reset-demo", "alta-reset-demo"].forEach(function (id) {
      const btn = $(id);
      if (btn) btn.addEventListener("click", resetDemoData);
    });
  }

  function bind() {
    $("live-toggle").addEventListener("click", function () {
      state.liveMode = !state.liveMode;
      this.classList.toggle("is-on", state.liveMode);
      this.setAttribute("aria-pressed", state.liveMode ? "true" : "false");
      this.textContent = state.liveMode ? "Modo en vivo" : "Pausado";
      pushLog(state.liveMode ? "Modo en vivo activado" : "Modo en vivo en pausa");
    });
    $("sound-toggle").addEventListener("click", function () {
      state.soundOn = !state.soundOn;
      this.setAttribute("aria-pressed", state.soundOn ? "true" : "false");
      this.classList.toggle("is-muted", !state.soundOn);
      this.textContent = state.soundOn ? "♪" : "∅";
    });

    $("future-halo").addEventListener("click", function (event) {
      const btn = event.target.closest("[data-future]");
      if (!btn) return;
      event.stopPropagation();
      if (state.selectedFutureId === btn.dataset.future) {
        closeFuturePopover();
        return;
      }
      openFuturePopover(btn.dataset.future, btn);
    });
    $("future-pop-close").addEventListener("click", function () {
      closeFuturePopover();
    });
    $("guardar-reparaciones-mes").addEventListener("click", function () {
      const raw = $("reparaciones-mes").value.trim();
      const number = Number(raw);
      state.reparacionesMesManual = raw && Number.isInteger(number) && number > 0 ? number : null;
      persistManuals();
      renderCaja();
    });
    $("future-pop-today").addEventListener("click", function () {
      if (state.selectedFutureId) promoteHaloToToday(state.selectedFutureId);
    });
    $("parts-wait-list").addEventListener("click", function (event) {
      const btn = event.target.closest("[data-part-ready]");
      if (btn) promotePart(btn.dataset.partReady);
    });
    $("client-booking-list").addEventListener("click", function (event) {
      const confirmBtn = event.target.closest("[data-booking-confirm]");
      const moveBtn = event.target.closest("[data-booking-move]");
      const cancelBtn = event.target.closest("[data-booking-cancel]");
      if (confirmBtn) {
        api("/api/clientes/citas/" + encodeURIComponent(confirmBtn.dataset.bookingConfirm) + "/confirmar", { method: "POST", body: "{}" }).then(refreshBoardFromApi);
        return;
      }
      if (cancelBtn) {
        api("/api/clientes/citas/" + encodeURIComponent(cancelBtn.dataset.bookingCancel) + "/cancelar", { method: "POST", body: "{}" }).then(refreshBoardFromApi);
        return;
      }
      if (moveBtn) {
        const day = window.prompt("Nuevo día (AAAA-MM-DD)");
        const range = window.prompt("Nuevo rango: 9-13, 13-15 o 15-18");
        if (!day || !range) return;
        api("/api/clientes/citas/" + encodeURIComponent(moveBtn.dataset.bookingMove) + "/reprogramar", {
          method: "POST",
          body: JSON.stringify({ day: day, range: range }),
        }).then(refreshBoardFromApi);
      }
    });
    $("review-mod-list").addEventListener("click", function (event) {
      const approve = event.target.closest("[data-review-approve]");
      const reject = event.target.closest("[data-review-reject]");
      const remove = event.target.closest("[data-review-delete]");
      if (approve) api("/api/clientes/resenas/" + encodeURIComponent(approve.dataset.reviewApprove) + "/aprobar", { method: "POST", body: "{}" }).then(refreshBoardFromApi);
      if (reject) api("/api/clientes/resenas/" + encodeURIComponent(reject.dataset.reviewReject) + "/rechazar", { method: "POST", body: "{}" }).then(refreshBoardFromApi);
      if (remove) api("/api/clientes/resenas/" + encodeURIComponent(remove.dataset.reviewDelete), { method: "DELETE" }).then(refreshBoardFromApi);
    });
    document.addEventListener("click", function (event) {
      if (!state.selectedFutureId) return;
      if (event.target.closest("#future-popover") || event.target.closest("[data-future]")) return;
      closeFuturePopover();
    });

    $("radar-nodes").addEventListener("click", function (event) {
      const btn = event.target.closest("[data-cita]");
      if (!btn) return;
      closeFuturePopover();
      state.selectedCitaId = btn.dataset.cita;
      state.reticleId = btn.dataset.cita;
      state.citaModalVisible = false;
      renderNodes();
      playHandYank(btn.dataset.cita);
      launchBot("jefe", "CITA", nodeCenter(btn.dataset.cita));
      window.setTimeout(function () {
        if (state.selectedCitaId === btn.dataset.cita) {
          state.citaModalVisible = true;
          renderCitaModal();
        }
      }, reduceMotion ? 0 : 980);
    });

    function openMessage(event) {
      const btn = event.target.closest("[data-wa]");
      if (!btn) return;
      state.selectedWaId = btn.dataset.wa;
      $("reply-box").dataset.for = "";
      renderWhatsApp();
    }
    $("msg-lzone").addEventListener("click", openMessage);
    $("msg-l-roam").addEventListener("pointerover", function (event) {
      const btn = event.target.closest("[data-wa]");
      waitRoam.hoverId = btn ? btn.dataset.wa : null;
    });
    $("msg-l-roam").addEventListener("pointerout", function (event) {
      const next = event.relatedTarget && event.relatedTarget.closest ? event.relatedTarget.closest("[data-wa]") : null;
      if (!next) waitRoam.hoverId = null;
    });
    $("msg-l-roam").addEventListener("focusin", function (event) {
      const btn = event.target.closest("[data-wa]");
      waitRoam.focusId = btn ? btn.dataset.wa : null;
    });
    $("msg-l-roam").addEventListener("focusout", function (event) {
      const next = event.relatedTarget && event.relatedTarget.closest ? event.relatedTarget.closest("[data-wa]") : null;
      if (!next) waitRoam.focusId = null;
    });
    $("msg-l-roam").addEventListener("pointerdown", function (event) {
      const btn = event.target.closest("[data-wa]");
      if (!btn) return;
      waitRoam.tapId = btn.dataset.wa;
      waitRoam.tapUntil = performance.now() + 1400;
    });
    $("msg-l-roam").addEventListener("pointerup", function () {
      waitRoam.tapUntil = performance.now() + 900;
      window.setTimeout(function () {
        if (performance.now() >= waitRoam.tapUntil) waitRoam.tapId = null;
      }, 920);
    });
    $("reply-chips").addEventListener("click", function (event) {
      const chip = event.target.closest("[data-reply-chip]");
      if (!chip) return;
      $("reply-box").value = chip.textContent;
    });
    $("reply-send").addEventListener("click", function () {
      const item = state.messages.find(function (m) { return m.id === state.selectedWaId && !m.responded; });
      if (!item) return;
      const text = $("reply-box").value.trim();
      if (!text) {
        showToast("Elige o escribe una respuesta antes de enviar");
        return;
      }
      pushLog("Respuesta registrada · " + item.user);
      showToast("Respuesta registrada para " + item.user);
    });
    $("reply-confirm").addEventListener("click", function () {
      if (state.selectedWaId) confirmWhatsApp(state.selectedWaId);
    });

    $("command-stage").addEventListener("click", function (event) {
      const collectBtn = event.target.closest("[data-collect]");
      if (collectBtn) {
        collectCita(collectBtn.dataset.collect);
        return;
      }
      const card = event.target.closest("[data-cita-card]");
      if (!card) return;
      state.selectedCitaId = card.dataset.citaCard;
      state.reticleId = card.dataset.citaCard;
      state.citaModalVisible = false;
      renderClientCards();
      renderNodes();
      playHandYank(card.dataset.citaCard);
      window.setTimeout(function () {
        if (state.selectedCitaId === card.dataset.citaCard) {
          state.citaModalVisible = true;
          renderCitaModal();
        }
      }, reduceMotion ? 0 : 980);
    });

    $("cita-collect").addEventListener("click", function () {
      if (this.dataset.collect) collectCita(this.dataset.collect);
    });
    $("cita-modal-close").addEventListener("click", function () {
      state.selectedCitaId = null;
      state.citaModalVisible = false;
      $("cita-modal").hidden = true;
      renderNodes();
    });
    $("cita-modal").addEventListener("click", function (event) {
      if (event.target === this) {
        state.selectedCitaId = null;
        state.citaModalVisible = false;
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
    const particles = [];
    let frame = 0;

    for (let i = 0; i < 48; i += 1) {
      particles.push({ x: Math.random(), y: Math.random(), r: Math.random() * 1.4 + 0.3, a: Math.random() });
    }

    function resize() {
      bg.width = window.innerWidth;
      bg.height = window.innerHeight;
      fitRadarStage();
      const stage = $("radar-stage").getBoundingClientRect();
      fitCanvas(radar, stage.width, stage.height);
      fitCanvas(flight, stage.width, stage.height);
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
      const cy = h / 2;
      const breath = 0.2 + Math.sin(now / 1600) * 0.05;
      for (let i = 1; i <= 4; i += 1) {
        ctx.beginPath();
        ctx.strokeStyle = i % 2 ? "rgba(110, 214, 206," + (breath + 0.08) + ")" : "rgba(126, 196, 168," + breath + ")";
        ctx.lineWidth = i === 4 ? 1.4 : 1;
        ctx.setLineDash(i === 2 ? [4, 6] : []);
        ctx.arc(cx, cy, Math.min(w, h) * 0.11 * i, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.setLineDash([]);

      const items = radarCitas();
      const pts = ringPositions(items.length, w, h);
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
        ctx.beginPath();
        ctx.arc(p.x, p.y - 8, s, 0, Math.PI * 2);
        ctx.stroke();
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
      if (!reduceMotion) requestAnimationFrame(loop);
    }

    resize();
    window.addEventListener("resize", resize);
    if (window.ResizeObserver) {
      new ResizeObserver(resize).observe($("radar-stage"));
    }
    if (reduceMotion) loop(0);
    else requestAnimationFrame(loop);

    window.setInterval(function () {
      renderWhatsApp();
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
      const open = items.filter(function (item) { return !item.paid; });
      const pick = (open.length ? open : items)[Math.floor(Math.random() * (open.length ? open.length : items.length))];
      playHandYank(pick.id);
    }, 7800);

    window.setInterval(function () {
      if (!state.liveMode || state.yankLock) return;
      const items = radarCitas().filter(function (item) { return !item.paid; });
      if (!items.length) return;
      const pick = items[Math.floor(Math.random() * items.length)];
      showRepairBadge(pick.id);
      window.setTimeout(function () {
        if (!state.yankLock) hideRepairBadge();
      }, reduceMotion ? 80 : 1500);
    }, 4600);


  }

  ["Tablero en línea", "Citas reales del miércoles 23 dic cargadas", "Alta manual disponible con + Nuevo cliente"].forEach(function (text, i) {
    state.log.push({ time: clockStamp(nowReal - (3 - i) * MINUTE), text: text });
  });

  bootBoard().then(function () {
    bind();
    bindAltaManual();
    renderAll();
    updateClock();
    startWaitRoam();
    startLoops();
    startLiveSync();
    window.setInterval(updateClock, 1000);
  });
})();
