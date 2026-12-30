// Grahm Gaydos: the highlighter, my notes on the bill, and the figures further down.
(function () {
  var root = document.documentElement;
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var each = function (list, fn) { Array.prototype.forEach.call(list, fn); };
  var $ = function (id) { return document.getElementById(id); };
  root.classList.add('js');

  // 1. Draw each highlight when it comes into view.
  var marks = document.querySelectorAll('mark');
  var sheetMarks = document.querySelectorAll('.sheet mark');
  if (still || !('IntersectionObserver' in window)) {
    each(marks, function (m) { m.classList.add('inked'); });
  } else {
    var seen = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        var m = e.target, i = Array.prototype.indexOf.call(sheetMarks, m);
        setTimeout(function () { m.classList.add('inked'); }, i < 0 ? 150 : 300 + 170 * i);
        seen.unobserve(m);
      });
    }, { threshold: 0.6 });
    each(marks, function (m) { seen.observe(m); });
  }

  // 2. A highlight in the bill opens my note on it.
  var note = $('note'), body = $('note-b'), current = null;
  function place() {
    if (!current || window.matchMedia('(max-width: 860px)').matches) return;
    var rs = current.getClientRects(), r = rs[rs.length - 1], w = note.offsetWidth;
    var left = Math.min(Math.max(12, r.left - 20), document.documentElement.clientWidth - w - 12);
    note.style.left = left + window.scrollX + 'px';
    note.style.top = r.bottom + window.scrollY + 10 + 'px';
  }
  function shut() {
    if (current) { current.classList.remove('open'); current.setAttribute('aria-expanded', 'false'); }
    current = null; note.hidden = true;
  }
  function open(m) {
    if (current === m) { shut(); return; }
    shut();
    current = m; m.classList.add('open'); m.setAttribute('aria-expanded', 'true');
    body.innerHTML = $('n' + m.dataset.n).innerHTML;
    note.hidden = false; place();
    note.classList.remove('in'); void note.offsetWidth; note.classList.add('in');
  }
  each(sheetMarks, function (m) {
    m.setAttribute('role', 'button'); m.setAttribute('tabindex', '0'); m.setAttribute('aria-expanded', 'false');
    m.addEventListener('click', function (e) { e.stopPropagation(); open(m); });
    m.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(m); } });
  });
  $('note-x').addEventListener('click', shut);
  note.addEventListener('click', function (e) { e.stopPropagation(); if (e.target.closest('a')) shut(); });
  document.addEventListener('click', shut);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') shut(); });
  window.addEventListener('resize', place);
  // Walk through the notes unasked, slowly, one after the other, until the reader takes over.
  var phone = window.matchMedia('(max-width: 860px)'), touched = false, timer = null;
  var DWELL = 5600, GAP = 650;
  var onScreen = function () {
    var r = document.querySelector('.sheet').getBoundingClientRect();
    return r.bottom > 80 && r.top < window.innerHeight - 80;
  };
  function stop() { touched = true; clearTimeout(timer); note.classList.remove('tour'); }
  function tour(i) {
    var list = Array.prototype.filter.call(sheetMarks, function (m) { return m.offsetParent !== null; });
    if (touched || !onScreen()) { stop(); return; }
    if (i >= list.length) { shut(); stop(); return; }
    if (current) shut();
    timer = setTimeout(function () {
      if (touched) return;
      note.classList.add('tour'); open(list[i]);
      timer = setTimeout(function () { tour(i + 1); }, still ? DWELL + 1500 : DWELL);
    }, i ? GAP : 0);
  }
  each(sheetMarks, function (m) { m.addEventListener('click', stop, true); m.addEventListener('keydown', stop, true); });
  note.addEventListener('pointerdown', stop); note.addEventListener('mouseenter', stop);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') stop(); }, true);
  if (!phone.matches) {
    document.addEventListener('pointerdown', stop, { once: true });
    window.addEventListener('scroll', function () { if (!touched && !onScreen()) { stop(); shut(); } }, { passive: true });
    setTimeout(function () { if (window.scrollY < 200) tour(0); }, still ? 300 : 2100);
  } else if ('IntersectionObserver' in window) {
    var peek = new IntersectionObserver(function (entries) {
      if (!entries[0].isIntersecting) return;
      peek.disconnect(); setTimeout(function () { tour(0); }, still ? 0 : 900);
    }, { rootMargin: '0px 0px -35% 0px' });
    peek.observe(sheetMarks[1]);
    // A note is pinned to the foot of the screen there, so put it away once the bill has gone.
    new IntersectionObserver(function (entries) { if (!entries[0].isIntersecting && phone.matches) { stop(); shut(); } }).observe(document.querySelector('.sheet'));
  }
  // The address is put together here so that it isn't sitting in the page source for harvesters.
  each(document.querySelectorAll('a.mail'), function (a) {
    var addr = a.dataset.u + '\u0040' + a.dataset.d;
    a.textContent = addr; a.href = 'mai' + 'lto:' + addr;
  });
  $('unfold').addEventListener('click', function () {
    var on = $('rest').classList.toggle('shown');
    this.setAttribute('aria-expanded', String(on));
    this.textContent = on ? 'Hide the enforcement section' : 'Show the enforcement section';
  });

  // 3. The test from the Cambridge dissertation, run on one case.
  var out = $('route-out');
  var side = function (s) { return document.querySelectorAll('#route input[data-side="' + s + '"]'); };
  var all = function (list) { return Array.prototype.every.call(list, function (b) { return b.checked; }); };
  function say(el, head, text) {
    el.textContent = '';
    var b = document.createElement('b'); b.textContent = head + ' ';
    el.appendChild(b); el.appendChild(document.createTextNode(text));
  }
  // One sentence for each law, naming the first test it fails.
  function why(name, boxes, how) {
    if (!boxes[0].checked) return name + ' doesn’t cover the harm, so there is nothing to enforce.';
    if (!boxes[1].checked) return name + ' covers the harm but reaches no one who can be held responsible.';
    if (!boxes[2].checked) return name + ' covers the harm, but nobody can bring a case.';
    return name + ' gives a route' + how;
  }
  function judge() {
    var before = all(side('before')), after = all(side('after'));
    var asFound = all(document.querySelectorAll('#route input'));
    if (asFound) { say(out, 'Even at the edge, there are tradeoffs.', 'Older laws let people sue, but whether they reach the software company is still a matter of debate. Colorado’s law targets the company directly, but only the attorney general can actually act upon it.'); return; }
    var head = before ? 'Only the older law gives a route.' : after ? 'Only the new law gives a route.' : 'No route under either.';
    say(out, head, why('The law already in force', side('before'), '.') + ' ' + why('Colorado’s law', side('after'), ', through the attorney general.'));
  }
  each(document.querySelectorAll('#route input'), function (b) { b.addEventListener('change', judge); });
  judge();
  // The ticks go in row by row when the table arrives, unless the visitor gets there first.
  (function () {
    var boxes = document.querySelectorAll('#route input'), fig = $('route'), timers = [];
    if (still || !('IntersectionObserver' in window)) return;
    each(boxes, function (b) { b.checked = false; });
    out.textContent = '';
    function finish() { timers.forEach(clearTimeout); timers = []; each(boxes, function (b) { b.checked = true; }); judge(); }
    var run = new IntersectionObserver(function (entries) {
      if (!entries[0].isIntersecting) return;
      run.disconnect();
      each(boxes, function (b, i) { timers.push(setTimeout(function () { b.checked = true; }, 500 + 450 * i)); });
      timers.push(setTimeout(finish, 500 + 450 * boxes.length + 200));
    }, { threshold: 0.35 });
    run.observe(fig);
    // Capture runs before the box flips, so a first tap acts on the finished table.
    fig.addEventListener('click', function (e) { if (timers.length && e.target.tagName !== 'INPUT') finish(); }, true);
    fig.addEventListener('change', function (e) { if (timers.length) { finish(); e.target.checked = false; judge(); } });
  })();

  // 4. The break at enforcement. Lines come from the thesis estimates: an earlier trend of 0.46 actions a month,
  //    a level change of -10.6 and a slope change of +5.17 at 1 December 2024, and a counterfactual of 79 nine months on.
  var cf = function (t) { return 79 + 0.46 * (t - 9); };
  var fit = function (t) { return t < 0 ? cf(t) : cf(t) - 10.6 + 5.17 * t; };
  var W = 560, H = 330, L = 34, R = 96, T = 16, B = 30, t0 = -35, t1 = 9, top = 140;
  var x = function (t) { return L + (W - L - R) * (t - t0) / (t1 - t0); };
  var y = function (v) { return T + (H - T - B) * (1 - v / top); };
  var ns = 'http://www.w3.org/2000/svg';
  function el(tag, attrs, parent, text) {
    var n = document.createElementNS(ns, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (text) n.textContent = text;
    parent.appendChild(n); return n;
  }
  var svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, 'aria-hidden': 'true' }, $('shift-svg'));
  [0, 50, 100].forEach(function (v) {
    el('line', { x1: L, x2: W - R, y1: y(v), y2: y(v), stroke: '#d6d3c9' }, svg);
    el('text', { x: L - 8, y: y(v) + 4, 'text-anchor': 'end' }, svg, String(v));
  });
  [[-35, '2022'], [-23, '2023'], [-11, '2024'], [1, '2025']].forEach(function (p) { el('text', { x: x(p[0]), y: H - 8, 'text-anchor': 'middle' }, svg, p[1]); });
  var cross = 10.6 / 5.17;
  var wedge = el('polygon', { points: [[cross, cf(cross)], [t1, fit(t1)], [t1, cf(t1)]].map(function (p) { return x(p[0]).toFixed(1) + ',' + y(p[1]).toFixed(1); }).join(' '), fill: 'rgba(247,223,62,.9)' }, svg);
  el('line', { x1: x(0), x2: x(0), y1: T, y2: H - B, stroke: '#1a1916', 'stroke-dasharray': '2 4' }, svg);
  el('text', { x: x(0) - 8, y: T + 10, 'text-anchor': 'end', 'class': 'k' }, svg, 'Rules enforceable');
  el('text', { x: x(0) - 8, y: T + 25, 'text-anchor': 'end' }, svg, '1 December 2024');
  el('line', { x1: x(4), x2: x(4), y1: y(62), y2: H - B, stroke: '#55524a', 'stroke-dasharray': '2 4' }, svg);
  el('text', { x: x(4) + 7, y: y(30) }, svg, 'April 2025');
  var pre = el('line', { x1: x(t0), y1: y(cf(t0)), x2: x(0), y2: y(cf(0)), stroke: '#1a1916', 'stroke-width': 2.2, pathLength: 1 }, svg);
  var ghost = el('line', { x1: x(0), y1: y(cf(0)), x2: x(t1), y2: y(cf(t1)), stroke: '#55524a', 'stroke-width': 1.5, 'stroke-dasharray': '5 4' }, svg);
  var post = el('line', { x1: x(0), y1: y(fit(0)), x2: x(t1), y2: y(fit(t1)), stroke: '#1a1916', 'stroke-width': 2.2, pathLength: 1 }, svg);
  var ends = el('g', {}, svg);
  el('text', { x: x(t1) + 8, y: y(fit(t1)) + 4, 'class': 'k' }, ends, 'Trend after');
  el('text', { x: x(t1) + 8, y: y(cf(t1)) + 4 }, ends, 'Earlier trend');
  var tick = el('line', { y1: T, y2: H - B, stroke: '#1a1916', visibility: 'hidden' }, svg);
  var read = $('shift-out');
  var months = ['December 2024', 'January 2025', 'February 2025', 'March 2025', 'April 2025', 'May 2025', 'June 2025', 'July 2025', 'August 2025', 'September 2025'];
  function tell(t) {
    var gap = fit(t) - cf(t);
    if (t === t1) say(read, 'By September 2025', 'contracting is about 45% above the earlier trend: 36 more actions a month (likely range 14 to 57).');
    else if (t === 0) say(read, 'December 2024.', 'A small dip at the break, about 11 a month, that can’t be told apart from zero.');
    else say(read, months[t] + '.', gap < -1 ? 'Still about ' + Math.round(-gap) + ' a month below the earlier trend.' : gap < 1 ? 'Back level with the earlier trend.' : 'About ' + Math.round(gap) + ' a month above the earlier trend.');
  }
  function play() {
    var parts = [pre, ghost, post, wedge, ends];
    parts.forEach(function (p) { p.style.transition = 'none'; });
    pre.style.strokeDasharray = post.style.strokeDasharray = 1;
    pre.style.strokeDashoffset = post.style.strokeDashoffset = 1;
    ghost.style.opacity = wedge.style.opacity = ends.style.opacity = 0;
    svg.getBoundingClientRect();
    pre.style.transition = 'stroke-dashoffset 1300ms ease-out';
    ghost.style.transition = 'opacity 500ms 1300ms';
    post.style.transition = 'stroke-dashoffset 1100ms ease-in 1900ms';
    wedge.style.transition = 'opacity 700ms 2700ms';
    ends.style.transition = 'opacity 500ms 2900ms';
    pre.style.strokeDashoffset = post.style.strokeDashoffset = 0;
    ghost.style.opacity = wedge.style.opacity = ends.style.opacity = 1;
  }
  tell(t1);
  if (!still && 'IntersectionObserver' in window) {
    pre.style.strokeDasharray = post.style.strokeDasharray = 1;
    pre.style.strokeDashoffset = post.style.strokeDashoffset = 1;
    ghost.style.opacity = wedge.style.opacity = ends.style.opacity = 0;
    var once = new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting) { play(); once.disconnect(); }
    }, { threshold: 0.6 });
    once.observe(svg);
    $('shift-again').addEventListener('click', function () { tick.setAttribute('visibility', 'hidden'); tell(t1); play(); });
  } else {
    $('shift-again').hidden = true;
  }
  function scrub(clientX) {
    var box = svg.getBoundingClientRect();
    var t = Math.round(t0 + ((clientX - box.left) / box.width * W - L) / (W - L - R) * (t1 - t0));
    t = Math.max(0, Math.min(t1, t));
    tick.setAttribute('x1', x(t)); tick.setAttribute('x2', x(t)); tick.setAttribute('visibility', 'visible');
    tell(t);
  }
  svg.addEventListener('pointermove', function (e) { scrub(e.clientX); });
  svg.addEventListener('pointerdown', function (e) { scrub(e.clientX); });
  svg.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') { tick.setAttribute('visibility', 'hidden'); tell(t1); } });

  // 5. Mark the section the visitor is in.
  var links = document.querySelectorAll('.bar nav a[href^="#"]');
  var secs = Array.prototype.map.call(links, function (a) { return $(a.getAttribute('href').slice(1)); });
  var waiting = false;
  function spy() {
    waiting = false;
    var line = window.innerHeight * 0.4, here = -1;
    secs.forEach(function (s, i) { if (s.getBoundingClientRect().top <= line) here = i; });
    each(links, function (a, i) { a.classList.toggle('here', i === here); });
    place();
  }
  window.addEventListener('scroll', function () { if (!waiting) { waiting = true; requestAnimationFrame(spy); } }, { passive: true });
  spy();
})();
