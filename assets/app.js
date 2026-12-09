/* Guía Dev Jr — tablero + lecciones: vistas, pestañas, checks, notas, autoevaluaciones y progreso (localStorage) */
(function () {
  'use strict';
  var KEY = 'guiaDevJr.v1';
  var state = load();

  function load() {
    var s;
    try { s = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { s = {}; }
    s.c = s.c || {}; s.n = s.n || {}; s.qa = s.qa || {}; s.qs = s.qs || {}; s.tab = s.tab || {};
    return s;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function scopeOf(node) { var s = node.closest('[data-scope]'); return s ? s.dataset.scope : 'otros'; }
  function toast(msg) {
    var t = $('#toast'); t.textContent = msg; t.hidden = false;
    clearTimeout(toast.timer); toast.timer = setTimeout(function () { t.hidden = true; }, 2200);
  }

  var phases = $all('.phase');
  function phaseTitle(ph) { return $('.phase-title h3', ph).textContent; }
  function phaseNum(ph) { return $('.num', ph).textContent; }

  /* ---------- Checks ---------- */
  var counters = {};
  $all('ul.check > li').forEach(function (li) {
    var scope = scopeOf(li);
    counters[scope] = (counters[scope] || 0) + 1;
    var k = scope + ':c' + counters[scope];
    var label = el('label'); var cb = el('input'); var span = el('span');
    cb.type = 'checkbox'; cb.checked = !!state.c[k];
    while (li.firstChild) span.appendChild(li.firstChild);
    label.appendChild(cb); label.appendChild(span); li.appendChild(label);
    li.dataset.k = k; li.classList.toggle('done', cb.checked);
    cb.addEventListener('change', function () {
      if (cb.checked) state.c[k] = 1; else delete state.c[k];
      li.classList.toggle('done', cb.checked); save(); updateProgress();
    });
  });

  /* ---------- Notas ---------- */
  $all('.notes').forEach(function (box) {
    var k = box.dataset.note;
    var label = el('label', null, '✎ Mis notas <span class="saved">guardado</span>');
    var ta = el('textarea');
    ta.placeholder = 'Dudas, links útiles, errores que resolviste, qué te costó…';
    ta.value = state.n[k] || '';
    var saved = $('.saved', label); var timer;
    ta.addEventListener('input', function () {
      state.n[k] = ta.value; clearTimeout(timer);
      timer = setTimeout(function () { save(); updateProgress(); saved.classList.add('on'); setTimeout(function () { saved.classList.remove('on'); }, 1200); }, 400);
    });
    label.htmlFor = ta.id = 'nota-' + k;
    box.appendChild(label); box.appendChild(ta);
  });

  /* ---------- Autoevaluaciones ---------- */
  $all('.quiz').forEach(function (quiz) {
    var scope = scopeOf(quiz);
    $('h4', quiz).appendChild(el('span', 'quiz-score'));
    $all('ol > li', quiz).forEach(function (li, i) {
      var k = scope + ':q' + (i + 1);
      var ans = $('.ans', li);
      var ta = el('textarea'); ta.rows = 2; ta.placeholder = 'Escribí tu respuesta antes de mirar la correcta…';
      ta.value = state.qa[k] || '';
      ta.addEventListener('input', function () { state.qa[k] = ta.value; save(); });
      var actions = el('div', 'quiz-actions');
      var show = btn('Ver respuesta', 'show'), ok = btn('✓ La sabía', 'ok'), rev = btn('↻ A repasar', 'rev');
      ok.hidden = rev.hidden = true;
      actions.appendChild(show); actions.appendChild(ok); actions.appendChild(rev);
      li.insertBefore(ta, ans); li.insertBefore(actions, ans);
      function paint() { ok.classList.toggle('on', state.qs[k] === 'ok'); rev.classList.toggle('on', state.qs[k] === 'rev'); }
      function reveal(on) { ans.classList.toggle('show', on); show.textContent = on ? 'Ocultar respuesta' : 'Ver respuesta'; ok.hidden = rev.hidden = !on; }
      show.addEventListener('click', function () { reveal(!ans.classList.contains('show')); });
      ok.addEventListener('click', function () { grade('ok'); });
      rev.addEventListener('click', function () { grade('rev'); });
      function grade(v) { if (state.qs[k] === v) delete state.qs[k]; else state.qs[k] = v; save(); paint(); updateProgress(); }
      if (state.qs[k]) reveal(true);
      paint(); li.dataset.q = k;
    });
  });
  function btn(text, cls) { var b = el('button', cls); b.type = 'button'; b.textContent = text; return b; }

  /* ---------- Respuestas para imprimir ---------- */
  var ap = $('#answersPrint');
  $all('.quiz').forEach(function (quiz) {
    var ph = quiz.closest('.phase');
    ap.appendChild(el('h3', null, esc(phaseNum(ph) + ' · ' + phaseTitle(ph))));
    var ol = el('ol');
    $all('.ans', quiz).forEach(function (a) { ol.appendChild(el('li', null, a.innerHTML)); });
    ap.appendChild(ol);
  });

  /* ---------- Lecciones: video destacado, pestañas y paginador ---------- */
  var TABS = [['aprender', 'Aprender'], ['videos', 'Videos'], ['practicar', 'Practicar'], ['notas', 'Notas']];
  phases.forEach(function (ph, i) {
    var body = $('.phase-body', ph);
    var panels = {};
    TABS.forEach(function (t) { panels[t[0]] = el('div', 'panel'); panels[t[0]].dataset.panel = t[0]; });

    var top = $('.videos li.top a', ph) || $('.videos li a', ph);
    if (top) panels.aprender.appendChild(featured(top));
    [$('.cols', ph), $('.ia-tip', ph), $('.done-when', ph)].forEach(function (n) { if (n) panels.aprender.appendChild(n); });
    if ($('.videos', ph)) panels.videos.appendChild($('.videos', ph));
    if ($('.quiz', ph)) panels.practicar.appendChild($('.quiz', ph));
    if ($('.notes', ph)) panels.notas.appendChild($('.notes', ph));

    var bar = el('div', 'tabs'); bar.setAttribute('role', 'tablist');
    TABS.forEach(function (t) {
      var b = el('button', 'tab', esc(t[1]) + ' <i></i>'); b.type = 'button'; b.dataset.tab = t[0];
      b.setAttribute('role', 'tab');
      b.addEventListener('click', function () { setTab(ph, t[0]); });
      bar.appendChild(b);
    });
    body.innerHTML = '';
    body.appendChild(bar);
    TABS.forEach(function (t) { body.appendChild(panels[t[0]]); });

    var pager = el('nav', 'pager');
    var prev = phases[i - 1], next = phases[i + 1];
    pager.appendChild(prev ? pagerLink(prev, 'Anterior', 'pv') : pagerRaw('#ia', 'Antes de empezar', 'Programar con IA sin ser vibecoder', 'pv'));
    pager.appendChild(next ? pagerLink(next, 'Siguiente', 'nx') : pagerRaw('#checklist', 'Para cerrar', 'Checklist mínima', 'nx'));
    body.appendChild(pager);

    ph.insertBefore(backLink(), ph.firstChild);
    setTab(ph, state.tab[ph.id] || 'aprender', true);
  });
  function setTab(ph, name, silent) {
    $all('.tab', ph).forEach(function (b) { var on = b.dataset.tab === name; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
    $all('.panel', ph).forEach(function (p) { p.classList.toggle('on', p.dataset.panel === name); });
    if (!silent) { state.tab[ph.id] = name; save(); }
  }
  function pagerLink(ph, label, cls) { return pagerRaw('#' + ph.id, label, phaseNum(ph) + ' · ' + phaseTitle(ph), cls); }
  function pagerRaw(href, label, text, cls) {
    var a = el('a', cls, '<span>' + (cls === 'pv' ? '‹ ' : '') + esc(label) + (cls === 'nx' ? ' ›' : '') + '</span>' + esc(text));
    a.href = href; return a;
  }
  function backLink() { var a = el('a', 'back', '← Tablero'); a.href = '#inicio'; return a; }
  function featured(a) {
    var url = a.href, m = url.match(/[?&]v=([\w-]{6,})/), id = m && m[1];
    var meta = a.parentNode.querySelector('.meta');
    var box = el('div', 'featured');
    var thumb = el('button', 'thumb'); thumb.type = 'button';
    thumb.setAttribute('aria-label', 'Reproducir: ' + a.textContent);
    thumb.innerHTML = '<img src="https://i.ytimg.com/vi/' + id + '/hqdefault.jpg" alt=""><span class="play"></span>';
    thumb.addEventListener('click', function () {
      if ($('iframe', thumb)) return;
      thumb.innerHTML = '<iframe src="https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&rel=0" title="' + esc(a.textContent) +
        '" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>';
    });
    var info = el('div', 'featured-info',
      '<span class="next-tag">Empezá por acá · video recomendado</span><b>' + esc(a.textContent) + '</b>' +
      '<div class="fmeta">' + esc(meta ? meta.textContent : '') + '</div>' +
      '<a class="ext" href="' + esc(url) + '" target="_blank" rel="noopener">Abrir en YouTube ↗</a>');
    box.appendChild(thumb); box.appendChild(info);
    return box;
  }

  /* Páginas sueltas: link para volver */
  $all('.block.page').forEach(function (s) { s.insertBefore(backLink(), s.firstChild); });

  /* ---------- Tablero ---------- */
  var grid = $('#phaseGrid');
  phases.forEach(function (ph) {
    var badge = $('.ia-badge', ph);
    var a = el('a', 'phase-card',
      '<div class="pc-top"><span class="pc-num">' + esc(phaseNum(ph)) + '</span><span class="next-tag" hidden>Seguís acá</span></div>' +
      '<span class="pc-title">' + esc(phaseTitle(ph)) + '</span>' +
      '<span class="pc-when">' + esc($('.when', ph).textContent) + '</span>' +
      '<div class="pc-foot"><span class="ia-badge ' + (badge ? badge.className.replace('ia-badge', '').trim() : '') + '">' + esc(badge ? badge.textContent : '') + '</span>' +
      '<div class="bar"><div class="fill"></div></div><span class="pc-pct">0%</span></div>');
    a.href = '#' + ph.id; a.dataset.card = ph.id;
    grid.appendChild(a);
  });

  /* ---------- Progreso ---------- */
  function scopeStats(scope) {
    var root = document.querySelector('[data-scope="' + scope + '"]');
    var checks = $all('ul.check > li', root), qs = $all('.quiz li[data-q]', root);
    return {
      done: checks.filter(function (li) { return state.c[li.dataset.k]; }).length + qs.filter(function (li) { return state.qs[li.dataset.q] === 'ok'; }).length,
      total: checks.length + qs.length
    };
  }
  function pct(st) { return st.total ? Math.round(st.done / st.total * 100) : 0; }
  function updateProgress() {
    var all = { done: 0, total: 0 }, nextPh = null;
    $all('[data-scope]').forEach(function (sec) {
      var scope = sec.dataset.scope, st = scopeStats(scope), p = pct(st);
      all.done += st.done; all.total += st.total;
      $all('.phase-pct[data-prog="' + scope + '"]').forEach(function (e) { e.style.setProperty('--p', p); e.textContent = p + '%'; });
      var card = $('[data-card="' + scope + '"]');
      if (card) {
        var f = $('.fill', card); if (f) f.style.width = p + '%';
        var t = $('.pc-pct', card) || $('.lc-pct', card); if (t) t.textContent = p ? p + '%' : (card.classList.contains('phase-card') ? '0%' : '');
        card.classList.toggle('done', p === 100);
      }
      if (sec.classList.contains('phase')) {
        if (!nextPh && p < 100) nextPh = sec;
        var learn = $('.panel[data-panel="aprender"] .cols', sec), vids = $('.panel[data-panel="videos"]', sec), quiz = $('.quiz', sec);
        var c1 = $all('ul.check > li', learn), c2 = $all('ul.check > li', vids), qs = $all('li[data-q]', quiz);
        var cnt = function (arr) { return arr.filter(function (li) { return state.c[li.dataset.k]; }).length + '/' + arr.length; };
        var okq = qs.filter(function (li) { return state.qs[li.dataset.q] === 'ok'; }).length;
        $('.tab[data-tab="aprender"] i', sec).textContent = cnt(c1);
        $('.tab[data-tab="videos"] i', sec).textContent = cnt(c2);
        $('.tab[data-tab="practicar"] i', sec).textContent = okq + '/' + qs.length;
        $('.tab[data-tab="notas"] i', sec).textContent = (state.n[scope] || '').trim() ? '✎' : '';
        $('.tab[data-tab="notas"] i', sec).hidden = !(state.n[scope] || '').trim();
        $('.quiz-score', sec).textContent = okq + '/' + qs.length + ' sabidas';
      }
    });
    $all('.phase-card').forEach(function (c) {
      var isNext = nextPh && c.dataset.card === nextPh.id, tag = $('.next-tag', c);
      c.classList.toggle('next', !!isNext); tag.hidden = !isNext;
      tag.textContent = all.done > 0 ? 'Seguís acá' : 'Empezá acá';
    });
    var cont = $('#continueBtn');
    if (nextPh) {
      var started = all.done > 0;
      cont.href = '#' + nextPh.id;
      cont.textContent = (started ? 'Seguir con ' : 'Empezar por ') + phaseNum(nextPh) + ' · ' + phaseTitle(nextPh) + ' →';
    } else { cont.href = '#checklist'; cont.textContent = 'Roadmap completo: ir a la checklist →'; }
    var g = pct(all);
    $('#globalFill').style.width = g + '%'; $('#globalPct').textContent = g + '%'; $('#heroPct').textContent = g + '%';
  }

  /* ---------- Vistas ---------- */
  var views = $all('[data-view]');
  function route() {
    var id = location.hash.slice(1) || 'inicio';
    var known = views.some(function (v) { return v.dataset.view === id; });
    if (!known) { var t = document.getElementById(id); var v = t && t.closest('[data-view]'); id = v ? v.dataset.view : 'inicio'; }
    if (id === 'respuestas') id = 'inicio';
    views.forEach(function (v) { v.hidden = v.dataset.view !== id; });
    document.body.dataset.current = id;
    var crumb = $('#crumb'), view = document.getElementById(id);
    if (id === 'inicio' || !view) crumb.innerHTML = '';
    else {
      var name = view.classList.contains('phase') ? phaseNum(view) + ' · ' + phaseTitle(view) : $('h2', view).textContent;
      crumb.innerHTML = '<span>/</span><a href="#inicio">Tablero</a><span>/</span><b>' + esc(name) + '</b>';
    }
    document.title = (id === 'inicio' ? '' : crumb.textContent.split('/').pop().trim() + ' · ') + 'Guía Dev Jr';
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', route);
  route();
  updateProgress();

  /* ---------- Copiar prompts ---------- */
  $all('.prompt').forEach(function (p) {
    var b = btn('Copiar', 'copy-btn');
    b.addEventListener('click', function () {
      var text = $('p', p).textContent;
      (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(
        function () { b.textContent = '¡Copiado!'; setTimeout(function () { b.textContent = 'Copiar'; }, 1400); },
        function () { toast('No se pudo copiar: seleccioná el texto a mano.'); });
    });
    p.appendChild(b);
  });

  /* ---------- Glosario ---------- */
  var gs = $('#glossSearch');
  if (gs) gs.addEventListener('input', function () {
    var q = gs.value.trim().toLowerCase();
    $all('.glossary > div').forEach(function (d) { d.hidden = q && d.textContent.toLowerCase().indexOf(q) === -1; });
  });

  /* ---------- Tema y menú ---------- */
  $('#themeBtn').addEventListener('click', function () {
    var t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = t; localStorage.setItem('guiaDevJr.theme', t);
  });
  var pop = $('#morePop');
  $('#moreBtn').addEventListener('click', function (e) { e.stopPropagation(); pop.hidden = !pop.hidden; });
  document.addEventListener('click', function (e) { if (!pop.contains(e.target)) pop.hidden = true; });
  $('#exportBtn').addEventListener('click', function () {
    var blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    var a = el('a'); a.href = URL.createObjectURL(blob);
    a.download = 'progreso-guia-dev-jr-' + new Date().toISOString().slice(0, 10) + '.json';
    a.click(); URL.revokeObjectURL(a.href); pop.hidden = true; toast('Progreso exportado.');
  });
  $('#importInput').addEventListener('change', function (e) {
    var f = e.target.files[0]; if (!f) return;
    f.text().then(function (txt) {
      var data = JSON.parse(txt);
      if (!data || typeof data !== 'object' || !data.c) throw new Error('formato');
      localStorage.setItem(KEY, JSON.stringify(data)); location.reload();
    }).catch(function () { toast('Ese archivo no parece un progreso exportado de esta guía.'); });
  });
  $('#resetBtn').addEventListener('click', function () {
    if (confirm('¿Borrar todo tu progreso y tus notas de este navegador? No se puede deshacer (salvo que tengas un archivo exportado).')) {
      localStorage.removeItem(KEY); location.reload();
    }
  });
})();
