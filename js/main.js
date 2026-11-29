/* ==========================================================================
   Gatherly — Global Initialization, Theme, Navigation, BOM & Forms (Vanilla JS)
   ========================================================================== */

(function (global) {
  'use strict';

  function applyTheme(theme) {
    const safeTheme = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', safeTheme);
    const toggleBtn = document.querySelector('#theme-toggle-btn');
    if (toggleBtn) {
      toggleBtn.setAttribute('aria-pressed', safeTheme === 'dark' ? 'true' : 'false');
      toggleBtn.textContent = safeTheme === 'dark' ? 'Light Mode' : 'Dark Mode';
    }
  }

  function initThemeManager() {
    const S = global.GatherlyStorage;
    const initial = S ? S.getTheme() : 'light';
    applyTheme(initial);

    const toggleBtn = document.querySelector('#theme-toggle-btn');
    if (toggleBtn) {
      toggleBtn.addEventListener('click', function () {
        const current = document.documentElement.getAttribute('data-theme');
        const next = current === 'dark' ? 'light' : 'dark';
        applyTheme(next);
        if (S) {
          S.setTheme(next);
        }
      });
    }
  }

  function initResponsiveNav() {
    const toggleBtn = document.querySelector('#mobile-nav-toggle');
    const nav = document.querySelector('#primary-navigation');
    if (!toggleBtn || !nav) {
      return;
    }

    function setNavOpen(isOpen) {
      nav.classList.toggle('is-open', isOpen);
      toggleBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      toggleBtn.textContent = isOpen ? 'Close' : 'Menu';
    }

    toggleBtn.addEventListener('click', function () {
      const expanded = toggleBtn.getAttribute('aria-expanded') === 'true';
      setNavOpen(!expanded);
    });

    // Keyboard Escape closes mobile menu
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && toggleBtn.getAttribute('aria-expanded') === 'true') {
        setNavOpen(false);
        toggleBtn.focus();
      }
    });

    // BOM window resize check closes mobile drawer at desktop widths
    global.addEventListener('resize', function () {
      if (global.innerWidth > 880 && nav.classList.contains('is-open')) {
        setNavOpen(false);
      }
    });
  }

  function initNavigatorOnlineWatch() {
    const banner = document.querySelector('#offline-status-banner');
    if (!banner || typeof global.navigator === 'undefined') {
      return;
    }

    function syncConnectivity() {
      if (global.navigator.onLine === false) {
        banner.textContent =
          'Your browser appears offline (' +
          (global.navigator.language || 'en') +
          '). Saved registrations remain readable from localStorage.';
        banner.classList.remove('hidden');
      } else {
        banner.classList.add('hidden');
      }
    }

    syncConnectivity();
    global.addEventListener('online', syncConnectivity);
    global.addEventListener('offline', syncConnectivity);
  }

  function initNewsletterForm() {
    const form = document.querySelector('#newsletter-form');
    if (!form) {
      return;
    }
    const V = global.GatherlyValidation;
    const S = global.GatherlyStorage;
    const emailInput = document.querySelector('#newsletter-email');
    const errorEl = document.querySelector('#newsletter-error');
    const successEl = document.querySelector('#newsletter-success');

    if (S) {
      const prefs = S.getUiPreferences();
      if (prefs.newsletterEmail && successEl) {
        successEl.textContent =
          'Saved subscription preference for ' + prefs.newsletterEmail + ' (local demo).';
        successEl.classList.remove('hidden');
      }
    }

    emailInput.addEventListener('input', function () {
      if (emailInput.getAttribute('aria-invalid') === 'true') {
        const res = V.validateEmail(emailInput.value);
        if (res.valid) {
          V.clearFieldError(emailInput, errorEl);
        }
      }
    });

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      if (successEl) {
        successEl.classList.add('hidden');
      }

      const res = V.validateEmail(emailInput.value);
      if (!res.valid) {
        V.setFieldError(emailInput, errorEl, res.message);
        emailInput.focus();
        return;
      }

      V.clearFieldError(emailInput, errorEl);
      if (S) {
        S.updateUiPreferences({ newsletterEmail: res.value });
      }
      if (successEl) {
        successEl.textContent =
          'Thank you. Newsletter preference saved locally for ' + res.value + '.';
        successEl.classList.remove('hidden');
      }
      emailInput.value = '';
    });
  }

  function initContactForm() {
    const form = document.querySelector('#contact-form');
    if (!form) {
      return;
    }

    const V = global.GatherlyValidation;
    const S = global.GatherlyStorage;

    const nameInput = document.querySelector('#contact-name');
    const emailInput = document.querySelector('#contact-email');
    const topicSelect = document.querySelector('#contact-topic');
    const msgInput = document.querySelector('#contact-message');

    const nameErr = document.querySelector('#err-contact-name');
    const emailErr = document.querySelector('#err-contact-email');
    const msgErr = document.querySelector('#err-contact-message');
    const successBanner = document.querySelector('#contact-success-banner');

    // BOM location query param prefill for "Host an Event" CTA
    const params = new URLSearchParams(global.location.search);
    if (params.get('inquiry') === 'host' && topicSelect) {
      topicSelect.value = 'Host an Event or Workshop';
    }

    nameInput.addEventListener('input', function () {
      if (nameInput.getAttribute('aria-invalid') === 'true' && V.validateFullName(nameInput.value).valid) {
        V.clearFieldError(nameInput, nameErr);
      }
    });

    emailInput.addEventListener('input', function () {
      if (emailInput.getAttribute('aria-invalid') === 'true' && V.validateEmail(emailInput.value).valid) {
        V.clearFieldError(emailInput, emailErr);
      }
    });

    msgInput.addEventListener('input', function () {
      if (msgInput.getAttribute('aria-invalid') === 'true' && V.validateMessage(msgInput.value, 15).valid) {
        V.clearFieldError(msgInput, msgErr);
      }
    });

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      if (successBanner) {
        successBanner.classList.add('hidden');
      }

      const nameRes = V.validateFullName(nameInput.value);
      const emailRes = V.validateEmail(emailInput.value);
      const msgRes = V.validateMessage(msgInput.value, 15);

      if (!nameRes.valid) V.setFieldError(nameInput, nameErr, nameRes.message);
      else V.clearFieldError(nameInput, nameErr);

      if (!emailRes.valid) V.setFieldError(emailInput, emailErr, emailRes.message);
      else V.clearFieldError(emailInput, emailErr);

      if (!msgRes.valid) V.setFieldError(msgInput, msgErr, msgRes.message);
      else V.clearFieldError(msgInput, msgErr);

      if (!nameRes.valid) {
        nameInput.focus();
        return;
      }
      if (!emailRes.valid) {
        emailInput.focus();
        return;
      }
      if (!msgRes.valid) {
        msgInput.focus();
        return;
      }

      if (S) {
        S.saveContactInquiry({
          name: nameRes.value,
          email: emailRes.value,
          topic: topicSelect ? topicSelect.value : 'General Inquiry',
          message: msgRes.value
        });
      }

      if (successBanner) {
        successBanner.textContent =
          'Thank you, ' +
          nameRes.value +
          '. Your inquiry regarding "' +
          (topicSelect ? topicSelect.value : 'General Inquiry') +
          '" has been recorded in this browser demo.';
        successBanner.classList.remove('hidden');
      }

      form.reset();
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    initThemeManager();
    initResponsiveNav();
    initNavigatorOnlineWatch();
    initNewsletterForm();
    initContactForm();

    if (global.GatherlyEvents) {
      global.GatherlyEvents.initHomepageSections();
      global.GatherlyEvents.initExplorePage();
      global.GatherlyEvents.initEventDetailsPage();
    }

    if (global.GatherlyRegistration) {
      global.GatherlyRegistration.initRegistrationPage();
      global.GatherlyRegistration.initMyRegistrationsPage();
    }
  });
})(window);
