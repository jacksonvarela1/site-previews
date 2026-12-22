/* porch.js: taped print videos for the Porchlight system (see porch.css section 9).
   Markup: <figure class="print" data-vid><div class="frame"><video muted loop playsinline preload="none"
   poster="..." data-src="..."></video><button class="pp" type="button" aria-label="Pause this video"></button></div></figure>
   A video loads only when it first comes on screen, plays only while on screen, and pauses with the tab.
   Reduced motion and Save-Data start every video paused on its poster; the round button plays or pauses it. */
(function () {
  'use strict';
  var d = document, mm = window.matchMedia;
  var still = !!(mm && mm('(prefers-reduced-motion: reduce)').matches);
  var cn = navigator.connection, save = !!(cn && cn.saveData);
  [].forEach.call(d.querySelectorAll('[data-vid]'), function (fig) {
    var v = fig.querySelector('video'), b = fig.querySelector('.pp');
    if (!v) return;
    var want = !still && !save, seen = false;
    function label() {
      if (!b) return;
      b.setAttribute('aria-label', want ? 'Pause this video' : 'Play this video');
      b.setAttribute('data-state', want ? 'playing' : 'paused');
    }
    function sync() {
      if (want && seen && d.visibilityState !== 'hidden') {
        if (!v.getAttribute('src') && v.getAttribute('data-src')) v.setAttribute('src', v.getAttribute('data-src'));
        var p = v.play();
        if (p && p.catch) p.catch(function (e) { if (e && e.name === 'NotAllowedError') { want = false; label(); } });
      } else if (!v.paused) v.pause();
    }
    if (b) b.addEventListener('click', function () { want = !want; if (want) seen = true; label(); sync(); });
    label();
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { seen = es[es.length - 1].isIntersecting; sync(); }, { threshold: 0.25 }).observe(fig);
    } else { seen = true; sync(); }
    d.addEventListener('visibilitychange', sync);
  });
})();
