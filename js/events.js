/* ==========================================================================
   Gatherly — Events AJAX Loader, Dynamic Rendering, Filtering & Details
   Pure Vanilla ES6+ JavaScript (Fetch API + DOM Manipulation + BOM)
   ========================================================================== */

(function (global) {
  'use strict';

  const DATA_URL = 'data/events.json';
  let cachedEvents = null;

  function formatCurrency(amount) {
    const numeric = Number(amount);
    if (!Number.isFinite(numeric) || numeric <= 0) {
      return 'Free';
    }
    try {
      return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 0
      }).format(numeric);
    } catch (_err) {
      return 'INR ' + numeric;
    }
  }

  function formatEventDate(isoDate) {
    if (!isoDate) {
      return '';
    }
    const parsed = new Date(isoDate + 'T00:00:00');
    if (Number.isNaN(parsed.getTime())) {
      return isoDate;
    }
    try {
      return new Intl.DateTimeFormat('en-IN', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        year: 'numeric'
      }).format(parsed);
    } catch (_err) {
      return isoDate;
    }
  }

  function getStatusClass(status) {
    if (status === 'Filling Fast') {
      return 'status-filling';
    }
    if (status === 'Fully Booked') {
      return 'status-booked';
    }
    return 'status-upcoming';
  }

  async function fetchEventsData(options) {
    const opts = options || {};
    const params = new URLSearchParams(global.location.search);
    const shouldSimulateError =
      opts.simulateError === true || (params.get('simulateError') === '1' && !opts.ignoreUrlSimulation);

    if (shouldSimulateError) {
      throw new Error('Simulated network interruption while fetching events.');
    }

    if (cachedEvents && !opts.forceRefresh) {
      return cachedEvents;
    }

    const response = await fetch(DATA_URL, { cache: 'no-store' });
    if (!response.ok) {
      throw new Error('HTTP status ' + response.status);
    }
    const parsed = await response.json();
    if (!Array.isArray(parsed)) {
      throw new Error('Unexpected event catalog format.');
    }
    cachedEvents = parsed;
    return parsed;
  }

  function createLoadingState(message) {
    const panel = document.createElement('div');
    panel.className = 'state-panel';
    panel.setAttribute('role', 'status');
    panel.setAttribute('aria-live', 'polite');

    const spinner = document.createElement('div');
    spinner.className = 'spinner';
    spinner.setAttribute('aria-hidden', 'true');

    const text = document.createElement('p');
    text.textContent = message || 'Loading events and workshops...';

    panel.appendChild(spinner);
    panel.appendChild(text);
    return panel;
  }

  function createErrorState(message, onRetry) {
    const panel = document.createElement('div');
    panel.className = 'state-panel state-error';
    panel.setAttribute('role', 'alert');

    const heading = document.createElement('h3');
    heading.textContent = 'Unable to load events right now';

    const copy = document.createElement('p');
    copy.textContent =
      message ||
      'We could not retrieve the event schedule. Please check your connection and try again.';

    const retryBtn = document.createElement('button');
    retryBtn.type = 'button';
    retryBtn.className = 'btn btn-primary';
    retryBtn.textContent = 'Retry Loading Events';
    retryBtn.addEventListener('click', function () {
      if (typeof onRetry === 'function') {
        onRetry();
      }
    });

    panel.appendChild(heading);
    panel.appendChild(copy);
    panel.appendChild(retryBtn);
    return panel;
  }

  function buildEventCard(event) {
    const article = document.createElement('article');
    article.className = 'event-card';
    article.setAttribute('data-event-id', event.id);

    // Image container
    const imgWrap = document.createElement('div');
    imgWrap.className = 'event-card-image-wrap';
    const img = document.createElement('img');
    img.src = event.image;
    img.alt = event.imageAlt || event.title;
    img.loading = 'lazy';
    img.referrerPolicy = 'no-referrer';
    imgWrap.appendChild(img);
    article.appendChild(imgWrap);

    // Unboxed typographic metadata line (Zero-pill discipline)
    const meta = document.createElement('div');
    meta.className = 'meta-line';

    const catSpan = document.createElement('span');
    catSpan.textContent = event.category;
    const sep1 = document.createElement('span');
    sep1.className = 'meta-sep';
    sep1.setAttribute('aria-hidden', 'true');
    sep1.textContent = '/';
    const typeSpan = document.createElement('span');
    typeSpan.textContent = event.eventType;
    const sep2 = document.createElement('span');
    sep2.className = 'meta-sep';
    sep2.setAttribute('aria-hidden', 'true');
    sep2.textContent = '·';
    const statusSpan = document.createElement('span');
    statusSpan.className = 'status-text ' + getStatusClass(event.status);
    statusSpan.textContent = event.status;

    meta.append(catSpan, sep1, typeSpan, sep2, statusSpan);
    article.appendChild(meta);

    // Title linking to dynamic Event Details page
    const heading = document.createElement('h3');
    heading.className = 'event-card-title';
    const titleLink = document.createElement('a');
    titleLink.href = 'event-details.html?id=' + encodeURIComponent(event.id);
    titleLink.textContent = event.title;
    titleLink.addEventListener('click', function () {
      if (global.GatherlyStorage) {
        global.GatherlyStorage.setSelectedEvent(event);
      }
    });
    heading.appendChild(titleLink);
    article.appendChild(heading);

    // Description
    const desc = document.createElement('p');
    desc.className = 'event-card-desc';
    desc.textContent = event.description;
    article.appendChild(desc);

    // Structured availability & fee facts
    const facts = document.createElement('div');
    facts.className = 'event-card-facts';

    const dateBox = document.createElement('div');
    const dateLbl = document.createElement('span');
    dateLbl.className = 'fact-label';
    dateLbl.textContent = 'Date';
    const dateVal = document.createElement('span');
    dateVal.className = 'fact-value';
    dateVal.textContent = formatEventDate(event.date);
    dateBox.append(dateLbl, dateVal);

    const feeBox = document.createElement('div');
    const feeLbl = document.createElement('span');
    feeLbl.className = 'fact-label';
    feeLbl.textContent = 'Registration Fee';
    const feeVal = document.createElement('span');
    feeVal.className = 'fact-value tabular-num';
    feeVal.textContent = formatCurrency(event.price);
    feeBox.append(feeLbl, feeVal);

    const seatsBox = document.createElement('div');
    const seatsLbl = document.createElement('span');
    seatsLbl.className = 'fact-label';
    seatsLbl.textContent = 'Seats Available';
    const seatsVal = document.createElement('span');
    seatsVal.className = 'fact-value tabular-num';
    seatsVal.textContent = event.availableSeats + ' / ' + event.totalSeats;
    seatsBox.append(seatsLbl, seatsVal);

    const speakerBox = document.createElement('div');
    const speakerLbl = document.createElement('span');
    speakerLbl.className = 'fact-label';
    speakerLbl.textContent = 'Instructor';
    const speakerVal = document.createElement('span');
    speakerVal.className = 'fact-value';
    speakerVal.textContent = event.speaker;
    speakerBox.append(speakerLbl, speakerVal);

    facts.append(dateBox, feeBox, seatsBox, speakerBox);
    article.appendChild(facts);

    // Actions
    const actions = document.createElement('div');
    actions.className = 'event-card-actions';

    const detailsLink = document.createElement('a');
    detailsLink.className = 'btn btn-secondary';
    detailsLink.href = 'event-details.html?id=' + encodeURIComponent(event.id);
    detailsLink.textContent = 'View Details';
    detailsLink.addEventListener('click', function () {
      if (global.GatherlyStorage) {
        global.GatherlyStorage.setSelectedEvent(event);
      }
    });

    actions.appendChild(detailsLink);

    if (event.availableSeats > 0) {
      const regLink = document.createElement('a');
      regLink.className = 'btn btn-primary';
      regLink.href = 'register.html?eventId=' + encodeURIComponent(event.id);
      regLink.textContent = 'Register';
      actions.appendChild(regLink);
    } else {
      const fullBtn = document.createElement('button');
      fullBtn.type = 'button';
      fullBtn.className = 'btn btn-ghost';
      fullBtn.disabled = true;
      fullBtn.setAttribute('aria-disabled', 'true');
      fullBtn.textContent = 'Waitlist Closed';
      actions.appendChild(fullBtn);
    }

    article.appendChild(actions);
    return article;
  }

  function filterEvents(events, criteria) {
    const query = (criteria.query || '').trim().toLowerCase();
    const category = criteria.category || 'all';
    const eventType = criteria.eventType || 'all';
    const dateWindow = criteria.dateWindow || 'all';
    const kind = criteria.kind || 'all';

    return events.filter(function (evt) {
      if (category !== 'all' && evt.category !== category) {
        return false;
      }
      if (eventType !== 'all' && evt.eventType !== eventType) {
        return false;
      }
      if (kind !== 'all' && evt.kind !== kind) {
        return false;
      }
      if (dateWindow !== 'all') {
        const monthPrefix = evt.date ? evt.date.slice(0, 7) : '';
        if (dateWindow !== monthPrefix) {
          return false;
        }
      }
      if (query) {
        const searchable = [
          evt.title,
          evt.category,
          evt.description,
          evt.speaker,
          evt.venue
        ]
          .join(' ')
          .toLowerCase();
        if (searchable.indexOf(query) === -1) {
          return false;
        }
      }
      return true;
    });
  }

  function sortEvents(events, sortBy) {
    const copy = events.slice();
    copy.sort(function (a, b) {
      if (sortBy === 'date-desc') {
        return b.date.localeCompare(a.date);
      }
      if (sortBy === 'fee-asc') {
        return Number(a.price) - Number(b.price);
      }
      if (sortBy === 'fee-desc') {
        return Number(b.price) - Number(a.price);
      }
      if (sortBy === 'seats-desc') {
        return Number(b.availableSeats) - Number(a.availableSeats);
      }
      // Default: date-asc
      return a.date.localeCompare(b.date);
    });
    return copy;
  }

  /* Homepage Dynamic Sections */
  function buildFeaturedLeadCard(event) {
    const card = document.createElement('article');
    card.className = 'lead-feature-card';

    const media = document.createElement('div');
    media.className = 'lead-feature-media';
    const img = document.createElement('img');
    img.src = event.image;
    img.alt = event.imageAlt || event.title;
    img.referrerPolicy = 'no-referrer';
    media.appendChild(img);

    const body = document.createElement('div');
    body.className = 'lead-feature-body';

    const meta = document.createElement('div');
    meta.className = 'meta-line';
    const cat = document.createElement('span');
    cat.textContent = event.category;
    const sep = document.createElement('span');
    sep.className = 'meta-sep';
    sep.setAttribute('aria-hidden', 'true');
    sep.textContent = '·';
    const dt = document.createElement('span');
    dt.textContent = formatEventDate(event.date);
    const sep2 = document.createElement('span');
    sep2.className = 'meta-sep';
    sep2.setAttribute('aria-hidden', 'true');
    sep2.textContent = '·';
    const st = document.createElement('span');
    st.className = 'status-text ' + getStatusClass(event.status);
    st.textContent = event.status + ' (' + event.availableSeats + ' seats left)';
    meta.append(cat, sep, dt, sep2, st);

    const title = document.createElement('h3');
    title.className = 'event-card-title';
    const link = document.createElement('a');
    link.href = 'event-details.html?id=' + encodeURIComponent(event.id);
    link.textContent = event.title;
    title.appendChild(link);

    const desc = document.createElement('p');
    desc.className = 'event-card-desc';
    desc.textContent = event.description;

    const actions = document.createElement('div');
    actions.className = 'event-card-actions';
    const detailBtn = document.createElement('a');
    detailBtn.className = 'btn btn-secondary';
    detailBtn.href = 'event-details.html?id=' + encodeURIComponent(event.id);
    detailBtn.textContent = 'Explore Program';
    const regBtn = document.createElement('a');
    regBtn.className = 'btn btn-primary';
    regBtn.href = 'register.html?eventId=' + encodeURIComponent(event.id);
    regBtn.textContent = 'Reserve Seat · ' + formatCurrency(event.price);
    actions.append(detailBtn, regBtn);

    body.append(meta, title, desc, actions);
    card.append(media, body);
    return card;
  }

  function buildCompactFeatureCard(event) {
    const card = document.createElement('article');
    card.className = 'compact-feature-card';

    const thumb = document.createElement('div');
    thumb.className = 'compact-feature-thumb';
    const img = document.createElement('img');
    img.src = event.image;
    img.alt = event.imageAlt || event.title;
    img.loading = 'lazy';
    img.referrerPolicy = 'no-referrer';
    thumb.appendChild(img);

    const info = document.createElement('div');
    const meta = document.createElement('div');
    meta.className = 'meta-line';
    const cat = document.createElement('span');
    cat.textContent = event.category + ' · ' + event.eventType;
    meta.appendChild(cat);

    const title = document.createElement('h3');
    title.className = 'event-card-title';
    const link = document.createElement('a');
    link.href = 'event-details.html?id=' + encodeURIComponent(event.id);
    link.textContent = event.title;
    title.appendChild(link);

    const details = document.createElement('p');
    details.className = 'meta-line';
    details.textContent =
      formatEventDate(event.date) +
      ' · ' +
      formatCurrency(event.price) +
      ' · ' +
      event.status;

    info.append(meta, title, details);
    card.append(thumb, info);
    return card;
  }

  async function initHomepageSections() {
    const featuredContainer = document.querySelector('#homepage-featured-events');
    const workshopsContainer = document.querySelector('#homepage-workshops-grid');
    if (!featuredContainer && !workshopsContainer) {
      return;
    }

    if (featuredContainer) {
      featuredContainer.replaceChildren(createLoadingState('Loading featured events...'));
    }
    if (workshopsContainer) {
      workshopsContainer.replaceChildren(createLoadingState('Loading popular workshops...'));
    }

    try {
      const events = await fetchEventsData();
      if (featuredContainer) {
        const featured = events.filter(function (e) {
          return e.featured;
        });
        const lead = featured[0] || events[0];
        const secondary = featured.slice(1, 3);

        const wrapper = document.createElement('div');
        wrapper.className = 'featured-editorial-grid';
        wrapper.appendChild(buildFeaturedLeadCard(lead));

        const stack = document.createElement('div');
        stack.className = 'secondary-feature-stack';
        secondary.forEach(function (item) {
          stack.appendChild(buildCompactFeatureCard(item));
        });
        wrapper.appendChild(stack);
        featuredContainer.replaceChildren(wrapper);
      }

      if (workshopsContainer) {
        const workshops = events
          .filter(function (e) {
            return e.kind === 'workshop';
          })
          .slice(0, 3);
        const grid = document.createElement('div');
        grid.className = 'events-grid';
        workshops.forEach(function (ws) {
          grid.appendChild(buildEventCard(ws));
        });
        workshopsContainer.replaceChildren(grid);
      }
    } catch (_err) {
      if (featuredContainer) {
        featuredContainer.replaceChildren(
          createErrorState('Could not load featured events.', initHomepageSections)
        );
      }
      if (workshopsContainer) {
        workshopsContainer.replaceChildren();
      }
    }
  }

  /* Explore Events Page */
  async function initExplorePage() {
    const gridContainer = document.querySelector('#explore-events-container');
    if (!gridContainer) {
      return;
    }

    const searchInput = document.querySelector('#filter-search');
    const categorySelect = document.querySelector('#filter-category');
    const typeSelect = document.querySelector('#filter-type');
    const dateSelect = document.querySelector('#filter-date');
    const sortSelect = document.querySelector('#filter-sort');
    const resetBtn = document.querySelector('#filter-reset-btn');
    const resultsCountEl = document.querySelector('#explore-results-count');
    const kindBannerEl = document.querySelector('#explore-kind-banner');

    // Read initial filters from URL query string (BOM location) or sessionStorage
    const urlParams = new URLSearchParams(global.location.search);
    const savedState = global.GatherlyStorage ? global.GatherlyStorage.getNavState() : null;
    const savedPrefs = global.GatherlyStorage ? global.GatherlyStorage.getUiPreferences() : {};

    const state = {
      query: urlParams.get('q') || (savedState && savedState.query) || '',
      category: urlParams.get('category') || (savedState && savedState.category) || 'all',
      eventType: urlParams.get('eventType') || (savedState && savedState.eventType) || 'all',
      dateWindow: urlParams.get('date') || (savedState && savedState.dateWindow) || 'all',
      sortBy: urlParams.get('sort') || savedPrefs.sortBy || 'date-asc',
      kind: urlParams.get('kind') || 'all'
    };

    if (searchInput) searchInput.value = state.query;
    if (categorySelect) categorySelect.value = state.category;
    if (typeSelect) typeSelect.value = state.eventType;
    if (dateSelect) dateSelect.value = state.dateWindow;
    if (sortSelect) sortSelect.value = state.sortBy;

    let allEvents = [];

    function updateKindBanner() {
      if (!kindBannerEl) return;
      if (state.kind === 'workshop') {
        kindBannerEl.classList.remove('hidden');
      } else {
        kindBannerEl.classList.add('hidden');
      }
    }

    function syncUrlAndStorage() {
      if (global.GatherlyStorage) {
        global.GatherlyStorage.setNavState(state);
        global.GatherlyStorage.updateUiPreferences({ sortBy: state.sortBy });
      }
      try {
        const nextParams = new URLSearchParams();
        if (state.query) nextParams.set('q', state.query);
        if (state.category !== 'all') nextParams.set('category', state.category);
        if (state.eventType !== 'all') nextParams.set('eventType', state.eventType);
        if (state.dateWindow !== 'all') nextParams.set('date', state.dateWindow);
        if (state.sortBy !== 'date-asc') nextParams.set('sort', state.sortBy);
        if (state.kind !== 'all') nextParams.set('kind', state.kind);
        const queryString = nextParams.toString();
        const nextUrl = global.location.pathname + (queryString ? '?' + queryString : '');
        global.history.replaceState(null, '', nextUrl);
      } catch (_err) {
        // Ignore history restrictions in sandboxed environments
      }
    }

    function renderFiltered() {
      updateKindBanner();
      const filtered = sortEvents(filterEvents(allEvents, state), state.sortBy);

      if (resultsCountEl) {
        resultsCountEl.textContent =
          'Showing ' + filtered.length + ' of ' + allEvents.length + ' events';
      }

      if (filtered.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'state-panel';
        const h = document.createElement('h3');
        h.textContent = 'No matching events or workshops';
        const p = document.createElement('p');
        p.textContent =
          'Try clearing a category, format, or search keyword to view all upcoming sessions.';
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'btn btn-secondary';
        btn.textContent = 'Reset All Filters';
        btn.addEventListener('click', resetAllFilters);
        empty.append(h, p, btn);
        gridContainer.replaceChildren(empty);
        return;
      }

      const grid = document.createElement('div');
      grid.className = 'events-grid';
      filtered.forEach(function (evt) {
        grid.appendChild(buildEventCard(evt));
      });
      gridContainer.replaceChildren(grid);
    }

    function resetAllFilters() {
      state.query = '';
      state.category = 'all';
      state.eventType = 'all';
      state.dateWindow = 'all';
      state.sortBy = 'date-asc';
      state.kind = 'all';
      if (searchInput) searchInput.value = '';
      if (categorySelect) categorySelect.value = 'all';
      if (typeSelect) typeSelect.value = 'all';
      if (dateSelect) dateSelect.value = 'all';
      if (sortSelect) sortSelect.value = 'date-asc';
      syncUrlAndStorage();
      renderFiltered();
    }

    async function loadAndRender(ignoreSimulatedError) {
      gridContainer.replaceChildren(
        createLoadingState('Loading upcoming events and workshops...')
      );
      if (resultsCountEl) {
        resultsCountEl.textContent = 'Loading catalog...';
      }

      try {
        allEvents = await fetchEventsData({
          forceRefresh: true,
          ignoreUrlSimulation: Boolean(ignoreSimulatedError)
        });
        renderFiltered();
      } catch (_err) {
        if (resultsCountEl) {
          resultsCountEl.textContent = 'Unable to load catalog';
        }
        gridContainer.replaceChildren(
          createErrorState(
            'Could not fetch events from the catalog. Check your network connection and click Retry.',
            function () {
              // Remove ?simulateError=1 if present before retrying
              try {
                const cleanParams = new URLSearchParams(global.location.search);
                cleanParams.delete('simulateError');
                const qs = cleanParams.toString();
                global.history.replaceState(
                  null,
                  '',
                  global.location.pathname + (qs ? '?' + qs : '')
                );
              } catch (_e) {
                // ignore
              }
              loadAndRender(true);
            }
          )
        );
      }
    }

    if (searchInput) {
      searchInput.addEventListener('input', function (e) {
        state.query = e.target.value;
        syncUrlAndStorage();
        renderFiltered();
      });
    }

    if (categorySelect) {
      categorySelect.addEventListener('change', function (e) {
        state.category = e.target.value;
        syncUrlAndStorage();
        renderFiltered();
      });
    }

    if (typeSelect) {
      typeSelect.addEventListener('change', function (e) {
        state.eventType = e.target.value;
        syncUrlAndStorage();
        renderFiltered();
      });
    }

    if (dateSelect) {
      dateSelect.addEventListener('change', function (e) {
        state.dateWindow = e.target.value;
        syncUrlAndStorage();
        renderFiltered();
      });
    }

    if (sortSelect) {
      sortSelect.addEventListener('change', function (e) {
        state.sortBy = e.target.value;
        syncUrlAndStorage();
        renderFiltered();
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener('click', resetAllFilters);
    }

    const showAllFromWorkshopBtn = document.querySelector('#clear-workshop-filter-btn');
    if (showAllFromWorkshopBtn) {
      showAllFromWorkshopBtn.addEventListener('click', function () {
        state.kind = 'all';
        syncUrlAndStorage();
        renderFiltered();
      });
    }

    await loadAndRender(false);
  }

  /* Event Details Page */
  async function initEventDetailsPage() {
    const detailsRoot = document.querySelector('#event-details-root');
    if (!detailsRoot) {
      return;
    }

    const backBtn = document.querySelector('#details-back-btn');
    if (backBtn) {
      backBtn.addEventListener('click', function () {
        if (global.history.length > 1) {
          global.history.back();
        } else {
          global.location.href = 'events.html';
        }
      });
    }

    detailsRoot.replaceChildren(createLoadingState('Loading event details...'));

    try {
      const events = await fetchEventsData();
      const params = new URLSearchParams(global.location.search);
      const requestedId = params.get('id');
      const savedEvent = global.GatherlyStorage ? global.GatherlyStorage.getSelectedEvent() : null;
      const targetId = requestedId || (savedEvent && savedEvent.id) || (events[0] && events[0].id);

      const event =
        events.find(function (item) {
          return item.id === targetId;
        }) || events[0];

      if (!event) {
        detailsRoot.replaceChildren(
          createErrorState('The requested event could not be found.', function () {
            global.location.href = 'events.html';
          })
        );
        return;
      }

      if (global.GatherlyStorage) {
        global.GatherlyStorage.setSelectedEvent(event);
      }

      document.title = event.title + ' — Gatherly';

      const breadcrumbTitle = document.querySelector('#breadcrumb-event-title');
      if (breadcrumbTitle) {
        breadcrumbTitle.textContent = event.title;
      }

      const layout = document.createElement('div');
      layout.className = 'details-layout';

      // Main Editorial Column
      const mainCol = document.createElement('div');

      const meta = document.createElement('div');
      meta.className = 'meta-line';
      meta.textContent =
        event.category + ' / ' + event.eventType + ' · ' + event.status;

      const title = document.createElement('h1');
      title.textContent = event.title;

      const lead = document.createElement('p');
      lead.className = 'lead-copy';
      lead.textContent = event.description;

      const cover = document.createElement('img');
      cover.className = 'details-hero-img';
      cover.src = event.image;
      cover.alt = event.imageAlt || event.title;
      cover.referrerPolicy = 'no-referrer';

      // Learning Outcomes
      const learnHeading = document.createElement('h2');
      learnHeading.textContent = 'What participants will learn';
      const outcomesList = document.createElement('ul');
      outcomesList.className = 'outcomes-list';
      (event.outcomes || []).forEach(function (point) {
        const li = document.createElement('li');
        li.textContent = point;
        outcomesList.appendChild(li);
      });

      // Semantic HTML5 Schedule Table
      const scheduleHeading = document.createElement('h2');
      scheduleHeading.textContent = 'Program schedule';

      const tableWrap = document.createElement('div');
      tableWrap.className = 'table-wrap';
      const table = document.createElement('table');
      table.className = 'data-table';

      const caption = document.createElement('caption');
      caption.textContent = 'Session timetable for ' + event.title;
      table.appendChild(caption);

      const thead = document.createElement('thead');
      const headRow = document.createElement('tr');
      ['Time', 'Session', 'Lead Instructor', 'Room / Format'].forEach(function (label) {
        const th = document.createElement('th');
        th.scope = 'col';
        th.textContent = label;
        headRow.appendChild(th);
      });
      thead.appendChild(headRow);
      table.appendChild(thead);

      const tbody = document.createElement('tbody');
      (event.schedule || []).forEach(function (row) {
        const tr = document.createElement('tr');
        const timeTh = document.createElement('th');
        timeTh.scope = 'row';
        timeTh.className = 'tabular-num';
        timeTh.textContent = row.time;

        const sessionTd = document.createElement('td');
        sessionTd.textContent = row.session;

        const leadTd = document.createElement('td');
        leadTd.textContent = row.lead;

        const formatTd = document.createElement('td');
        formatTd.textContent = row.format;

        tr.append(timeTh, sessionTd, leadTd, formatTd);
        tbody.appendChild(tr);
      });
      table.appendChild(tbody);
      tableWrap.appendChild(table);

      // Speaker Bio Section
      const speakerSection = document.createElement('section');
      speakerSection.className = 'section-tight';
      const speakerHeading = document.createElement('h2');
      speakerHeading.textContent = 'About the instructor';
      const speakerPanel = document.createElement('div');
      speakerPanel.className = 'info-panel';
      const speakerName = document.createElement('h3');
      speakerName.textContent = event.speaker;
      const speakerRole = document.createElement('p');
      speakerRole.className = 'speaker-role';
      speakerRole.textContent = event.speakerRole || '';
      const speakerBio = document.createElement('p');
      speakerBio.textContent = event.speakerBio;
      speakerPanel.append(speakerName, speakerRole, speakerBio);
      speakerSection.append(speakerHeading, speakerPanel);

      mainCol.append(
        meta,
        title,
        lead,
        cover,
        learnHeading,
        outcomesList,
        scheduleHeading,
        tableWrap,
        speakerSection
      );

      // Sidebar Booking Summary
      const aside = document.createElement('aside');
      aside.className = 'details-sidebar';
      aside.setAttribute('aria-label', 'Event registration summary');

      const sideTitle = document.createElement('h2');
      sideTitle.textContent = 'Session Overview';

      const dl = document.createElement('dl');
      dl.className = 'summary-dl';

      const rows = [
        ['Date', formatEventDate(event.date)],
        ['Time', event.startTime + ' – ' + event.endTime + ' IST'],
        ['Format', event.eventType],
        ['Venue / Access', event.venue],
        ['Registration Fee', formatCurrency(event.price)],
        ['Seats Remaining', event.availableSeats + ' of ' + event.totalSeats],
        ['Status', event.status]
      ];

      rows.forEach(function (pair) {
        const rowDiv = document.createElement('div');
        rowDiv.className = 'summary-row';
        const dt = document.createElement('dt');
        dt.textContent = pair[0];
        const dd = document.createElement('dd');
        dd.textContent = pair[1];
        rowDiv.append(dt, dd);
        dl.appendChild(rowDiv);
      });

      aside.append(sideTitle, dl);

      if (event.availableSeats > 0) {
        const regLink = document.createElement('a');
        regLink.className = 'btn btn-primary';
        regLink.href = 'register.html?eventId=' + encodeURIComponent(event.id);
        regLink.textContent = 'Register for This Event';
        aside.appendChild(regLink);
      } else {
        const fullNote = document.createElement('p');
        fullNote.className = 'notice-banner notice-warning';
        fullNote.textContent =
          'All seats for this session are currently reserved. Browse upcoming dates in Explore Events.';
        const altLink = document.createElement('a');
        altLink.className = 'btn btn-secondary';
        altLink.href = 'events.html';
        altLink.textContent = 'Browse Other Events';
        aside.append(fullNote, altLink);
      }

      layout.append(mainCol, aside);
      detailsRoot.replaceChildren(layout);
    } catch (_err) {
      detailsRoot.replaceChildren(
        createErrorState('Could not load event details.', initEventDetailsPage)
      );
    }
  }

  global.GatherlyEvents = {
    fetchEventsData: fetchEventsData,
    formatCurrency: formatCurrency,
    formatEventDate: formatEventDate,
    filterEvents: filterEvents,
    sortEvents: sortEvents,
    buildEventCard: buildEventCard,
    initHomepageSections: initHomepageSections,
    initExplorePage: initExplorePage,
    initEventDetailsPage: initEventDetailsPage
  };
})(window);
