(function () {
  "use strict";

  const BRANDS = [
    { id: "iPhone", label: "Apple", icon: "apple" },
    { id: "Samsung", label: "Samsung", icon: "samsung" },
    { id: "Motorola", label: "Motorola", icon: "motorola" },
    { id: "Huawei", label: "Huawei", icon: "huawei" },
    { id: "Xiaomi", label: "Xiaomi", icon: "xiaomi" },
    { id: "Oppo", label: "Oppo", icon: "oppo" },
    { id: "Vivo", label: "Vivo", icon: "vivo" },
    { id: "Otra", label: "Otra", icon: "otra" },
  ];

  const ICONS = {
    apple: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701"/></svg>',
    samsung: '<svg class="logo-samsung" viewBox="0 10.05 24 3.9" aria-hidden="true"><path d="M19.8166 10.2808l.0459 2.6934h-.023l-.7793-2.6934h-1.2837v3.3925h.8481l-.0458-2.785h.023l.8366 2.785h1.2264v-3.3925zm-16.149 0l-.6418 3.427h.9284l.4699-3.1175h.0229l.4585 3.1174h.9169l-.6304-3.4269zm5.1805 0l-.424 2.6132h-.023l-.424-2.6132H6.5788l-.0688 3.427h.8596l.023-3.0832h.0114l.573 3.0831h.8711l.5731-3.083h.023l.0228 3.083h.8596l-.0802-3.4269zm-7.2664 2.4527c.0343.0802.0229.1949.0114.2522-.0229.1146-.1031.2292-.3324.2292-.2177 0-.3438-.126-.3438-.3095v-.3323H0v.2636c0 .7679.6074.9971 1.2493.9971.6189 0 1.1346-.2178 1.2149-.7794.0458-.298.0114-.4928 0-.5616-.1605-.722-1.467-.9283-1.5588-1.3295-.0114-.0688-.0114-.1375 0-.1834.023-.1146.1032-.2292.3095-.2292.2063 0 .321.126.321.3095v.2063h.8595v-.2407c0-.745-.6762-.8596-1.1576-.8596-.6074 0-1.1117.2063-1.2034.7564-.023.149-.0344.2866.0114.4585.1376.7106 1.364.9169 1.5358 1.3524m11.152 0c.0343.0803.0228.1834.0114.2522-.023.1146-.1032.2292-.3324.2292-.2178 0-.3438-.126-.3438-.3095v-.3323h-.917v.2636c0 .7564.596.9857 1.2379.9857.6189 0 1.1232-.2063 1.2034-.7794.0459-.298.0115-.4814 0-.5616-.1375-.7106-1.4327-.9284-1.5243-1.318-.0115-.0688-.0115-.1376 0-.1835.0229-.1146.1031-.2292.3094-.2292.1948 0 .321.126.321.3095v.2063h.848v-.2407c0-.745-.6647-.8596-1.146-.8596-.6075 0-1.1004.1948-1.192.7564-.023.149-.023.2866.0114.4585.1376.7106 1.341.9054 1.513 1.3524m2.8882.4585c.2407 0 .3094-.1605.3323-.2522.0115-.0343.0115-.0917.0115-.126v-2.533h.871v2.4642c0 .0688 0 .1948-.0114.2292-.0573.6419-.5616.8482-1.192.8482-.6303 0-1.1346-.2063-1.192-.8482 0-.0344-.0114-.1604-.0114-.2292v-2.4642h.871v2.533c0 .0458 0 .0916.0115.126 0 .0917.0688.2522.3095.2522m7.1518-.0344c.2522 0 .3324-.1605.3553-.2522.0115-.0343.0115-.0917.0115-.126v-.4929h-.3553v-.5043H24v.917c0 .0687 0 .1145-.0115.2292-.0573.6303-.596.8481-1.2034.8481-.6075 0-1.1461-.2178-1.2034-.8481-.0115-.1147-.0115-.1605-.0115-.2293v-1.444c0-.0574.0115-.172.0115-.2293.0802-.6419.596-.8482 1.2034-.8482s1.1347.2063 1.2034.8482c.0115.1031.0115.2292.0115.2292v.1146h-.8596v-.1948s0-.0803-.0115-.1261c-.0114-.0802-.0802-.2521-.3438-.2521-.2521 0-.321.1604-.3438.2521-.0115.0458-.0115.1032-.0115.1605v1.5702c0 .0458 0 .0916.0115.126 0 .0917.0917.2522.3323.2522"/></svg>',
    motorola: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12C24.002 5.375 18.632.002 12.007 0H12zm7.327 18.065s-.581-2.627-1.528-4.197c-.514-.857-1.308-1.553-2.368-1.532-.745 0-1.399.423-2.2 1.553-.469.77-.882 1.573-1.235 2.403 0 0-.29-.675-.63-1.343a8.038 8.038 0 0 0-.605-1.049c-.804-1.13-1.455-1.539-2.2-1.553-1.049-.021-1.854.675-2.364 1.528-.948 1.574-1.528 4.197-1.528 4.197h-.864l4.606-15.12 3.56 11.804.024.021.024-.021 3.56-11.804 4.61 15.113h-.862z"/></svg>',
    huawei: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.67 6.14S1.82 7.91 1.72 9.78v.35c.08 1.51 1.22 2.4 1.22 2.4 1.83 1.79 6.26 4.04 7.3 4.55 0 0 .06.03.1-.01l.02-.04v-.04C7.52 10.8 3.67 6.14 3.67 6.14zM9.65 18.6c-.02-.08-.1-.08-.1-.08l-7.38.26c.8 1.43 2.15 2.53 3.56 2.2.96-.25 3.16-1.78 3.88-2.3.06-.05.04-.09.04-.09zm.08-.78C6.49 15.63.21 12.28.21 12.28c-.15.46-.2.9-.21 1.3v.07c0 1.07.4 1.82.4 1.82.8 1.69 2.34 2.2 2.34 2.2.7.3 1.4.31 1.4.31.12.02 4.4 0 5.54 0 .05 0 .08-.05.08-.05v-.06c0-.03-.03-.05-.03-.05zM9.06 3.19a3.42 3.42 0 00-2.57 3.15v.41c.03.6.16 1.05.16 1.05.66 2.9 3.86 7.65 4.55 8.65.05.05.1.03.1.03a.1.1 0 00.06-.1c1.06-10.6-1.11-13.42-1.11-13.42-.32.02-1.19.23-1.19.23zm8.299 2.27s-.49-1.8-2.44-2.28c0 0-.57-.14-1.17-.22 0 0-2.18 2.81-1.12 13.43.01.07.06.08.06.08.07.03.1-.03.1-.03.72-1.03 3.9-5.76 4.55-8.64 0 0 .36-1.4.02-2.34zm-2.92 13.07s-.07 0-.09.05c0 0-.01.07.03.1.7.51 2.85 2 3.88 2.3 0 0 .16.05.43.06h.14c.69-.02 1.9-.37 3-2.26l-7.4-.25zm7.83-8.41c.14-2.06-1.94-3.97-1.94-3.98 0 0-3.85 4.66-6.67 10.8 0 0-.03.08.02.13l.04.01h.06c1.06-.53 5.46-2.77 7.28-4.54 0 0 1.15-.93 1.21-2.42zm1.52 2.14s-6.28 3.37-9.52 5.55c0 0-.05.04-.03.11 0 0 .03.06.07.06 1.16 0 5.56 0 5.67-.02 0 0 .57-.02 1.27-.29 0 0 1.56-.5 2.37-2.27 0 0 .73-1.45.17-3.14z"/></svg>',
    xiaomi: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 0C8.016 0 4.756.255 2.493 2.516.23 4.776 0 8.033 0 12.012c0 3.98.23 7.235 2.494 9.497C4.757 23.77 8.017 24 12 24c3.983 0 7.243-.23 9.506-2.491C23.77 19.247 24 15.99 24 12.012c0-3.984-.233-7.243-2.502-9.504C19.234.252 15.978 0 12 0zM4.906 7.405h5.624c1.47 0 3.007.068 3.764.827.746.746.827 2.233.83 3.676v4.54a.15.15 0 0 1-.152.147h-1.947a.15.15 0 0 1-.152-.148V11.83c-.002-.806-.048-1.634-.464-2.051-.358-.36-1.026-.441-1.72-.458H7.158a.15.15 0 0 0-.151.147v6.98a.15.15 0 0 1-.152.148H4.906a.15.15 0 0 1-.15-.148V7.554a.15.15 0 0 1 .15-.149zm12.131 0h1.949a.15.15 0 0 1 .15.15v8.892a.15.15 0 0 1-.15.148h-1.949a.15.15 0 0 1-.151-.148V7.554a.15.15 0 0 1 .151-.149zM8.92 10.948h2.046c.083 0 .15.066.15.147v5.352a.15.15 0 0 1-.15.148H8.92a.15.15 0 0 1-.152-.148v-5.352a.15.15 0 0 1 .152-.147Z"/></svg>',
    oppo: '<svg class="logo-oppo" viewBox="0 8.9 24 4.8" aria-hidden="true"><path d="M2.85 12.786h-.001C1.639 12.774.858 12.2.858 11.321s.781-1.452 1.99-1.465c1.21.013 1.992.588 1.992 1.465s-.782 1.453-1.99 1.465zm.034-3.638h-.073C1.156 9.175 0 10.068 0 11.32s1.156 2.147 2.811 2.174h.073c1.655-.027 2.811-.921 2.811-2.174S4.54 9.175 2.885 9.148zm18.27 3.638c-1.21-.012-1.992-.587-1.992-1.465s.782-1.452 1.991-1.465c1.21.013 1.991.588 1.991 1.465s-.781 1.453-1.99 1.465zm.035-3.638h-.073c-1.655.027-2.811.92-2.811 2.173s1.156 2.147 2.81 2.174h.074C22.844 13.468 24 12.574 24 11.32s-1.156-2.146-2.811-2.173zm-6.126 3.638c-1.21-.012-1.99-.587-1.99-1.465s.78-1.452 1.99-1.465c1.21.013 1.991.588 1.991 1.465s-.781 1.453-1.99 1.465zm.036-3.638h-.073c-.789.013-1.464.222-1.955.574v-.37h-.857v5.5h.857v-1.931c.49.351 1.166.56 1.954.574h.074c1.655-.027 2.81-.921 2.81-2.174s-1.155-2.146-2.81-2.173zm-6.144 3.638c-1.21-.012-1.99-.587-1.99-1.465s.78-1.452 1.99-1.465c1.21.013 1.991.588 1.991 1.465s-.781 1.453-1.99 1.465zm.037-3.638H8.92c-.789.013-1.464.222-1.955.574v-.37h-.856v5.5h.856v-1.931c.491.351 1.166.56 1.955.574a3.728 3.728 0 0 0 .073 0c1.655-.027 2.811-.921 2.811-2.174s-1.156-2.146-2.81-2.173z"/></svg>',
    vivo: '<svg class="logo-vivo" viewBox="0 10.2 24 5.4" aria-hidden="true"><path d="M19.604 14.101c-1.159 0-1.262-.95-1.262-1.24 0-.29.103-1.242 1.262-1.242h2.062c1.16 0 1.263.951 1.263 1.242 0 .29-.104 1.24-1.263 1.24m-2.062-3.527c-2.142 0-2.333 1.752-2.333 2.287 0 .535.19 2.286 2.333 2.286h2.062c2.143 0 2.334-1.751 2.334-2.286 0-.535-.19-2.287-2.334-2.287m-5.477.107c-.286 0-.345.05-.456.213-.11.164-2.022 3.082-2.022 3.082-.06.09-.126.126-.206.126-.08 0-.145-.036-.206-.126 0 0-1.912-2.918-2.022-3.082-.11-.164-.17-.213-.456-.213h-.668c-.154 0-.224.12-.127.267l2.283 3.467c.354.521.614.732 1.196.732s.842-.21 1.196-.732l2.284-3.467c.096-.146.026-.267-.128-.267m-8.876.284c0-.203.08-.284.283-.284h.505c.203 0 .283.08.283.283v3.9c0 .202-.08.283-.283.283h-.505c-.203 0-.283-.08-.283-.283zm-1.769-.285c-.287 0-.346.05-.456.213-.11.164-2.022 3.082-2.022 3.082-.061.09-.126.126-.206.126-.08 0-.145-.036-.206-.126 0 0-1.912-2.918-2.023-3.082-.11-.164-.169-.213-.455-.213H.175c-.171 0-.224.12-.127.267l2.283 3.467c.355.521.615.732 1.197.732.582 0 .842-.21 1.196-.732l2.283-3.467c.097-.146.044-.267-.127-.267m1.055-.893c-.165-.164-.165-.295 0-.46l.351-.351c.165-.165.296-.165.46 0l.352.351c.165.165.165.296 0 .46l-.352.352c-.164.165-.295.165-.46 0z"/></svg>',
    otra: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4h10a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3zm1.2 4.2v1.8h7.6V8.2H8.2zm0 3.4v1.8h7.6v-1.8H8.2zm0 3.4v1.8h4.8V15H8.2z"/></svg>',
  };

  function $(id) { return document.getElementById(id); }

  function showScreen(name) {
    $("screen-home").hidden = name !== "home";
    $("screen-home").classList.toggle("is-on", name === "home");
    $("screen-flow").hidden = name === "home";
  }

  function renderBrands() {
    const grid = $("brand-grid");
    grid.innerHTML = "";
    BRANDS.forEach(function (brand) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "brand-btn";
      btn.innerHTML = ICONS[brand.icon] + "<span>" + brand.label + "</span>";
      btn.addEventListener("click", function () {
        driveToBrand(brand, btn);
      });
      grid.appendChild(btn);
    });
  }

  const carousel = {
    videos: [],
    cards: [],
    index: 0,
    timer: null,
    soundOn: false,
    intervalMs: 4500,
    startX: 0,
    reparacionesMes: null,
  };

  function escapeHtml(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function safeVideoSrc(src) {
    const value = String(src || "").trim();
    const clean = value.replace(/^\//, "");
    if (!/^videos\/[A-Za-z0-9._-]+\.(mp4|webm|mov)$/.test(clean)) return "";
    return "/" + clean;
  }

  function safePosterSrc(src, videoSrc) {
    const value = String(src || "").trim();
    const clean = value.replace(/^\//, "");
    if (/^videos\/[A-Za-z0-9._-]+\.(jpg|jpeg|webp)$/.test(clean)) return "/" + clean;
    const derived = String(videoSrc || "").replace(/^\//, "").replace(/\.(mp4|webm|mov)$/i, ".jpg");
    if (/^videos\/[A-Za-z0-9._-]+\.jpg$/.test(derived)) return "/" + derived;
    return "";
  }

  function videoById(id) {
    return carousel.videos.find(function (item) { return item.id === id; }) || null;
  }

  function buildCards(config) {
    const order = Array.isArray(config.tarjetas) ? config.tarjetas : [];
    const cards = [];
    order.forEach(function (item) {
      if (item.tipo === "video") {
        const video = videoById(item.id);
        if (video) {
          cards.push({
            tipo: "video",
            titulo: video.titulo,
            src: video.src,
            poster: video.poster || "",
            pie: video.pie || "",
            duracionMs: Number(video.duracionMs) || 0,
            silencio: video.silencio === true,
          });
        }
        return;
      }
      if (item.tipo === "reparaciones-mes") {
        const total = carousel.reparacionesMes || 8888;
        cards.push({
          tipo: "texto",
          efecto: "swift",
          texto: "Más de " + formatRepairs(total) + " reparaciones pasadas por nuestras manos",
        });
        return;
      }
      if (item.tipo === "texto" && item.texto) cards.push({ tipo: "texto", texto: item.texto });
    });
    return prioritizeRepairCard(cards);
  }

  function formatRepairs(value) {
    return String(Number(value) || 8888).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  }

  function prioritizeRepairCard(cards) {
    const index = cards.findIndex(function (card) { return card.efecto === "swift"; });
    if (index > 0) {
      const card = cards.splice(index, 1)[0];
      cards.unshift(card);
    }
    return cards;
  }

  function renderCarousel() {
    const track = $("video-track");
    const dots = $("video-dots");
    track.innerHTML = "";
    dots.innerHTML = "";
    carousel.cards.forEach(function (item, index) {
      const slide = document.createElement("article");
      slide.className = "video-slide";
      if (item.tipo === "video") {
        const src = safeVideoSrc(item.src);
        if (src) {
          slide.classList.add("has-video");
          const caption = item.pie
            ? '<p class="video-caption">' + escapeHtml(item.pie) + "</p>"
            : "";
          const poster = safePosterSrc(item.poster, src);
          const posterAttr = poster ? ' poster="' + escapeHtml(poster) + '"' : "";
          const posterImg = poster
            ? '<img class="video-poster" src="' + escapeHtml(poster) + '" alt="" />'
            : "";
          slide.innerHTML = posterImg +
            '<video muted defaultMuted loop playsinline webkit-playsinline autoplay preload="auto"' +
            posterAttr + ' src="' + escapeHtml(src) + '"></video>' + caption;
          const video = slide.querySelector("video");
          if (video) {
            video.muted = true;
            video.defaultMuted = true;
            video.playsInline = true;
            video.setAttribute("muted", "");
            video.setAttribute("playsinline", "");
            video.setAttribute("webkit-playsinline", "");
            video.setAttribute("autoplay", "");
            video.addEventListener("error", function () {
              slide.classList.add("is-video-error");
            });
          }
        } else {
          slide.innerHTML = '<div class="video-pending"><strong>Video pendiente</strong><span>' + escapeHtml(item.titulo || "Testimonio") + "</span></div>";
        }
      } else if (item.efecto === "swift") {
        slide.innerHTML = driveMarkup(item.texto);
      } else {
        slide.innerHTML = '<div class="video-copy">' + escapeHtml(item.texto) + "</div>";
      }
      track.appendChild(slide);
      const dot = document.createElement("i");
      if (index === 0) dot.className = "is-on";
      dots.appendChild(dot);
    });
    showSlide(0);
  }

  function currentVideo() {
    const slides = $("video-track").querySelectorAll(".video-slide");
    const slide = slides[carousel.index];
    return slide ? slide.querySelector("video") : null;
  }

  function showSlide(index) {
    if (!carousel.cards.length) return;
    carousel.index = (index + carousel.cards.length) % carousel.cards.length;
    $("video-track").style.transform = "translateX(-" + (carousel.index * 100) + "%)";
    $("video-frame").classList.add("is-turning");
    window.setTimeout(function () { $("video-frame").classList.remove("is-turning"); }, 420);
    Array.prototype.forEach.call($("video-dots").children, function (dot, dotIndex) {
      dot.classList.toggle("is-on", dotIndex === carousel.index);
    });
    $("video-track").querySelectorAll("video").forEach(function (video) {
      video.pause();
      video.muted = !carousel.soundOn;
    });
    const card = carousel.cards[carousel.index];
    const playable = card && card.tipo === "video" && safeVideoSrc(card.src);
    $("sound-btn").hidden = !(playable && !card.silencio);
    playWriteEffect();
    const video = currentVideo();
    if (video) {
      video.muted = card && card.silencio ? true : !carousel.soundOn;
      video.defaultMuted = video.muted;
      video.loop = true;
      video.playsInline = true;
      video.setAttribute("playsinline", "");
      video.setAttribute("webkit-playsinline", "");
      if (video.muted) video.setAttribute("muted", "");
      video.play().catch(function () {});
    }
  }

  function slideWait(card) {
    if (card && card.tipo === "video" && safeVideoSrc(card.src)) {
      return Math.max(9700, Number(card.duracionMs) || 0, carousel.intervalMs);
    }
    if (card && card.efecto === "swift") return Math.max(5200, carousel.intervalMs);
    return carousel.intervalMs;
  }

  function startCarousel() {
    stopCarousel();
    if (carousel.cards.length < 2) return;
    carousel.timer = window.setTimeout(function () {
      showSlide(carousel.index + 1);
      startCarousel();
    }, slideWait(carousel.cards[carousel.index]));
  }

  function stopCarousel() {
    if (carousel.timer) window.clearTimeout(carousel.timer);
    carousel.timer = null;
  }

  function driveMarkup(text) {
    const source = String(text || "");
    const markerMatch = source.match(/\d{1,3}(?:,\d{3})+|\d{4,}/);
    const marker = markerMatch ? markerMatch[0] : "8,888";
    const at = source.indexOf(marker);
    const before = at >= 0 ? source.slice(0, at) : source;
    const after = at >= 0 ? source.slice(at + marker.length) : "";
    const letters = Array.from(before + after);
    const step = letters.length ? 1450 / letters.length : 40;
    let index = 0;
    function letterSpans(chunk) {
      return String(chunk).split(/(\s+)/).map(function (part) {
        if (!part) return "";
        if (/^\s+$/.test(part)) {
          index += Array.from(part).length;
          return "";
        }
        const letters = Array.from(part).map(function (letter) {
          const delay = Math.round(index * step);
          index += 1;
          return '<span class="drive-letter" style="--d:' + delay + 'ms">' + escapeHtml(letter) + "</span>";
        }).join("");
        return '<span class="drive-word">' + letters + "</span>";
      }).join("");
    }
    const beforeHtml = letterSpans(before);
    const countDelay = Math.round(Array.from(before).length * step);
    const count = at >= 0
      ? '<b class="drive-count" style="--d:' + countDelay + 'ms">' + marker +
        '<i class="spark spark-a"></i><i class="spark spark-b"></i><i class="spark spark-c"></i><i class="spark spark-d"></i></b>'
      : "";
    if (at >= 0) index += marker.length;
    const afterHtml = letterSpans(after);
    return '<div class="video-copy drive-copy" aria-label="' + escapeHtml(source) + '">' +
      '<span class="drive-text">' + beforeHtml + count + afterHtml + "</span>" +
      '<img class="drive-swift" src="/assets/swift-right.png" alt="" />' +
      '<i class="drive-trail" aria-hidden="true"></i></div>';
  }

  function prefersReducedMotion() {
    return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  function playWriteEffect() {
    $("video-track").querySelectorAll(".drive-copy").forEach(function (node) {
      node.classList.remove("is-driving");
      node.classList.remove("is-armed");
      node.classList.remove("is-revealed");
    });
    const slides = $("video-track").querySelectorAll(".video-slide");
    const copy = slides[carousel.index] && slides[carousel.index].querySelector(".drive-copy");
    if (!copy) return;
    if (prefersReducedMotion()) {
      copy.classList.add("is-revealed");
      return;
    }
    copy.classList.add("is-armed");
    void copy.offsetWidth;
    copy.classList.add("is-driving");
    window.setTimeout(function () {
      copy.classList.add("is-revealed");
    }, 2400);
  }

  async function loadCarousel() {
    let config = { videos: [], tarjetas: [] };
    try {
      const res = await fetch("/videos/testimonios.json", { cache: "no-store" });
      config = await res.json();
      carousel.videos = Array.isArray(config.videos) ? config.videos : [];
      carousel.intervalMs = Number(config.intervaloMs) >= 4000 && Number(config.intervaloMs) <= 5000
        ? Number(config.intervaloMs)
        : 4500;
    } catch (err) {
      carousel.videos = [
        { id: "policia-plaza", titulo: "Policía de Plaza del Parque", src: "" },
        { id: "limpieza-plaza", titulo: "Señora de limpieza de Plaza del Parque", src: "" },
      ];
      carousel.videos.push({
        id: "taller-cajuela",
        titulo: "Taller móvil: reparamos donde estés",
        src: "/videos/taller_cajuela.mp4",
        poster: "/videos/taller_cajuela.jpg",
        pie: "Taller móvil: reparamos donde estés",
        duracionMs: 9700,
        silencio: true,
      });
      carousel.videos.push({
        id: "trabajo-iphones",
        titulo: "Trabajo real en Querétaro",
        src: "/videos/trabajo_iphones.mp4",
        poster: "/videos/trabajo_iphones.jpg",
        pie: "Trabajo real en Querétaro",
        duracionMs: 10000,
        silencio: true,
      });
      config.tarjetas = [
        { tipo: "reparaciones-mes" },
        { tipo: "video", id: "taller-cajuela" },
        { tipo: "video", id: "policia-plaza" },
        { tipo: "video", id: "limpieza-plaza" },
        { tipo: "video", id: "trabajo-iphones" },
        { tipo: "texto", texto: "Más de 15 años en Plaza del Parque" },
        { tipo: "texto", texto: "Servicio a domicilio sin costo extra en zonas céntricas" },
      ];
    }
    carousel.reparacionesMes = await loadRepairCount();
    if (!Array.isArray(config.tarjetas) || !config.tarjetas.some(function (item) { return item && item.tipo === "reparaciones-mes"; })) {
      config.tarjetas = [{ tipo: "reparaciones-mes" }].concat(config.tarjetas || []);
    }
    carousel.cards = buildCards(config);
    renderCarousel();
    startCarousel();
  }

  async function loadRepairCount() {
    const sources = ["/api/public/destacados", "/data/destacados.json"];
    for (let i = 0; i < sources.length; i += 1) {
      try {
        const highlights = await fetch(sources[i], { cache: "no-store" });
        const data = await highlights.json();
        const number = Number(data && (data.reparaciones != null ? data.reparaciones : data.reparacionesMes));
        if (Number.isInteger(number) && number > 0) return number;
      } catch (err) {}
    }
    return 8888;
  }

  $("sound-btn").addEventListener("click", function () {
    carousel.soundOn = !carousel.soundOn;
    $("sound-btn").textContent = carousel.soundOn ? "Silenciar" : "Activar sonido";
    const video = currentVideo();
    if (video) {
      video.muted = !carousel.soundOn;
      video.play().catch(function () {});
    }
  });

  $("video-frame").addEventListener("touchstart", function (event) {
    carousel.startX = event.changedTouches[0].clientX;
    stopCarousel();
  }, { passive: true });
  $("video-frame").addEventListener("touchend", function (event) {
    const delta = event.changedTouches[0].clientX - carousel.startX;
    if (delta < -36) showSlide(carousel.index + 1);
    if (delta > 36) showSlide(carousel.index - 1);
    startCarousel();
  }, { passive: true });

  const ride = { busy: false, catalog: null, flipTimer: null };

  function flipMascot() {
    const stage = $("mascot-stage");
    if (!stage || stage.classList.contains("is-flip")) return;
    stage.classList.remove("is-flip");
    void stage.offsetWidth;
    stage.classList.add("is-flip");
    window.setTimeout(function () { stage.classList.remove("is-flip"); }, 740);
  }

  function startMascotLife() {
    window.setTimeout(flipMascot, 700);
    ride.flipTimer = window.setInterval(flipMascot, 7000);
    $("mascot-btn").addEventListener("click", function () {
      flipMascot();
    });
  }

  function appleModels() {
    const models = (ride.catalog && ride.catalog.modelos && ride.catalog.modelos.iPhone) || [];
    return models.filter(function (model) { return model !== "Otro modelo"; }).concat(["iPad", "Otro modelo"]);
  }

  const MODEL_PHOTOS = {
    "iPhone|11": "iphone-11.webp",
    "iPhone|11 Pro": "iphone-11-pro.webp",
    "iPhone|11 Pro Max": "iphone-11-pro-max.webp",
    "iPhone|12": "iphone-12.webp",
    "iPhone|12 Pro": "iphone-12-pro.webp",
    "iPhone|12 Pro Max": "iphone-12-pro-max.webp",
    "iPhone|13": "iphone-13.webp",
    "iPhone|13 Pro": "iphone-13-pro.webp",
    "iPhone|13 Pro Max": "iphone-13-pro-max.webp",
    "iPhone|14": "iphone-14.webp",
    "iPhone|14 Pro": "iphone-14-pro.webp",
    "iPhone|14 Pro Max": "iphone-14-pro-max.webp",
    "iPhone|15": "iphone-15.webp",
    "iPhone|15 Pro": "iphone-15-pro.webp",
    "iPhone|15 Pro Max": "iphone-15-pro-max.webp",
    "iPhone|16": "iphone-16.webp",
    "iPhone|16 Pro": "iphone-16-pro.webp",
    "iPhone|16 Pro Max": "iphone-16-pro-max.webp",
    "iPhone|17": "iphone-17.webp",
    "iPhone|17 Pro": "iphone-17-pro.webp",
    "iPhone|17 Pro Max": "iphone-17-pro-max.webp",
    "iPhone|iPad": "iphone-ipad.webp",
    "Samsung|S23 Ultra": "samsung-s23-ultra.webp",
  };

  function modelImageSrc(brandId, model) {
    const photo = MODEL_PHOTOS[brandId + "|" + model];
    if (photo) return "/img/modelos/" + photo;
    if (brandId === "iPhone") {
      if (model === "iPad") return "/assets/modelos/iphone-ipad.png";
      if (model === "Otro modelo") return "/assets/modelos/iphone-otro-modelo.png";
      return "/assets/modelos/iphone-" + String(model).toLowerCase().replace(/\s+/g, "-") + ".png";
    }
    if (brandId === "Samsung" && model === "S23 Ultra") return "/assets/modelos/samsung-s23-ultra.png";
    if (brandId === "Vivo" && model === "V30 Lite") return "/assets/modelos/vivo-v30-lite.png";
    const brandSlug = String(brandId).toLowerCase().replace(/[^a-z0-9]+/g, "-");
    return "/assets/modelos/" + brandSlug + "-otro-modelo.png";
  }

  function modelLabel(brandId, model) {
    if (brandId === "iPhone" && model !== "iPad" && model !== "Otro modelo") return "iPhone " + model;
    return model;
  }

  function openModels(brand) {
    const models = brand.id === "iPhone"
      ? appleModels()
      : ((ride.catalog && ride.catalog.modelos && ride.catalog.modelos[brand.id]) || ["Otro modelo"]);
    const title = brand.id === "iPhone" ? "Apple" : brand.label;
    const quote = brand.id === "Vivo" ? "<p class=\"quote-note\">Precio a cotizar</p>" : "";
    $("flow-body").innerHTML = "<h2>" + escapeHtml(title) + "</h2>" + quote + "<div class=\"model-grid\">" +
      models.map(function (model) {
        return "<button type=\"button\" class=\"model-btn\" data-model=\"" + escapeHtml(model) + "\">" +
          "<img src=\"" + escapeHtml(modelImageSrc(brand.id, model)) + "\" alt=\"\" />" +
          "<span>" + escapeHtml(modelLabel(brand.id, model)) + "</span></button>";
      }).join("") + "</div><p class=\"photo-credits\"><a href=\"/img/modelos/CREDITOS.md\">Créditos de imágenes</a></p><div id=\"model-detail\"></div>";
    $("flow-body").querySelectorAll(".model-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        showModelDetail(brand, btn.getAttribute("data-model"));
      });
    });
    showScreen("flow");
  }

  function showModelDetail(brand, model) {
    const box = $("model-detail");
    if (!box) return;
    if (brand.id === "iPhone" && model === "iPad") {
      box.innerHTML = "<p class=\"model-help\">¿No sabes tu modelo? El número empieza con A y está en la parte de atrás, abajo.</p><p class=\"quote-note\">Precio a cotizar</p>";
      return;
    }
    if (brand.id === "Vivo" && model === "V30 Lite") {
      box.innerHTML = "<p class=\"quote-note\">Display instalado $1,400</p>";
      return;
    }
    if (brand.id === "Vivo") {
      box.innerHTML = "<p class=\"quote-note\">Precio a cotizar</p>";
    }
  }

  function driveToBrand(brand, btn) {
    if (ride.busy) return;
    ride.busy = true;
    const car = $("swift");
    const from = car.getBoundingClientRect();
    const to = btn.getBoundingClientRect();
    const flyer = document.createElement("img");
    flyer.src = "/assets/swift-right.png";
    flyer.alt = "";
    flyer.className = "swift-flight";
    flyer.style.left = from.left + "px";
    flyer.style.top = from.top + "px";
    document.body.appendChild(flyer);
    car.style.visibility = "hidden";
    const dx = (to.left + to.width / 2) - (from.left + from.width / 2);
    const dy = (to.top + to.height / 2) - (from.top + from.height / 2);
    const angle = Math.atan2(dy, dx) * 180 / Math.PI;
    window.requestAnimationFrame(function () {
      flyer.style.left = (to.left + to.width / 2 - 36) + "px";
      flyer.style.top = (to.top + to.height / 2 - 18) + "px";
      flyer.style.transform = "rotate(" + angle + "deg)";
    });
    window.setTimeout(function () {
      btn.classList.add("is-arrive");
      flyer.remove();
      openModels(brand);
      ride.busy = false;
    }, 760);
  }

  $("flow-back").addEventListener("click", function () {
    showScreen("home");
    $("swift").style.visibility = "visible";
    document.querySelectorAll(".brand-btn.is-arrive").forEach(function (btn) {
      btn.classList.remove("is-arrive");
    });
  });
  renderBrands();
  loadCarousel();
  startMascotLife();
  fetch("/data/precios.json").then(function (res) { return res.json(); }).then(function (data) {
    ride.catalog = data;
  }).catch(function () {});
  if ("serviceWorker" in navigator) {
    const hadController = Boolean(navigator.serviceWorker.controller);
    let refreshing = false;
    navigator.serviceWorker.addEventListener("controllerchange", function () {
      if (!hadController || refreshing) return;
      refreshing = true;
      window.location.reload();
    });
    navigator.serviceWorker.addEventListener("message", function (event) {
      if (!event.data || event.data.type !== "SW_UPDATED" || !hadController || refreshing) return;
      refreshing = true;
      window.location.reload();
    });
    navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).then(function (registration) {
      registration.update().catch(function () {});
    }).catch(function () {});
  }
})();
