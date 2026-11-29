/* Porchlight NWA motion. Vanilla JS, no dependencies.
   off() is true under prefers-reduced-motion, when the visitor paused motion,
   or when the boot fallback gave up waiting for this file. Every loop checks it. */
(function () {
  'use strict';
  var d = document, w = window, h = d.documentElement, c = h.classList;
  var mm = function (q) { return w.matchMedia ? w.matchMedia(q).matches : false; };
  var REDUCED = mm('(prefers-reduced-motion: reduce)');
  var FINE = mm('(hover: hover) and (pointer: fine)');
  var LITE = c.contains('fx-lite');
  var hasIO = 'IntersectionObserver' in w;
  if (c.contains('pl-motion')) c.add('pl-ready');

  function off() { return !c.contains('pl-motion'); }
  function $(s, r) { return (r || d).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || d).querySelectorAll(s)); }
  function clamp(v, a, b) { a = a == null ? 0 : a; b = b == null ? 1 : b; return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function smooth(t) { return t * t * (3 - 2 * t); }
  function visible() { return d.visibilityState !== 'hidden'; }
  function raf(fn) { return w.requestAnimationFrame(fn); }
  function restart(el, cls) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }
  /* Run fn once when el first intersects */
  function once(el, fn, opt) {
    if (!el) return;
    if (!hasIO) { fn(el, null); return; }
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { io.unobserve(e.target); fn(e.target, e); } });
    }, opt || {});
    io.observe(el);
  }
  /* Call fn(isIntersecting) whenever el enters or leaves */
  function watch(el, fn, opt) {
    if (!el) return;
    if (!hasIO) { fn(true); return; }
    new IntersectionObserver(function (es) { fn(es[es.length - 1].isIntersecting); }, opt || {}).observe(el);
  }

  /* 1. Hero light comes on (first view of a session) */
  function intro() {
    if (!c.contains('pl-intro')) return false;
    try { sessionStorage.setItem('pl-lit', '1'); } catch (e) {}
    var evs = ['pointerdown', 'keydown', 'wheel', 'touchstart'], t;
    function end() {
      clearTimeout(t);
      c.remove('pl-intro', 'pl-go');
      evs.forEach(function (n) { w.removeEventListener(n, end, true); });
    }
    evs.forEach(function (n) { w.addEventListener(n, end, { capture: true, passive: true }); });
    raf(function () { raf(function () { c.add('pl-go'); }); });
    t = setTimeout(end, 2400);
    return true;
  }

  /* Background video: loads after the page, plays only while the hero is on screen */
  function video() {
    var v = $('.hvid'), cn = navigator.connection;
    if (!v || off() || (cn && cn.saveData)) return;
    var inView = true, ready = false;
    function sync() {
      if (!ready) return;
      if (inView && visible() && !off()) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
      else v.pause();
    }
    function load() { v.src = v.getAttribute('data-src'); v.load(); ready = true; sync(); }
    if (d.readyState === 'complete') setTimeout(load, 150);
    else w.addEventListener('load', function () { setTimeout(load, 150); });
    watch($('.hero'), function (i) { inView = i; sync(); });
    d.addEventListener('visibilitychange', sync);
  }

  /* Glow sways toward the pointer like a hanging lamp (fine pointers only) */
  function glow() {
    var hero = $('.hero'), gp = $('.hglow-p'), lamp = $('.lamp');
    if (!FINE || !gp || !lamp || off()) return;
    var tx = 0, ty = 0, x = 0, y = 0, id = 0, inView = true;
    watch(hero, function (i) { inView = i; });
    function kick() { if (!id) id = raf(step); }
    function step() {
      id = 0;
      if (off() || !inView) return;
      x += (tx - x) * 0.08; y += (ty - y) * 0.08;
      gp.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0)';
      if (Math.abs(tx - x) > 0.3 || Math.abs(ty - y) > 0.3) kick();
    }
    hero.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'touch') return;
      var r = lamp.getBoundingClientRect();
      var dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      var dd = Math.sqrt(dx * dx + dy * dy) || 1, k = Math.min(70, dd) / dd;
      tx = dx * k; ty = dy * k; kick();
    });
    hero.addEventListener('pointerleave', function () { tx = 0; ty = 0; kick(); });
  }

  /* 2. Phone thread: a small demo conductor */
  function thread(delay) {
    var ph = $('#thread'), wrap = $('#pwrap');
    if (!ph) return;
    var items = $$('[data-s]', ph), btns = $$('.th-steps button', wrap), live = $('#thlive'), yes = $('.b.out', ph);
    var SEQ = [[1, 500], [2, 700], [3, 900], [4, 1200], [5, 1100], [6, 700]];
    var k = 6, idx = 0, loops = 0, timer = 0, manual = false, parked = false, inView = false, started = false;
    function set(n) {
      k = n;
      items.forEach(function (it) {
        var s = +it.getAttribute('data-s');
        it.classList.toggle('on', s === 3 ? n === 3 : s <= n);
      });
      var cur = n <= 2 ? 0 : n <= 4 ? 1 : 2;
      btns.forEach(function (b, i) {
        var on = i === cur && n > 0;
        b.classList.toggle('cur', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      ph.classList.toggle('k4', n === 4);
      if (n === 5 && yes && !off()) restart(yes, 'tap');
    }
    function say() {
      if (!live) return;
      var t = '';
      items.forEach(function (it) { if (it.tagName === 'P' && it.classList.contains('on')) t = it.textContent; });
      live.textContent = t;
    }
    function stop() { clearTimeout(timer); timer = 0; }
    function can() { return started && !off() && !manual && !parked && inView && visible(); }
    function tick() {
      stop();
      if (!can()) return;
      if (idx < SEQ.length) {
        var s = SEQ[idx];
        timer = setTimeout(function () { set(s[0]); idx++; tick(); }, s[1]);
      } else {
        timer = setTimeout(function () {
          loops++;
          if (loops >= 2) { parked = true; wrap.classList.add('parked'); return; }
          ph.classList.add('fade');
          timer = setTimeout(function () { set(0); ph.classList.remove('fade'); idx = 0; tick(); }, 300);
        }, 2400);
      }
    }
    function take() { manual = true; stop(); ph.classList.add('run'); }
    ph.addEventListener('click', function () {
      take();
      var next = k < 2 ? 2 : k < 4 ? 4 : k < 6 ? 6 : 2;
      set(next); say();
      if (next === 6) wrap.classList.add('parked');
    });
    btns.forEach(function (b) {
      b.addEventListener('click', function () { take(); set(+b.getAttribute('data-go')); say(); });
    });
    if (off()) return;
    set(0);
    setTimeout(function () { started = true; tick(); }, delay);
    watch(ph, function (i) { inView = i; if (i) { if (!timer) tick(); } else stop(); }, { threshold: 0.5 });
    d.addEventListener('visibilitychange', function () { if (visible()) { if (!timer) tick(); } else stop(); });
  }

  /* 3. Pinned story: one frame morphs through four chapters as you scroll */
  function story() {
    var sec = $('#story');
    if (!sec || off()) return;
    sec.classList.add('live');
    var st = $('.stage', sec), fr = $('.sg-frame', st), clip = $('.sg-clip', st), img = $('img', clip);
    var bars = $$('.sg-bars b', st), barsW = $('.sg-bars', st), cap = $('.sg-cap', st), print = $('.sg-print', st);
    var txt = $('.sg-txt', st), msg = $('.sg-msg', st), feed = $('.sg-feed', st), slot = $('.sg-t', st), stamp = $('.sg-stamp', st), yes = $('.sg-yes', st);
    var chs = $$('.ch', sec), bar = $('.st-bar i', sec);
    var CL = (1 - 0.5625 / 0.8) / 2; /* inset that turns a 4:5 frame into 9:16 */
    var S = null, cur = -1, last = -1, id = 0, inView = false;
    function measure() {
      var fw = fr.offsetWidth, fh = fr.offsetHeight;
      if (!fw) return;
      var fx = fr.offsetLeft + fw / 2, fy = fr.offsetTop + fh / 2;
      var mx = msg.offsetLeft + msg.offsetWidth / 2, my = msg.offsetTop + msg.offsetHeight / 2;
      var sx = feed.offsetLeft + slot.offsetLeft, sy = feed.offsetTop + slot.offsetTop;
      S = [
        [0, 0, 1, -3, 0],
        [0, 0, 1, 0, CL],
        [mx - fx, my - fy, msg.offsetHeight * 0.86 / fh, 0, CL],
        [sx + slot.offsetWidth / 2 - fx, sy + slot.offsetHeight / 2 - fy, slot.offsetWidth / fw, 0, 0]
      ];
      yes.style.left = (st.offsetWidth * 0.94 - yes.offsetWidth) + 'px';
      yes.style.top = (txt.offsetTop + txt.offsetHeight + st.offsetHeight * 0.035) + 'px';
      stamp.style.left = (sx + slot.offsetWidth * 0.28) + 'px';
      stamp.style.top = (sy + slot.offsetHeight * 0.62) + 'px';
      last = -1;
    }
    function render(p) {
      if (!S) return;
      var s = clamp(p * 4 - 0.5, 0, 3), k = Math.min(2, Math.floor(s));
      var f = smooth(clamp((s - k - 0.22) / 0.56)), A = S[k], B = S[k + 1];
      var x = lerp(A[0], B[0], f), y = lerp(A[1], B[1], f), sc = lerp(A[2], B[2], f), r = lerp(A[3], B[3], f), cl = lerp(A[4], B[4], f);
      fr.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0) rotate(' + r.toFixed(2) + 'deg) scale(' + sc.toFixed(4) + ')';
      clip.style.clipPath = 'inset(0 ' + (cl * 100).toFixed(2) + '% round 14px)';
      print.style.opacity = (1 - clamp(s * 2.4)).toFixed(3);
      var push = s < 1.5 ? 1 + 0.12 * smooth(clamp(s - 0.5)) : lerp(1.12, 1, clamp(s - 2));
      img.style.transform = 'scale(' + push.toFixed(4) + ')';
      var vo = (clamp((s - 0.45) * 5) * (1 - clamp((s - 1.55) * 4))).toFixed(3);
      barsW.style.opacity = vo; cap.style.opacity = vo;
      for (var i = 0; i < bars.length; i++) bars[i].style.transform = 'scaleX(' + clamp((s - 0.6) / 0.8 * 3 - i).toFixed(3) + ')';
      cap.style.clipPath = 'inset(0 ' + (100 - clamp((s - 0.8) / 0.4) * 100).toFixed(1) + '% 0 0)';
      var mo = clamp(1 - Math.abs(s - 2) * 2.2);
      msg.style.opacity = mo.toFixed(3);
      msg.style.transform = 'scale(' + (0.94 + 0.06 * mo).toFixed(3) + ')';
      var to = clamp(1 - Math.abs(s - 2.05) * 2.4);
      txt.style.opacity = to.toFixed(3);
      txt.style.transform = 'translate3d(0,' + ((1 - to) * 10).toFixed(1) + 'px,0)';
      feed.style.opacity = clamp((s - 2.2) / 0.5).toFixed(3);
      st.classList.toggle('yes', s >= 1.85 && s < 2.55);
      st.classList.toggle('posted', s >= 2.92);
      bar.style.transform = 'scaleX(' + p.toFixed(4) + ')';
      /* chapter text only switches when clearly past the midpoint, so wobbles never flicker */
      var v = p * 4 - 0.5, n = cur;
      if (cur < 0 || Math.abs(v - cur) > 0.58) n = Math.round(clamp(v, 0, 3));
      if (n !== cur) {
        chs.forEach(function (ch, j) { ch.classList.toggle('on', j === n); ch.classList.toggle('was', j < n); });
        cur = n;
      }
    }
    function frame() {
      id = 0;
      if (!inView || off()) return;
      var rc = sec.getBoundingClientRect(), span = rc.height - w.innerHeight;
      var p = span > 0 ? clamp(-rc.top / span) : 0;
      if (Math.abs(p - last) > 0.0004) { last = p; render(p); }
      id = raf(frame);
    }
    measure(); render(0);
    watch(sec, function (i) { inView = i; if (i && !id) id = raf(frame); });
    if ('ResizeObserver' in w) new ResizeObserver(measure).observe(st);
    else w.addEventListener('resize', measure);
  }

  /* 4. Ticker: duplicated for a seamless loop, runs only on screen */
  function ticker() {
    var t = $('#tick');
    if (!t || off()) return;
    var list = $('.tick-list', t), dup = list.cloneNode(true);
    dup.setAttribute('aria-hidden', 'true'); dup.removeAttribute('aria-label');
    $('.tick-track', t).appendChild(dup);
    watch(t, function (i) { t.classList.toggle('run', i); });
    var b = $('.tick-pause', t);
    b.addEventListener('click', function () {
      var p = t.classList.toggle('paused');
      b.setAttribute('aria-pressed', p ? 'true' : 'false');
      b.setAttribute('aria-label', p ? 'Play the moving list' : 'Pause the moving list');
    });
  }

  /* 5. Counters: final numbers live in the HTML; count once at 60% visible */
  function count(el, from, to, dur, cb) {
    var t0 = 0;
    raf(function f(t) {
      if (!t0) t0 = t;
      var k = clamp((t - t0) / dur), e = 1 - Math.pow(1 - k, 3), v = Math.round(lerp(from, to, e));
      el.textContent = v.toLocaleString('en-US');
      if (cb) cb(e, v);
      if (k < 1) raf(f);
    });
  }
  function counters() {
    var c1 = $('#c1'), c2 = $('#c2');
    if (!c1 || !c2) return;
    var dotsBox = $('.dots', c2), dots = [];
    for (var i = 0; i < 33; i++) { var e = d.createElement('i'); dotsBox.appendChild(e); dots.push(e); }
    if (off()) return;
    var a = $('.n1', c1), meter = $('.meter i', c1), b = $('.n1', c2);
    [a, b].forEach(function (el) { el.style.minWidth = Math.ceil(el.getBoundingClientRect().width) + 'px'; });
    var R = 34 / 2029;
    a.textContent = '34'; meter.style.transform = 'scaleX(' + R + ')';
    b.textContent = '0'; dots.forEach(function (x) { x.classList.add('off'); });
    once(c1, function () {
      c1.classList.add('counting');
      setTimeout(function () {
        count(a, 34, 2029, 1400, function (e) { meter.style.transform = 'scaleX(' + (R + (1 - R) * e).toFixed(4) + ')'; });
      }, 250);
    }, { threshold: 0.6 });
    once(c2, function () {
      count(b, 0, 33, 1000, function (e, v) { for (var j = 0; j < v; j++) dots[j].classList.remove('off'); });
    }, { threshold: 0.6 });
  }

  /* 6. Section heads and cascades: entrances only for content arriving from below */
  function split(el) {
    var h2 = $('h2', el);
    if (!h2) return;
    var txt = h2.textContent, words = txt.split(' ');
    h2.setAttribute('aria-label', txt);
    h2.textContent = '';
    words.forEach(function (wd, i) {
      var s = d.createElement('span');
      s.className = 'wd'; s.setAttribute('aria-hidden', 'true'); s.style.setProperty('--i', i); s.textContent = wd;
      h2.appendChild(s);
      if (i < words.length - 1) h2.appendChild(d.createTextNode(' '));
    });
    el.style.setProperty('--rd', (120 + words.length * 42 + 380) + 'ms');
  }
  function fx() {
    var els = $$('[data-fx]');
    els.forEach(function (el) {
      var type = el.getAttribute('data-fx');
      if (type === 'cascade') for (var i = 0; i < el.children.length; i++) el.children[i].style.setProperty('--i', Math.min(i, 9));
      if (type === 'head' && !LITE && !off()) split(el);
    });
    $$('.pgrid .card').forEach(function (card, ci) {
      $$('.ticks li', card).forEach(function (li, i) { li.style.setProperty('--t', ci + i); });
    });
    if (off() || !hasIO) { els.forEach(function (e) { e.classList.add('in'); }); return; }
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (en) {
        if (!en.isIntersecting) return;
        var el = en.target;
        io.unobserve(el);
        if (en.boundingClientRect.top < w.innerHeight * 0.88 - 110) {
          el.classList.add('now');
          raf(function () { raf(function () { el.classList.remove('now'); }); });
        }
        el.classList.add('in');
      });
    }, { rootMargin: '100% 0px -12% 0px' });
    els.forEach(function (e) { io.observe(e); });
  }

  /* 7. Demo tiles: the six windows light up */
  function tries() {
    var g = $('#tries');
    if (!g) return;
    if (off()) { g.classList.add('lit'); return; }
    once(g, function () { g.classList.add('lit'); }, { threshold: 0.2 });
  }

  /* 8. Pointer light: tilt and glare on tiles, a warm spotlight on cards */
  function pointerFx() {
    if (!FINE || off()) return;
    $$('.card').forEach(function (el) {
      var s = d.createElement('span');
      s.className = 'spot'; s.setAttribute('aria-hidden', 'true'); s.appendChild(d.createElement('i'));
      el.insertBefore(s, el.firstChild);
    });
    var ev = null, tgt = null, id = 0;
    function reset(el) { if (el.classList.contains('try')) { el.style.setProperty('--tx', '0deg'); el.style.setProperty('--ty', '0deg'); } }
    function apply() {
      id = 0;
      if (!ev || off()) return;
      var el = ev.target && ev.target.closest ? ev.target.closest('.try,.card') : null;
      if (tgt && tgt !== el) reset(tgt);
      tgt = el;
      if (!el) return;
      var r = el.getBoundingClientRect(), x = ev.clientX - r.left, y = ev.clientY - r.top;
      el.style.setProperty('--mx', x.toFixed(0) + 'px'); el.style.setProperty('--my', y.toFixed(0) + 'px');
      if (el.classList.contains('try')) {
        el.style.setProperty('--tx', ((x / r.width - 0.5) * 12).toFixed(2) + 'deg');
        el.style.setProperty('--ty', (-(y / r.height - 0.5) * 12).toFixed(2) + 'deg');
      } else {
        var sp = el.firstChild && el.firstChild.firstChild;
        if (sp) sp.style.transform = 'translate3d(' + x.toFixed(0) + 'px,' + y.toFixed(0) + 'px,0)';
      }
    }
    d.addEventListener('pointermove', function (e) { if (e.pointerType === 'touch') return; ev = e; if (!id) id = raf(apply); }, { passive: true });
    d.addEventListener('pointerout', function (e) { if (!e.relatedTarget && tgt) { reset(tgt); tgt = null; } });
  }

  /* 9. Buttons: magnetic spring CTA, press ripple, traced ghost border */
  function magnet(el) {
    var x = 0, y = 0, vx = 0, vy = 0, tx = 0, ty = 0, id = 0, t0 = 0;
    function step(t) {
      id = 0;
      if (off()) { el.style.transform = ''; return; }
      var dt = t0 ? Math.min(0.032, (t - t0) / 1000) : 0.016; t0 = t;
      vx += (180 * (tx - x) - 14 * vx) * dt; vy += (180 * (ty - y) - 14 * vy) * dt;
      x += vx * dt; y += vy * dt;
      var m = Math.sqrt(x * x + y * y), st = 1 + Math.min(0.06, m / 200), a = Math.atan2(y, x) * 57.2958;
      el.style.transform = 'translate3d(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px,0) rotate(' + a.toFixed(1) + 'deg) scaleX(' + st.toFixed(4) + ') rotate(' + (-a).toFixed(1) + 'deg)';
      if (Math.abs(tx - x) + Math.abs(ty - y) + Math.abs(vx) + Math.abs(vy) > 0.05) id = raf(step);
      else { t0 = 0; if (!tx && !ty) el.style.transform = ''; }
    }
    function go() { if (!id) { t0 = 0; id = raf(step); } }
    el.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'touch') return;
      var r = el.getBoundingClientRect();
      var cx = r.left + r.width / 2 - x, cy = r.top + r.height / 2 - y;
      tx = clamp((e.clientX - cx) / (r.width / 2), -1, 1) * 12;
      ty = clamp((e.clientY - cy) / (r.height / 2), -1, 1) * 8;
      go();
    });
    el.addEventListener('pointerleave', function () { tx = 0; ty = 0; go(); });
  }
  function buttons() {
    if (off()) return;
    $$('.ghost,.hbtn.fb').forEach(function (b) {
      b.insertAdjacentHTML('beforeend', '<svg class="trace" aria-hidden="true"><rect pathLength="1"></rect></svg>');
    });
    $$('.cta').forEach(function (b) {
      b.addEventListener('pointerdown', function (e) {
        if (off()) return;
        var r = b.getBoundingClientRect();
        b.style.setProperty('--rx', (e.clientX - r.left).toFixed(0) + 'px');
        b.style.setProperty('--ry', (e.clientY - r.top).toFixed(0) + 'px');
        restart(b, 'rip');
      });
      b.addEventListener('animationend', function (e) { if (e.animationName === 'pl-rip') b.classList.remove('rip'); });
      if (FINE) magnet(b);
    });
  }

  /* 10. Header: solid after 24px of scroll (sentinel, no scroll listener); logo sways on tap */
  function header() {
    var hd = $('#hdr'), s = $('#sent');
    if (!hd) return;
    if (hasIO && s) new IntersectionObserver(function (es) { hd.classList.toggle('solid', !es[es.length - 1].isIntersecting); }).observe(s);
    var br = $('.brand', hd);
    br.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'touch' || off()) return;
      restart(br, 'swing');
      setTimeout(function () { br.classList.remove('swing'); }, 650);
    });
  }

  /* 11. Closing band: the text you will send types itself, then the button lands */
  function sms() {
    var b = $('#sms');
    if (!b || off()) return;
    var full = $('.sms-f', b), txt = full.textContent, t = d.createElement('span');
    t.className = 'sms-t'; t.setAttribute('aria-hidden', 'true');
    b.appendChild(t);
    b.classList.add('wait');
    once(b, function (el, en) {
      if (en && en.boundingClientRect.top < 0) { b.classList.remove('wait'); return; }
      b.classList.add('tw');
      var i = 0;
      (function f() {
        i++; t.textContent = txt.slice(0, i);
        if (i < txt.length && !off()) setTimeout(f, 28);
        else setTimeout(function () { b.classList.remove('tw', 'wait'); }, 140);
      })();
    }, { threshold: 0.5 });
  }

  /* 12. Pause motion: stored, applied on a fresh load so every piece settles cleanly */
  function toggle() {
    var b = $('#motion-toggle');
    if (!b || REDUCED) return;
    var isOff = h.getAttribute('data-motion') === 'off';
    b.hidden = false;
    b.textContent = isOff ? 'Play motion' : 'Pause motion';
    b.addEventListener('click', function () {
      try {
        if (isOff) localStorage.removeItem('pl-motion'); else localStorage.setItem('pl-motion', 'off');
        sessionStorage.setItem('pl-jump', '1'); sessionStorage.setItem('pl-lit', '1');
        if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
      } catch (e) {}
      w.location.reload();
    });
    try {
      if (sessionStorage.getItem('pl-jump')) {
        sessionStorage.removeItem('pl-jump');
        raf(function () {
          $('#foot').scrollIntoView({ block: 'end', behavior: 'instant' });
          if ('scrollRestoration' in history) history.scrollRestoration = 'auto';
        });
      }
    } catch (e) {}
    w.addEventListener('pageswap', function (e) { if (off() && e.viewTransition) e.viewTransition.skipTransition(); });
  }

  function init() {
    var lit = intro();
    header(); video(); glow(); thread(lit ? 900 : 0); ticker(); fx(); story(); tries();
    pointerFx(); buttons(); sms(); toggle();
    var ready = d.fonts && d.fonts.ready ? d.fonts.ready : null;
    if (ready && ready.then) ready.then(counters, counters); else counters();
  }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', init); else init();
})();
