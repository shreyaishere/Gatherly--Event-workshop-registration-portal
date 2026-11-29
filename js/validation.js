/* ==========================================================================
   Gatherly — Input Sanitisation & Custom Form Validation (Vanilla JS)
   ========================================================================== */

(function (global) {
  'use strict';

  function trimInput(value) {
    if (typeof value !== 'string') {
      return '';
    }
    // Trim whitespace and strip ASCII control characters
    return value.replace(/[\u0000-\u001F\u007F]/g, '').trim();
  }

  function validateFullName(value) {
    const clean = trimInput(value);
    if (!clean) {
      return { valid: false, message: 'Full name is required and cannot be blank.' };
    }
    if (clean.length < 2) {
      return { valid: false, message: 'Full name must contain at least 2 characters.' };
    }
    if (clean.length > 100) {
      return { valid: false, message: 'Full name must be 100 characters or fewer.' };
    }
    return { valid: true, value: clean };
  }

  function validateEmail(value) {
    const clean = trimInput(value);
    if (!clean) {
      return { valid: false, message: 'Email address is required.' };
    }
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    if (!emailPattern.test(clean)) {
      return { valid: false, message: 'Enter a valid email address (for example, name@domain.com).' };
    }
    return { valid: true, value: clean.toLowerCase() };
  }

  function validateIndianPhone(value) {
    const clean = trimInput(value);
    if (!clean) {
      return { valid: false, message: 'Mobile phone number is required.' };
    }
    // Remove spaces and hyphens before inspecting optional +91 prefix
    let digits = clean.replace(/[\s-]/g, '');
    if (digits.startsWith('+91')) {
      digits = digits.slice(3);
    }
    if (!/^\d{10}$/.test(digits)) {
      return {
        valid: false,
        message: 'Enter exactly 10 digits after removing an optional +91 country code.'
      };
    }
    if (!/^[6-9]\d{9}$/.test(digits)) {
      return {
        valid: false,
        message: 'Indian mobile numbers must start with 6, 7, 8, or 9.'
      };
    }
    return { valid: true, value: '+91 ' + digits };
  }

  function validateDob(value) {
    const clean = trimInput(value);
    if (!clean) {
      return { valid: false, message: 'Date of birth is required.' };
    }
    const parsed = new Date(clean + 'T00:00:00');
    if (Number.isNaN(parsed.getTime())) {
      return { valid: false, message: 'Enter a valid date of birth.' };
    }
    const today = new Date();
    if (parsed > today) {
      return { valid: false, message: 'Date of birth cannot be in the future.' };
    }
    let age = today.getFullYear() - parsed.getFullYear();
    const monthDiff = today.getMonth() - parsed.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < parsed.getDate())) {
      age -= 1;
    }
    if (age < 13) {
      return { valid: false, message: 'Participants must be at least 13 years old to register.' };
    }
    if (age > 120) {
      return { valid: false, message: 'Please enter a valid date of birth.' };
    }
    return { valid: true, value: clean };
  }

  function validateGender(value) {
    const clean = trimInput(value);
    const allowed = ['female', 'male', 'non-binary', 'prefer-not-to-say'];
    if (!clean || allowed.indexOf(clean) === -1) {
      return { valid: false, message: 'Please select a gender option.' };
    }
    return { valid: true, value: clean };
  }

  function validateEventSelection(eventId, selectedEventObj) {
    const clean = trimInput(eventId);
    if (!clean) {
      return { valid: false, message: 'Please select an event or workshop.' };
    }
    if (selectedEventObj && selectedEventObj.availableSeats <= 0) {
      return {
        valid: false,
        message: 'This event is currently fully booked. Please choose another session.'
      };
    }
    return { valid: true, value: clean };
  }

  function validateAttendanceType(value) {
    const clean = trimInput(value);
    if (clean !== 'In-Person' && clean !== 'Online') {
      return { valid: false, message: 'Please choose an attendance format.' };
    }
    return { valid: true, value: clean };
  }

  function validateSeats(value, maxAvailableSeats) {
    const clean = trimInput(String(value));
    if (!clean) {
      return { valid: false, message: 'Number of seats is required.' };
    }
    if (!/^\d+$/.test(clean)) {
      return { valid: false, message: 'Number of seats must be a whole positive integer.' };
    }
    const seats = Number.parseInt(clean, 10);
    if (seats < 1) {
      return { valid: false, message: 'Reserve at least 1 seat.' };
    }
    if (typeof maxAvailableSeats === 'number' && maxAvailableSeats > 0 && seats > maxAvailableSeats) {
      return {
        valid: false,
        message: 'Requested seats exceed availability (' + maxAvailableSeats + ' remaining).'
      };
    }
    return { valid: true, value: seats };
  }

  function validatePassword(value) {
    if (typeof value !== 'string' || !value) {
      return { valid: false, message: 'Password is required.' };
    }
    if (value.length < 8) {
      return { valid: false, message: 'Password must be at least 8 characters long.' };
    }
    if (!/[A-Z]/.test(value)) {
      return { valid: false, message: 'Password must include at least one uppercase letter.' };
    }
    if (!/[a-z]/.test(value)) {
      return { valid: false, message: 'Password must include at least one lowercase letter.' };
    }
    if (!/[0-9]/.test(value)) {
      return { valid: false, message: 'Password must include at least one number.' };
    }
    if (!/[^A-Za-z0-9]/.test(value)) {
      return { valid: false, message: 'Password must include at least one special character.' };
    }
    return { valid: true };
  }

  function validateConfirmPassword(password, confirmPassword) {
    if (typeof confirmPassword !== 'string' || !confirmPassword) {
      return { valid: false, message: 'Please confirm your password.' };
    }
    if (password !== confirmPassword) {
      return { valid: false, message: 'Passwords do not match.' };
    }
    return { valid: true };
  }

  function validateTerms(isChecked) {
    if (!isChecked) {
      return { valid: false, message: 'You must agree to the terms and code of conduct.' };
    }
    return { valid: true };
  }

  function validateMessage(value, minLen) {
    const clean = trimInput(value);
    const minimum = typeof minLen === 'number' ? minLen : 10;
    if (!clean) {
      return { valid: false, message: 'Please enter a message.' };
    }
    if (clean.length < minimum) {
      return { valid: false, message: 'Message must be at least ' + minimum + ' characters.' };
    }
    return { valid: true, value: clean };
  }

  /* Accessible DOM Error Helpers */
  function setFieldError(inputEl, errorEl, message) {
    if (inputEl) {
      inputEl.setAttribute('aria-invalid', 'true');
      if (errorEl && errorEl.id) {
        const existing = inputEl.getAttribute('aria-describedby') || '';
        const ids = existing.split(/\s+/).filter(Boolean);
        if (ids.indexOf(errorEl.id) === -1) {
          ids.push(errorEl.id);
          inputEl.setAttribute('aria-describedby', ids.join(' '));
        }
      }
    }
    if (errorEl) {
      errorEl.textContent = message;
    }
  }

  function clearFieldError(inputEl, errorEl) {
    if (inputEl) {
      inputEl.removeAttribute('aria-invalid');
    }
    if (errorEl) {
      errorEl.textContent = '';
    }
  }

  global.GatherlyValidation = {
    trimInput: trimInput,
    validateFullName: validateFullName,
    validateEmail: validateEmail,
    validateIndianPhone: validateIndianPhone,
    validateDob: validateDob,
    validateGender: validateGender,
    validateEventSelection: validateEventSelection,
    validateAttendanceType: validateAttendanceType,
    validateSeats: validateSeats,
    validatePassword: validatePassword,
    validateConfirmPassword: validateConfirmPassword,
    validateTerms: validateTerms,
    validateMessage: validateMessage,
    setFieldError: setFieldError,
    clearFieldError: clearFieldError
  };
})(window);
