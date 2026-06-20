/* ═══ MAREA Gallery + Lightbox ═══ */
/* Thumbnail grid interaction with fullscreen lightbox. */
/* Keyboard nav, touch swipe, prev/next arrows, overlay close. */
/* Rules: var + function(), no arrow functions, DOM methods only. */

function initGallery(containerSelector) {
  var containers = document.querySelectorAll(containerSelector);
  if (!containers.length) return;

  for (var c = 0; c < containers.length; c++) {
    setupGallery(containers[c]);
  }
}

function setupGallery(container) {
  var thumbs = container.querySelectorAll('.gallery-thumb img');
  if (!thumbs.length) return;

  var images = [];
  for (var i = 0; i < thumbs.length; i++) {
    images.push(thumbs[i].src);
  }

  var currentIndex = 0;
  var lightbox = document.getElementById('lightbox');

  /* Create lightbox if it does not exist yet */
  if (!lightbox) {
    lightbox = document.createElement('div');
    lightbox.id = 'lightbox';
    lightbox.className = 'lightbox';
    lightbox.setAttribute('role', 'dialog');
    lightbox.setAttribute('aria-modal', 'true');

    var img = document.createElement('img');
    img.className = 'lightbox-img';
    img.alt = '';

    var closeBtn = document.createElement('button');
    closeBtn.className = 'lightbox-close';
    closeBtn.setAttribute('aria-label', getLang() === 'en' ? 'Close' : 'Cerrar');
    closeBtn.insertAdjacentHTML('beforeend',
      '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">'
      + '<line x1="18" y1="6" x2="6" y2="18"/>'
      + '<line x1="6" y1="6" x2="18" y2="18"/>'
      + '</svg>'
    );

    var prevBtn = document.createElement('button');
    prevBtn.className = 'lightbox-arrow lightbox-prev';
    prevBtn.setAttribute('aria-label', getLang() === 'en' ? 'Previous image' : 'Imagen anterior');
    prevBtn.insertAdjacentHTML('beforeend',
      '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">'
      + '<polyline points="15 18 9 12 15 6"/>'
      + '</svg>'
    );

    var nextBtn = document.createElement('button');
    nextBtn.className = 'lightbox-arrow lightbox-next';
    nextBtn.setAttribute('aria-label', getLang() === 'en' ? 'Next image' : 'Imagen siguiente');
    nextBtn.insertAdjacentHTML('beforeend',
      '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">'
      + '<polyline points="9 18 15 12 9 6"/>'
      + '</svg>'
    );

    lightbox.appendChild(closeBtn);
    lightbox.appendChild(prevBtn);
    lightbox.appendChild(img);
    lightbox.appendChild(nextBtn);
    document.body.appendChild(lightbox);

    /* Bind lightbox-level events (once) */
    closeBtn.addEventListener('click', function() {
      closeLightbox();
    });

    prevBtn.addEventListener('click', function(e) {
      e.stopPropagation();
      showPrev();
    });

    nextBtn.addEventListener('click', function(e) {
      e.stopPropagation();
      showNext();
    });

    /* Overlay click closes (but not on image or buttons) */
    lightbox.addEventListener('click', function(e) {
      if (e.target === lightbox) {
        closeLightbox();
      }
    });

    /* Keyboard navigation */
    document.addEventListener('keydown', function(e) {
      var lb = document.getElementById('lightbox');
      if (!lb || !lb.classList.contains('open')) return;

      if (e.key === 'Escape') {
        closeLightbox();
      } else if (e.key === 'ArrowLeft') {
        showPrev();
      } else if (e.key === 'ArrowRight') {
        showNext();
      }
    });

    /* Touch swipe support */
    var touchStartX = 0;
    var touchStartY = 0;

    lightbox.addEventListener('touchstart', function(e) {
      touchStartX = e.changedTouches[0].clientX;
      touchStartY = e.changedTouches[0].clientY;
    }, { passive: true });

    lightbox.addEventListener('touchend', function(e) {
      var deltaX = e.changedTouches[0].clientX - touchStartX;
      var deltaY = e.changedTouches[0].clientY - touchStartY;

      /* Only trigger if horizontal swipe is dominant */
      if (Math.abs(deltaX) > Math.abs(deltaY) && Math.abs(deltaX) > 50) {
        if (deltaX < 0) {
          showNext();
        } else {
          showPrev();
        }
      }
    }, { passive: true });
  }

  /* Store images array on lightbox element for access in nav functions */
  lightbox._galleryImages = images;

  /* Bind thumbnail clicks */
  for (var t = 0; t < thumbs.length; t++) {
    (function(index) {
      thumbs[index].parentElement.addEventListener('click', function() {
        currentIndex = index;
        lightbox._currentIndex = index;
        openLightbox(images, index);
      });
    })(t);
  }

  /* ── Helper functions ── */
  function getLang() {
    return document.documentElement.lang || 'es';
  }

  function openLightbox(imgs, idx) {
    var lb = document.getElementById('lightbox');
    if (!lb) return;
    lb._galleryImages = imgs;
    lb._currentIndex = idx;
    var lbImg = lb.querySelector('.lightbox-img');
    lbImg.src = imgs[idx];
    lbImg.alt = getLang() === 'en'
      ? 'Image ' + (idx + 1) + ' of ' + imgs.length
      : 'Imagen ' + (idx + 1) + ' de ' + imgs.length;
    lb.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function closeLightbox() {
    var lb = document.getElementById('lightbox');
    if (!lb) return;
    lb.classList.remove('open');
    document.body.style.overflow = '';
  }

  function showPrev() {
    var lb = document.getElementById('lightbox');
    if (!lb || !lb._galleryImages) return;
    var imgs = lb._galleryImages;
    var idx = lb._currentIndex;
    idx = (idx - 1 + imgs.length) % imgs.length;
    lb._currentIndex = idx;
    fadeImage(imgs[idx], idx, imgs.length);
  }

  function showNext() {
    var lb = document.getElementById('lightbox');
    if (!lb || !lb._galleryImages) return;
    var imgs = lb._galleryImages;
    var idx = lb._currentIndex;
    idx = (idx + 1) % imgs.length;
    lb._currentIndex = idx;
    fadeImage(imgs[idx], idx, imgs.length);
  }

  function fadeImage(src, idx, total) {
    var lb = document.getElementById('lightbox');
    if (!lb) return;
    var lbImg = lb.querySelector('.lightbox-img');
    lbImg.style.opacity = '0';
    setTimeout(function() {
      lbImg.src = src;
      lbImg.alt = getLang() === 'en'
        ? 'Image ' + (idx + 1) + ' of ' + total
        : 'Imagen ' + (idx + 1) + ' de ' + total;
      lbImg.style.opacity = '1';
    }, 150);
  }
}

/* ── Self-invoke: init all gallery grids on page ── */
(function() {
  var grids = document.querySelectorAll('.gallery-grid');
  if (grids.length) {
    initGallery('.gallery-grid');
  }
})();
