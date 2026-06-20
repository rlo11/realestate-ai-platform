/* MAREA Contact Form -- n8n to Twenty CRM (Phase 15-05 migration, 2026) */
/* Rules: var + function(), no arrow functions, DOM methods only. */

(function() {
  var WEBHOOK_URL = 'https://auto.marea-capital.example/webhook/contact-form';
  var WA_HREF = 'https://wa.me/5219985550123?text=Hola%2C%20me%20interesa%20saber%20m%C3%A1s%20sobre%20sus%20desarrollos';

  function validateEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  }

  function getLang() {
    return document.documentElement.lang || 'es';
  }

  function clearChildren(el) {
    while (el.firstChild) {
      el.removeChild(el.firstChild);
    }
  }

  function clearErrors(form) {
    var existing = form.querySelectorAll('.field-error');
    for (var i = 0; i < existing.length; i++) {
      existing[i].parentNode.removeChild(existing[i]);
    }
  }

  function showFieldError(field, esMsg, enMsg) {
    var lang = getLang();
    var err = document.createElement('div');
    err.className = 'field-error';
    err.textContent = lang === 'en' ? enMsg : esMsg;
    var anchor = field.closest('.cv-field') || field.parentNode;
    anchor.appendChild(err);
  }

  function buildIconSvg(pathD, viewBox, strokeWidth) {
    var ns = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', viewBox || '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', strokeWidth || '2');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    var path = document.createElementNS(ns, 'path');
    path.setAttribute('d', pathD);
    svg.appendChild(path);
    return svg;
  }

  function buildSuccessCard(firstName) {
    var card = document.createElement('div');
    card.className = 'cv-success';

    var mark = document.createElement('div');
    mark.className = 'cv-success-mark';
    mark.appendChild(buildIconSvg('M5 13l4 4L19 7', '0 0 24 24', '2.5'));
    card.appendChild(mark);

    var lang = getLang();
    var heading = document.createElement('h3');
    var emTag = document.createElement('em');
    if (lang === 'en') {
      heading.appendChild(document.createTextNode('Thank you' + (firstName ? ', ' : '') + (firstName || '') + ' — '));
      emTag.textContent = 'we received your inquiry';
    } else {
      heading.appendChild(document.createTextNode('Gracias' + (firstName ? ', ' : '') + (firstName || '') + ' — '));
      emTag.textContent = 'recibimos tu consulta';
    }
    heading.appendChild(emTag);
    card.appendChild(heading);

    var message = document.createElement('p');
    message.textContent = lang === 'en'
      ? 'A member of our team will reach out within 24 hours with detailed options and next steps. If you prefer an immediate conversation, message us on WhatsApp.'
      : 'Un miembro de nuestro equipo te contactará en menos de 24 horas con información detallada y próximos pasos. Si prefieres una conversación inmediata, escríbenos por WhatsApp.';
    card.appendChild(message);

    var actions = document.createElement('div');
    actions.className = 'cv-success-actions';

    var waBtn = document.createElement('a');
    waBtn.href = WA_HREF;
    waBtn.className = 'btn btn-wa';
    var waSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    waSvg.setAttribute('width', '14');
    waSvg.setAttribute('height', '14');
    waSvg.setAttribute('viewBox', '0 0 24 24');
    waSvg.setAttribute('fill', 'currentColor');
    var waPath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    waPath.setAttribute('d', 'M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z');
    waSvg.appendChild(waPath);
    waBtn.appendChild(waSvg);
    waBtn.appendChild(document.createTextNode(' WhatsApp'));
    actions.appendChild(waBtn);

    var homeBtn = document.createElement('a');
    homeBtn.href = 'index.html';
    homeBtn.className = 'btn btn-outline';
    homeBtn.textContent = lang === 'en' ? 'Back to home' : 'Volver al inicio';
    actions.appendChild(homeBtn);

    card.appendChild(actions);
    return card;
  }

  function buildErrorCard() {
    var card = document.createElement('div');
    card.className = 'cv-error-card';

    var head = document.createElement('div');
    head.className = 'cv-error-card-head';
    head.appendChild(buildIconSvg('M12 9v4M12 17h.01M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z', '0 0 24 24', '2'));
    var lang = getLang();
    head.appendChild(document.createTextNode(lang === 'en' ? 'We could not send your inquiry' : 'No se pudo enviar tu consulta'));
    card.appendChild(head);

    var msg = document.createElement('p');
    msg.textContent = lang === 'en'
      ? 'There was a problem sending the form. Please try again, or reach us directly on WhatsApp — we usually reply within minutes.'
      : 'Hubo un problema al enviar el formulario. Intenta de nuevo, o escríbenos directo por WhatsApp — usualmente respondemos en minutos.';
    card.appendChild(msg);

    var waBtn = document.createElement('a');
    waBtn.href = WA_HREF;
    waBtn.className = 'btn btn-wa';
    var waSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    waSvg.setAttribute('width', '14');
    waSvg.setAttribute('height', '14');
    waSvg.setAttribute('viewBox', '0 0 24 24');
    waSvg.setAttribute('fill', 'currentColor');
    var waPath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    waPath.setAttribute('d', 'M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z');
    waSvg.appendChild(waPath);
    waBtn.appendChild(waSvg);
    waBtn.appendChild(document.createTextNode(' WhatsApp'));
    card.appendChild(waBtn);

    return card;
  }

  function setSubmitLoading(btn, savedChildren) {
    btn.disabled = true;
    clearChildren(btn);
    var lang = getLang();
    btn.appendChild(document.createTextNode(lang === 'en' ? 'Sending...' : 'Enviando...'));
  }

  function restoreSubmit(btn, savedChildren) {
    btn.disabled = false;
    clearChildren(btn);
    for (var i = 0; i < savedChildren.length; i++) {
      btn.appendChild(savedChildren[i]);
    }
  }

  function snapshotChildren(el) {
    var arr = [];
    for (var i = 0; i < el.childNodes.length; i++) {
      arr.push(el.childNodes[i]);
    }
    return arr;
  }

  function initContactForm() {
    var form = document.getElementById('contact-form');
    if (!form) return;

    var submitBtn = document.getElementById('contact-submit');
    var statusEl = document.getElementById('contact-status');
    var ledger = form.closest('.cv-ledger');
    var savedSubmitChildren = snapshotChildren(submitBtn);

    form.addEventListener('submit', function(e) {
      e.preventDefault();
      clearErrors(form);
      clearChildren(statusEl);

      var nameField = document.getElementById('contact-name');
      var emailField = document.getElementById('contact-email');
      var prefixField = document.getElementById('contact-prefix');
      var phoneField = document.getElementById('contact-phone');
      var messageField = document.getElementById('contact-message');
      var consentField = document.getElementById('contact-consent');
      var honeypotField = document.getElementById('contact-website');

      var name = nameField.value.trim();
      var email = emailField.value.trim();
      var prefix = prefixField.value;
      var phone = phoneField.value.trim();
      var message = messageField.value.trim();
      var consent = consentField.checked;
      var honeypot = honeypotField ? honeypotField.value : '';

      var devRadios = form.querySelectorAll('input[name="development"]');
      var selectedDev = '';
      for (var d = 0; d < devRadios.length; d++) {
        if (devRadios[d].checked) {
          selectedDev = devRadios[d].value;
          break;
        }
      }

      var valid = true;
      if (!name) {
        showFieldError(nameField, 'El nombre es requerido.', 'Name is required.');
        valid = false;
      }
      if (!email) {
        showFieldError(emailField, 'El correo es requerido.', 'Email is required.');
        valid = false;
      } else if (!validateEmail(email)) {
        showFieldError(emailField, 'Ingresa un correo valido.', 'Enter a valid email address.');
        valid = false;
      }
      if (!consent) {
        showFieldError(consentField, 'Debes aceptar para continuar.', 'You must agree to continue.');
        valid = false;
      }
      if (!valid) return;

      setSubmitLoading(submitBtn, savedSubmitChildren);

      var fullPhone = '';
      if (phone) {
        fullPhone = prefix + phone;
      }

      var payload = {
        name: name,
        email: email,
        phone: fullPhone,
        development_slug: selectedDev,
        message: message,
        consent_timestamp: new Date().toISOString(),
        source: 'Contact Form',
        website: honeypot
      };

      fetch(WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      }).then(function(response) {
        if (response.ok) {
          var firstName = name.split(/\s+/)[0] || '';
          form.style.display = 'none';
          var successCard = buildSuccessCard(firstName);
          if (ledger) {
            ledger.appendChild(successCard);
          } else {
            statusEl.appendChild(successCard);
          }
        } else {
          throw new Error('HTTP ' + response.status);
        }
      }).catch(function() {
        restoreSubmit(submitBtn, savedSubmitChildren);
        clearChildren(statusEl);
        statusEl.appendChild(buildErrorCard());
      });
    });
  }

  if (document.getElementById('contact-form')) {
    initContactForm();
  }
})();
