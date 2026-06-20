/* ═══ MAREA Site — Shared JS ═══ */
/* Loaded on every page. Theme toggle, language toggle, scroll reveal. */
/* Rules: var + function(), no arrow functions, no innerHTML. */

(function() {
  var htmlEl = document.documentElement;

  // ═══ THEME TOGGLE ═══
  var themeBtn = document.getElementById('themeBtn');
  var icSun = document.getElementById('icSun');
  var icMoon = document.getElementById('icMoon');
  var savedTheme = localStorage.getItem('marea-theme');

  function updateThemeIcon(t) {
    if (!icSun || !icMoon) return;
    icSun.style.display = t === 'dark' ? 'block' : 'none';
    icMoon.style.display = t === 'light' ? 'block' : 'none';
  }

  if (savedTheme) {
    htmlEl.setAttribute('data-theme', savedTheme);
    updateThemeIcon(savedTheme);
  }

  if (themeBtn) {
    themeBtn.addEventListener('click', function() {
      var cur = htmlEl.getAttribute('data-theme');
      var next = cur === 'dark' ? 'light' : 'dark';
      htmlEl.setAttribute('data-theme', next);
      localStorage.setItem('marea-theme', next);
      updateThemeIcon(next);
    });
  }

  // ═══ LANGUAGE TOGGLE ═══
  var langBtn = document.getElementById('langBtn');
  var savedLang = localStorage.getItem('marea-lang');

  if (savedLang) {
    htmlEl.lang = savedLang;
    if (langBtn) {
      langBtn.textContent = savedLang === 'en' ? 'EN' : 'ES';
    }
  }

  if (langBtn) {
    langBtn.addEventListener('click', function() {
      var cur = htmlEl.lang;
      var next = cur === 'es' ? 'en' : 'es';
      htmlEl.lang = next;
      langBtn.textContent = next === 'en' ? 'EN' : 'ES';
      localStorage.setItem('marea-lang', next);
    });
  }

  // ═══ SCROLL REVEAL ═══
  if ('IntersectionObserver' in window) {
    var observer = new IntersectionObserver(function(entries) {
      for (var k = 0; k < entries.length; k++) {
        if (entries[k].isIntersecting) {
          entries[k].target.classList.add('visible');
          observer.unobserve(entries[k].target);
        }
      }
    }, { threshold: 0.06, rootMargin: '0px 0px -40px 0px' });

    var revEls = document.querySelectorAll('.reveal');
    for (var r = 0; r < revEls.length; r++) {
      observer.observe(revEls[r]);
    }
  }

  // ═══ HERO PARALLAX (homepage only) ═══
  var heroCt = document.querySelector('.hero-ct');
  var heroSec = document.querySelector('.hero');
  if (heroCt && heroSec) {
    var ticking = false;
    window.addEventListener('scroll', function() {
      if (!ticking) {
        window.requestAnimationFrame(function() {
          var sy = window.scrollY;
          var hh = heroSec.offsetHeight;
          if (sy < hh) {
            var p = sy / hh;
            heroCt.style.opacity = 1 - p * 1.6;
            heroCt.style.transform = 'translateY(' + (sy * 0.3) + 'px)';
          }
          ticking = false;
        });
        ticking = true;
      }
    }, { passive: true });
  }
})();
