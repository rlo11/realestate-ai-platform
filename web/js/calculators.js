/* ═══ MAREA — Calculators (Payment Plan + ROI) ═══ */
/* Rules: var + function(), no arrow functions, no innerHTML. */

(function() {

  /* ═══ HELPERS ═══ */

  function getActiveCurrency() {
    if (typeof window.getActiveCurrency === 'function') {
      return window.getActiveCurrency();
    }
    return localStorage.getItem('marea-currency') || 'USD';
  }

  function getLang() {
    return document.documentElement.lang || 'es';
  }

  function fmtPrice(amount, currency, isApprox) {
    if (typeof window.formatPrice === 'function') {
      return window.formatPrice(amount, currency, isApprox);
    }
    var formatted = new Intl.NumberFormat('en-US', {
      style: 'currency', currency: currency, maximumFractionDigits: 0
    }).format(amount);
    return isApprox ? '~' + formatted : formatted;
  }

  function getRates() {
    if (typeof window.RATES === 'object') {
      return window.RATES;
    }
    return { USD: 1, MXN: 20.0, CAD: 1.37 };
  }

  function convertToActive(priceUsd, priceMxn) {
    var rates = getRates();
    var currency = getActiveCurrency();
    var baseUsd;
    var nativeCurrency;

    if (priceUsd && priceUsd > 0) {
      baseUsd = priceUsd;
      nativeCurrency = 'USD';
    } else {
      baseUsd = priceMxn / rates.MXN;
      nativeCurrency = 'MXN';
    }

    var converted = Math.round(baseUsd * rates[currency]);
    var isApprox = currency !== nativeCurrency;
    return { amount: converted, formatted: fmtPrice(converted, currency, isApprox) };
  }

  function createBilingualSpan(esText, enText) {
    var wrapper = document.createDocumentFragment();
    var esSpan = document.createElement('span');
    esSpan.setAttribute('data-lang', 'es');
    esSpan.textContent = esText;
    var enSpan = document.createElement('span');
    enSpan.setAttribute('data-lang', 'en');
    enSpan.textContent = enText;
    wrapper.appendChild(esSpan);
    wrapper.appendChild(enSpan);
    return wrapper;
  }

  /* ═══ PAYMENT PLAN CALCULATOR ═══ */

  function initPaymentCalc(containerId, unitTypes) {
    var container = document.getElementById(containerId);
    if (!container) return;

    // Clear existing static content
    while (container.firstChild) {
      container.removeChild(container.firstChild);
    }

    // Build calc-grid
    var grid = document.createElement('div');
    grid.className = 'calc-grid';

    // Left: inputs
    var inputs = document.createElement('div');
    inputs.className = 'calc-inputs';

    // Unit type selector
    var field = document.createElement('div');
    field.className = 'calc-field';
    var label = document.createElement('label');
    label.setAttribute('for', containerId + '-select');
    label.appendChild(createBilingualSpan('Tipo de unidad', 'Unit type'));
    field.appendChild(label);

    var select = document.createElement('select');
    select.id = containerId + '-select';

    for (var i = 0; i < unitTypes.length; i++) {
      var opt = document.createElement('option');
      opt.value = i;
      opt.setAttribute('data-price-usd', unitTypes[i].price_usd);
      opt.setAttribute('data-price-mxn', unitTypes[i].price_mxn);
      var lang = getLang();
      opt.textContent = lang === 'en' ? unitTypes[i].name_en : unitTypes[i].name_es;
      select.appendChild(opt);
    }

    field.appendChild(select);
    inputs.appendChild(field);

    // Right: results
    var results = document.createElement('div');
    results.className = 'calc-results';
    results.id = containerId + '-results';

    // Result items
    var items = [
      { id: 'enganche', es: 'Enganche (30%)', en: 'Down Payment (30%)' },
      { id: 'monthly', es: '18 Mensualidades', en: '18 Monthly Installments' },
      { id: 'delivery', es: 'Entrega (30%)', en: 'At Delivery (30%)' },
      { id: 'total', es: 'Total', en: 'Total' }
    ];

    for (var r = 0; r < items.length; r++) {
      var item = document.createElement('div');
      item.className = 'calc-result-item';

      var labelSpan = document.createElement('span');
      labelSpan.className = 'calc-result-label';
      labelSpan.appendChild(createBilingualSpan(items[r].es, items[r].en));

      var valSpan = document.createElement('span');
      valSpan.className = 'calc-result-val';
      valSpan.id = containerId + '-' + items[r].id;
      valSpan.textContent = '--';

      item.appendChild(labelSpan);
      item.appendChild(valSpan);
      results.appendChild(item);
    }

    grid.appendChild(inputs);
    grid.appendChild(results);
    container.appendChild(grid);

    // CTA link below results
    var ctaP = document.createElement('p');
    ctaP.style.marginTop = '24px';
    var ctaLink = document.createElement('a');
    ctaLink.href = 'contact.html';
    ctaLink.className = 'btn btn-gold';
    ctaLink.style.marginTop = '8px';
    ctaLink.appendChild(createBilingualSpan('Habla con un asesor', 'Talk to an advisor'));
    ctaP.appendChild(ctaLink);
    container.appendChild(ctaP);

    // Calculate function
    function calculate() {
      var idx = parseInt(select.value, 10);
      var unit = unitTypes[idx];
      var result = convertToActive(unit.price_usd, unit.price_mxn);
      var total = result.amount;
      var currency = getActiveCurrency();
      var nativeCurrency = (unit.price_usd && unit.price_usd > 0) ? 'USD' : 'MXN';
      var isApprox = currency !== nativeCurrency;

      var enganche = Math.round(total * 0.30);
      var monthlyTotal = Math.round(total * 0.40);
      var monthly = Math.round(monthlyTotal / 18);
      var delivery = Math.round(total * 0.30);

      document.getElementById(containerId + '-enganche').textContent = fmtPrice(enganche, currency, isApprox);
      document.getElementById(containerId + '-monthly').textContent = fmtPrice(monthly, currency, isApprox);
      document.getElementById(containerId + '-delivery').textContent = fmtPrice(delivery, currency, isApprox);
      document.getElementById(containerId + '-total').textContent = fmtPrice(total, currency, false);
    }

    select.addEventListener('change', calculate);

    // Store reference for currency change updates
    if (!window._paymentCalcs) { window._paymentCalcs = []; }
    window._paymentCalcs.push(calculate);

    // Initial calculation
    calculate();
  }


  /* ═══ ROI CALCULATOR ═══ */

  function initROICalc(containerId) {
    var container = document.getElementById(containerId);
    if (!container) return;

    // Determine defaults based on development
    var isMarea = containerId.indexOf('marea') !== -1;
    var defaultPriceUsd = isMarea ? 225000 : 0;
    var defaultPriceMxn = isMarea ? 0 : 1975000;
    var defaultRentalUsd = isMarea ? 1500 : 0;
    var defaultRentalMxn = isMarea ? 0 : 8000;

    // Clear existing content
    while (container.firstChild) {
      container.removeChild(container.firstChild);
    }

    var grid = document.createElement('div');
    grid.className = 'calc-grid';

    // Left: inputs
    var inputs = document.createElement('div');
    inputs.className = 'calc-inputs';

    // Purchase price
    var priceField = document.createElement('div');
    priceField.className = 'calc-field';
    var priceLabel = document.createElement('label');
    priceLabel.setAttribute('for', containerId + '-price');
    priceLabel.appendChild(createBilingualSpan('Precio de compra (USD)', 'Purchase price (USD)'));
    priceField.appendChild(priceLabel);
    var priceInput = document.createElement('input');
    priceInput.type = 'number';
    priceInput.id = containerId + '-price';
    var rates = getRates();
    priceInput.value = defaultPriceUsd > 0 ? defaultPriceUsd : Math.round(defaultPriceMxn / rates.MXN);
    priceField.appendChild(priceInput);
    inputs.appendChild(priceField);

    // Monthly rental
    var rentalField = document.createElement('div');
    rentalField.className = 'calc-field';
    var rentalLabel = document.createElement('label');
    rentalLabel.setAttribute('for', containerId + '-rental');
    rentalLabel.appendChild(createBilingualSpan('Renta mensual estimada (USD)', 'Monthly rental estimate (USD)'));
    rentalField.appendChild(rentalLabel);
    var rentalInput = document.createElement('input');
    rentalInput.type = 'number';
    rentalInput.id = containerId + '-rental';
    rentalInput.value = defaultRentalUsd > 0 ? defaultRentalUsd : Math.round(defaultRentalMxn / rates.MXN);
    rentalField.appendChild(rentalInput);
    inputs.appendChild(rentalField);

    // Appreciation rate
    var appreciationField = document.createElement('div');
    appreciationField.className = 'calc-field';
    var appreciationLabel = document.createElement('label');
    appreciationLabel.setAttribute('for', containerId + '-appreciation');
    appreciationLabel.appendChild(createBilingualSpan('Apreciacion anual (%)', 'Annual appreciation (%)'));
    appreciationField.appendChild(appreciationLabel);
    var appreciationInput = document.createElement('input');
    appreciationInput.type = 'number';
    appreciationInput.id = containerId + '-appreciation';
    appreciationInput.value = 10;
    appreciationField.appendChild(appreciationInput);
    inputs.appendChild(appreciationField);

    // Time horizon
    var yearsField = document.createElement('div');
    yearsField.className = 'calc-field';
    var yearsLabel = document.createElement('label');
    yearsLabel.setAttribute('for', containerId + '-years');
    yearsLabel.appendChild(createBilingualSpan('Horizonte (anos)', 'Time horizon (years)'));
    yearsField.appendChild(yearsLabel);
    var yearsInput = document.createElement('input');
    yearsInput.type = 'number';
    yearsInput.id = containerId + '-years';
    yearsInput.value = 5;
    yearsField.appendChild(yearsInput);
    inputs.appendChild(yearsField);

    // Right: results
    var results = document.createElement('div');
    results.className = 'calc-results';

    var roiItems = [
      { id: 'projected', es: 'Valor Proyectado', en: 'Projected Value' },
      { id: 'rental-income', es: 'Ingreso por Renta Acumulado', en: 'Cumulative Rental Income' },
      { id: 'roi-total', es: 'ROI Total', en: 'Total ROI' }
    ];

    for (var m = 0; m < roiItems.length; m++) {
      var roiItem = document.createElement('div');
      roiItem.className = 'calc-result-item';

      var roiLabel = document.createElement('span');
      roiLabel.className = 'calc-result-label';
      roiLabel.appendChild(createBilingualSpan(roiItems[m].es, roiItems[m].en));

      var roiVal = document.createElement('span');
      roiVal.className = 'calc-result-val';
      roiVal.id = containerId + '-' + roiItems[m].id;
      roiVal.textContent = '--';

      roiItem.appendChild(roiLabel);
      roiItem.appendChild(roiVal);
      results.appendChild(roiItem);
    }

    grid.appendChild(inputs);
    grid.appendChild(results);
    container.appendChild(grid);

    // ROI calculation
    function calcROI() {
      var price = parseFloat(priceInput.value) || 0;
      var rental = parseFloat(rentalInput.value) || 0;
      var appreciation = parseFloat(appreciationInput.value) || 0;
      var years = parseInt(yearsInput.value, 10) || 1;

      if (price <= 0) return;

      var currency = getActiveCurrency();
      var ratesLocal = getRates();

      var projectedValue = Math.round(price * Math.pow(1 + appreciation / 100, years));
      var cumulativeRental = Math.round(rental * 12 * years);
      var roiPct = ((projectedValue + cumulativeRental - price) / price * 100).toFixed(1);

      // Convert to active currency for display
      var projConverted = Math.round(projectedValue * ratesLocal[currency]);
      var rentalConverted = Math.round(cumulativeRental * ratesLocal[currency]);
      var isApprox = currency !== 'USD';

      document.getElementById(containerId + '-projected').textContent = fmtPrice(projConverted, currency, isApprox);
      document.getElementById(containerId + '-rental-income').textContent = fmtPrice(rentalConverted, currency, isApprox);
      document.getElementById(containerId + '-roi-total').textContent = roiPct + '%';
    }

    // Debounce
    var roiTimer = null;
    function debounceROI() {
      if (roiTimer) { clearTimeout(roiTimer); }
      roiTimer = setTimeout(function() { calcROI(); }, 300);
    }

    priceInput.addEventListener('input', debounceROI);
    rentalInput.addEventListener('input', debounceROI);
    appreciationInput.addEventListener('input', debounceROI);
    yearsInput.addEventListener('input', debounceROI);

    // Store reference for currency change updates
    if (!window._roiCalcs) { window._roiCalcs = []; }
    window._roiCalcs.push(calcROI);

    // Initial calculation
    calcROI();
  }


  /* ═══ CURRENCY CHANGE HANDLER ═══ */

  window.onCurrencyChange = function() {
    // Re-run all payment calculators
    if (window._paymentCalcs) {
      for (var i = 0; i < window._paymentCalcs.length; i++) {
        window._paymentCalcs[i]();
      }
    }
    // Re-run all ROI calculators
    if (window._roiCalcs) {
      for (var j = 0; j < window._roiCalcs.length; j++) {
        window._roiCalcs[j]();
      }
    }
  };


  /* ═══ INIT ═══ */

  // Payment calculators
  var mareaCalc = document.getElementById('payment-calc-marea');
  if (mareaCalc) {
    initPaymentCalc('payment-calc-marea', [
      { name_es: 'Studio', name_en: 'Studio', price_usd: 225000, price_mxn: 0 },
      { name_es: 'Loft 1 Recamara', name_en: '1BR Loft', price_usd: 275000, price_mxn: 0 }
    ]);
  }
  var ekbCalc = document.getElementById('payment-calc-ekb');
  if (ekbCalc) {
    initPaymentCalc('payment-calc-ekb', [
      { name_es: 'Single (1 Rec)', name_en: 'Single (1BR)', price_usd: 0, price_mxn: 1975000 },
      { name_es: 'Family (2 Rec)', name_en: 'Family (2BR)', price_usd: 0, price_mxn: 3025000 }
    ]);
  }

  // ROI calculators
  var roiMarea = document.getElementById('roi-calc-marea');
  if (roiMarea) { initROICalc('roi-calc-marea'); }
  var roiEkb = document.getElementById('roi-calc-ekb');
  if (roiEkb) { initROICalc('roi-calc-ekb'); }

})();
