/* ==========================================================================
   Gatherly — Storage Management Module (Vanilla JS)
   Handles localStorage (theme, registrations, UI prefs) & sessionStorage
   (registration drafts, current event selection, filter state).
   Never stores passwords or sensitive payment credentials.
   ========================================================================== */

(function (global) {
  'use strict';

  const KEYS = {
    THEME: 'gatherly_theme',
    REGISTRATIONS: 'gatherly_registrations',
    UI_PREFS: 'gatherly_ui_prefs',
    REG_DRAFT: 'gatherly_reg_draft',
    SELECTED_EVENT: 'gatherly_selected_event',
    NAV_STATE: 'gatherly_nav_state',
    CONTACT_SUBMISSIONS: 'gatherly_contact_inquiries'
  };

  function safeParse(raw, fallback) {
    if (!raw || typeof raw !== 'string') {
      return fallback;
    }
    try {
      const parsed = JSON.parse(raw);
      return parsed !== null && parsed !== undefined ? parsed : fallback;
    } catch (_err) {
      return fallback;
    }
  }

  function readLocal(key, fallback) {
    try {
      const raw = global.localStorage.getItem(key);
      return safeParse(raw, fallback);
    } catch (_err) {
      return fallback;
    }
  }

  function writeLocal(key, value) {
    try {
      global.localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (_err) {
      return false;
    }
  }

  function readSession(key, fallback) {
    try {
      const raw = global.sessionStorage.getItem(key);
      return safeParse(raw, fallback);
    } catch (_err) {
      return fallback;
    }
  }

  function writeSession(key, value) {
    try {
      global.sessionStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (_err) {
      return false;
    }
  }

  function removeSession(key) {
    try {
      global.sessionStorage.removeItem(key);
      return true;
    } catch (_err) {
      return false;
    }
  }

  /* Theme Preference (localStorage) */
  function getTheme() {
    try {
      const saved = global.localStorage.getItem(KEYS.THEME);
      if (saved === 'dark' || saved === 'light') {
        return saved;
      }
      if (global.matchMedia && global.matchMedia('(prefers-color-scheme: dark)').matches) {
        return 'dark';
      }
    } catch (_err) {
      return 'light';
    }
    return 'light';
  }

  function setTheme(theme) {
    const safeTheme = theme === 'dark' ? 'dark' : 'light';
    try {
      global.localStorage.setItem(KEYS.THEME, safeTheme);
      return true;
    } catch (_err) {
      return false;
    }
  }

  /* Registrations (localStorage) */
  function getRegistrations() {
    const list = readLocal(KEYS.REGISTRATIONS, []);
    return Array.isArray(list) ? list : [];
  }

  function saveRegistration(record) {
    try {
      if (!record || typeof record !== 'object') {
        return { ok: false, message: 'Invalid registration data.' };
      }
      // Strip any sensitive fields defensively before storing
      const sanitizedRecord = {
        registrationId: String(record.registrationId || ''),
        fullName: String(record.fullName || ''),
        email: String(record.email || ''),
        phone: String(record.phone || ''),
        dob: String(record.dob || ''),
        gender: String(record.gender || ''),
        eventId: String(record.eventId || ''),
        eventTitle: String(record.eventTitle || ''),
        eventDate: String(record.eventDate || ''),
        eventVenue: String(record.eventVenue || ''),
        eventType: String(record.eventType || ''),
        attendanceType: String(record.attendanceType || ''),
        seats: Number(record.seats) || 1,
        dietaryPreferences: Array.isArray(record.dietaryPreferences)
          ? record.dietaryPreferences.map(String)
          : [],
        unitPrice: Number(record.unitPrice) || 0,
        totalSimulatedAmount: Number(record.totalSimulatedAmount) || 0,
        paymentStatus: String(record.paymentStatus || 'Simulated — Confirmed (Demo)'),
        registrationDate: String(record.registrationDate || new Date().toISOString()),
        status: String(record.status || 'Confirmed (Local Demo)')
      };

      const existing = getRegistrations();
      existing.unshift(sanitizedRecord);
      const saved = writeLocal(KEYS.REGISTRATIONS, existing);
      if (!saved) {
        return { ok: false, message: 'Browser storage is unavailable. Registration could not be saved.' };
      }
      return { ok: true, record: sanitizedRecord };
    } catch (_err) {
      return { ok: false, message: 'Unable to save registration to browser storage.' };
    }
  }

  function deleteRegistration(registrationId) {
    try {
      const existing = getRegistrations();
      const updated = existing.filter(function (item) {
        return item && item.registrationId !== registrationId;
      });
      return writeLocal(KEYS.REGISTRATIONS, updated);
    } catch (_err) {
      return false;
    }
  }

  /* UI Preferences (localStorage) */
  function getUiPreferences() {
    const prefs = readLocal(KEYS.UI_PREFS, {});
    return typeof prefs === 'object' && prefs !== null ? prefs : {};
  }

  function updateUiPreferences(patch) {
    const current = getUiPreferences();
    const merged = Object.assign({}, current, patch || {});
    return writeLocal(KEYS.UI_PREFS, merged);
  }

  /* Registration Form Draft (sessionStorage — NEVER includes passwords) */
  function getRegistrationDraft() {
    const draft = readSession(KEYS.REG_DRAFT, null);
    if (!draft || typeof draft !== 'object') {
      return null;
    }
    return draft;
  }

  function saveRegistrationDraft(draftData) {
    if (!draftData || typeof draftData !== 'object') {
      return false;
    }
    const safeDraft = {
      fullName: String(draftData.fullName || ''),
      email: String(draftData.email || ''),
      phone: String(draftData.phone || ''),
      dob: String(draftData.dob || ''),
      gender: String(draftData.gender || ''),
      eventId: String(draftData.eventId || ''),
      attendanceType: String(draftData.attendanceType || ''),
      seats: String(draftData.seats || '1'),
      dietaryPreferences: Array.isArray(draftData.dietaryPreferences)
        ? draftData.dietaryPreferences.map(String)
        : [],
      updatedAt: new Date().toISOString()
    };
    return writeSession(KEYS.REG_DRAFT, safeDraft);
  }

  function clearRegistrationDraft() {
    return removeSession(KEYS.REG_DRAFT);
  }

  /* Selected Event & Navigation Filter State (sessionStorage) */
  function setSelectedEvent(eventSummary) {
    if (!eventSummary || !eventSummary.id) {
      return false;
    }
    return writeSession(KEYS.SELECTED_EVENT, {
      id: String(eventSummary.id),
      title: String(eventSummary.title || ''),
      selectedAt: new Date().toISOString()
    });
  }

  function getSelectedEvent() {
    return readSession(KEYS.SELECTED_EVENT, null);
  }

  function setNavState(state) {
    if (!state || typeof state !== 'object') {
      return false;
    }
    return writeSession(KEYS.NAV_STATE, {
      query: String(state.query || ''),
      category: String(state.category || 'all'),
      eventType: String(state.eventType || 'all'),
      dateWindow: String(state.dateWindow || 'all'),
      sortBy: String(state.sortBy || 'date-asc'),
      kind: String(state.kind || 'all')
    });
  }

  function getNavState() {
    return readSession(KEYS.NAV_STATE, null);
  }

  function saveContactInquiry(inquiry) {
    try {
      const list = readLocal(KEYS.CONTACT_SUBMISSIONS, []);
      const safeList = Array.isArray(list) ? list : [];
      safeList.unshift({
        id: 'INQ-' + Date.now().toString().slice(-6),
        name: String(inquiry.name || ''),
        email: String(inquiry.email || ''),
        topic: String(inquiry.topic || ''),
        message: String(inquiry.message || ''),
        submittedAt: new Date().toISOString()
      });
      return writeLocal(KEYS.CONTACT_SUBMISSIONS, safeList.slice(0, 20));
    } catch (_err) {
      return false;
    }
  }

  global.GatherlyStorage = {
    getTheme: getTheme,
    setTheme: setTheme,
    getRegistrations: getRegistrations,
    saveRegistration: saveRegistration,
    deleteRegistration: deleteRegistration,
    getUiPreferences: getUiPreferences,
    updateUiPreferences: updateUiPreferences,
    getRegistrationDraft: getRegistrationDraft,
    saveRegistrationDraft: saveRegistrationDraft,
    clearRegistrationDraft: clearRegistrationDraft,
    setSelectedEvent: setSelectedEvent,
    getSelectedEvent: getSelectedEvent,
    setNavState: setNavState,
    getNavState: getNavState,
    saveContactInquiry: saveContactInquiry
  };
})(window);
