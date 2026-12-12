/* Bed Stuy Acupuncture concept: loader, menu, payment chooser, phone dock, today's hours, demo form. Vanilla, no libraries. */
(function () {
  var d = document, root = d.documentElement; root.classList.remove('no-js');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Loader "first light": once per session, skippable, ~3.1 s */
  var veil = d.querySelector('.intro-veil');
  if (veil) {
    var seen = false;
    try { seen = sessionStorage.getItem('bsa-intro') === '1'; } catch (e) {}
    if (seen) { veil.remove(); }
    else {
      try { sessionStorage.setItem('bsa-intro', '1'); } catch (e) {}
      var done = false;
      var leave = function () {
        if (done) return; done = true;
        veil.style.animation = 'none';
        veil.classList.add('out');
        setTimeout(function () { veil.remove(); }, reduce ? 450 : 950);
      };
      setTimeout(leave, reduce ? 600 : 2250);
      veil.addEventListener('click', leave);
      d.addEventListener('keydown', leave, { once: true });
    }
  }

  /* Phone menu */
  var btn = d.querySelector('.menu-btn'), nav = d.querySelector('.nav');
  if (btn && nav) {
    var setMenu = function (open) {
      nav.classList.toggle('open', open);
      root.classList.toggle('menu-open', open);
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      btn.textContent = open ? 'Close' : 'Menu';
    };
    btn.addEventListener('click', function () { setMenu(!nav.classList.contains('open')); });
    d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); btn.focus(); } });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    var y0 = 0;
    window.addEventListener('scroll', function () { if (nav.classList.contains('open') && Math.abs(window.scrollY - y0) > 40) setMenu(false); }, { passive: true });
    btn.addEventListener('click', function () { y0 = window.scrollY; });
  }

  /* How are you paying? chooser (tabs) */
  var tabs = [].slice.call(d.querySelectorAll('[role=tab]'));
  function select(t, focus) {
    tabs.forEach(function (x) {
      var on = x === t;
      x.setAttribute('aria-selected', on ? 'true' : 'false');
      x.tabIndex = on ? 0 : -1;
      var p = d.getElementById(x.getAttribute('aria-controls'));
      if (p) { p.hidden = !on; p.classList.toggle('in', on); }
    });
    var ch = t.closest('.chooser'); if (ch) ch.classList.toggle('self', t.id === 't-self');
    if (focus) t.focus();
  }
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { select(t); });
    t.addEventListener('keydown', function (e) {
      var k = e.key, n = null;
      if (k === 'ArrowDown' || k === 'ArrowRight') n = tabs[(i + 1) % tabs.length];
      if (k === 'ArrowUp' || k === 'ArrowLeft') n = tabs[(i - 1 + tabs.length) % tabs.length];
      if (n) { e.preventDefault(); select(n, true); }
    });
  });

  /* Phone dock: shows only after the page's own Book button has scrolled away */
  /* The dock hides whenever another action button is already on screen */
  var dock = d.querySelector('.dock'), anchor = d.querySelector('[data-dock-anchor]');
  if (dock && anchor && 'IntersectionObserver' in window) {
    var anchorGone = false, onScreen = new Set();
    var upd = function () { dock.classList.toggle('show', anchorGone && onScreen.size === 0); };
    new IntersectionObserver(function (es) { anchorGone = !es[0].isIntersecting && es[0].boundingClientRect.top < 0; root.classList.toggle('anchor-gone', anchorGone); upd(); }).observe(anchor);
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) onScreen.add(e.target); else onScreen.delete(e.target); });
      upd();
    });
    [].forEach.call(d.querySelectorAll('main .btn, main .strong-link, .foot, form'), function (el) { if (el !== anchor) io.observe(el); });
  }

  /* Depth moment: the logo's sun rises behind the payment band once, when it comes into view */
  var sun = d.querySelector('.sun-rise');
  if (sun) {
    if (reduce || !('IntersectionObserver' in window)) sun.classList.add('risen');
    else new IntersectionObserver(function (es, o) { if (es[0].isIntersecting) { sun.classList.add('risen'); o.disconnect(); } }, { threshold: 0.25 }).observe(sun.closest('.band') || sun.parentElement);
  }

  /* Today's hours in bold (New York time) */
  try {
    var day = new Intl.DateTimeFormat('en-US', { weekday: 'long', timeZone: 'America/New_York' }).format(new Date());
    [].forEach.call(d.querySelectorAll('.hours tr[data-day="' + day + '"]'), function (r) { r.classList.add('today'); });
    var row = d.querySelector('.hours tr[data-day="' + day + '"] td + td'), t = d.querySelector('[data-today-hours]');
    if (row && t) t.textContent = row.textContent;
  } catch (e) {}

  /* Keep a CSS copy of the visible height for the keyboard layout */
  if (window.visualViewport) {
    var setVV = function () { root.style.setProperty('--vv-h', window.visualViewport.height + 'px'); };
    window.visualViewport.addEventListener('resize', setVV); setVV();
  }
  /* visit.html?topic=call preselects the free call */
  var topic = new URLSearchParams(location.search).get('topic'), sel = d.querySelector('select[name=topic]');
  if (topic && sel) sel.value = topic;

  /* Demo form: never submits */
  [].forEach.call(d.querySelectorAll('form[data-demo]'), function (f) {
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var msg = f.querySelector('.sent');
      if (msg) { msg.hidden = false; msg.focus(); }
    });
  });
  /* Typing on a phone: hide the dock and keep the field (and Send) above the keyboard */
  [].forEach.call(d.querySelectorAll('.form input, .form textarea, .form select'), function (el) {
    el.addEventListener('focus', function () {
      root.classList.add('kb-open');
      setTimeout(function () {
        var vv = window.visualViewport, h = vv ? vv.height : window.innerHeight;
        var cssH = parseFloat(getComputedStyle(root).getPropertyValue('--vv-h')); if (cssH) h = Math.min(h, cssH);
        var lab = el.closest('label') || el, head = d.querySelector('.site-head'), hh = head ? head.offsetHeight : 0;
        var send = el.form && el.form.querySelector('[type=submit]');
        var delta = send ? send.getBoundingClientRect().bottom - (h - 12) : 0;
        var maxDelta = lab.getBoundingClientRect().top - hh - 12;
        if (delta > maxDelta || delta < 0) delta = Math.min(maxDelta, Math.max(delta, 0));
        window.scrollBy({ top: delta, behavior: reduce ? 'auto' : 'smooth' });
      }, 300);
    });
    el.addEventListener('blur', function () { root.classList.remove('kb-open'); });
  });
})();
