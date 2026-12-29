// Ana sayfa: kaydırınca ilerleyen gün, tarayıcıda çalışan widget, stüdyo. Dışarıdan hiçbir şey yüklemez, hiçbir şey göndermez.
(function () {
  "use strict";
  var $ = function (i) { return document.getElementById(i); };
  var sakin = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var ara = function (a, b, k) { return a + (b - a) * k; };
  var kis = function (x, a, b) { return Math.min(b, Math.max(a, x)); };

  /* ------------------------------------------------ gün */
  var gun = $("gun"), serit = $("serit"), tepe = $("tepe"), hava = $("hava"), saat = $("saat"), kay = $("saat-kay"), yazi = $("saat-yazi");
  var anlar = [].slice.call(serit.querySelectorAll(".an")), saatler = anlar.map(function (a) { return +a.dataset.saat; });
  var akar = !sakin && !(innerHeight < 520 && innerWidth > innerHeight);
  var en = 0, boy = 0, bas = 0, yol = 0, durak = 0, x = 0, hedef = 0, gorunur = true;

  function olc() {
    boy = serit.parentNode.clientHeight; en = Math.round(boy * .4803);
    serit.style.setProperty("--en", en + "px"); gun.style.setProperty("--en", en + "px");
    // Dar ekranda ilk karede yazı tek döşemeye sığar: ikinci döşemeden başlanır.
    var dar = innerWidth < en * 1.35; bas = akar && dar ? en : 0;
    serit.querySelector(".karsilama").style.left = (bas + Math.max(24, en * (dar ? .06 : .10))) + "px";
    yol = en * anlar.length - bas - innerWidth;
    if (akar) gun.style.height = (yol + boy) + "px";
    durak = kis(1.5 - innerWidth / en * .5, 0, .6);
  }
  // Dar ekranda her sahne ortaya gelince akış yavaşlar: yazısı ve telefonu yarım kalmasın. Geniş ekranda birkaçı birden görünür, gerek yok.
  function dur(u) { return u - durak * Math.sin(2 * Math.PI * u) / (2 * Math.PI); }
  function yer(p) {                                                        // baş ve son yerinden oynamaz, arada her sahnede bir soluk durulur
    var u0 = (bas + innerWidth / 2) / en - .5, k = yol / en, u = dur(dur(u0 + p * k)) + (1 - p) * (u0 - dur(dur(u0))) + p * (u0 + k - dur(dur(u0 + k)));
    return (u + .5) * en - innerWidth / 2;
  }
  function yerles() {
    var r = gun.getBoundingClientRect(); hedef = kis(-r.top / Math.max(1, yol), 0, 1);
    gorunur = r.bottom > 0; tepe.classList.toggle("asagida", r.bottom < 70);
  }
  function saatte(p) {                                                     // ekranın ortasındaki yerin saati
    var u = (yer(p) + innerWidth / 2) / en - .5, i = kis(Math.floor(u), 0, saatler.length - 2);
    return { s: ara(saatler[i], saatler[i + 1], kis(u - i, 0, 1)), u: u };
  }
  var GOK = [[6, "#c98a9c", "#ffd98a"], [9, "#e8b48c", "#ffe3a0"], [11, "#6fb4e4", "#fff0b8"], [15, "#5a9fd8", "#fff0b8"], [16.7, "#6d8290", "#d8e0e4"], [17.8, "#d9936a", "#ffd08a"], [18.5, "#cf5566", "#ffb26a"], [19.8, "#6b4a96", "#ffcf9a"], [21, "#262f6b", "#fff5dc"], [24, "#141a44", "#fff5dc"]];
  function onalti(c) { return [1, 3, 5].map(function (i) { return parseInt(c.substr(i, 2), 16); }); }
  function karis(a, b, k) { a = onalti(a); b = onalti(b); return "rgb(" + a.map(function (v, i) { return Math.round(ara(v, b[i], k)); }) + ")"; }
  var eskiYazi = "";
  function saatYaz(p) {
    var s = saatte(p).s, d = Math.round(s * 60 / 5) * 5, y = ("0" + Math.floor(d / 60) % 24).slice(-2) + ":" + ("0" + d % 60).slice(-2);
    if (y !== eskiYazi) { yazi.textContent = eskiYazi = y; kay.setAttribute("aria-valuetext", "Saat " + y); }
    if (document.activeElement !== kay || !surukle) kay.value = Math.round(p * 1000);
    var i = 0; while (i < GOK.length - 2 && s > GOK[i + 1][0]) i++;
    var k = kis((s - GOK[i][0]) / (GOK[i + 1][0] - GOK[i][0]), 0, 1), g = s < 19 ? (s - 6) / 13 : (s - 19) / 6;
    saat.style.setProperty("--gokrengi", karis(GOK[i][1], GOK[i + 1][1], k)); saat.style.setProperty("--cisim", karis(GOK[i][2], GOK[i + 1][2], k));
    saat.style.setProperty("--gx", (-13 + 26 * g).toFixed(1) + "px"); saat.style.setProperty("--gy", (11 - 21 * Math.sin(Math.PI * kis(g, 0, 1))).toFixed(1) + "px");
  }
  var surukle = false;
  kay.addEventListener("input", function () { surukle = true; window.scrollTo({ top: gun.offsetTop + kay.value / 1000 * yol, behavior: "instant" }); });
  kay.addEventListener("change", function () { surukle = false; });

  // Havada uçuşanlar: polen, yağmur, ateşböceği. Yerleri manzaraya bağlıdır, onunla birlikte kayar.
  var ctx = hava.getContext("2d"), dpr = 1, P = [], son = 0;
  function tane(tur, a, b, n, f) { for (var i = 0; i < n; i++) P.push(f({ t: tur, x: ara(a, b, Math.random()), y: Math.random(), f: Math.random() * 6.28, h: .5 + Math.random() })); }
  function havaKur() {
    dpr = Math.min(2, devicePixelRatio || 1); hava.width = innerWidth * dpr; hava.height = boy * dpr; P = [];
    tane("polen", 0, 7, 90, function (q) { q.y = .1 + q.y * .75; q.b = .8 + Math.random() * 2.2; return q; });
    tane("yagmur", 6.72, 8.35, 120, function (q) { q.b = 10 + Math.random() * 20; return q; });
    tane("bocek", 10.4, 13, 46, function (q) { q.y = .35 + q.y * .5; q.b = 1 + Math.random() * 1.5; return q; });
  }
  function havaCiz(z, dt) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, innerWidth, boy);
    for (var i = 0; i < P.length; i++) {
      var q = P[i], px = q.x * en - x; if (px < -60 || px > innerWidth + 60) continue;
      if (q.t === "yagmur") {
        q.y += dt * (1.5 + q.h * .8); if (q.y > 1.05) q.y -= 1.15;
        var kenar = kis(Math.min(q.x - 6.72, 8.35 - q.x) / .35, 0, 1); ctx.strokeStyle = "rgba(226,238,248," + (.34 * kenar) + ")"; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.moveTo(px, q.y * boy); ctx.lineTo(px - q.b * .11, q.y * boy + q.b * 1.5); ctx.stroke();
      } else if (q.t === "polen") {
        var a = .30 + .30 * Math.sin(z * .9 * q.h + q.f); ctx.fillStyle = "rgba(255,246,222," + a + ")"; ctx.beginPath(); ctx.arc(px + 22 * Math.sin(z * .25 * q.h + q.f), (q.y + .015 * Math.sin(z * .4 + q.f)) * boy, q.b, 0, 7); ctx.fill();
      } else {
        var g = Math.pow(.5 + .5 * Math.sin(z * 1.3 * q.h + q.f), 3), bx = px + 30 * Math.sin(z * .33 * q.h + q.f), by = (q.y + .03 * Math.sin(z * .47 * q.h + 2 * q.f)) * boy;
        var h = ctx.createRadialGradient(bx, by, 0, bx, by, q.b * 7); h.addColorStop(0, "rgba(255,214,120," + (.95 * g) + ")"); h.addColorStop(.18, "rgba(255,190,90," + (.5 * g) + ")"); h.addColorStop(1, "rgba(255,170,70,0)"); ctx.fillStyle = h; ctx.fillRect(bx - q.b * 7, by - q.b * 7, q.b * 14, q.b * 14);
      }
    }
  }
  var p = 0;
  function kare(ms) {
    var z = ms / 1000, dt = Math.min(.05, z - son); son = z;
    if (gorunur && !document.hidden) {
      p += (hedef - p) * (1 - Math.exp(-dt * 11)); if (Math.abs(hedef - p) < .00004) p = hedef;
      x = yer(p); serit.style.transform = "translate3d(" + -x.toFixed(2) + "px,0,0)"; saatYaz(p); havaCiz(z, dt);
    }
    requestAnimationFrame(kare);
  }
  if (akar) {
    gun.classList.add("akan"); saat.hidden = false; olc(); havaKur(); yerles(); p = hedef;
    addEventListener("scroll", yerles, { passive: true });
    var eskiEn = innerWidth, eskiBoy = boy;
    addEventListener("resize", function () { if (innerWidth === eskiEn && Math.abs(serit.parentNode.clientHeight - eskiBoy) < 2) return; eskiEn = innerWidth; olc(); eskiBoy = boy; havaKur(); yerles(); });
    requestAnimationFrame(kare);
    // Uzaktaki kareler sayfa açıldıktan sonra sırayla gelsin.
    addEventListener("load", function () { anlar.forEach(function (a, i) { setTimeout(function () { a.querySelector("img").loading = "eager"; }, 250 * i); }); });
    // Klavyeyle gezinirken odaklanan söz ekrana gelsin.
  } else { olc(); addEventListener("resize", olc); addEventListener("scroll", yerles, { passive: true }); yerles(); }

  /* ------------------------------------------------ dene: lale kareleri */
  var KARE = 40, resim = [], tuval = $("lale"), c2 = tuval.getContext("2d"), simdi = 0, amac = 0, cizilen = -1, yuklu = false;
  function laleYukle() {
    if (yuklu) return; yuklu = true;
    var sira = [0, 39, 20, 10, 30]; for (var i = 0; i < KARE; i++) if (sira.indexOf(i) < 0) sira.push(i);
    sira.forEach(function (i, n) { setTimeout(function () { var r = new Image(); r.decoding = "async"; r.onload = function () { resim[i] = r; cizilen = -1; laleCiz(); }; r.src = "bahce/lale/" + ("0" + i).slice(-2) + ".webp"; }, n * 12); });
  }
  function laleCiz() {
    var i = Math.round(simdi), b = 0; while (b < KARE && !resim[i - b] && !resim[i + b]) b++;
    var r = resim[i - b] || resim[i + b]; if (!r || cizilen === i && !b) return; cizilen = b ? -1 : i;
    var o = Math.min(tuval.width / r.width, tuval.height / r.height), w = r.width * o, h = r.height * o;
    c2.clearRect(0, 0, tuval.width, tuval.height); c2.drawImage(r, (tuval.width - w) / 2, tuval.height - h, w, h);
  }
  var donuyor = false;
  function lale() { simdi += (amac - simdi) * .085; if (Math.abs(amac - simdi) < .05) simdi = amac; laleCiz(); if (simdi !== amac) requestAnimationFrame(lale); else donuyor = false; }
  function laleGit(k) { amac = k * (KARE - 1); if (sakin) { simdi = amac; laleCiz(); } else if (!donuyor) { donuyor = true; requestAnimationFrame(lale); } }
  if ("IntersectionObserver" in window) new IntersectionObserver(function (e, g) { if (e[0].isIntersecting) { laleYukle(); g.disconnect(); } }, { rootMargin: "1200px" }).observe(tuval); else laleYukle();

  var ADLAR = ["Vitaminler", "Kahvaltı", "Su", "Yüz bakımı", "SPF", "Face yoga"], yapilan = {}, kutu = $("maddeler");
  var DURUM = ["Tomurcuk hazır", "Lalen açılıyor", "Lalen açılıyor", "Yarısı açtı", "Neredeyse açtı", "Neredeyse açtı", "Lalen açtı"];
  function mesaj(k) { return k >= 1 ? "Bugün kendine çok iyi baktın" : k >= .7 ? "Neredeyse tamam, acele yok" : k >= .3 ? "Güzel gidiyorsun" : k > 0 ? "Yavaş da olsa ilerliyorsun" : "Küçük bir adımla başla"; }
  ADLAR.forEach(function (ad, i) {
    var b = document.createElement("button"); b.type = "button"; b.className = "md"; b.setAttribute("role", "checkbox"); b.setAttribute("aria-checked", "false"); b.appendChild(document.createElement("i")); b.appendChild(document.createTextNode(ad));
    b.addEventListener("click", function () { yapilan[i] = !yapilan[i]; b.setAttribute("aria-checked", String(!!yapilan[i])); guncel(); }); kutu.appendChild(b);
  });
  var HAFTA = [2, 3, 1, 4, 2, 3], HARF = ["P", "P", "S", "Ç", "P", "C", "C"], bugun = new Date().getDay(), yedi = $("yedi");
  for (var g = 6; g >= 0; g--) { var s = document.createElement("span"), r = new Image(130, 130); r.alt = ""; r.loading = "lazy"; r.src = "bahce/w/bas-" + (g ? HAFTA[6 - g] : 0) + ".webp"; s.appendChild(r); s.appendChild(document.createTextNode(HARF[(bugun - g + 7) % 7])); if (!g) s.className = "bugun"; yedi.appendChild(s); }
  function guncel() {
    var n = ADLAR.filter(function (_, i) { return yapilan[i]; }).length, k = n / ADLAR.length;
    $("sayi").textContent = n + "/" + ADLAR.length; $("cizgi").style.width = Math.max(3, k * 100) + "%"; $("mesaj").textContent = mesaj(k); $("lale-durum").textContent = DURUM[n]; tuval.setAttribute("aria-label", DURUM[n]);
    yedi.lastChild.firstChild.src = "bahce/w/bas-" + (n ? k >= 1 ? 4 : k >= .67 ? 3 : k >= .34 ? 2 : 1 : 0) + ".webp"; $("b-soz").textContent = (n ? 7 : 6) + " gün rutinine sadık kaldın"; laleGit(k);
  }
  var ml = 0;
  function suYaz() { $("su-sayi").textContent = (ml / 1000).toLocaleString("tr-TR"); $("nil").src = "bahce/w/nilufer-" + Math.min(8, Math.round(ml / 250)) + ".webp"; }
  $("su-ekle").addEventListener("click", function () { ml = ml >= 2000 ? 0 : ml + 250; suYaz(); });
  $("bastan").addEventListener("click", function () { yapilan = {}; ml = 0; [].forEach.call(kutu.children, function (b) { b.setAttribute("aria-checked", "false"); }); guncel(); suYaz(); });
  guncel(); suYaz();

  /* ------------------------------------------------ sondaki film: yaklaşınca yüklenir; hareket ya da veri kısıtlıysa resmi kalır */
  var film = $("film"), filmDugme = $("film-dur"), elle = false, tasarruf = navigator.connection && navigator.connection.saveData;
  if (!sakin && !tasarruf && "IntersectionObserver" in window) {
    new IntersectionObserver(function (e) {
      if (!e[0].isIntersecting) { film.pause(); return; }
      if (!film.src) { film.src = innerWidth < 700 ? "bahce/film-k.mp4" : "bahce/film.mp4"; filmDugme.hidden = false; }
      if (!elle) film.play().catch(function () {});
    }, { rootMargin: "500px" }).observe(film);
    filmDugme.addEventListener("click", function () { elle = !film.paused; if (elle) film.pause(); else film.play(); });
    ["play", "pause"].forEach(function (o) { film.addEventListener(o, function () { filmDugme.classList.toggle("durdu", film.paused); filmDugme.setAttribute("aria-label", film.paused ? "Filmi oynat" : "Filmi durdur"); }); });
  }

  /* ------------------------------------------------ stüdyo: uygulamadaki renkler (Shared/WidgetDesign.swift) */
  var TEMA = [["Krem", "#fbf6f0", "#4a3b3a", "#6b5653", "#b88e95"], ["Pudra", "#f9e6e7", "#4a3b3a", "#6b5653", "#b88e95"], ["Adaçayı", "#eaf1e6", "#3f4a3d", "#66735f", "#93a68e"], ["Lavanta", "#efeaf8", "#463b55", "#6e6380", "#a597bd"], ["Bej", "#f5ede2", "#4a3b3a", "#6b5653", "#bfa58c"], ["Beyaz", "#ffffff", "#4a3b3a", "#6b5653", "#b88e95"], ["Gece", "#2b2326", "#f6ede6", "#c9b6b0", "#8f7a7c"], ["Kakao", "#4a3b3a", "#fbf1e8", "#d8c3b8", "#a48a84"]];
  var RENK = [["Gül", "#d9808f", "#8c4a57", "rose"], ["Lavanta", "#9c86c4", "#6f5a99", "lavender"], ["Adaçayı", "#7e9a7a", "#56704f", "sage"], ["Altın", "#d9a441", "#9c6e1c", "gold"], ["Bordo", "#a34b5c", "#6e2c3a", "burgundy"], ["Mercan", "#e88a6f", "#b05a41", "coral"]];
  var YAZI = [["Nazik", "var(--iri)", "var(--govde)"], ["Yuvarlak", "var(--govde)", "var(--govde)"], ["Serif", "var(--iri)", "var(--iri)"], ["Sade", "system-ui, sans-serif", "system-ui, sans-serif"]];
  var v = $("vitrin"), sec = { t: 0, r: 0, y: 0 };
  function uygula() {
    var t = TEMA[sec.t], r = RENK[sec.r], y = YAZI[sec.y], koyu = sec.t > 5;
    [].forEach.call(v.querySelectorAll(".widget"), function (w) { var s = w.style; s.setProperty("--w-zemin", t[1]); s.setProperty("--w-yazi", t[2]); s.setProperty("--w-soluk", t[3]); s.setProperty("--w-iz", t[4]); s.setProperty("--w-renk", r[1]); s.setProperty("--w-dugme", koyu ? r[1] : r[2]); s.setProperty("--w-baslik", y[1]); s.setProperty("--w-govde", y[2]); });
    $("v-cicek").src = "bahce/w/lale-" + r[3] + ".webp";
  }
  function dugmeler(yer, L, k, renkli) {
    L.forEach(function (o, i) {
      var b = document.createElement("button"); b.type = "button"; b.setAttribute("aria-pressed", String(i === sec[k]));
      if (renkli) { b.style.setProperty("--r", o[1]); b.setAttribute("aria-label", o[0]); b.title = o[0]; } else { b.textContent = o[0]; b.style.fontFamily = o[1]; }
      b.addEventListener("click", function () { sec[k] = i; [].forEach.call($(yer).children, function (q, j) { q.setAttribute("aria-pressed", String(j === i)); }); uygula(); }); $(yer).appendChild(b);
    });
  }
  dugmeler("temalar", TEMA, "t", true); dugmeler("renkler", RENK, "r", true); dugmeler("yazilar", YAZI, "y", false); uygula();
})();
