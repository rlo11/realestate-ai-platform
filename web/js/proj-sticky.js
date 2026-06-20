/* Project page sticky header — activates after hero scrolls out of view.
   Rules: var + function(), no arrow functions, DOM methods only.
   Usage: include on marea-33.html and selva-36.html. */

(function() {
  function initStickyHeader() {
    var sticky = document.getElementById('pv-sticky');
    var hero = document.querySelector('.proj-hero');
    if (!sticky || !hero) return;

    if (typeof IntersectionObserver === 'undefined') {
      sticky.classList.add('pv-sticky-on');
      document.body.classList.add('pv-sticky-active');
      return;
    }

    var observer = new IntersectionObserver(function(entries) {
      var entry = entries[0];
      if (entry.isIntersecting) {
        sticky.classList.remove('pv-sticky-on');
        document.body.classList.remove('pv-sticky-active');
      } else {
        sticky.classList.add('pv-sticky-on');
        document.body.classList.add('pv-sticky-active');
      }
    }, { rootMargin: '-80px 0px 0px 0px', threshold: 0 });

    observer.observe(hero);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initStickyHeader);
  } else {
    initStickyHeader();
  }
})();
