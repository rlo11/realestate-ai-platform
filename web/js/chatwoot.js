/* ═══ MAREA — Chatwoot Widget SDK ═══ */
/* Chat widget initialization with auto-open and locale sync. */
/* Rules: var + function(), no arrow functions, DOM methods only. */

(function() {
  'use strict';

  /* Widget configuration */
  window.chatwootSettings = {
    hideMessageBubble: false,
    position: 'left',
    locale: 'es',
    type: 'expanded_bubble',
    launcherTitle: 'Asesor MAREA',
    showPopoutButton: false,
    darkMode: 'auto',
    showUnreadMessagesDialog: true
  };

  /* Load Chatwoot SDK script */
  var sdkScript = document.createElement('script');
  sdkScript.src = 'https://chat.marea-capital.example/packs/js/sdk.js';
  sdkScript.async = true;
  sdkScript.defer = true;
  document.head.appendChild(sdkScript);

  sdkScript.onload = function() {
    window.chatwootSDK.run({
      websiteToken: 'P8hEBNGQu4RtvxCj3MQnVogd',
      baseUrl: 'https://chat.marea-capital.example'
    });
  };

  /* Auto-open widget after 10 seconds */
  window.addEventListener('chatwoot:ready', function() {
    setTimeout(function() {
      if (window.$chatwoot && window.$chatwoot.toggle) {
        window.$chatwoot.toggle('open');
      }
    }, 10000);
  });

  /* Sync widget locale with site language */
  window.addEventListener('chatwoot:ready', function() {
    var siteLang = document.documentElement.lang || 'es';
    if (window.$chatwoot && window.$chatwoot.setLocale) {
      window.$chatwoot.setLocale(siteLang);
    }
  });
})();
