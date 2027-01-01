(function () {
  "use strict";

  const state = {
    catalog: null,
    brand: "",
    model: "",
    repair: "",
    option: "",
    price: null,
    lat: null,
    lng: null,
    map: null,
    marker: null,
  };

  function $(id) { return document.getElementById(id); }

  function escapeHtml(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function money(value) {
    return "$" + Number(value).toLocaleString("es-MX");
  }

  const STEP_ORDER = ["brand", "model", "repair", "option"];
  const STEP_NAMES = { brand: "Marca", model: "Modelo", repair: "Reparación", option: "Opción" };

  function setStep(step) {
    const index = Math.max(0, STEP_ORDER.indexOf(step));
    state.step = STEP_ORDER[index];
    $("quote-track").style.transform = "translateX(-" + (index * 25) + "%)";
    $("progress-bar").style.width = ((index + 1) * 25) + "%";
    $("step-label").textContent = "Paso " + (index + 1) + " de 4 · " + STEP_NAMES[state.step];
  }

  function canOpenStep(step) {
    if (step === "brand") return true;
    if (step === "model") return !!state.brand;
    if (step === "repair") return !!state.brand && !!state.model;
    if (step === "option") return !!state.brand && !!state.model && !!state.repair;
    return false;
  }

  function choiceButton(label, detail, onClick) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "choice";
    btn.innerHTML = escapeHtml(label) + (detail ? "<small>" + escapeHtml(detail) + "</small>" : "");
    btn.addEventListener("click", onClick);
    return btn;
  }

  function renderBrands() {
    const grid = $("brand-grid");
    grid.innerHTML = "";
    state.catalog.marcas.forEach(function (brand) {
      grid.appendChild(choiceButton(brand, "", function () {
        state.brand = brand;
        state.model = "";
        renderModels();
        setStep("model");
      }));
    });
  }

  function renderModels() {
    const grid = $("model-grid");
    const other = $("model-other");
    grid.innerHTML = "";
    const models = (state.catalog.modelos && state.catalog.modelos[state.brand]) || ["Otro modelo"];
    models.forEach(function (model) {
      grid.appendChild(choiceButton(model, "", function () {
        if (model === "Otro modelo") {
          other.hidden = false;
          other.focus();
          state.model = other.value.trim();
          return;
        }
        other.hidden = true;
        state.model = model;
        renderRepairs();
        setStep("repair");
      }));
    });
    other.onchange = function () {
      state.model = other.value.trim();
      if (!state.model) return;
      renderRepairs();
      setStep("repair");
    };
  }

  function renderRepairs() {
    const grid = $("repair-grid");
    grid.innerHTML = "";
    state.catalog.reparaciones.forEach(function (repair) {
      grid.appendChild(choiceButton(repair.label, "", function () {
        state.repair = repair.id;
        renderOptions();
        setStep("option");
      }));
    });
  }

  function optionsForSelection() {
    const byBrand = state.catalog.precios[state.brand] || {};
    const byModel = byBrand[state.model] || {};
    return byModel[state.repair] || [];
  }

  function renderOptions() {
    const grid = $("option-grid");
    grid.innerHTML = "";
    const options = optionsForSelection().filter(function (item) { return item.disponible !== false; });
    $("battery-note").hidden = state.repair !== "bateria";
    if (!options.length) {
      state.option = "Precio a cotizar";
      state.price = null;
      grid.appendChild(choiceButton("Precio a cotizar", "Agenda o pide cotización", function () {}));
    } else {
      options.forEach(function (item) {
        const priced = item.precio == null ? "Precio a cotizar" : money(item.precio);
        grid.appendChild(choiceButton(item.label, priced, function () {
          state.option = item.label;
          state.price = item.precio == null ? null : item.precio;
          updateSummary();
          document.querySelectorAll("#option-grid .choice").forEach(function (el) { el.classList.remove("is-on"); });
        }));
      });
    }
    updateSummary();
  }

  function repairLabel() {
    const found = (state.catalog.reparaciones || []).find(function (item) { return item.id === state.repair; });
    return found ? found.label : state.repair;
  }

  function updateSummary() {
    const priceText = state.price == null ? "Precio a cotizar" : money(state.price) + " MXN";
    $("quote-summary").innerHTML =
      "<b>" + escapeHtml(state.brand + " " + state.model) + "</b><br>" +
      escapeHtml(repairLabel()) + " · " + escapeHtml(state.option || "Elige una opción") + "<br>" +
      escapeHtml(priceText);
    updateWhatsApp();
  }

  function bookingSummary() {
    const range = document.querySelector('input[name="range"]:checked');
    return [
      "Hola, quiero agendar una reparación.",
      "Nombre: " + ($("book-name").value.trim() || "—"),
      "WhatsApp: " + ($("book-phone").value.trim() || "—"),
      "Equipo: " + (state.brand || "—") + " " + (state.model || ""),
      "Reparación: " + (repairLabel() || "—"),
      "Opción: " + (state.option || "Precio a cotizar"),
      "Precio: " + (state.price == null ? "Precio a cotizar" : money(state.price) + " MXN"),
      "Día: " + ($("book-day").value || "—"),
      "Rango: " + (range ? range.parentNode.textContent.trim() : "—"),
      "Ubicación: " + (state.lat != null ? "https://www.google.com/maps?q=" + state.lat + "," + state.lng : "—"),
      $("book-address").value.trim() ? "Dirección: " + $("book-address").value.trim() : "",
    ].filter(Boolean).join("\n");
  }

  function updateWhatsApp() {
    const phone = String(state.catalog && state.catalog.whatsappTaller || "").replace(/\D/g, "");
    const text = encodeURIComponent(bookingSummary());
    $("wa-backup").href = phone ? "https://wa.me/" + phone + "?text=" + text : "https://wa.me/?text=" + text;
  }

  function setPin(lat, lng) {
    state.lat = lat;
    state.lng = lng;
    const link = $("maps-link");
    link.hidden = false;
    link.href = "https://www.google.com/maps?q=" + lat + "," + lng;
    $("location-status").textContent = "Ubicación lista. Puedes mover el pin en el mapa.";
    if (!state.map || !window.L) return;
    if (!state.marker) {
      state.marker = window.L.marker([lat, lng], { draggable: true }).addTo(state.map);
      state.marker.on("dragend", function () {
        const pos = state.marker.getLatLng();
        setPin(pos.lat, pos.lng);
      });
    } else {
      state.marker.setLatLng([lat, lng]);
    }
    state.map.setView([lat, lng], 16);
    updateWhatsApp();
  }

  function loadLeaflet() {
    if (window.L) return Promise.resolve();
    return new Promise(function (resolve, reject) {
      const css = document.createElement("link");
      css.rel = "stylesheet";
      css.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
      document.head.appendChild(css);
      const script = document.createElement("script");
      script.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
      script.onload = resolve;
      script.onerror = reject;
      document.body.appendChild(script);
    });
  }

  function initMap() {
    if (!window.L) {
      $("location-status").textContent = "El mapa no cargó. Usa tu ubicación y se generará el link de Google Maps.";
      return;
    }
    if (state.map) {
      state.map.invalidateSize();
      return;
    }
    state.map = window.L.map("map").setView([20.5888, -100.3899], 13);
    window.L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap",
    }).addTo(state.map);
    state.map.on("click", function (event) {
      setPin(event.latlng.lat, event.latlng.lng);
    });
  }

  function showError(text) {
    const el = $("booking-error");
    el.hidden = !text;
    el.textContent = text || "";
  }

  async function loadReviews() {
    const box = $("review-list");
    try {
      const res = await fetch("/api/public/resenas");
      const data = await res.json();
      const reviews = data.reviews || [];
      if (!reviews.length) {
        box.innerHTML = '<p class="hint">Todavía no hay reseñas publicadas.</p>';
        return;
      }
      box.innerHTML = reviews.map(function (item) {
        return '<article class="review"><b>' + escapeHtml(item.name) + "</b> · " + escapeHtml(String(item.stars)) + " estrellas<p>" + escapeHtml(item.comment) + "</p></article>";
      }).join("");
    } catch (err) {
      box.innerHTML = '<p class="hint">Todavía no hay reseñas publicadas.</p>';
    }
  }

  function setupInstallHint() {
    const hint = $("install-hint");
    if (!hint) return;
    let deferred = null;
    window.addEventListener("beforeinstallprompt", function (event) {
      event.preventDefault();
      deferred = event;
      hint.hidden = false;
    });
    hint.addEventListener("click", async function () {
      if (deferred) {
        deferred.prompt();
        deferred = null;
        hint.hidden = true;
        return;
      }
      hint.hidden = false;
    });
    const standalone = window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone;
    if (!standalone) hint.hidden = false;
  }

  async function boot() {
    const today = new Date();
    $("book-day").min = today.toISOString().slice(0, 10);
    const res = await fetch("/data/precios.json");
    state.catalog = await res.json();
    renderBrands();
    setStep("brand");
    loadReviews();
    setupInstallHint();
    const agenda = $("agenda");
    if ("IntersectionObserver" in window) {
      const observer = new IntersectionObserver(function (entries) {
        if (!entries.some(function (entry) { return entry.isIntersecting; })) return;
        observer.disconnect();
        loadLeaflet().then(initMap).catch(function () { initMap(); });
      }, { rootMargin: "180px" });
      observer.observe(agenda);
    } else {
      loadLeaflet().then(initMap).catch(function () { initMap(); });
    }
    const viewport = $("quote-viewport");
    let startX = 0;
    viewport.addEventListener("touchstart", function (event) {
      startX = event.changedTouches[0].clientX;
    }, { passive: true });
    viewport.addEventListener("touchend", function (event) {
      const delta = event.changedTouches[0].clientX - startX;
      const index = STEP_ORDER.indexOf(state.step || "brand");
      if (delta < -48 && index < 3 && canOpenStep(STEP_ORDER[index + 1])) setStep(STEP_ORDER[index + 1]);
      if (delta > 48 && index > 0) setStep(STEP_ORDER[index - 1]);
    }, { passive: true });
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(function () {});

    $("model-help-btn").addEventListener("click", function () {
      $("model-help").hidden = !$("model-help").hidden;
    });
    document.querySelectorAll("[data-back]").forEach(function (btn) {
      btn.addEventListener("click", function () { setStep(btn.getAttribute("data-back")); });
    });
    $("use-location").addEventListener("click", function () {
      if (!navigator.geolocation) {
        $("location-status").textContent = "Este navegador no comparte ubicación. Marca el punto en el mapa.";
        return;
      }
      $("location-status").textContent = "Buscando tu ubicación…";
      navigator.geolocation.getCurrentPosition(function (pos) {
        setPin(pos.coords.latitude, pos.coords.longitude);
      }, function () {
        $("location-status").textContent = "No se pudo leer la ubicación. Marca el punto en el mapa.";
      }, { enableHighAccuracy: true, timeout: 12000 });
    });
    ["book-name", "book-phone", "book-day", "book-address"].forEach(function (id) {
      $(id).addEventListener("input", updateWhatsApp);
    });
    document.querySelectorAll('input[name="range"]').forEach(function (input) {
      input.addEventListener("change", updateWhatsApp);
    });
    $("booking-form").addEventListener("submit", async function (event) {
      event.preventDefault();
      showError("");
      if (!state.brand || !state.model || !state.repair) {
        showError("Primero cotiza marca, modelo y reparación.");
        return;
      }
      if (state.lat == null || state.lng == null) {
        showError("Marca tu ubicación en el mapa o usa tu ubicación.");
        return;
      }
      const range = document.querySelector('input[name="range"]:checked');
      const payload = {
        name: $("book-name").value.trim(),
        phone: $("book-phone").value.trim(),
        brand: state.brand,
        model: state.model,
        repair: repairLabel(),
        option: state.option || "Precio a cotizar",
        price: state.price,
        day: $("book-day").value,
        range: range ? range.value : "",
        address: $("book-address").value.trim(),
        lat: state.lat,
        lng: state.lng,
      };
      try {
        const res = await fetch("/api/public/citas", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok) {
          showError(data.error || "No se pudo guardar la cita.");
          return;
        }
        $("booking-form").hidden = true;
        $("booking-confirm").hidden = false;
      } catch (err) {
        showError("No se pudo guardar la cita. Intenta de nuevo.");
      }
    });
    $("review-form").addEventListener("submit", async function (event) {
      event.preventDefault();
      const res = await fetch("/api/public/resenas", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: $("review-name").value.trim(),
          stars: Number($("review-stars").value),
          comment: $("review-comment").value.trim(),
        }),
      });
      if (res.ok) {
        $("review-form").reset();
        $("review-ok").hidden = false;
      }
    });
  }

  boot();
})();
