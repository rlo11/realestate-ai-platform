/* ═══ MAREA Availability Grid ═══ */
/* Fetches units from PocketBase, renders color-coded availability grids. */
/* Depends on: js/lib/pocketbase.umd.js loaded before this script. */
/* Rules: var + function(), no arrow functions, no innerHTML. */

(function() {
  var PB_URL = 'https://api.marea-capital.example';
  var pb = new PocketBase(PB_URL);

  function getLang() {
    return document.documentElement.lang || 'es';
  }

  /* ── Skeleton loading state ── */
  function renderSkeletonGrid(container, towerCount, floorsPerTower) {
    /* Clear container */
    while (container.firstChild) {
      container.removeChild(container.firstChild);
    }

    var towersDiv = document.createElement('div');
    towersDiv.className = 'avail-towers';

    for (var t = 0; t < towerCount; t++) {
      var towerGrid = document.createElement('div');
      towerGrid.className = 'avail-grid';

      var towerHeader = document.createElement('h4');
      var skelTitle = document.createElement('span');
      skelTitle.className = 'skeleton';
      skelTitle.style.display = 'inline-block';
      skelTitle.style.width = '80px';
      skelTitle.style.height = '20px';
      towerHeader.appendChild(skelTitle);
      towerGrid.appendChild(towerHeader);

      for (var f = 0; f < floorsPerTower; f++) {
        var row = document.createElement('div');
        row.className = 'avail-row';

        var floorLabel = document.createElement('div');
        floorLabel.className = 'avail-floor skeleton';
        floorLabel.style.height = '28px';
        row.appendChild(floorLabel);

        var cellA = document.createElement('div');
        cellA.className = 'avail-cell skeleton';
        cellA.style.height = '28px';
        row.appendChild(cellA);

        var cellB = document.createElement('div');
        cellB.className = 'avail-cell skeleton';
        cellB.style.height = '28px';
        row.appendChild(cellB);

        towerGrid.appendChild(row);
      }

      towersDiv.appendChild(towerGrid);
    }

    container.appendChild(towersDiv);
  }

  /* ── Error state ── */
  function renderError(container, developmentSlug) {
    while (container.firstChild) {
      container.removeChild(container.firstChild);
    }

    var errBox = document.createElement('div');
    errBox.className = 'error-box';

    var msg = document.createElement('p');
    var lang = getLang();
    msg.textContent = lang === 'en'
      ? 'Could not load availability data. Please try again.'
      : 'No se pudo cargar la disponibilidad. Intenta de nuevo.';
    errBox.appendChild(msg);

    var retryBtn = document.createElement('button');
    retryBtn.className = 'btn btn-outline';
    retryBtn.textContent = lang === 'en' ? 'Retry' : 'Reintentar';
    retryBtn.addEventListener('click', function() {
      loadAvailability(container.id, developmentSlug);
    });
    errBox.appendChild(retryBtn);

    container.appendChild(errBox);
  }

  /* ── Render legend ── */
  function renderLegend(container) {
    var lang = getLang();
    var legend = document.createElement('div');
    legend.className = 'avail-legend';

    var items = [
      { cls: 'avail-available', es: 'Disponible', en: 'Available' },
      { cls: 'avail-reserved', es: 'Reservado', en: 'Reserved' },
      { cls: 'avail-sold', es: 'Vendido', en: 'Sold' }
    ];

    for (var i = 0; i < items.length; i++) {
      var span = document.createElement('span');
      var dot = document.createElement('span');
      dot.className = 'dot ' + items[i].cls;
      span.appendChild(dot);

      var labelSpanEs = document.createElement('span');
      labelSpanEs.setAttribute('data-lang', 'es');
      labelSpanEs.textContent = items[i].es;
      span.appendChild(labelSpanEs);

      var labelSpanEn = document.createElement('span');
      labelSpanEn.setAttribute('data-lang', 'en');
      labelSpanEn.textContent = items[i].en;
      span.appendChild(labelSpanEn);

      legend.appendChild(span);
    }

    container.appendChild(legend);
  }

  /* ── Main load function ── */
  function loadAvailability(containerId, developmentSlug) {
    var container = document.getElementById(containerId);
    if (!container) return;

    /* Determine skeleton dimensions based on slug */
    var skelTowers = developmentSlug === 'marea-33' ? 2 : 3;
    var skelFloors = developmentSlug === 'marea-33' ? 7 : 4;
    renderSkeletonGrid(container, skelTowers, skelFloors);

    /* Fetch development to get its ID */
    pb.collection('developments').getFirstListItem('slug = "' + developmentSlug + '"')
      .then(function(dev) {
        return pb.collection('units').getFullList({
          filter: 'development = "' + dev.id + '"',
          sort: 'tower,floor,unit_number'
        });
      })
      .then(function(units) {
        renderGrid(container, units, developmentSlug);
      })
      .catch(function(err) {
        console.error('Availability fetch error:', err);
        renderError(container, developmentSlug);
      });
  }

  /* ── Render availability grid from unit data ── */
  function renderGrid(container, units, developmentSlug) {
    while (container.firstChild) {
      container.removeChild(container.firstChild);
    }

    /* Group units by tower */
    var towers = {};
    var towerOrder = [];
    for (var i = 0; i < units.length; i++) {
      var u = units[i];
      if (!towers[u.tower]) {
        towers[u.tower] = {};
        towerOrder.push(u.tower);
      }
      if (!towers[u.tower][u.floor]) {
        towers[u.tower][u.floor] = [];
      }
      towers[u.tower][u.floor].push(u);
    }

    var towersDiv = document.createElement('div');
    towersDiv.className = 'avail-towers';

    for (var t = 0; t < towerOrder.length; t++) {
      var towerName = towerOrder[t];
      var towerData = towers[towerName];

      var towerGrid = document.createElement('div');
      towerGrid.className = 'avail-grid';

      var towerHeader = document.createElement('h4');
      towerHeader.textContent = towerName;
      towerGrid.appendChild(towerHeader);

      /* Sort floors descending (highest first) */
      var floors = [];
      for (var f in towerData) {
        if (towerData.hasOwnProperty(f)) {
          floors.push(parseInt(f, 10));
        }
      }
      floors.sort(function(a, b) { return b - a; });

      for (var fi = 0; fi < floors.length; fi++) {
        var floorNum = floors[fi];
        var floorUnits = towerData[floorNum];

        var row = document.createElement('div');
        row.className = 'avail-row';

        /* Floor label */
        var floorLabel = document.createElement('div');
        floorLabel.className = 'avail-floor';

        var floorEs = document.createElement('span');
        floorEs.setAttribute('data-lang', 'es');
        floorEs.textContent = floorNum === 0 ? 'PB' : 'Piso ' + floorNum;
        floorLabel.appendChild(floorEs);

        var floorEn = document.createElement('span');
        floorEn.setAttribute('data-lang', 'en');
        floorEn.textContent = floorNum === 0 ? 'Ground' : 'Floor ' + floorNum;
        floorLabel.appendChild(floorEn);

        row.appendChild(floorLabel);

        /* Unit cells container */
        var cellsWrap = document.createElement('div');
        cellsWrap.className = 'avail-cells';

        /* Unit cells */
        for (var ui = 0; ui < floorUnits.length; ui++) {
          var unit = floorUnits[ui];
          var cell = document.createElement('div');
          cell.className = 'avail-cell';

          if (unit.status === 'sold') {
            cell.classList.add('avail-sold');
            var soldEs = document.createElement('span');
            soldEs.setAttribute('data-lang', 'es');
            soldEs.textContent = 'Vendido';
            cell.appendChild(soldEs);
            var soldEn = document.createElement('span');
            soldEn.setAttribute('data-lang', 'en');
            soldEn.textContent = 'Sold';
            cell.appendChild(soldEn);
          } else if (unit.status === 'reserved') {
            cell.classList.add('avail-reserved');
            cell.textContent = unit.unit_number;
            cell.style.cursor = 'pointer';
            cell.addEventListener('click', (function(slug) {
              return function() {
                window.location.href = 'contact.html?development=' + encodeURIComponent(slug);
              };
            })(developmentSlug));
          } else {
            cell.classList.add('avail-available');
            cell.textContent = unit.unit_number;
            cell.style.cursor = 'pointer';
            cell.addEventListener('click', (function(slug) {
              return function() {
                window.location.href = 'contact.html?development=' + encodeURIComponent(slug);
              };
            })(developmentSlug));
          }

          cellsWrap.appendChild(cell);
        }

        row.appendChild(cellsWrap);
        towerGrid.appendChild(row);
      }

      towersDiv.appendChild(towerGrid);
    }

    container.appendChild(towersDiv);
    renderLegend(container);

    /* Update dynamic availability counts on the page */
    var availCount = 0;
    var totalCount = units.length;
    for (var ac = 0; ac < units.length; ac++) {
      if (units[ac].status === 'available') availCount++;
    }
    var countEls = document.querySelectorAll('[data-avail-count="' + developmentSlug + '"]');
    for (var ce = 0; ce < countEls.length; ce++) {
      countEls[ce].textContent = availCount;
    }
    var totalEls = document.querySelectorAll('[data-total-count="' + developmentSlug + '"]');
    for (var te = 0; te < totalEls.length; te++) {
      totalEls[te].textContent = totalCount;
    }
  }

  /* ── Self-invoke: find all [data-availability] elements ── */
  var availEls = document.querySelectorAll('[data-availability]');
  for (var a = 0; a < availEls.length; a++) {
    var el = availEls[a];
    var slug = el.getAttribute('data-slug');
    if (el.id && slug) {
      loadAvailability(el.id, slug);
    }
  }
})();
