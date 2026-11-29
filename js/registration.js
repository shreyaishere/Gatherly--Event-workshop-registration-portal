/* ==========================================================================
   Gatherly — Registration Form, Draft Persistence & My Registrations (Vanilla JS)
   ========================================================================== */

(function (global) {
  'use strict';

  let catalogEvents = [];

  function findEventById(id) {
    return catalogEvents.find(function (evt) {
      return evt.id === id;
    });
  }

  function getSelectedRadioValue(form, name) {
    const checked = form.querySelector('input[name="' + name + '"]:checked');
    return checked ? checked.value : '';
  }

  function getCheckedValues(form, name) {
    const boxes = form.querySelectorAll('input[name="' + name + '"]:checked');
    return Array.from(boxes).map(function (box) {
      return box.value;
    });
  }

  function generateRegistrationId() {
    const randomNum = Math.floor(1000 + Math.random() * 9000);
    return 'GTH-2026-' + randomNum;
  }

  async function initRegistrationPage() {
    const form = document.querySelector('#registration-form');
    if (!form) {
      return;
    }

    const V = global.GatherlyValidation;
    const S = global.GatherlyStorage;
    const E = global.GatherlyEvents;

    const eventSelect = document.querySelector('#reg-event');
    const seatsInput = document.querySelector('#reg-seats');
    const summaryBox = document.querySelector('#reg-summary-panel');
    const draftNotice = document.querySelector('#draft-restored-banner');
    const clearDraftBtn = document.querySelector('#clear-draft-btn');
    const confirmationSection = document.querySelector('#registration-confirmation');
    const formWrapper = document.querySelector('#registration-form-wrapper');
    const formStatusAlert = document.querySelector('#reg-form-alert');

    const fields = {
      fullName: document.querySelector('#reg-fullname'),
      email: document.querySelector('#reg-email'),
      phone: document.querySelector('#reg-phone'),
      dob: document.querySelector('#reg-dob'),
      gender: document.querySelector('#reg-gender'),
      eventId: eventSelect,
      seats: seatsInput,
      password: document.querySelector('#reg-password'),
      confirmPassword: document.querySelector('#reg-confirm-password'),
      terms: document.querySelector('#reg-terms')
    };

    const errors = {
      fullName: document.querySelector('#err-fullname'),
      email: document.querySelector('#err-email'),
      phone: document.querySelector('#err-phone'),
      dob: document.querySelector('#err-dob'),
      gender: document.querySelector('#err-gender'),
      eventId: document.querySelector('#err-event'),
      attendanceType: document.querySelector('#err-attendance'),
      seats: document.querySelector('#err-seats'),
      password: document.querySelector('#err-password'),
      confirmPassword: document.querySelector('#err-confirm-password'),
      terms: document.querySelector('#err-terms')
    };

    function updateSummaryPanel() {
      if (!summaryBox) return;
      const selected = findEventById(eventSelect.value);
      const seatCount = Number.parseInt(seatsInput.value, 10) || 1;

      summaryBox.replaceChildren();
      const heading = document.createElement('h2');
      heading.textContent = 'Registration Summary';
      summaryBox.appendChild(heading);

      if (!selected) {
        const emptyMsg = document.createElement('p');
        emptyMsg.className = 'lead-copy';
        emptyMsg.textContent =
          'Select an event from the form to inspect session availability, schedule details, and simulated fee totals.';
        summaryBox.appendChild(emptyMsg);
        return;
      }

      const dl = document.createElement('dl');
      dl.className = 'summary-dl';

      const totalFee = Number(selected.price) * Math.max(1, seatCount);
      const rows = [
        ['Selected Event', selected.title],
        ['Date', E.formatEventDate(selected.date)],
        ['Time', selected.startTime + ' – ' + selected.endTime],
        ['Format', selected.eventType],
        ['Available Seats', selected.availableSeats + ' remaining'],
        ['Unit Fee', E.formatCurrency(selected.price)],
        ['Estimated Total (' + Math.max(1, seatCount) + ')', E.formatCurrency(totalFee)]
      ];

      rows.forEach(function (pair) {
        const row = document.createElement('div');
        row.className = 'summary-row';
        const dt = document.createElement('dt');
        dt.textContent = pair[0];
        const dd = document.createElement('dd');
        dd.textContent = pair[1];
        row.append(dt, dd);
        dl.appendChild(row);
      });

      const note = document.createElement('p');
      note.className = 'field-hint';
      note.textContent =
        'Demo notice: Payment and seat allocation are simulated in browser storage. No real charge occurs.';

      summaryBox.append(dl, note);
    }

    function saveCurrentDraft() {
      if (!S) return;
      S.saveRegistrationDraft({
        fullName: fields.fullName.value,
        email: fields.email.value,
        phone: fields.phone.value,
        dob: fields.dob.value,
        gender: fields.gender.value,
        eventId: fields.eventId.value,
        attendanceType: getSelectedRadioValue(form, 'attendanceType'),
        seats: fields.seats.value,
        dietaryPreferences: getCheckedValues(form, 'dietary')
      });
    }

    function restoreDraftAndParams() {
      const params = new URLSearchParams(global.location.search);
      const urlEventId = params.get('eventId');
      const draft = S ? S.getRegistrationDraft() : null;

      if (draft) {
        fields.fullName.value = draft.fullName || '';
        fields.email.value = draft.email || '';
        fields.phone.value = draft.phone || '';
        fields.dob.value = draft.dob || '';
        fields.gender.value = draft.gender || '';
        if (draft.eventId && findEventById(draft.eventId)) {
          fields.eventId.value = draft.eventId;
        }
        if (draft.attendanceType) {
          const radio = form.querySelector(
            'input[name="attendanceType"][value="' + draft.attendanceType + '"]'
          );
          if (radio) radio.checked = true;
        }
        if (draft.seats) {
          fields.seats.value = draft.seats;
        }
        if (Array.isArray(draft.dietaryPreferences)) {
          const boxes = form.querySelectorAll('input[name="dietary"]');
          boxes.forEach(function (box) {
            box.checked = draft.dietaryPreferences.indexOf(box.value) !== -1;
          });
        }
        if (draftNotice) {
          draftNotice.classList.remove('hidden');
        }
      }

      if (urlEventId && findEventById(urlEventId)) {
        fields.eventId.value = urlEventId;
        if (S) {
          S.setSelectedEvent(findEventById(urlEventId));
        }
      } else if (!fields.eventId.value && S && S.getSelectedEvent()) {
        const prevSelected = S.getSelectedEvent();
        if (prevSelected && findEventById(prevSelected.id)) {
          fields.eventId.value = prevSelected.id;
        }
      }

      updateSummaryPanel();
    }

    // Load events into select dropdown
    try {
      catalogEvents = await E.fetchEventsData();
      eventSelect.replaceChildren();
      const defaultOpt = document.createElement('option');
      defaultOpt.value = '';
      defaultOpt.textContent = 'Choose an upcoming event or workshop...';
      eventSelect.appendChild(defaultOpt);

      catalogEvents.forEach(function (evt) {
        const opt = document.createElement('option');
        opt.value = evt.id;
        const availabilityText =
          evt.availableSeats > 0
            ? evt.availableSeats + ' seats left · ' + E.formatCurrency(evt.price)
            : 'Fully Booked';
        opt.textContent = evt.title + ' (' + E.formatEventDate(evt.date) + ' — ' + availabilityText + ')';
        if (evt.availableSeats <= 0) {
          opt.disabled = true;
        }
        eventSelect.appendChild(opt);
      });

      restoreDraftAndParams();
    } catch (_err) {
      eventSelect.replaceChildren();
      const errOpt = document.createElement('option');
      errOpt.value = '';
      errOpt.textContent = 'Unable to load events — please refresh';
      eventSelect.appendChild(errOpt);
    }

    // Clear draft handler
    if (clearDraftBtn) {
      clearDraftBtn.addEventListener('click', function () {
        if (S) {
          S.clearRegistrationDraft();
        }
        form.reset();
        fields.seats.value = '1';
        Object.keys(errors).forEach(function (key) {
          V.clearFieldError(fields[key], errors[key]);
        });
        if (draftNotice) {
          draftNotice.classList.add('hidden');
        }
        updateSummaryPanel();
      });
    }

    // Real-time validation removal & draft saving
    function validateSingleField(fieldName) {
      if (fieldName === 'fullName') {
        const res = V.validateFullName(fields.fullName.value);
        if (res.valid) V.clearFieldError(fields.fullName, errors.fullName);
        else V.setFieldError(fields.fullName, errors.fullName, res.message);
        return res;
      }
      if (fieldName === 'email') {
        const res = V.validateEmail(fields.email.value);
        if (res.valid) V.clearFieldError(fields.email, errors.email);
        else V.setFieldError(fields.email, errors.email, res.message);
        return res;
      }
      if (fieldName === 'phone') {
        const res = V.validateIndianPhone(fields.phone.value);
        if (res.valid) V.clearFieldError(fields.phone, errors.phone);
        else V.setFieldError(fields.phone, errors.phone, res.message);
        return res;
      }
      if (fieldName === 'dob') {
        const res = V.validateDob(fields.dob.value);
        if (res.valid) V.clearFieldError(fields.dob, errors.dob);
        else V.setFieldError(fields.dob, errors.dob, res.message);
        return res;
      }
      if (fieldName === 'gender') {
        const res = V.validateGender(fields.gender.value);
        if (res.valid) V.clearFieldError(fields.gender, errors.gender);
        else V.setFieldError(fields.gender, errors.gender, res.message);
        return res;
      }
      if (fieldName === 'eventId') {
        const selected = findEventById(fields.eventId.value);
        const res = V.validateEventSelection(fields.eventId.value, selected);
        if (res.valid) V.clearFieldError(fields.eventId, errors.eventId);
        else V.setFieldError(fields.eventId, errors.eventId, res.message);
        return res;
      }
      if (fieldName === 'attendanceType') {
        const val = getSelectedRadioValue(form, 'attendanceType');
        const res = V.validateAttendanceType(val);
        if (res.valid) V.clearFieldError(null, errors.attendanceType);
        else V.setFieldError(null, errors.attendanceType, res.message);
        return res;
      }
      if (fieldName === 'seats') {
        const selected = findEventById(fields.eventId.value);
        const maxSeats = selected ? selected.availableSeats : null;
        const res = V.validateSeats(fields.seats.value, maxSeats);
        if (res.valid) V.clearFieldError(fields.seats, errors.seats);
        else V.setFieldError(fields.seats, errors.seats, res.message);
        return res;
      }
      if (fieldName === 'password') {
        const res = V.validatePassword(fields.password.value);
        if (res.valid) V.clearFieldError(fields.password, errors.password);
        else V.setFieldError(fields.password, errors.password, res.message);
        if (fields.confirmPassword.value) {
          validateSingleField('confirmPassword');
        }
        return res;
      }
      if (fieldName === 'confirmPassword') {
        const res = V.validateConfirmPassword(
          fields.password.value,
          fields.confirmPassword.value
        );
        if (res.valid) V.clearFieldError(fields.confirmPassword, errors.confirmPassword);
        else V.setFieldError(fields.confirmPassword, errors.confirmPassword, res.message);
        return res;
      }
      if (fieldName === 'terms') {
        const res = V.validateTerms(fields.terms.checked);
        if (res.valid) V.clearFieldError(fields.terms, errors.terms);
        else V.setFieldError(fields.terms, errors.terms, res.message);
        return res;
      }
      return { valid: true };
    }

    ['fullName', 'email', 'phone', 'dob', 'seats', 'password', 'confirmPassword'].forEach(
      function (key) {
        if (!fields[key]) return;
        fields[key].addEventListener('input', function () {
          if (key !== 'password' && key !== 'confirmPassword') {
            saveCurrentDraft();
          }
          if (key === 'seats') {
            updateSummaryPanel();
          }
          if (fields[key].getAttribute('aria-invalid') === 'true' || key === 'confirmPassword') {
            validateSingleField(key);
          }
        });
      }
    );

    ['gender', 'eventId', 'terms'].forEach(function (key) {
      if (!fields[key]) return;
      fields[key].addEventListener('change', function () {
        if (key !== 'terms') {
          saveCurrentDraft();
        }
        if (key === 'eventId') {
          updateSummaryPanel();
          if (fields.seats.value) {
            validateSingleField('seats');
          }
        }
        validateSingleField(key);
      });
    });

    form.querySelectorAll('input[name="attendanceType"]').forEach(function (radio) {
      radio.addEventListener('change', function () {
        saveCurrentDraft();
        validateSingleField('attendanceType');
      });
    });

    form.querySelectorAll('input[name="dietary"]').forEach(function (box) {
      box.addEventListener('change', saveCurrentDraft);
    });

    function showConfirmation(record) {
      if (!confirmationSection) return;
      confirmationSection.replaceChildren();

      const card = document.createElement('div');
      card.className = 'confirmation-card';

      const eyebrow = document.createElement('span');
      eyebrow.className = 'eyebrow';
      eyebrow.textContent = 'Registration Recorded Locally';

      const heading = document.createElement('h2');
      heading.textContent = 'Your seat reservation is confirmed';

      const note = document.createElement('p');
      note.textContent =
        'This frontend demonstration stores your registration in browser localStorage. No automated email or payment gateway transaction was executed.';

      const dl = document.createElement('dl');
      dl.className = 'summary-dl';

      const summaryRows = [
        ['Registration ID', record.registrationId],
        ['Participant Name', record.fullName],
        ['Email Address', record.email],
        ['Mobile Number', record.phone],
        ['Selected Event', record.eventTitle],
        ['Event Date', E.formatEventDate(record.eventDate)],
        ['Attendance Format', record.attendanceType],
        ['Seats Reserved', String(record.seats)],
        ['Simulated Fee Total', E.formatCurrency(record.totalSimulatedAmount)],
        ['Registration Date', new Date(record.registrationDate).toLocaleString('en-IN')],
        ['Registration Status', record.status]
      ];

      summaryRows.forEach(function (pair) {
        const row = document.createElement('div');
        row.className = 'summary-row';
        const dt = document.createElement('dt');
        dt.textContent = pair[0];
        const dd = document.createElement('dd');
        dd.textContent = pair[1];
        row.append(dt, dd);
        dl.appendChild(row);
      });

      const actions = document.createElement('div');
      actions.className = 'hero-actions';

      const viewAllLink = document.createElement('a');
      viewAllLink.className = 'btn btn-primary';
      viewAllLink.href = 'my-registrations.html';
      viewAllLink.textContent = 'View My Registrations';

      const registerAnotherBtn = document.createElement('button');
      registerAnotherBtn.type = 'button';
      registerAnotherBtn.className = 'btn btn-secondary';
      registerAnotherBtn.textContent = 'Register Another Participant';
      registerAnotherBtn.addEventListener('click', function () {
        confirmationSection.classList.add('hidden');
        if (formWrapper) {
          formWrapper.classList.remove('hidden');
        }
        form.reset();
        fields.seats.value = '1';
        updateSummaryPanel();
      });

      actions.append(viewAllLink, registerAnotherBtn);
      card.append(eyebrow, heading, note, dl, actions);
      confirmationSection.appendChild(card);
      confirmationSection.classList.remove('hidden');
      if (formWrapper) {
        formWrapper.classList.add('hidden');
      }
      confirmationSection.setAttribute('tabindex', '-1');
      confirmationSection.focus();
    }

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      if (formStatusAlert) {
        formStatusAlert.classList.add('hidden');
        formStatusAlert.textContent = '';
      }

      const orderedChecks = [
        ['fullName', fields.fullName],
        ['email', fields.email],
        ['phone', fields.phone],
        ['dob', fields.dob],
        ['gender', fields.gender],
        ['eventId', fields.eventId],
        ['attendanceType', form.querySelector('input[name="attendanceType"]')],
        ['seats', fields.seats],
        ['password', fields.password],
        ['confirmPassword', fields.confirmPassword],
        ['terms', fields.terms]
      ];

      let firstInvalidEl = null;
      const results = {};

      orderedChecks.forEach(function (pair) {
        const key = pair[0];
        const el = pair[1];
        const res = validateSingleField(key);
        results[key] = res;
        if (!res.valid && !firstInvalidEl && el) {
          firstInvalidEl = el;
        }
      });

      if (firstInvalidEl) {
        if (formStatusAlert) {
          formStatusAlert.className = 'notice-banner notice-error';
          formStatusAlert.textContent =
            'Please review the highlighted fields before submitting your registration.';
          formStatusAlert.classList.remove('hidden');
        }
        firstInvalidEl.focus();
        return;
      }

      try {
        const selectedEvent = findEventById(results.eventId.value);
        if (!selectedEvent) {
          throw new Error('Selected event missing.');
        }
        const seatCount = results.seats.value;
        const unitPrice = Number(selectedEvent.price) || 0;
        const totalSimulated = unitPrice * seatCount;

        const record = {
          registrationId: generateRegistrationId(),
          fullName: results.fullName.value,
          email: results.email.value,
          phone: results.phone.value,
          dob: results.dob.value,
          gender: results.gender.value,
          eventId: selectedEvent.id,
          eventTitle: selectedEvent.title,
          eventDate: selectedEvent.date,
          eventVenue: selectedEvent.venue,
          eventType: selectedEvent.eventType,
          attendanceType: results.attendanceType.value,
          seats: seatCount,
          dietaryPreferences: getCheckedValues(form, 'dietary'),
          unitPrice: unitPrice,
          totalSimulatedAmount: totalSimulated,
          paymentStatus:
            totalSimulated === 0
              ? 'Free Admission (Demo)'
              : 'Simulated — Paid in Demo',
          registrationDate: new Date().toISOString(),
          status: 'Confirmed (Local Demo)'
        };

        const saveRes = S.saveRegistration(record);
        if (!saveRes.ok) {
          if (formStatusAlert) {
            formStatusAlert.className = 'notice-banner notice-error';
            formStatusAlert.textContent = saveRes.message;
            formStatusAlert.classList.remove('hidden');
          }
          return;
        }

        // Clear session draft and password fields immediately
        S.clearRegistrationDraft();
        fields.password.value = '';
        fields.confirmPassword.value = '';
        if (draftNotice) {
          draftNotice.classList.add('hidden');
        }

        showConfirmation(saveRes.record);
      } catch (_err) {
        if (formStatusAlert) {
          formStatusAlert.className = 'notice-banner notice-error';
          formStatusAlert.textContent =
            'We encountered an issue processing your registration locally. Please try again.';
          formStatusAlert.classList.remove('hidden');
        }
      }
    });
  }

  /* My Registrations Page */
  function initMyRegistrationsPage() {
    const root = document.querySelector('#my-registrations-root');
    if (!root) {
      return;
    }

    const S = global.GatherlyStorage;
    const E = global.GatherlyEvents;
    const printBtn = document.querySelector('#print-registrations-btn');

    if (printBtn) {
      printBtn.addEventListener('click', function () {
        global.print();
      });
    }

    function renderList() {
      const registrations = S ? S.getRegistrations() : [];
      root.replaceChildren();

      if (!registrations.length) {
        const empty = document.createElement('div');
        empty.className = 'state-panel';
        const h = document.createElement('h2');
        h.textContent = 'No saved registrations yet';
        const p = document.createElement('p');
        p.textContent =
          'Once you register for an upcoming event or workshop, your confirmation ID, schedule details, and simulated payment status will appear here.';
        const cta = document.createElement('a');
        cta.className = 'btn btn-primary';
        cta.href = 'events.html';
        cta.textContent = 'Explore Upcoming Events';
        empty.append(h, p, cta);
        root.appendChild(empty);
        return;
      }

      // Semantic HTML5 Summary Table
      const tableWrap = document.createElement('div');
      tableWrap.className = 'table-wrap';
      const table = document.createElement('table');
      table.className = 'data-table';

      const caption = document.createElement('caption');
      caption.textContent =
        'Saved Event Registrations (' + registrations.length + ' total — stored in browser localStorage)';
      table.appendChild(caption);

      const thead = document.createElement('thead');
      const headRow = document.createElement('tr');
      [
        'Registration ID',
        'Participant',
        'Event',
        'Event Date',
        'Seats',
        'Simulated Payment',
        'Registration Status'
      ].forEach(function (col) {
        const th = document.createElement('th');
        th.scope = 'col';
        th.textContent = col;
        headRow.appendChild(th);
      });
      thead.appendChild(headRow);
      table.appendChild(thead);

      const tbody = document.createElement('tbody');
      registrations.forEach(function (reg) {
        const tr = document.createElement('tr');

        const idTh = document.createElement('th');
        idTh.scope = 'row';
        idTh.className = 'tabular-num';
        idTh.textContent = reg.registrationId;

        const nameTd = document.createElement('td');
        nameTd.textContent = reg.fullName;

        const eventTd = document.createElement('td');
        const eventLink = document.createElement('a');
        eventLink.href = 'event-details.html?id=' + encodeURIComponent(reg.eventId);
        eventLink.textContent = reg.eventTitle;
        eventTd.appendChild(eventLink);

        const dateTd = document.createElement('td');
        dateTd.textContent = E.formatEventDate(reg.eventDate);

        const seatsTd = document.createElement('td');
        seatsTd.className = 'tabular-num';
        seatsTd.textContent = String(reg.seats);

        const payTd = document.createElement('td');
        payTd.textContent =
          reg.paymentStatus + ' · ' + E.formatCurrency(reg.totalSimulatedAmount);

        const statusTd = document.createElement('td');
        statusTd.textContent = reg.status;

        tr.append(idTh, nameTd, eventTd, dateTd, seatsTd, payTd, statusTd);
        tbody.appendChild(tr);
      });
      table.appendChild(tbody);
      tableWrap.appendChild(table);
      root.appendChild(tableWrap);

      // Detailed Cards with safe remove option
      const cardsGrid = document.createElement('div');
      cardsGrid.className = 'registrations-grid';

      registrations.forEach(function (reg) {
        const card = document.createElement('article');
        card.className = 'registration-item-card';

        const meta = document.createElement('div');
        meta.className = 'meta-line';
        meta.textContent = reg.registrationId + ' · ' + reg.attendanceType;

        const title = document.createElement('h3');
        title.textContent = reg.eventTitle;

        const dl = document.createElement('dl');
        dl.className = 'summary-dl';
        const dietary =
          reg.dietaryPreferences && reg.dietaryPreferences.length
            ? reg.dietaryPreferences.join(', ')
            : 'None specified';

        const details = [
          ['Attendee', reg.fullName + ' (' + reg.email + ')'],
          ['Mobile', reg.phone],
          ['Venue', reg.eventVenue || 'See event details'],
          ['Dietary Preferences', dietary],
          ['Simulated Payment', reg.paymentStatus + ' (' + E.formatCurrency(reg.totalSimulatedAmount) + ')']
        ];

        details.forEach(function (pair) {
          const row = document.createElement('div');
          row.className = 'summary-row';
          const dt = document.createElement('dt');
          dt.textContent = pair[0];
          const dd = document.createElement('dd');
          dd.textContent = pair[1];
          row.append(dt, dd);
          dl.appendChild(row);
        });

        const actions = document.createElement('div');
        actions.className = 'event-card-actions';

        const detailLink = document.createElement('a');
        detailLink.className = 'btn btn-secondary';
        detailLink.href = 'event-details.html?id=' + encodeURIComponent(reg.eventId);
        detailLink.textContent = 'Event Schedule';

        const removeBtn = document.createElement('button');
        removeBtn.type = 'button';
        removeBtn.className = 'btn btn-danger';
        removeBtn.textContent = 'Cancel Demo Booking';

        const confirmRow = document.createElement('div');
        confirmRow.className = 'hidden';

        removeBtn.addEventListener('click', function () {
          removeBtn.classList.add('hidden');
          confirmRow.classList.remove('hidden');
        });

        const confirmYes = document.createElement('button');
        confirmYes.type = 'button';
        confirmYes.className = 'btn btn-danger';
        confirmYes.textContent = 'Confirm Removal';
        confirmYes.addEventListener('click', function () {
          if (S) {
            S.deleteRegistration(reg.registrationId);
          }
          renderList();
        });

        const confirmNo = document.createElement('button');
        confirmNo.type = 'button';
        confirmNo.className = 'btn btn-ghost';
        confirmNo.textContent = 'Keep';
        confirmNo.addEventListener('click', function () {
          confirmRow.classList.add('hidden');
          removeBtn.classList.remove('hidden');
        });

        confirmRow.append(confirmYes, confirmNo);
        actions.append(detailLink, removeBtn, confirmRow);
        card.append(meta, title, dl, actions);
        cardsGrid.appendChild(card);
      });

      root.appendChild(cardsGrid);
    }

    renderList();
  }

  global.GatherlyRegistration = {
    initRegistrationPage: initRegistrationPage,
    initMyRegistrationsPage: initMyRegistrationsPage
  };
})(window);
