/* =========================================================================
   Minimal slide engine shared by every chapter (no dependencies).
   Markup:  <body class="deck" data-author="…" data-footer="…" data-pdf="pdf/x.pdf" data-home="index.html">
              <div class="stage"> <section class="slide">…</section> … </div>
   Keys:    → / Space / PgDn  next      ← / PgUp  previous     Home / End
            O overview   F fullscreen   N speaker notes (local copy only)   P print / save PDF   H or Esc  course home
   ========================================================================= */
(function () {
  "use strict";
  var W = 1280, H = 720;
  var body = document.body;
  var stage = document.querySelector(".stage");
  if (!stage) return;
  var slides = Array.prototype.slice.call(stage.children).filter(function (el) {
    return el.classList && el.classList.contains("slide");
  });
  var idx = 0;
  var pad = function (n) { return (n < 10 ? "0" : "") + n; };
  var icon = function (name) {
    var p = window.ICONS && window.ICONS[name];
    return p ? '<span class="icon"><svg viewBox="0 0 24 24" aria-hidden="true">' + p + "</svg></span>" : "";
  };

  /* ---------- icons: <i class="icon" data-icon="name"> ---------- */
  function renderIcons(root) {
    root.querySelectorAll("[data-icon]").forEach(function (el) {
      var p = window.ICONS && window.ICONS[el.getAttribute("data-icon")];
      if (p && !el.querySelector("svg")) {
        el.classList.add("icon");
        el.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + p + "</svg>";
      }
    });
  }
  renderIcons(document);

  /* ---------- section dividers + roadmap ---------- */
  var dividers = slides.filter(function (s) { return s.classList.contains("divider"); });
  dividers.forEach(function (d, k) {
    var tagline = d.querySelector(".tagline");
    var road = dividers.map(function (o, j) {
      return '<li class="' + (j === k ? "current" : "") + '"><b>' + pad(j + 1) + "</b>" + o.getAttribute("data-title") + "</li>";
    }).join("");
    d.innerHTML =
      '<div class="divider-inner"><div class="divider-bar"></div><div>' +
      '<div class="part">PART ' + pad(k + 1) + "</div>" +
      "<h1>" + d.getAttribute("data-title") + "</h1>" +
      (tagline ? tagline.outerHTML : "") +
      '<ol class="roadmap">' + road + "</ol></div></div>";
  });

  /* ---------- footers ---------- */
  var author = body.getAttribute("data-author") || "";
  var centre = body.getAttribute("data-footer") || "";
  slides.forEach(function (s, i) {
    if (s.classList.contains("title-slide") || s.classList.contains("divider") || s.classList.contains("plain")) return;
    var f = document.createElement("footer");
    f.className = "slide-footer";
    f.innerHTML = "<span>" + author + "</span><span>" + centre + "</span><span>" + pad(i + 1) + "/" + pad(slides.length) + "</span>";
    s.appendChild(f);
  });

  /* ---------- chessboard component ---------- */
  document.querySelectorAll(".chessboard").forEach(function (b) {
    var labels = (b.getAttribute("data-labels") || "1,2,4,8,16,…").split(",");
    var html = "";
    for (var r = 0; r < 8; r++) for (var c = 0; c < 8; c++) {
      var n = r * 8 + c, cls = (r + c) % 2 ? "light" : "dark";
      var txt = labels[n] || "";
      if (n === 63) { cls = "last"; txt = b.getAttribute("data-last") || "2⁶³"; }
      html += '<div class="' + cls + '">' + txt + "</div>";
    }
    b.innerHTML = html;
  });

  /* ---------- timers: <span class="timer" data-minutes="3"></span> ---------- */
  document.querySelectorAll(".timer").forEach(function (t) {
    var total = Math.round((parseFloat(t.getAttribute("data-minutes")) || 3) * 60), left = total, h = null;
    var show = function () { t.textContent = Math.floor(left / 60) + ":" + pad(left % 60); };
    show();
    t.addEventListener("click", function (e) {
      e.stopPropagation();
      if (h) { clearInterval(h); h = null; t.classList.remove("running"); return; }
      if (left <= 0) { left = total; t.classList.remove("done"); }
      t.classList.add("running");
      h = setInterval(function () {
        left--; show();
        if (left <= 0) { clearInterval(h); h = null; t.classList.remove("running"); t.classList.add("done"); }
      }, 1000);
    });
  });

  /* ---------- live SHA-256 demos (blockchain chapter) ----------
     <div class="hashbox" data-text="initial text"></div>
     <div class="bc-demo" data-blocks="data 1|data 2|data 3" data-difficulty="3"></div> */
  var sha256 = function (str) {
    return crypto.subtle.digest("SHA-256", new TextEncoder().encode(str)).then(function (buf) {
      return Array.prototype.map.call(new Uint8Array(buf), function (b) { return (b < 16 ? "0" : "") + b.toString(16); }).join("");
    });
  };
  var esc = function (s) { return String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;"); };
  var hasCrypto = !!(window.crypto && crypto.subtle && window.TextEncoder);

  document.querySelectorAll(".hashbox").forEach(function (hb) {
    hb.innerHTML =
      '<label>Input</label><input type="text" spellcheck="false" value="' + esc(hb.getAttribute("data-text") || "") + '">' +
      '<label>SHA-256 hash</label><div class="hash-out"></div>';
    var input = hb.querySelector("input"), out = hb.querySelector(".hash-out");
    var update = function () {
      if (!hasCrypto) { out.textContent = "(open the slides over https to run this demo)"; return; }
      var v = input.value;
      sha256(v).then(function (h) { if (input.value === v) out.textContent = h; });
    };
    input.addEventListener("input", update);
    update();
  });

  document.querySelectorAll(".bc-demo").forEach(function (demo) {
    var data = (demo.getAttribute("data-blocks") || "").split("|");
    var zeros = new Array((parseInt(demo.getAttribute("data-difficulty"), 10) || 3) + 1).join("0");
    var short = function (h) { return h.slice(0, 16) + "…"; };
    var html = "";
    data.forEach(function (d, i) {
      if (i) html += '<div class="bc-link"></div>';
      html += '<div class="bc-block">' +
        '<div class="bc-head"><b>Block ' + (i + 1) + '</b><span class="bc-status"></span></div>' +
        '<label>Data</label><textarea rows="2" spellcheck="false">' + esc(d) + "</textarea>" +
        '<label>Previous hash</label><div class="bc-prev"></div>' +
        '<label>Nonce</label><div class="bc-nonce">0</div>' +
        '<label>This block\'s hash</label><div class="bc-hash"></div>' +
        '<button type="button" class="bc-mine">Mine</button></div>';
    });
    demo.innerHTML = html;
    var blocks = Array.prototype.slice.call(demo.querySelectorAll(".bc-block"));
    var st = blocks.map(function () { return { nonce: 0, hash: "" }; });

    // recompute every hash from block i onward (prev hash flows down the chain)
    var refresh = function (from) {
      var p = Promise.resolve();
      blocks.forEach(function (b, i) {
        if (i < from) return;
        p = p.then(function () {
          var prev = i ? st[i - 1].hash : new Array(65).join("0");
          return sha256(i + "|" + prev + "|" + b.querySelector("textarea").value + "|" + st[i].nonce).then(function (h) {
            st[i].hash = h;
            b.querySelector(".bc-prev").textContent = short(prev);
            b.querySelector(".bc-nonce").textContent = st[i].nonce.toLocaleString("en-US");
            b.querySelector(".bc-hash").textContent = short(h);
            var ok = h.indexOf(zeros) === 0;
            b.classList.toggle("bad", !ok);
            b.querySelector(".bc-status").textContent = ok ? "✓ valid" : "✗ invalid";
          });
        });
      });
      return p;
    };
    // proof-of-work: try nonces until the hash starts with the required zeros
    var mine = function (i) {
      var b = blocks[i], btn = b.querySelector(".bc-mine");
      var prev = i ? st[i - 1].hash : new Array(65).join("0");
      var text = i + "|" + prev + "|" + b.querySelector("textarea").value + "|";
      var n = 0, tries = 0;
      btn.disabled = true; btn.textContent = "Mining…";
      var step = function () {
        return sha256(text + n).then(function (h) {
          tries++;
          if (h.indexOf(zeros) === 0) {
            st[i].nonce = n;
            btn.disabled = false; btn.textContent = "Mined in " + tries.toLocaleString("en-US") + " tries";
            return refresh(i);
          }
          n++;
          return step();
        });
      };
      return step();
    };
    if (!hasCrypto) { demo.insertAdjacentHTML("afterbegin", '<p class="small muted">(open the slides over https to run this demo)</p>'); return; }
    blocks.forEach(function (b, i) {
      b.querySelector("textarea").addEventListener("input", function () {
        b.querySelector(".bc-mine").textContent = "Mine";
        refresh(i);
      });
      b.querySelector(".bc-mine").addEventListener("click", function (e) { e.stopPropagation(); mine(i); });
    });
    // start with a valid, mined chain
    blocks.reduce(function (p, b, i) { return p.then(function () { return mine(i); }); }, Promise.resolve())
      .then(function () { blocks.forEach(function (b) { b.querySelector(".bc-mine").textContent = "Mine"; }); });
  });

  /* ---------- fragments ---------- */
  function steps(s) {
    if (s._steps) return s._steps;
    var groups = {}, auto = 0;
    s.querySelectorAll(".fragment").forEach(function (f) {
      var n;
      if (f.hasAttribute("data-step")) { n = parseInt(f.getAttribute("data-step"), 10); auto = Math.max(auto, n); }
      else n = ++auto;
      (groups[n] = groups[n] || []).push(f);
    });
    s._steps = Object.keys(groups).map(Number).sort(function (a, b) { return a - b; }).map(function (k) { return groups[k]; });
    return s._steps;
  }
  function setStep(s, n) {
    steps(s).forEach(function (g, k) {
      g.forEach(function (f) {
        f.classList.toggle("visible", k < n);
        f.classList.toggle("current", k === n - 1);
      });
    });
    s._cur = n;
  }

  /* ---------- chrome: progress, toolbar, notes ---------- */
  var progress = document.createElement("div");
  progress.className = "progress";
  body.appendChild(progress);

  var notesPanel = document.createElement("div");
  notesPanel.className = "notes-panel";
  body.appendChild(notesPanel);

  var home = body.getAttribute("data-home") || "index.html";
  var pdf = body.getAttribute("data-pdf");
  var bar = document.createElement("div");
  bar.className = "toolbar";
  bar.innerHTML =
    '<a href="' + home + '" title="Course home (H)">' + icon("home") + "</a>" +
    '<span class="sep"></span>' +
    '<button data-act="prev" title="Previous (←)">' + icon("left") + "</button>" +
    '<button data-act="next" title="Next (→)">' + icon("right") + "</button>" +
    '<span class="sep"></span>' +
    '<button data-act="overview" title="All slides (O)">' + icon("grid") + "</button>" +
    (pdf ? '<a href="' + pdf + '" download title="Download PDF">' + icon("pdf") + "</a>" : "") +
    '<button data-act="print" title="Print / save as PDF (P)">' + icon("printer") + "</button>" +
    '<button data-act="full" title="Fullscreen (F)">' + icon("expand") + "</button>";
  body.appendChild(bar);
  bar.addEventListener("click", function (e) {
    var b = e.target.closest("button");
    if (!b) return;
    var a = b.getAttribute("data-act");
    if (a === "prev") prev();
    else if (a === "next") next();
    else if (a === "overview") toggleOverview();
    else if (a === "notes") toggleNotes();
    else if (a === "print") window.print();
    else if (a === "full") toggleFull();
  });
  var idleTimer;
  function wake() {
    bar.classList.remove("idle");
    clearTimeout(idleTimer);
    idleTimer = setTimeout(function () { bar.classList.add("idle"); }, 2500);
  }
  document.addEventListener("mousemove", wake);
  wake();

  /* ---------- private speaker notes ----------
     teacher-only/speaker-notes/<deck>.js is git-ignored, so notes exist only in the teacher's own folder.
     Opened from there, the N key and the notes button appear; the public site never asks for the file. */
  var notes = null;
  function showNote() {
    if (!notes) return;
    var n = notes[slides[idx].getAttribute("data-note")];
    notesPanel.innerHTML = "<h4>SPEAKER NOTES · SLIDE " + (idx + 1) + "</h4>" + (n || "<em>No notes.</em>");
  }
  if (location.protocol === "file:" || /^(localhost|127\.0\.0\.1)$/.test(location.hostname)) {
    var deck = location.pathname.split("/").pop().replace(/\.html$/, "");
    var ns = document.createElement("script");
    ns.src = "teacher-only/speaker-notes/" + deck + ".js";
    ns.onload = function () {
      notes = window.SPEAKER_NOTES || null;
      if (!notes) return;
      bar.querySelector('[data-act="overview"]').insertAdjacentHTML("afterend",
        '<button data-act="notes" title="Speaker notes (N)">' + icon("notes") + "</button>");
      showNote();
    };
    document.head.appendChild(ns);
  }

  /* ---------- navigation ---------- */
  function go(i, atEnd) {
    i = Math.max(0, Math.min(slides.length - 1, i));
    slides.forEach(function (s, k) { s.classList.toggle("active", k === i); });
    idx = i;
    setStep(slides[i], atEnd ? steps(slides[i]).length : 0);
    try { history.replaceState(null, "", location.pathname + location.search + "#" + (i + 1)); } catch (e) { /* ignore */ }
    progress.style.width = (slides.length > 1 ? (i / (slides.length - 1)) * 100 : 100) + "%";
    showNote();
  }
  function next() {
    var s = slides[idx];
    if ((s._cur || 0) < steps(s).length) setStep(s, (s._cur || 0) + 1);
    else if (idx < slides.length - 1) go(idx + 1, false);
  }
  function prev() {
    var s = slides[idx];
    if ((s._cur || 0) > 0) setStep(s, s._cur - 1);
    else if (idx > 0) go(idx - 1, true);
  }
  function toggleOverview(force) {
    var on = typeof force === "boolean" ? force : !body.classList.contains("overview");
    body.classList.toggle("overview", on);
    fit();
    if (on) slides[idx].scrollIntoView({ block: "center" });
  }
  function toggleNotes() { if (notes) body.classList.toggle("show-notes"); }
  function toggleFull() {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen && document.documentElement.requestFullscreen();
    else document.exitFullscreen && document.exitFullscreen();
  }

  slides.forEach(function (s, i) {
    s.addEventListener("click", function () {
      if (body.classList.contains("overview")) { toggleOverview(false); go(i, false); }
    });
  });

  document.addEventListener("keydown", function (e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    var t = e.target.tagName;
    if (t === "INPUT" || t === "TEXTAREA" || t === "SELECT") return;
    // keys pressed on a button inside a live demo belong to the demo, not the deck
    if (t === "BUTTON" && e.target.closest(".bc-demo, .demo") && (e.key === " " || e.key === "Enter")) return;
    switch (e.key) {
      case "ArrowRight": case "ArrowDown": case "PageDown": case " ": case "Enter": next(); break;
      case "ArrowLeft": case "ArrowUp": case "PageUp": case "Backspace": prev(); break;
      case "Home": go(0); break;
      case "End": go(slides.length - 1, true); break;
      case "o": case "O": toggleOverview(); break;
      case "f": case "F": toggleFull(); break;
      case "n": case "N": toggleNotes(); break;
      case "p": case "P": window.print(); break;
      case "Escape":
        if (body.classList.contains("overview")) toggleOverview(false);
        else location.href = home;
        break;
      case "h": case "H": location.href = home; break;
      default: return;
    }
    e.preventDefault();
  });

  /* swipe on touch screens */
  var tx = null, ty = null;
  document.addEventListener("touchstart", function (e) {
    if (e.target.closest && e.target.closest(".demo")) { tx = null; return; }  // dragging inside a demo is not a swipe
    tx = e.touches[0].clientX; ty = e.touches[0].clientY;
  }, { passive: true });
  document.addEventListener("touchend", function (e) {
    if (tx === null) return;
    var dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) { dx < 0 ? next() : prev(); }
    tx = null;
  });

  /* ---------- scale the 1280×720 stage to the window ---------- */
  function fit() {
    if (body.classList.contains("overview")) { stage.style.transform = ""; return; }
    var sc = Math.min(window.innerWidth / W, window.innerHeight / H);
    stage.style.transform = "translate(-50%, -50%) scale(" + sc + ")";
  }
  window.addEventListener("resize", fit);

  /* printing: reveal every step */
  window.addEventListener("beforeprint", function () {
    document.querySelectorAll(".fragment").forEach(function (f) { f.classList.add("visible"); });
  });
  window.addEventListener("afterprint", function () { go(idx); });

  var start = parseInt((location.hash || "").replace("#", ""), 10);
  fit();
  go(isNaN(start) ? 0 : start - 1);
})();
