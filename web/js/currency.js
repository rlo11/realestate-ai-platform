/* ═══ MAREA — Currency Toggle ═══ */
/* MXN / USD / CAD toggle with localStorage persistence. */
/* Rules: var + function(), no arrow functions, no innerHTML. */

(function() {
  var RATES = { USD: 1, MXN: 20.0, CAD: 1.37 };
  var STORAGE_KEY = 'marea-currency';
  var activeCurrency = localStorage.getItem(STORAGE_KEY) || null;

  var formatters = {
    USD: new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }),
    MXN: new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', maximumFractionDigits: 0 }),
    CAD: new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD', maximumFractionDigits: 0 })
  };

  function formatPrice(amount, currency, isApprox) {
    var formatted = formatters[currency].format(amount);
    return isApprox ? '~' + formatted : formatted;
  }

  function updateAllPrices() {
    // Elements with data-price-usd
    var usdEls = document.querySelectorAll('[data-price-usd]');
    for (var i = 0; i < usdEls.length; i++) {
      var usdAmount = parseFloat(usdEls[i].getAttribute('data-price-usd'));
      if (isNaN(usdAmount)) continue;
      var converted = Math.round(usdAmount * RATES[activeCurrency]);
      var isApprox = activeCurrency !== 'USD';
      usdEls[i].textContent = formatPrice(converted, activeCurrency, isApprox);
    }

    // Elements with data-price-mxn
    var mxnEls = document.querySelectorAll('[data-price-mxn]');
    for (var j = 0; j < mxnEls.length; j++) {
      var mxnAmount = parseFloat(mxnEls[j].getAttribute('data-price-mxn'));
      if (isNaN(mxnAmount)) continue;
      var inUsd = mxnAmount / RATES.MXN;
      var convertedMxn = Math.round(inUsd * RATES[activeCurrency]);
      var isApproxMxn = activeCurrency !== 'MXN';
      mxnEls[j].textContent = formatPrice(convertedMxn, activeCurrency, isApproxMxn);
    }

    // Notify calculators if they exist
    if (typeof window.onCurrencyChange === 'function') {
      window.onCurrencyChange(activeCurrency);
    }
  }

  function setActiveButton(container, currency) {
    var btns = container.querySelectorAll('.currency-btn');
    for (var k = 0; k < btns.length; k++) {
      if (btns[k].getAttribute('data-currency') === currency) {
        btns[k].classList.add('active');
      } else {
        btns[k].classList.remove('active');
      }
    }
  }

  function initCurrencyToggle() {
    var containers = document.querySelectorAll('.currency-toggle');
    if (containers.length === 0) return;

    // Determine default currency from page if not stored
    if (!activeCurrency) {
      var firstContainer = containers[0];
      activeCurrency = firstContainer.getAttribute('data-default-currency') || 'USD';
    }

    var currencies = ['MXN', 'USD', 'CAD'];

    for (var c = 0; c < containers.length; c++) {
      var container = containers[c];

      for (var i = 0; i < currencies.length; i++) {
        var btn = document.createElement('button');
        btn.className = 'currency-btn';
        btn.setAttribute('data-currency', currencies[i]);
        btn.textContent = currencies[i];
        btn.setAttribute('type', 'button');

        btn.addEventListener('click', function(e) {
          var selected = e.target.getAttribute('data-currency');
          activeCurrency = selected;
          localStorage.setItem(STORAGE_KEY, selected);

          // Update all toggle containers
          var allContainers = document.querySelectorAll('.currency-toggle');
          for (var a = 0; a < allContainers.length; a++) {
            setActiveButton(allContainers[a], selected);
          }

          updateAllPrices();
        });

        container.appendChild(btn);
      }

      setActiveButton(container, activeCurrency);
    }

    // Initial price update
    updateAllPrices();
  }

  // Expose activeCurrency for calculators
  window.getActiveCurrency = function() {
    return activeCurrency || 'USD';
  };

  window.formatPrice = formatPrice;
  window.RATES = RATES;

  // Self-invoke
  if (document.querySelector('.currency-toggle')) {
    initCurrencyToggle();
  }
})();
