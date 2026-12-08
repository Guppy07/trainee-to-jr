/* Guía Dev Jr — interactividad: checks, notas, autoevaluaciones y progreso (todo en localStorage) */
(function () {
  'use strict';
  var KEY = 'guiaDevJr.v1';
  var state = load();

  function load() {
    var s;
    try { s = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { s = {}; }
    s.c = s.c || {}; s.n = s.n || {}; s.qa = s.qa || {}; s.qs = s.qs || {}; s.open = s.open || {};
    return s;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function scopeOf(el) { var s = el.closest('[data-scope]'); return s ? s.dataset.scope : 'otros'; }
  function toast(msg) {
    var t = $('#toast'); t.textContent = msg; t.hidden = false;
    clearTimeout(toast.timer); toast.timer = setTimeout(function () { t.hidden = true; }, 2200);
  }

  /* ---------- Checks ---------- */
  var counters = {};
  $all('ul.check > li').forEach(function (li) {
    var scope = scopeOf(li);
    counters[scope] = (counters[scope] || 0) + 1;
    var k = scope + ':c' + counters[scope];
    var label = document.createElement('label');
    var cb = document.createElement('input');
    cb.type = 'checkbox'; cb.checked = !!state.c[k];
    var span = document.createElement('span');
    while (li.firstChild) span.appendChild(li.firstChild);
    label.appendChild(cb); label.appendChild(span); li.appendChild(label);
    li.dataset.k = k; li.classList.toggle('done', cb.checked);
    cb.addEventListener('change', function () {
      if (cb.checked) state.c[k] = 1; else delete state.c[k];
      li.classList.toggle('done', cb.checked);
      save(); updateProgress();
    });
  });

  /* ---------- Notas ---------- */
  $all('.notes').forEach(function (box) {
    var k = box.dataset.note;
    var label = document.createElement('label');
    label.innerHTML = '✎ Mis notas <span class="saved">guardado</span>';
    var ta = document.createElement('textarea');
    ta.placeholder = 'Dudas, links útiles, errores que resolviste, qué te costó…';
    ta.value = state.n[k] || '';
    var saved = label.querySelector('.saved'); var timer;
    ta.addEventListener('input', function () {
      state.n[k] = ta.value; clearTimeout(timer);
      timer = setTimeout(function () { save(); saved.classList.add('on'); setTimeout(function () { saved.classList.remove('on'); }, 1200); }, 400);
    });
    label.htmlFor = ta.id = 'nota-' + k;
    box.appendChild(label); box.appendChild(ta);
  });

  /* ---------- Autoevaluaciones ---------- */
  $all('.quiz').forEach(function (quiz) {
    var scope = scopeOf(quiz);
    var score = document.createElement('span'); score.className = 'quiz-score';
    $('h4', quiz).appendChild(score);
    $all('ol > li', quiz).forEach(function (li, i) {
      var k = scope + ':q' + (i + 1);
      var ans = $('.ans', li);
      var ta = document.createElement('textarea');
      ta.rows = 2; ta.placeholder = 'Escribí tu respuesta antes de mirar la correcta…';
      ta.value = state.qa[k] || '';
      ta.addEventListener('input', function () { state.qa[k] = ta.value; save(); });
      var actions = document.createElement('div'); actions.className = 'quiz-actions';
      var show = btn('Ver respuesta', 'show');
      var ok = btn('✓ La sabía', 'ok');
      var rev = btn('↻ A repasar', 'rev');
      ok.hidden = rev.hidden = true;
      actions.appendChild(show); actions.appendChild(ok); actions.appendChild(rev);
      li.insertBefore(ta, ans); li.insertBefore(actions, ans);

      function paint() {
        ok.classList.toggle('on', state.qs[k] === 'ok');
        rev.classList.toggle('on', state.qs[k] === 'rev');
      }
      function reveal(on) {
        ans.classList.toggle('show', on);
        show.textContent = on ? 'Ocultar respuesta' : 'Ver respuesta';
        ok.hidden = rev.hidden = !on;
      }
      show.addEventListener('click', function () { reveal(!ans.classList.contains('show')); });
      ok.addEventListener('click', function () { setGrade('ok'); });
      rev.addEventListener('click', function () { setGrade('rev'); });
      function setGrade(v) {
        if (state.qs[k] === v) delete state.qs[k]; else state.qs[k] = v;
        save(); paint(); updateProgress();
      }
      if (state.qs[k]) reveal(true);
      paint();
      li.dataset.q = k;
    });
  });
  function btn(text, cls) { var b = document.createElement('button'); b.type = 'button'; b.textContent = text; b.className = cls; return b; }

  /* ---------- Respuestas para imprimir ---------- */
  var ap = $('#answersPrint');
  $all('.quiz').forEach(function (quiz) {
    var phase = quiz.closest('.phase');
    var h = document.createElement('h3');
    h.textContent = $('.num', phase).textContent + ' · ' + $('.phase-title h3', phase).textContent;
    var ol = document.createElement('ol');
    $all('.ans', quiz).forEach(function (a) { var li = document.createElement('li'); li.innerHTML = a.innerHTML; ol.appendChild(li); });
    ap.appendChild(h); ap.appendChild(ol);
  });

  /* ---------- Fases plegables ---------- */
  var phases = $all('.phase');
  phases.forEach(function (ph, i) {
    var open = ph.id in state.open ? state.open[ph.id] : i === 0;
    ph.classList.toggle('collapsed', !open);
    $('.phase-head', ph).addEventListener('click', function () { setOpen(ph, ph.classList.contains('collapsed')); });
  });
  function setOpen(ph, open) { ph.classList.toggle('collapsed', !open); state.open[ph.id] = open; save(); }
  function openFromHash() {
    var el = location.hash && document.getElementById(location.hash.slice(1));
    if (el && el.classList.contains('phase') && el.classList.contains('collapsed')) setOpen(el, true);
  }
  window.addEventListener('hashchange', openFromHash); openFromHash();

  /* ---------- Progreso ---------- */
  function scopeStats(scope) {
    var checks = $all('[data-scope="' + scope + '"] ul.check > li');
    var qs = $all('[data-scope="' + scope + '"] .quiz li[data-q]');
    var done = checks.filter(function (li) { return state.c[li.dataset.k]; }).length +
               qs.filter(function (li) { return state.qs[li.dataset.q] === 'ok'; }).length;
    return { done: done, total: checks.length + qs.length };
  }
  function updateProgress() {
    var all = { done: 0, total: 0 };
    $all('[data-scope]').forEach(function (sec) {
      var st = scopeStats(sec.dataset.scope);
      all.done += st.done; all.total += st.total;
      var pct = st.total ? Math.round(st.done / st.total * 100) : 0;
      $all('[data-prog="' + sec.dataset.scope + '"]').forEach(function (el) {
        if (el.classList.contains('phase-pct')) { el.style.setProperty('--p', pct); el.textContent = pct + '%'; }
        else { el.textContent = pct ? pct + '%' : ''; el.classList.toggle('full', pct === 100); }
      });
      var quiz = $('.quiz', sec);
      if (quiz) {
        var lis = $all('li[data-q]', quiz);
        var ok = lis.filter(function (li) { return state.qs[li.dataset.q] === 'ok'; }).length;
        $('.quiz-score', quiz).textContent = ok + '/' + lis.length + ' sabidas';
      }
    });
    var g = all.total ? Math.round(all.done / all.total * 100) : 0;
    $('#globalFill').style.width = g + '%';
    $('#globalPct').textContent = g + '%';
    $('#heroPct').textContent = g + '%';
  }
  updateProgress();

  /* ---------- Copiar prompts ---------- */
  $all('.prompt').forEach(function (p) {
    var b = document.createElement('button'); b.className = 'copy-btn'; b.type = 'button'; b.textContent = 'Copiar';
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

  /* ---------- Tema, menú, navegación ---------- */
  $('#themeBtn').addEventListener('click', function () {
    var t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = t; localStorage.setItem('guiaDevJr.theme', t);
  });
  var pop = $('#morePop');
  $('#moreBtn').addEventListener('click', function (e) { e.stopPropagation(); pop.hidden = !pop.hidden; });
  document.addEventListener('click', function (e) { if (!pop.contains(e.target)) pop.hidden = true; });
  $('#menuBtn').addEventListener('click', function () { document.body.classList.toggle('nav-open'); });
  $all('.sidebar a').forEach(function (a) { a.addEventListener('click', function () { document.body.classList.remove('nav-open'); }); });

  $('#expandBtn').addEventListener('click', function () { phases.forEach(function (ph) { setOpen(ph, true); }); pop.hidden = true; });
  $('#exportBtn').addEventListener('click', function () {
    var blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob);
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

  /* Resaltar la sección visible en el índice */
  var links = {};
  $all('.sidebar a[href^="#"]').forEach(function (a) { links[a.getAttribute('href').slice(1)] = a; });
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting && links[en.target.id]) {
          Object.keys(links).forEach(function (id) { links[id].classList.remove('active'); });
          links[en.target.id].classList.add('active');
        }
      });
    }, { rootMargin: '-30% 0px -65% 0px' });
    Object.keys(links).forEach(function (id) { var el = document.getElementById(id); if (el) io.observe(el); });
  }
})();
