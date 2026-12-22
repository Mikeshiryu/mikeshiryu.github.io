/* Movimento do site. Sem biblioteca. Quem pede menos movimento no sistema vê tudo parado. */
(function () {
  var raiz = document.documentElement, $ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var guardado = null; try { guardado = localStorage.getItem("movimento"); } catch (e) {}
  var menos = matchMedia("(prefers-reduced-motion: reduce)");
  var move = guardado ? guardado === "sim" : !menos.matches;
  raiz.classList.toggle("move", move);
  raiz.classList.toggle("parado", !move);

  // menu do celular
  var bm = document.querySelector(".nav__botao"), lista = document.querySelector(".nav__lista");
  if (bm && lista) {
    var abre = function (v) { bm.setAttribute("aria-expanded", v); lista.classList.toggle("aberta", v); bm.textContent = v ? "Fechar" : "Menu"; };
    bm.addEventListener("click", function () { abre(bm.getAttribute("aria-expanded") !== "true"); });
    lista.addEventListener("click", function (e) { if (e.target.closest("a")) abre(false); });
    addEventListener("keydown", function (e) { if (e.key === "Escape" && bm.getAttribute("aria-expanded") === "true") { abre(false); bm.focus(); } });
  }

  // pausar movimento
  $(".pausa").forEach(function (b) {
    b.hidden = false; b.textContent = move ? "Pausar movimento" : "Ligar movimento";
    b.addEventListener("click", function () { try { localStorage.setItem("movimento", move ? "nao" : "sim"); } catch (e) {} location.reload(); });
  });

  // filmes das demonstrações: só carregam e tocam quando aparecem
  var filmes = $("video[data-src]");
  if (move && filmes.length && "IntersectionObserver" in window) {
    var vf = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        var v = e.target;
        if (e.isIntersecting) {
          if (!v.src) { v.src = v.dataset.src; v.addEventListener("playing", function () { v.classList.add("tocando"); }, { once: true }); }
          var p = v.play(); if (p && p.catch) p.catch(function () {});
        } else if (v.src) v.pause();
      });
    }, { threshold: .35 });
    filmes.forEach(function (v) { vf.observe(v); });
  }
  if (!move) return;

  // letras separadas para o carimbo; o leitor de tela continua lendo a frase inteira
  $("[data-letras]").forEach(function (t) {
    var i = 0, frase = t.textContent.replace(/\s+/g, " ").trim();
    var separa = function (no) {
      Array.prototype.slice.call(no.childNodes).forEach(function (f) {
        if (f.nodeType === 1) return separa(f);
        if (f.nodeType !== 3) return;
        var frag = document.createDocumentFragment();
        f.textContent.split(/(\s+)/).forEach(function (p) {
          if (!p) return;
          if (/^\s+$/.test(p)) return frag.appendChild(document.createTextNode(" "));
          var w = document.createElement("span"); w.className = "palavra";
          Array.from(p).forEach(function (l) { var s = document.createElement("span"); s.className = "letra"; s.style.setProperty("--i", i++); s.textContent = l; w.appendChild(s); });
          frag.appendChild(w);
        });
        no.replaceChild(frag, f);
      });
    };
    separa(t);
    $(".palavra", t).forEach(function (p) { p.setAttribute("aria-hidden", "true"); });
    var l = document.createElement("span"); l.className = "so-leitor"; l.textContent = frase; t.insertBefore(l, t.firstChild);
  });

  // a tirinha do método anda de lado
  var met = document.querySelector(".metodo[data-preso]"), trilho = met && met.querySelector(".trilho"), sobra = 0;
  var larga = matchMedia("(min-width: 1001px) and (min-height: 600px)");
  var mede = function () {
    if (!met) return;
    met.classList.toggle("metodo--preso", larga.matches);
    if (!larga.matches) { met.style.height = ""; trilho.style.transform = ""; sobra = 0; return; }
    sobra = Math.max(0, trilho.scrollWidth - raiz.clientWidth);
    met.style.height = innerHeight + sobra + "px";
  };
  if (met) {
    met.addEventListener("focusin", function (e) {
      if (!sobra) return;
      var r = e.target.getBoundingClientRect();
      if (r.left < 40 || r.right > innerWidth - 40) scrollBy({ top: r.left - innerWidth / 3, behavior: "instant" });
    });
  }

  // entradas
  var alvos = $("[data-entra],[data-letras],.rosa,.topo__kana");
  var conta = function (el, espera) {
    var alvo = +el.dataset.conta, t0 = performance.now() + espera, dura = 1100;
    var passo = function (t) {
      var k = Math.max(0, Math.min(1, (t - t0) / dura)); k = 1 - Math.pow(1 - k, 4);
      el.textContent = Math.round(alvo * k).toLocaleString("pt-BR") + (el.dataset.fim || "");
      if (k < 1) requestAnimationFrame(passo);
    };
    requestAnimationFrame(passo);
  };
  var ve = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      ve.unobserve(e.target); e.target.classList.add("visto");
      $("[data-conta]", e.target).forEach(function (n) { conta(n, parseInt(e.target.style.getPropertyValue("--d"), 10) || 0); });
    });
  }, { threshold: .12, rootMargin: "0px 0px -6% 0px" });

  // rolagem
  var linha = document.querySelector(".trilha"), fila = document.querySelector(".corre__fila"), antes = scrollY, pede = false;
  var correndo = fila && fila.getAnimations ? fila.getAnimations()[0] : null, volta;
  var rola = function () {
    pede = false;
    if (sobra) {
      var k = Math.min(1, Math.max(0, -met.getBoundingClientRect().top / sobra));
      trilho.style.transform = "translate3d(" + -k * sobra + "px,0,0)";
      met.style.setProperty("--anda", k);
    }
    if (linha) {
      var r = linha.getBoundingClientRect(), q = (innerHeight * .86 - r.top) / (innerHeight * .34);
      linha.style.setProperty("--anda", Math.min(1, Math.max(0, q)));
    }
    if (correndo) {
      correndo.playbackRate = Math.min(7, 1 + Math.abs(scrollY - antes) / 14); antes = scrollY;
      clearTimeout(volta); volta = setTimeout(function () { correndo.playbackRate = 1; }, 160);
    }
  };
  addEventListener("scroll", function () { if (!pede) { pede = true; requestAnimationFrame(rola); } }, { passive: true });

  // o desenho acompanha o mouse de leve
  var topo = document.querySelector(".topo");
  if (topo && matchMedia("(hover: hover)").matches) topo.addEventListener("pointermove", function (e) {
    topo.style.setProperty("--mx", (e.clientX / innerWidth - .5) * 2);
    topo.style.setProperty("--my", (e.clientY / innerHeight - .5) * 2);
  });

  var comeca = function () { mede(); rola(); alvos.forEach(function (a) { ve.observe(a); }); };
  addEventListener("resize", function () { mede(); rola(); });
  addEventListener("load", function () { mede(); rola(); });
  (document.fonts && document.fonts.ready ? Promise.race([document.fonts.ready, new Promise(function (r) { setTimeout(r, 900); })]) : Promise.resolve()).then(comeca);
})();
