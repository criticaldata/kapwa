/*
  KAPWA · read the site in your own language.

  Uses Google Translate's website widget. The Google script is only loaded
  once someone picks a language (or has picked one before), so visitors who
  stay in English never load anything from Google.

  The chosen language is kept in Google's own "googtrans" cookie, so it
  carries across the main page, the prompt sheet and the project menu.
*/
(function () {
  "use strict";

  // [code, name in that language]. Codes are Google Translate's.
  var LANGS = [
    ["en", "English"],
    ["tl", "Filipino"],
    ["ceb", "Cebuano"],
    ["ilo", "Ilokano"],
    ["es", "Español"],
    ["pt", "Português"],
    ["fr", "Français"],
    ["de", "Deutsch"],
    ["it", "Italiano"],
    ["hi", "हिन्दी"],
    ["bn", "বাংলা"],
    ["ur", "اردو"],
    ["pa", "ਪੰਜਾਬੀ"],
    ["gu", "ગુજરાતી"],
    ["ta", "தமிழ்"],
    ["te", "తెలుగు"],
    ["ne", "नेपाली"],
    ["zh-CN", "中文（简体）"],
    ["zh-TW", "中文（繁體）"],
    ["ja", "日本語"],
    ["ko", "한국어"],
    ["vi", "Tiếng Việt"],
    ["th", "ไทย"],
    ["id", "Bahasa Indonesia"],
    ["ms", "Bahasa Melayu"],
    ["ar", "العربية"],
    ["fa", "فارسی"],
    ["he", "עברית"],
    ["tr", "Türkçe"],
    ["ru", "Русский"],
    ["uk", "Українська"],
    ["pl", "Polski"],
    ["sw", "Kiswahili"],
    ["am", "አማርኛ"],
    ["yo", "Yorùbá"],
    ["ha", "Hausa"],
    ["ig", "Igbo"],
    ["ht", "Kreyòl ayisyen"]
  ];
  var NAMES = {};
  LANGS.forEach(function (l) { NAMES[l[0]] = l[1]; });

  /* ---------- cookie helpers ---------- */
  function currentLang() {
    var m = document.cookie.match(/(?:^|;\s*)googtrans=\/[^/]*\/([^;]+)/);
    return m ? decodeURIComponent(m[1]) : "en";
  }
  function setCookie(value) {
    var host = location.hostname;
    var parts = ["", "; domain=" + host];
    if (host.split(".").length > 1) parts.push("; domain=." + host);
    parts.forEach(function (d) {
      if (value) document.cookie = "googtrans=" + value + "; path=/" + d;
      else document.cookie = "googtrans=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT" + d;
    });
  }

  /* ---------- Google widget, loaded on demand ---------- */
  var widgetPromise = null;
  function loadWidget() {
    if (widgetPromise) return widgetPromise;
    widgetPromise = new Promise(function (resolve, reject) {
      var holder = document.createElement("div");
      holder.id = "gt-holder";
      holder.setAttribute("aria-hidden", "true");
      document.body.appendChild(holder);
      window.__kapwaTranslateInit = function () {
        new window.google.translate.TranslateElement(
          { pageLanguage: "en", autoDisplay: false },
          "gt-holder"
        );
        resolve();
      };
      var s = document.createElement("script");
      s.src = "https://translate.google.com/translate_a/element.js?cb=__kapwaTranslateInit";
      s.async = true;
      s.onerror = function () { widgetPromise = null; reject(new Error("Google Translate could not load")); };
      document.head.appendChild(s);
    });
    return widgetPromise;
  }
  function whenCombo(cb, tries) {
    var combo = document.querySelector("#gt-holder select.goog-te-combo");
    if (combo) return cb(combo);
    if ((tries || 0) > 60) return;
    setTimeout(function () { whenCombo(cb, (tries || 0) + 1); }, 100);
  }

  function translateTo(code) {
    if (code === "en") {
      // Google can't cleanly undo a translation in place, so clear and reload.
      setCookie(null);
      location.reload();
      return;
    }
    setCookie("/en/" + code);
    setStatus("loading");
    loadWidget().then(function () {
      whenCombo(function (combo) {
        combo.value = code;
        combo.dispatchEvent(new Event("change"));
        setStatus("done");
      });
    }).catch(function () {
      setStatus("error");
    });
  }

  /* ---------- the picker ---------- */
  var pickers = [];
  function buildPicker(host) {
    var wrap = document.createElement("label");
    wrap.className = "lang notranslate";
    wrap.setAttribute("translate", "no");
    wrap.title = "Read this page in another language (machine translation by Google)";
    wrap.innerHTML =
      '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.6 2.6 3.9 5.6 3.9 9s-1.3 6.4-3.9 9c-2.6-2.6-3.9-5.6-3.9-9S9.4 5.6 12 3z"/></svg>' +
      '<span class="lang-code"></span>' +
      '<span class="sr-only">Language</span>';
    var select = document.createElement("select");
    select.setAttribute("aria-label", "Translate this page");
    LANGS.forEach(function (l) {
      var o = document.createElement("option");
      o.value = l[0];
      o.textContent = l[1];
      select.appendChild(o);
    });
    select.addEventListener("change", function () { translateTo(select.value); });
    wrap.appendChild(select);
    host.appendChild(wrap);
    pickers.push({ select: select, code: wrap.querySelector(".lang-code"), wrap: wrap });
  }
  function syncPickers() {
    var lang = currentLang();
    pickers.forEach(function (p) {
      p.select.value = NAMES[lang] ? lang : "en";
      p.code.textContent = (lang === "en" ? "EN" : lang.split("-")[0].toUpperCase());
      p.wrap.classList.toggle("is-translated", lang !== "en");
    });
  }
  function setStatus(state) {
    pickers.forEach(function (p) { p.wrap.dataset.state = state; });
    if (state === "done" || state === "error") syncPickers();
    if (state === "error") showNote("Translation couldn't load. Check your connection and try again.");
  }

  /* ---------- a gentle suggestion in the visitor's own language ---------- */
  function browserMatch() {
    var prefs = navigator.languages || [navigator.language || ""];
    for (var i = 0; i < prefs.length; i++) {
      var p = (prefs[i] || "").toLowerCase();
      if (!p || p.indexOf("en") === 0) return null; // they already prefer English
      if (p === "zh-tw" || p === "zh-hk" || p === "zh-hant") return "zh-TW";
      if (p.indexOf("zh") === 0) return "zh-CN";
      if (p.indexOf("fil") === 0) return "tl";
      if (p.indexOf("iw") === 0) return "he";
      var base = p.split("-")[0];
      if (NAMES[base]) return base;
    }
    return null;
  }
  function dismissed() {
    try { return localStorage.getItem("kapwa-lang-dismissed") === "1"; } catch (e) { return false; }
  }
  function remember() {
    try { localStorage.setItem("kapwa-lang-dismissed", "1"); } catch (e) {}
  }

  var toast = null;
  function showNote(text) {
    closeToast();
    toast = document.createElement("div");
    toast.className = "lang-toast notranslate";
    toast.setAttribute("translate", "no");
    toast.setAttribute("role", "status");
    var p = document.createElement("p");
    p.textContent = text;
    var close = document.createElement("button");
    close.className = "lang-toast-close";
    close.setAttribute("aria-label", "Close");
    close.textContent = "×";
    close.addEventListener("click", closeToast);
    toast.appendChild(p);
    toast.appendChild(close);
    document.body.appendChild(toast);
  }
  function suggest(code) {
    closeToast();
    toast = document.createElement("div");
    toast.className = "lang-toast notranslate";
    toast.setAttribute("translate", "no");
    toast.setAttribute("role", "dialog");
    toast.setAttribute("aria-label", "Translate this page");
    toast.innerHTML =
      '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.6 2.6 3.9 5.6 3.9 9s-1.3 6.4-3.9 9c-2.6-2.6-3.9-5.6-3.9-9S9.4 5.6 12 3z"/></svg>';
    var body = document.createElement("div");
    body.className = "lang-toast-body";
    var title = document.createElement("p");
    title.className = "lang-toast-title";
    title.textContent = "Read this page in " + NAMES[code] + "?";
    var small = document.createElement("p");
    small.className = "lang-toast-small";
    small.textContent = "Automatic translation by Google. It may contain mistakes.";
    var actions = document.createElement("div");
    actions.className = "lang-toast-actions";
    var yes = document.createElement("button");
    yes.className = "btn";
    yes.textContent = NAMES[code];
    yes.addEventListener("click", function () { remember(); closeToast(); translateTo(code); syncPickers(); });
    var no = document.createElement("button");
    no.className = "btn-link";
    no.textContent = "Keep English";
    no.addEventListener("click", function () { remember(); closeToast(); });
    actions.appendChild(yes);
    actions.appendChild(no);
    body.appendChild(title);
    body.appendChild(small);
    body.appendChild(actions);
    toast.appendChild(body);
    document.body.appendChild(toast);
  }
  function closeToast() {
    if (toast) { toast.remove(); toast = null; }
  }

  /* ---------- start ---------- */
  document.querySelectorAll("[data-lang-picker]").forEach(buildPicker);
  syncPickers();

  var lang = currentLang();
  if (lang !== "en") {
    // they chose a language earlier: translate this page too
    loadWidget().catch(function () { setStatus("error"); });
  } else if (!dismissed()) {
    var match = browserMatch();
    if (match) setTimeout(function () { suggest(match); }, 1800);
  }
})();
