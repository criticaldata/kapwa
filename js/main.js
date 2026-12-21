/* KAPWA · page behaviour. No dependencies. */
(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var config = window.KAPWA_CONFIG || {};
  var stories = window.KAPWA_STORIES || [];

  /* ---------- navigation ---------- */
  var nav = document.getElementById("nav");
  var hero = document.getElementById("top");

  /* ---------- the hero sky follows the visitor's own clock ----------
     dawn 5-9, day 9-17, dusk 17-20, night 20-5. ?sky=night etc. previews one. */
  var skyNow = function () {
    var forced = (location.search.match(/[?&]sky=(dawn|day|dusk|night)/) || [])[1];
    if (forced) return forced;
    var h = new Date().getHours();
    return h >= 5 && h < 9 ? "dawn" : h >= 9 && h < 17 ? "day" : h >= 17 && h < 20 ? "dusk" : "night";
  };
  if (hero) {
    hero.setAttribute("data-sky", skyNow());
    setInterval(function () { hero.setAttribute("data-sky", skyNow()); }, 5 * 60 * 1000);
  }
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
      makeStars();
    };
    var isNight = function () { return hero && hero.getAttribute("data-sky") === "night"; };
    var stars = [];
    var makeStars = function () {
      stars = [];
      var n = Math.round(Math.min(90, W / 12));
      for (var k = 0; k < n; k++) {
        stars.push({ x: Math.random() * W, y: Math.random() * H * 0.6, r: Math.random() * 1.1 + 0.3, tw: Math.random() * 6.3, sp: Math.random() * 0.02 + 0.005 });
      }
    };
    var drawStars = function () {
      for (var k = 0; k < stars.length; k++) {
        var st = stars[k];
        st.tw += st.sp;
        ctx.fillStyle = "rgba(240,236,224," + (0.35 + 0.45 * (0.5 + 0.5 * Math.sin(st.tw))).toFixed(3) + ")";
        ctx.beginPath();
        ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
        ctx.fill();
      }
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
        green: !isNight() && Math.random() < 0.4,
        tw: Math.random() * Math.PI * 2
      };
    };
    var frame = function () {
      if (!running) return;
      ctx.clearRect(0, 0, W, H);
      if (isNight()) drawStars();
      for (var k = 0; k < motes.length; k++) {
        var m = motes[k];
        m.sway += m.swaySpeed;
        m.tw += 0.02;
        m.x += Math.sin(m.sway) * 0.25;
        m.y += m.vy;
        if (m.y < -10) motes[k] = m = newMote(false);
        var night = isNight();
        var alpha = night
          ? m.a * 1.1 * Math.max(0, Math.sin(m.tw * 0.6)) // fireflies blink on and off
          : m.a * 0.55 * (0.6 + 0.4 * Math.sin(m.tw));
        if (night && m.green) m.green = false;
        var rgb = night ? "246,214,120" : m.green ? "65,108,92" : "168,127,39"; // firefly / brand green / gold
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

  /* ---------- conversation spark deck ----------
     The cards are written in index.html (so translation reaches them);
     this shuffles them and deals one at a time without repeats. */
  var sparkRoot = document.getElementById("sparks");
  if (sparkRoot) {
    var sparkCards = Array.prototype.slice.call(sparkRoot.querySelectorAll(".spark-card"));
    var sparkChips = sparkRoot.querySelectorAll("[data-spark]");
    var sparkNext = document.getElementById("spark-next");
    var sparkTheme = "all", sparkPile = [], sparkTop = null;

    var shuffle = function (arr) {
      for (var i = arr.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        var tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp;
      }
      return arr;
    };
    var refill = function () {
      sparkPile = shuffle(sparkCards.filter(function (c) {
        return (sparkTheme === "all" || c.getAttribute("data-theme") === sparkTheme) && c !== sparkTop;
      }));
    };
    var deal = function () {
      if (!sparkPile.length) refill();
      var next = sparkPile.pop();
      if (sparkTop) {
        var old = sparkTop;
        old.classList.remove("is-top");
        old.classList.add("is-leaving");
        setTimeout(function () { old.classList.remove("is-leaving"); }, 520);
      }
      next.classList.add("is-top");
      sparkTop = next;
    };
    Array.prototype.forEach.call(sparkChips, function (chip) {
      chip.addEventListener("click", function () {
        sparkTheme = chip.getAttribute("data-spark");
        Array.prototype.forEach.call(sparkChips, function (c) {
          var on = c === chip;
          c.classList.toggle("is-on", on);
          c.setAttribute("aria-pressed", on ? "true" : "false");
        });
        sparkPile = [];
        deal();
      });
    });
    if (sparkNext) sparkNext.addEventListener("click", deal);
    deal();
  }

  /* ---------- ambient sound: four soundscapes, all made live with Web Audio (no files) ---------- */
  var soundBtn = document.getElementById("sound");
  var soundMenu = document.getElementById("sound-menu");
  var ac = null, master = null, scene = null, sceneName = "off";

  function audioCtx() {
    if (ac) { if (ac.state === "suspended") ac.resume(); return ac; }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ac = new AC();
    master = ac.createGain();
    master.gain.value = 0.9;
    var comp = ac.createDynamicsCompressor(); // keeps sudden chirps and drops gentle
    master.connect(comp); comp.connect(ac.destination);
    return ac;
  }
  var noiseCache = {};
  function noise(kind) {
    if (noiseCache[kind]) return noiseCache[kind];
    var len = ac.sampleRate * 4, buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
    var last = 0, b0 = 0, b1 = 0, b2 = 0;
    for (var n = 0; n < len; n++) {
      var w = Math.random() * 2 - 1;
      if (kind === "brown") { last = (last + 0.02 * w) / 1.02; d[n] = last * 3.2; }
      else if (kind === "pink") { b0 = 0.997 * b0 + 0.029 * w; b1 = 0.985 * b1 + 0.032 * w; b2 = 0.95 * b2 + 0.048 * w; d[n] = (b0 + b1 + b2 + w * 0.05) * 1.6; }
      else d[n] = w;
    }
    return (noiseCache[kind] = buf);
  }
  function loopNoise(kind, out) {
    var src = ac.createBufferSource();
    src.buffer = noise(kind); src.loop = true;
    src.loopStart = Math.random(); src.connect(out); src.start();
    return src;
  }
  function filter(type, freq, q) {
    var f = ac.createBiquadFilter(); f.type = type; f.frequency.value = freq; if (q) f.Q.value = q; return f;
  }
  function gain(v) { var g = ac.createGain(); g.gain.value = v; return g; }
  function lfo(rate, depth, target) {
    var o = ac.createOscillator(), g = gain(depth);
    o.frequency.value = rate; o.connect(g); g.connect(target); o.start();
    return o;
  }
  function panner(v) {
    if (!ac.createStereoPanner) return gain(1);
    var p = ac.createStereoPanner(); p.pan.value = v; return p;
  }

  // Each scene builds its sound into `out` and returns the things to stop later.
  var SCENES = {
    wind: function (out) {
      var lp = filter("lowpass", 520), g = gain(0.55);
      var stops = [loopNoise("brown", lp), lfo(0.07, 0.25, g.gain), lfo(0.05, 220, lp.frequency)];
      lp.connect(g); g.connect(out);
      var notes = [392, 440, 523.25, 587.33, 659.25, 783.99];
      var timer;
      var chime = function () {
        var t = ac.currentTime, f = notes[Math.floor(Math.random() * notes.length)];
        [1, 2.01, 3.02].forEach(function (mult, i) {
          var o = ac.createOscillator(), e = gain(0);
          o.frequency.value = f * mult;
          e.gain.setValueAtTime(0, t);
          e.gain.linearRampToValueAtTime([0.07, 0.025, 0.012][i], t + 0.02);
          e.gain.exponentialRampToValueAtTime(0.0001, t + 5 - i);
          o.connect(e); e.connect(out); o.start(t); o.stop(t + 5.2);
        });
        timer = setTimeout(chime, 7000 + Math.random() * 9000);
      };
      timer = setTimeout(chime, 2500);
      return { sources: stops, timers: function () { clearTimeout(timer); } };
    },

    rain: function (out) {
      // steady hiss of rain plus a low roof rumble
      var hp = filter("highpass", 900), lp = filter("lowpass", 7000), hiss = gain(0.16);
      var rumbleF = filter("lowpass", 260), rumble = gain(0.35);
      var stops = [loopNoise("white", hp), loopNoise("brown", rumbleF), lfo(0.09, 0.05, hiss.gain)];
      hp.connect(lp); lp.connect(hiss); hiss.connect(out);
      rumbleF.connect(rumble); rumble.connect(out);
      // individual drops on leaves: tiny filtered noise ticks
      var white = noise("white"), timer;
      var drops = function () {
        var t = ac.currentTime;
        for (var k = 0; k < 6; k++) {
          var at = t + Math.random() * 0.12;
          var src = ac.createBufferSource(), bp = filter("bandpass", 1800 + Math.random() * 3800, 3 + Math.random() * 6);
          var e = gain(0), pan = panner(Math.random() * 1.6 - 0.8);
          src.buffer = white;
          e.gain.setValueAtTime(0, at);
          e.gain.linearRampToValueAtTime(0.05 + Math.random() * 0.12, at + 0.002);
          e.gain.exponentialRampToValueAtTime(0.0001, at + 0.03 + Math.random() * 0.05);
          src.connect(bp); bp.connect(e); e.connect(pan); pan.connect(out);
          src.start(at, Math.random() * 3, 0.1);
        }
        timer = setTimeout(drops, 120);
      };
      drops();
      return { sources: stops, timers: function () { clearTimeout(timer); } };
    },

    stream: function (out) {
      // a broad wash of water, and a brighter babble that wanders
      var wash = filter("bandpass", 700, 0.5), washG = gain(0.5);
      var babble = filter("bandpass", 2200, 2.2), babbleG = gain(0.22);
      var stops = [
        loopNoise("pink", wash), loopNoise("pink", babble),
        lfo(0.11, 260, wash.frequency), lfo(0.7, 700, babble.frequency),
        lfo(1.3, 0.09, babbleG.gain), lfo(0.05, 0.12, washG.gain)
      ];
      wash.connect(washG); washG.connect(out);
      babble.connect(babbleG); babbleG.connect(out);
      // little bubbles: quick rising blips
      var timer;
      var bubble = function () {
        var t = ac.currentTime, o = ac.createOscillator(), e = gain(0), pan = panner(Math.random() * 1.2 - 0.6);
        var f = 350 + Math.random() * 500;
        o.frequency.setValueAtTime(f, t);
        o.frequency.exponentialRampToValueAtTime(f * (1.8 + Math.random()), t + 0.07);
        e.gain.setValueAtTime(0, t);
        e.gain.linearRampToValueAtTime(0.03 + Math.random() * 0.03, t + 0.01);
        e.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
        o.connect(e); e.connect(pan); pan.connect(out); o.start(t); o.stop(t + 0.12);
        timer = setTimeout(bubble, 90 + Math.random() * 600);
      };
      bubble();
      return { sources: stops, timers: function () { clearTimeout(timer); } };
    },

    birds: function (out) {
      // a quiet morning breeze under the birds
      var lp = filter("lowpass", 420), g = gain(0.3);
      var stops = [loopNoise("brown", lp), lfo(0.06, 0.12, g.gain)];
      lp.connect(g); g.connect(out);
      var note = function (t, f0, f1, dur, vol, pan) {
        var o = ac.createOscillator(), e = gain(0), p = panner(pan);
        o.frequency.setValueAtTime(f0, t);
        o.frequency.exponentialRampToValueAtTime(f1, t + dur);
        e.gain.setValueAtTime(0, t);
        e.gain.linearRampToValueAtTime(vol, t + dur * 0.2);
        e.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        o.connect(e); e.connect(p); p.connect(out); o.start(t); o.stop(t + dur + 0.02);
      };
      var songs = [
        function (t, pan) { // a falling two-note whistle, sometimes repeated
          var reps = 1 + Math.floor(Math.random() * 2), base = 2600 + Math.random() * 700;
          for (var r = 0; r < reps; r++) {
            note(t + r * 0.7, base * 1.25, base * 1.2, 0.28, 0.05, pan);
            note(t + r * 0.7 + 0.32, base, base * 0.92, 0.32, 0.045, pan);
          }
        },
        function (t, pan) { // a quick trill
          var n = 6 + Math.floor(Math.random() * 8), f = 3800 + Math.random() * 1200;
          for (var k = 0; k < n; k++) note(t + k * 0.065, f, f * 1.15, 0.05, 0.03, pan);
        },
        function (t, pan) { // rising chirps
          var n = 2 + Math.floor(Math.random() * 4);
          for (var k = 0; k < n; k++) {
            var f = 2200 + Math.random() * 1600;
            note(t + k * (0.18 + Math.random() * 0.1), f, f * 1.6, 0.09, 0.04, pan);
          }
        }
      ];
      var timer;
      var sing = function () {
        songs[Math.floor(Math.random() * songs.length)](ac.currentTime + 0.05, Math.random() * 1.4 - 0.7);
        timer = setTimeout(sing, 1800 + Math.random() * 5200);
      };
      timer = setTimeout(sing, 600);
      return { sources: stops, timers: function () { clearTimeout(timer); } };
    }
  };

  function stopScene(s) {
    if (!s) return;
    s.timers();
    var t = ac.currentTime;
    s.out.gain.cancelScheduledValues(t);
    s.out.gain.setValueAtTime(s.out.gain.value, t);
    s.out.gain.linearRampToValueAtTime(0, t + 1.4);
    setTimeout(function () {
      s.sources.forEach(function (n) { try { n.stop(); } catch (e) {} });
      s.out.disconnect();
    }, 1600);
  }
  function playScene(name) {
    if (name === sceneName) return;
    if (name === "off") {
      if (ac) {
        stopScene(scene);
        setTimeout(function () { if (sceneName === "off") ac.suspend(); }, 1800); // rest the audio engine
      }
      scene = null;
    } else {
      if (!audioCtx()) return;
      var old = scene; // crossfade into the new one
      var out = gain(0);
      out.connect(master);
      scene = SCENES[name](out);
      scene.out = out;
      out.gain.linearRampToValueAtTime(0.55, ac.currentTime + 2.5);
      stopScene(old);
    }
    sceneName = name;
    var on = name !== "off";
    soundBtn.setAttribute("aria-pressed", on ? "true" : "false");
    soundBtn.title = on ? "Change or stop the sound" : "Play a calming sound";
    if (soundMenu) Array.prototype.forEach.call(soundMenu.querySelectorAll("[data-scene]"), function (b) {
      b.setAttribute("aria-checked", b.getAttribute("data-scene") === name ? "true" : "false");
    });
  }

  function setMenu(open) {
    if (!soundMenu) return;
    soundMenu.hidden = !open;
    soundBtn.setAttribute("aria-expanded", open ? "true" : "false");
    if (open) {
      var cur = soundMenu.querySelector('[aria-checked="true"]') || soundMenu.querySelector("[data-scene]");
      if (cur) cur.focus();
    }
  }
  if (soundBtn) {
    soundBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      if (!soundMenu) return playScene(sceneName === "off" ? "wind" : "off");
      setMenu(soundMenu.hidden);
    });
  }
  if (soundMenu) {
    soundMenu.addEventListener("click", function (e) {
      var b = e.target.closest("[data-scene]");
      if (!b) return;
      playScene(b.getAttribute("data-scene"));
      setMenu(false);
      soundBtn.focus();
    });
    soundMenu.addEventListener("keydown", function (e) {
      var items = Array.prototype.slice.call(soundMenu.querySelectorAll("[data-scene]"));
      var i = items.indexOf(document.activeElement);
      if (e.key === "ArrowDown") { e.preventDefault(); items[(i + 1) % items.length].focus(); }
      else if (e.key === "ArrowUp") { e.preventDefault(); items[(i - 1 + items.length) % items.length].focus(); }
      else if (e.key === "Escape") { setMenu(false); soundBtn.focus(); }
    });
    document.addEventListener("click", function (e) {
      if (!soundMenu.hidden && !soundMenu.contains(e.target)) setMenu(false);
    });
  }
})();
