document.addEventListener('DOMContentLoaded', function () {
  var topbar = document.getElementById('topbar');
  var hamburger = document.getElementById('hamburger');
  var navPill = document.getElementById('navPill');
  if (!topbar || !hamburger || !navPill) return;

  function setOpen(open) {
    navPill.classList.toggle('open', open);
    hamburger.setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  hamburger.addEventListener('click', function () {
    setOpen(!navPill.classList.contains('open'));
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') setOpen(false);
  });
  document.addEventListener('click', function (e) {
    if (!topbar.contains(e.target)) setOpen(false);
  });

  function onScroll() {
    topbar.classList.toggle('scrolled', window.scrollY > 110);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
});
