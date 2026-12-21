/* KAPWA · page behaviour. No dependencies. */
(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var config = window.KAPWA_CONFIG || {};
  var stories = window.KAPWA_STORIES || [];

  /* ---------- navigation ---------- */
  var nav = document.getElementById("nav");
  var hero = document.getElementById("top");
  function onScroll() {
    nav.classList.toggle("is-solid", window.scrollY > 40);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  var toggle = document.querySelector(".nav-toggle");
  var links = document.getElementById("nav-links");
  if (toggle && links) {
    toggle.addEventListener("click", function () {
      var open = toggle.getAttribute("aria-expanded") === "true";
      toggle.setAttribute("aria-expanded", String(!open));
      links.classList.toggle("is-open", !open);
      nav.classList.add("is-solid");
    });
    links.addEventListener("click", function (e) {
      if (e.target.tagName === "A") {
        toggle.setAttribute("aria-expanded", "false");
        links.classList.remove("is-open");
      }
    });
  }

  /* ---------- fold the links into "Menu" when they don't fit ----------
     Translated labels are often longer than the English ones, so this is
     measured rather than set at a fixed width. */
  var fitQueued = false;
  function fitNav() {
    fitQueued = false;
    nav.classList.remove("is-compact");
    if (nav.scrollWidth > nav.clientWidth + 1) nav.classList.add("is-compact");
    else if (links) {
      links.classList.remove("is-open");
      if (toggle) toggle.setAttribute("aria-expanded", "false");
    }
  }
  function queueFit() {
    if (fitQueued) return;
    fitQueued = true;
    requestAnimationFrame(fitNav);
  }
  window.addEventListener("resize", queueFit);
  window.addEventListener("load", queueFit);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(queueFit);
  if ("MutationObserver" in window) {
    // Google Translate rewrites the link text in place
    new MutationObserver(queueFit).observe(nav, { childList: true, characterData: true, subtree: true });
  }
  fitNav();

  /* ---------- links from config ---------- */
  function pending(el, label) {
    el.classList.add("is-pending");
    el.removeAttribute("href");
    el.setAttribute("aria-disabled", "true");
    if (label) el.textContent = label;
  }
  document.querySelectorAll("[data-site]").forEach(function (el) {
    var url = (config.sites || {})[el.getAttribute("data-site")];
    if (url) { el.href = url; el.target = "_blank"; el.rel = "noopener"; }
    else pending(el, el.textContent.replace(/^Visit the /, "The ") + " is coming soon");
  });
  document.querySelectorAll("[data-link]").forEach(function (el) {
    var url = config[el.getAttribute("data-link")];
    if (url) { el.href = url; if (!/criticaldata/.test(url)) { el.target = "_blank"; el.rel = "noopener"; } }
    else pending(el, el.textContent + " (opens in January)");
  });

  /* ---------- reveal on scroll ---------- */
  var revealEls = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && !reduceMotion) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          var el = entry.target;
          // gentle stagger among siblings
          var idx = Array.prototype.indexOf.call(el.parentNode.children, el);
          el.style.transitionDelay = Math.min(idx, 5) * 110 + "ms";
          el.classList.add("is-seen");
          io.unobserve(el);
        }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add("is-seen"); });
  }

  /* ---------- breathing guide ---------- */
  var breath = document.getElementById("breath");
  var word = document.getElementById("breath-word");
  var countEl = document.getElementById("breath-count");
  var ring = document.getElementById("breath-progress");
  var caption = document.getElementById("breath-caption");
  var dots = document.getElementById("breath-dots");
  // All the phase words are in the page from the start (so a translated page
  // translates them too); this just shows the one for the current phase.
  function showWord(name) {
    if (!word) return;
    var all = word.querySelectorAll(".breath-word:not(.breath-paused)");
    for (var k = 0; k < all.length; k++) all[k].classList.toggle("is-on", all[k].getAttribute("data-phase") === name);
  }
  if (breath && word) {
    if (reduceMotion) {
      // a still, half-open flower and plain instructions
      breath.style.setProperty("--p", "0.6");
      showWord("still");
      countEl.textContent = "";
      breath.disabled = true;
      breath.style.cursor = "default";
    } else {
      var phases = [
        { name: "in",   text: "breathe in",  ms: 4000 },
        { name: "hold", text: "hold",        ms: 2000 },
        { name: "out",  text: "breathe out", ms: 6000 },
        { name: "rest", text: "rest",        ms: 1500 }
      ];
      var ease = function (x) { return 0.5 - 0.5 * Math.cos(Math.PI * x); };
      var idx = 0, t = 0, last = 0, paused = false, visible = true;
      var breaths = 0, shownCount = -1;
      var dotEls = dots ? dots.querySelectorAll("i") : [];

      var setWord = function (name) { showWord(name); };
      var ripple = function () {
        var r = document.createElement("span");
        r.className = "breath-ripple";
        r.setAttribute("aria-hidden", "true");
        breath.appendChild(r);
        setTimeout(function () { r.remove(); }, 3000);
      };
      var onPhase = function () {
        var ph = phases[idx];
        breath.dataset.phase = ph.name;
        setWord(ph.name);
        if (ph.name === "hold") ripple();
        if (ph.name === "in" && breaths > 0) updateDots();
      };
      var updateDots = function () {
        for (var k = 0; k < dotEls.length; k++) dotEls[k].classList.toggle("is-done", k < breaths);
        if (breaths >= 3 && !dots.classList.contains("is-complete")) {
          dots.classList.add("is-complete");
          caption.style.opacity = 0;
          setTimeout(function () {
            caption.textContent = "Three breaths. Ready when you are.";
            caption.style.opacity = 1;
          }, 600);
        }
      };

      var breathFrame = function (now) {
        requestAnimationFrame(breathFrame);
        var dt = last ? Math.min(now - last, 100) : 0;
        last = now;
        // hold still while scrolled out of view, so you come back to where you left off
        if (!visible) return;
        if (!paused) t += dt;

        var ph = phases[idx];
        while (t >= ph.ms) {
          t -= ph.ms;
          if (ph.name === "rest") breaths++;
          idx = (idx + 1) % phases.length;
          ph = phases[idx];
          onPhase();
        }

        var f = t / ph.ms, p;
        if (ph.name === "in") p = ease(f);
        else if (ph.name === "hold") p = 1 + 0.02 * Math.sin(f * Math.PI * 4); // a gentle shimmer at the top
        else if (ph.name === "out") p = 1 - ease(f);
        else p = 0;
        breath.style.setProperty("--p", p.toFixed(4));
        ring.style.strokeDashoffset = (100 * (1 - f)).toFixed(2);

        var secs = Math.ceil((ph.ms - t) / 1000);
        if (secs !== shownCount) { shownCount = secs; countEl.textContent = paused ? "" : secs; }
      };

      breath.addEventListener("click", function () {
        paused = !paused;
        breath.classList.toggle("is-paused", paused);
        word.classList.toggle("is-paused", paused);
        breath.setAttribute("aria-label", paused ? "Breathing guide, paused. Press to resume." : "Breathing guide. Press to pause.");
        shownCount = -1;
      });

      if ("IntersectionObserver" in window) {
        new IntersectionObserver(function (e) {
          visible = e[e.length - 1].isIntersecting;
        }).observe(breath);
      }
      onPhase();
      requestAnimationFrame(breathFrame);
    }
  }

  /* ---------- floating motes (pollen / fireflies) in the hero ---------- */
  var canvas = document.getElementById("motes");
  if (canvas && canvas.getContext && !reduceMotion) {
    var ctx = canvas.getContext("2d");
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var motes = [], W = 0, H = 0, running = true;

    var resize = function () {
      W = canvas.clientWidth; H = canvas.clientHeight;
      canvas.width = W * dpr; canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var count = Math.round(Math.min(45, W / 30));
      motes = [];
      for (var k = 0; k < count; k++) motes.push(newMote(true));
    };
    var newMote = function (anywhere) {
      return {
        x: Math.random() * W,
        y: anywhere ? Math.random() * H : H + 10,
        r: Math.random() * 1.8 + 0.6,
        vy: -(Math.random() * 0.18 + 0.05),
        sway: Math.random() * Math.PI * 2,
        swaySpeed: Math.random() * 0.01 + 0.004,
        a: Math.random() * 0.5 + 0.25,
        green: Math.random() < 0.4,
        tw: Math.random() * Math.PI * 2
      };
    };
    var frame = function () {
      if (!running) return;
      ctx.clearRect(0, 0, W, H);
      for (var k = 0; k < motes.length; k++) {
        var m = motes[k];
        m.sway += m.swaySpeed;
        m.tw += 0.02;
        m.x += Math.sin(m.sway) * 0.25;
        m.y += m.vy;
        if (m.y < -10) motes[k] = m = newMote(false);
        var alpha = m.a * 0.55 * (0.6 + 0.4 * Math.sin(m.tw));
        var rgb = m.green ? "65,108,92" : "168,127,39"; // brand green / gold
        var g = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, m.r * 4);
        g.addColorStop(0, "rgba(" + rgb + "," + alpha + ")");
        g.addColorStop(1, "rgba(" + rgb + ",0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r * 4, 0, Math.PI * 2);
        ctx.fill();
      }
      requestAnimationFrame(frame);
    };
    resize();
    window.addEventListener("resize", resize);
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (e) {
        var vis = e[0].isIntersecting;
        if (vis && !running) { running = true; requestAnimationFrame(frame); }
        else if (!vis) running = false;
      }).observe(canvas);
    }
    requestAnimationFrame(frame);
  }

  /* ---------- story garden ---------- */
  var THEME_LABEL = { flourishing: "Flourishing", trust: "Trust", ai: "Life with AI" };
  var grid = document.getElementById("stories");
  var empty = document.getElementById("stories-empty");

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  }

  function renderStories() {
    if (!grid) return;
    grid.innerHTML = "";
    if (!stories.length) { empty.hidden = false; return; }
    empty.hidden = true;

    stories.forEach(function (s) {
      var card = el("article", "story reveal is-seen");
      card.dataset.theme = s.theme || "";

      var meta = el("div", "story-meta");
      if (THEME_LABEL[s.theme]) meta.appendChild(el("span", "tag tag-" + s.theme, THEME_LABEL[s.theme]));
      if (s.form) meta.appendChild(el("span", "tag", s.form));
      if (s.language) meta.appendChild(el("span", "tag", s.language));
      card.appendChild(meta);

      card.appendChild(el("h3", "", s.title || "Untitled"));
      var pairLine = [s.pair, s.place].filter(Boolean).join(" · ");
      if (pairLine) card.appendChild(el("p", "story-pair", pairLine));
      if (s.excerpt) card.appendChild(el("blockquote", "", s.excerpt));

      if (s.reflection) {
        var r = el("p", "story-reflection");
        r.appendChild(el("strong", "", "What surprised me: "));
        r.appendChild(document.createTextNode(s.reflection));
        card.appendChild(r);
      }
      if (s.link && /^https?:\/\//.test(s.link)) {
        var a = el("a", "", "See the full piece →");
        a.href = s.link; a.target = "_blank"; a.rel = "noopener";
        card.appendChild(a);
      }
      grid.appendChild(card);
    });
  }
  renderStories();

  document.querySelectorAll(".chip").forEach(function (chip) {
    chip.addEventListener("click", function () {
      var f = chip.dataset.filter;
      document.querySelectorAll(".chip").forEach(function (c) {
        c.classList.toggle("is-on", c === chip);
        c.setAttribute("aria-pressed", String(c === chip));
      });
      var shown = 0;
      grid.querySelectorAll(".story").forEach(function (card) {
        var show = f === "all" || card.dataset.theme === f;
        card.hidden = !show;
        if (show) shown++;
      });
      if (stories.length) {
        empty.hidden = shown > 0;
        if (!shown) empty.querySelector("p").textContent = "No stories on this theme yet. Yours could be the first.";
      }
    });
  });

  /* ---------- ambient sound: soft wind + distant chimes (Web Audio, no files) ---------- */
  var soundBtn = document.getElementById("sound");
  var audio = null;

  function startAudio() {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    var ac = new AC();
    var master = ac.createGain();
    master.gain.value = 0;
    master.connect(ac.destination);

    // brown noise -> lowpass = wind / far-off stream
    var len = ac.sampleRate * 4;
    var buf = ac.createBuffer(1, len, ac.sampleRate);
    var data = buf.getChannelData(0), last = 0;
    for (var n = 0; n < len; n++) {
      var white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[n] = last * 3.2;
    }
    var noise = ac.createBufferSource();
    noise.buffer = buf; noise.loop = true;
    var lp = ac.createBiquadFilter();
    lp.type = "lowpass"; lp.frequency.value = 520;
    var windGain = ac.createGain(); windGain.gain.value = 0.55;
    // slow swell
    var lfo = ac.createOscillator(); lfo.frequency.value = 0.07;
    var lfoGain = ac.createGain(); lfoGain.gain.value = 0.25;
    lfo.connect(lfoGain); lfoGain.connect(windGain.gain);
    var lfo2 = ac.createOscillator(); lfo2.frequency.value = 0.05;
    var lfo2Gain = ac.createGain(); lfo2Gain.gain.value = 220;
    lfo2.connect(lfo2Gain); lfo2Gain.connect(lp.frequency);
    noise.connect(lp); lp.connect(windGain); windGain.connect(master);
    noise.start(); lfo.start(); lfo2.start();

    // occasional pentatonic chime
    var notes = [392, 440, 523.25, 587.33, 659.25, 783.99];
    var chimeTimer;
    var chime = function () {
      var t = ac.currentTime;
      var f = notes[Math.floor(Math.random() * notes.length)];
      [1, 2.01, 3.02].forEach(function (mult, idx) {
        var o = ac.createOscillator(); o.type = "sine"; o.frequency.value = f * mult;
        var g = ac.createGain();
        var peak = [0.07, 0.025, 0.012][idx];
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(peak, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 5 - idx);
        o.connect(g); g.connect(master);
        o.start(t); o.stop(t + 5.2);
      });
      chimeTimer = setTimeout(chime, 7000 + Math.random() * 9000);
    };
    chimeTimer = setTimeout(chime, 2500);

    master.gain.linearRampToValueAtTime(0.5, ac.currentTime + 3);
    return {
      stop: function () {
        clearTimeout(chimeTimer);
        master.gain.cancelScheduledValues(ac.currentTime);
        master.gain.setValueAtTime(master.gain.value, ac.currentTime);
        master.gain.linearRampToValueAtTime(0, ac.currentTime + 1.5);
        setTimeout(function () { ac.close(); }, 1700);
      }
    };
  }

  if (soundBtn) {
    soundBtn.addEventListener("click", function () {
      var on = soundBtn.getAttribute("aria-pressed") === "true";
      if (on) {
        if (audio) audio.stop();
        audio = null;
        soundBtn.setAttribute("aria-pressed", "false");
        soundBtn.title = "Play soft forest sound";
      } else {
        audio = startAudio();
        if (audio) {
          soundBtn.setAttribute("aria-pressed", "true");
          soundBtn.title = "Stop sound";
        }
      }
    });
  }
})();
