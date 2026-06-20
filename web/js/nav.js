/* ═══ MAREA Nav Component ═══ */
/* Injects nav HTML into #site-nav. No arrow functions, no innerHTML. */

function renderNav(activePage) {
  var container = document.getElementById('site-nav');
  if (!container) return;

  var waUrl = 'https://wa.me/5219985550123?text=Hola%2C%20me%20interesa%20saber%20m%C3%A1s%20sobre%20sus%20desarrollos';

  /* SVGs */
  var icSun = '<svg id="icSun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>';
  var icMoon = '<svg id="icMoon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" style="display:none"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
  var icWA = '<svg viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>';

  /* Helper: active class */
  function ac(page) {
    return activePage === page ? ' nav-active' : '';
  }

  /* Build nav HTML */
  var html = '<nav class="nav"><div class="nav-in">'
    + '<a href="index.html" class="nav-brand">Marea Capital Group</a>'
    + '<ul class="nav-links">'
    + '<li><a href="index.html" class="' + ac('home') + '"><span data-lang="es">Inicio</span><span data-lang="en">Home</span></a></li>'
    + '<li><a href="why-marea.html" class="' + ac('why-marea') + '"><span data-lang="es">Por Qu&eacute; MAREA</span><span data-lang="en">Why MAREA</span></a></li>'
    + '<li class="nav-drop"><a href="#" class="' + (activePage === 'marea-33' || activePage === 'selva-36' ? 'nav-active' : '') + '"><span data-lang="es">Proyectos</span><span data-lang="en">Projects</span></a>'
    + '<div class="nav-drop-menu">'
    + '<a href="marea-33.html" class="' + ac('marea-33') + '">Marea 33</a>'
    + '<a href="selva-36.html" class="' + ac('selva-36') + '">Selva 36</a>'
    + '</div></li>'
    + '<li><a href="contact.html" class="' + ac('contact') + '"><span data-lang="es">Contacto</span><span data-lang="en">Contact</span></a></li>'
    + '</ul>'
    + '<div class="nav-right">'
    + '<button class="nav-ctrl" id="themeBtn" aria-label="Theme">' + icSun + icMoon + '</button>'
    + '<button class="nav-ctrl" id="langBtn" aria-label="Language">ES</button>'
    + '<a href="' + waUrl + '" class="nav-wa" target="_blank" rel="noopener">' + icWA + ' WhatsApp</a>'
    + '</div>'
    + '<button class="nav-burger" id="navBurger" aria-label="Menu"><span></span><span></span><span></span></button>'
    + '</div></nav>'
    + '<div class="mob-menu" id="mobMenu">'
    + '<a href="index.html"><span data-lang="es">Inicio</span><span data-lang="en">Home</span></a>'
    + '<a href="why-marea.html"><span data-lang="es">Por Qu&eacute; MAREA</span><span data-lang="en">Why MAREA</span></a>'
    + '<a href="#" id="mobProjToggle"><span data-lang="es">Proyectos</span><span data-lang="en">Projects</span></a>'
    + '<div class="mob-sub" id="mobSub" style="display:none">'
    + '<a href="marea-33.html">Marea 33</a>'
    + '<a href="selva-36.html">Selva 36</a>'
    + '</div>'
    + '<a href="contact.html"><span data-lang="es">Contacto</span><span data-lang="en">Contact</span></a>'
    + '</div>';

  container.insertAdjacentHTML('beforeend', html);

  /* Bind burger toggle */
  var burger = document.getElementById('navBurger');
  var mobMenu = document.getElementById('mobMenu');
  if (burger && mobMenu) {
    burger.addEventListener('click', function() {
      burger.classList.toggle('open');
      mobMenu.classList.toggle('open');
    });

    /* Close menu on link click */
    var mobLinks = mobMenu.querySelectorAll('a');
    for (var i = 0; i < mobLinks.length; i++) {
      mobLinks[i].addEventListener('click', function() {
        if (this.id === 'mobProjToggle') return;
        burger.classList.remove('open');
        mobMenu.classList.remove('open');
      });
    }
  }

  /* Mobile project dropdown toggle */
  var mobProjToggle = document.getElementById('mobProjToggle');
  var mobSub = document.getElementById('mobSub');
  if (mobProjToggle && mobSub) {
    mobProjToggle.addEventListener('click', function(e) {
      e.preventDefault();
      var isVisible = mobSub.style.display !== 'none';
      mobSub.style.display = isVisible ? 'none' : 'block';
    });
  }
}

/* Self-invoking: read data-active from #site-nav and render */
var navContainer = document.getElementById('site-nav');
if (navContainer) {
  renderNav(navContainer.dataset.active || 'home');
}
