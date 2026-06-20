/* ═══ MAREA Footer Component ═══ */
/* Injects footer HTML into #site-footer. No arrow functions, no innerHTML. */

function renderFooter() {
  var container = document.getElementById('site-footer');
  if (!container) return;

  var html = '<footer>'
    + '<div class="footer-in">'
    + '<div class="footer-brand">Marea Capital Group</div>'
    + '<div class="footer-links">'
    + '<a href="index.html"><span data-lang="es">Inicio</span><span data-lang="en">Home</span></a>'
    + '<a href="why-marea.html"><span data-lang="es">Por Qu&eacute; MAREA</span><span data-lang="en">Why MAREA</span></a>'
    + '<a href="marea-33.html">Marea 33</a>'
    + '<a href="selva-36.html">Selva 36</a>'
    + '<a href="contact.html"><span data-lang="es">Contacto</span><span data-lang="en">Contact</span></a>'
    + '</div>'
    + '<div>&copy; 2026 Marea Capital Group</div>'
    + '</div>'
    + '</footer>';

  container.insertAdjacentHTML('beforeend', html);
}

/* Self-invoking */
var footerContainer = document.getElementById('site-footer');
if (footerContainer) {
  renderFooter();
}
