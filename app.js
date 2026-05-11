const state = {
  config: {},
  schedule: [],
  abstracts: [],
  news: [],
  selectedDate: 'All',
  selectedTrack: 'All'
};

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

function escapeHTML(value = '') {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function parseCSV(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const next = text[i + 1];

    if (char === '"' && inQuotes && next === '"') {
      cell += '"';
      i++;
    } else if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === ',' && !inQuotes) {
      row.push(cell.trim());
      cell = '';
    } else if ((char === '\n' || char === '\r') && !inQuotes) {
      if (char === '\r' && next === '\n') i++;
      row.push(cell.trim());
      cell = '';
      if (row.some(item => item !== '')) rows.push(row);
      row = [];
    } else {
      cell += char;
    }
  }
  row.push(cell.trim());
  if (row.some(item => item !== '')) rows.push(row);

  const headers = rows.shift().map(h => h.trim());
  return rows.map(values => Object.fromEntries(headers.map((h, i) => [h, values[i] || ''])));
}

async function loadJSON(path) {
  const response = await fetch(path, { cache: 'no-cache' });
  if (!response.ok) throw new Error(`Could not load ${path}`);
  return response.json();
}

async function loadCSV(path) {
  const response = await fetch(path, { cache: 'no-cache' });
  if (!response.ok) throw new Error(`Could not load ${path}`);
  return parseCSV(await response.text());
}

function unique(values) {
  return ['All', ...new Set(values.filter(Boolean))];
}

function formatDate(dateString) {
  const date = new Date(`${dateString}T12:00:00`);
  return new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }).format(date);
}

function applyConfig() {
  const c = state.config;
  document.title = c.shortName || c.title || 'Conference';
  $('#conference-title').textContent = c.title || 'Conference';
  $('#conference-eyebrow').textContent = c.eyebrow || 'Annual Conference';
  $('#conference-dates').textContent = c.dates || '';
  $('#hero-heading').textContent = c.heroHeading || 'Welcome to the conference';
  $('#conference-description').textContent = c.description || '';
  $('#quick-venue').textContent = c.venue || '';
  $('#quick-city').textContent = c.city || '';
  $('#quick-contact').textContent = c.contactEmail || '';
  $('#footer-text').textContent = `${c.shortName || c.title || 'Conference'} · ${c.dates || ''}`;

  const metaDescription = document.querySelector('meta[name="description"]');
  if (metaDescription && c.description) metaDescription.setAttribute('content', c.description);
  const theme = document.querySelector('meta[name="theme-color"]');
  if (theme && c.themeColor) theme.setAttribute('content', c.themeColor);

  if (Array.isArray(c.highlights)) {
    $('#highlights').innerHTML = c.highlights.map(item => `
      <article class="card">
        <h3>${escapeHTML(item.title)}</h3>
        <p>${escapeHTML(item.text)}</p>
      </article>
    `).join('');
  }

  if (Array.isArray(c.infoCards)) {
    $('#info-list').innerHTML = c.infoCards.map(item => `
      <article class="card">
        <h3>${escapeHTML(item.title)}</h3>
        <p>${escapeHTML(item.text)}</p>
      </article>
    `).join('');
  }
}

function renderDateFilters() {
  const dates = unique(state.schedule.map(item => item.date));
  $('#date-filters').innerHTML = dates.map(date => `
    <button class="filter-button ${state.selectedDate === date ? 'active' : ''}" data-date="${escapeHTML(date)}">
      ${date === 'All' ? 'All days' : escapeHTML(formatDate(date))}
    </button>
  `).join('');

  $$('#date-filters .filter-button').forEach(button => {
    button.addEventListener('click', () => {
      state.selectedDate = button.dataset.date;
      renderSchedule();
      renderDateFilters();
    });
  });
}

function renderSchedule() {
  const search = $('#schedule-search').value.trim().toLowerCase();
  const filtered = state.schedule.filter(item => {
    const text = Object.values(item).join(' ').toLowerCase();
    const matchesSearch = !search || text.includes(search);
    const matchesDate = state.selectedDate === 'All' || item.date === state.selectedDate;
    return matchesSearch && matchesDate;
  });

  if (!filtered.length) {
    $('#schedule-list').innerHTML = '<p class="muted">No sessions match your search.</p>';
    return;
  }

  let currentDate = '';
  $('#schedule-list').innerHTML = filtered.map(item => {
    const heading = item.date !== currentDate ? `<h3 class="day-heading">${escapeHTML(formatDate(item.date))}</h3>` : '';
    currentDate = item.date;
    const abstractLink = item.abstract_id ? `<a class="badge" href="#abstract-${escapeHTML(item.abstract_id)}">Abstract ${escapeHTML(item.abstract_id)}</a>` : '';
    return `
      ${heading}
      <article class="session-card">
        <div class="session-time">${escapeHTML(item.time)}</div>
        <div>
          <h4 class="session-title">${escapeHTML(item.title)}</h4>
          <div class="session-meta">${escapeHTML(item.speaker)} · ${escapeHTML(item.room)}</div>
          <div>${item.type ? `<span class="badge">${escapeHTML(item.type)}</span>` : ''}${item.track ? `<span class="badge">${escapeHTML(item.track)}</span>` : ''}${abstractLink}</div>
          ${item.description ? `<p class="abstract-text">${escapeHTML(item.description)}</p>` : ''}
        </div>
        <button class="small-button" data-calendar='${escapeHTML(JSON.stringify(item))}'>Add to calendar</button>
      </article>
    `;
  }).join('');

  $$('[data-calendar]').forEach(button => {
    button.addEventListener('click', () => downloadICS(JSON.parse(button.dataset.calendar)));
  });
}

function renderTrackFilters() {
  const tracks = unique(state.abstracts.map(item => item.track));
  $('#track-filters').innerHTML = tracks.map(track => `
    <button class="filter-button ${state.selectedTrack === track ? 'active' : ''}" data-track="${escapeHTML(track)}">
      ${track === 'All' ? 'All tracks' : escapeHTML(track)}
    </button>
  `).join('');

  $$('#track-filters .filter-button').forEach(button => {
    button.addEventListener('click', () => {
      state.selectedTrack = button.dataset.track;
      renderAbstracts();
      renderTrackFilters();
    });
  });
}

function renderAbstracts() {
  const search = $('#abstract-search').value.trim().toLowerCase();
  const filtered = state.abstracts.filter(item => {
    const text = Object.values(item).join(' ').toLowerCase();
    const matchesSearch = !search || text.includes(search);
    const matchesTrack = state.selectedTrack === 'All' || item.track === state.selectedTrack;
    return matchesSearch && matchesTrack;
  });

  if (!filtered.length) {
    $('#abstract-list').innerHTML = '<p class="muted">No abstracts match your search.</p>';
    return;
  }

  $('#abstract-list').innerHTML = filtered.map(item => `
    <article class="abstract-card" id="abstract-${escapeHTML(item.id)}">
      <div><span class="badge">${escapeHTML(item.track)}</span><span class="badge">ID ${escapeHTML(item.id)}</span></div>
      <h3>${escapeHTML(item.title)}</h3>
      <div class="abstract-meta">${escapeHTML(item.authors)}<br>${escapeHTML(item.affiliations)}</div>
      <p class="abstract-text">${escapeHTML(item.abstract)}</p>
      ${item.keywords ? `<p><strong>Keywords:</strong> ${escapeHTML(item.keywords)}</p>` : ''}
      ${item.session ? `<p><strong>Session:</strong> ${escapeHTML(item.session)}</p>` : ''}
    </article>
  `).join('');
}

function renderNews() {
  const sorted = [...state.news].sort((a, b) => b.date.localeCompare(a.date));
  $('#news-list').innerHTML = sorted.map(item => `
    <article class="news-card priority-${escapeHTML(item.priority || 'normal')}">
      <p class="eyebrow">${escapeHTML(item.date)}</p>
      <h3>${escapeHTML(item.title)}</h3>
      <p>${escapeHTML(item.body)}</p>
    </article>
  `).join('');
}

function downloadICS(item) {
  const [startTime, endTime] = (item.time || '09:00-10:00').split('-').map(x => x.trim());
  const dateCompact = item.date.replaceAll('-', '');
  const start = `${dateCompact}T${startTime.replace(':', '')}00`;
  const end = `${dateCompact}T${(endTime || startTime).replace(':', '')}00`;
  const timezone = state.config.timezone || 'Europe/Oslo';
  const uid = `${item.date}-${item.time}-${item.title}`.replace(/[^a-z0-9]/gi, '-').toLowerCase();
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Conference PWA Starter//EN',
    'BEGIN:VEVENT',
    `UID:${uid}@conference-pwa`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')}`,
    `DTSTART;TZID=${timezone}:${start}`,
    `DTEND;TZID=${timezone}:${end}`,
    `SUMMARY:${item.title}`,
    `LOCATION:${item.room || state.config.venue || ''}`,
    `DESCRIPTION:${(item.description || item.speaker || '').replace(/\n/g, ' ')}`,
    'END:VEVENT',
    'END:VCALENDAR'
  ].join('\r\n');

  const blob = new Blob([ics], { type: 'text/calendar' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${uid}.ics`;
  link.click();
  URL.revokeObjectURL(url);
}

function setActiveNav() {
  const sections = $$('.section');
  const visible = sections
    .map(section => ({ id: section.id, distance: Math.abs(section.getBoundingClientRect().top - 140) }))
    .sort((a, b) => a.distance - b.distance)[0];

  if (!visible) return;
  $$('.nav-link').forEach(link => link.classList.toggle('active', link.getAttribute('href') === `#${visible.id}`));
}

async function enableNotifications() {
  if (!('Notification' in window)) {
    alert('This browser does not support notifications.');
    return;
  }

  const permission = await Notification.requestPermission();
  if (permission !== 'granted') {
    alert('Notifications were not enabled.');
    return;
  }

  const registration = await navigator.serviceWorker?.ready;
  if (registration) {
    registration.showNotification(state.config.shortName || 'Conference', {
      body: 'Notifications are enabled on this device.',
      icon: 'icons/icon-192.png',
      badge: 'icons/icon-192.png'
    });
  } else {
    new Notification(state.config.shortName || 'Conference', { body: 'Notifications are enabled on this device.' });
  }
}

function notifyAboutNewNews() {
  if (!('Notification' in window) || Notification.permission !== 'granted' || !state.news.length) return;
  const latest = [...state.news].sort((a, b) => b.date.localeCompare(a.date))[0];
  const lastSeen = localStorage.getItem('latestNewsDate');
  if (lastSeen && latest.date > lastSeen) {
    navigator.serviceWorker?.ready.then(reg => reg.showNotification(latest.title, {
      body: latest.body,
      icon: 'icons/icon-192.png',
      badge: 'icons/icon-192.png'
    }));
  }
  localStorage.setItem('latestNewsDate', latest.date);
}

let deferredInstallPrompt;
window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  deferredInstallPrompt = event;
  $('#install-button').classList.remove('hidden');
});

$('#install-button').addEventListener('click', async () => {
  if (!deferredInstallPrompt) return;
  deferredInstallPrompt.prompt();
  await deferredInstallPrompt.userChoice;
  deferredInstallPrompt = null;
  $('#install-button').classList.add('hidden');
});

async function init() {
  try {
    if ('serviceWorker' in navigator) await navigator.serviceWorker.register('sw.js');
    const [config, schedule, abstracts, news] = await Promise.all([
      loadJSON('data/config.json'),
      loadCSV('data/schedule.csv'),
      loadCSV('data/abstracts.csv'),
      loadCSV('data/news.csv')
    ]);
    state.config = config;
    state.schedule = schedule;
    state.abstracts = abstracts;
    state.news = news;
    applyConfig();
    renderDateFilters();
    renderSchedule();
    renderTrackFilters();
    renderAbstracts();
    renderNews();
    notifyAboutNewNews();
  } catch (error) {
    console.error(error);
    document.querySelector('main').insertAdjacentHTML('afterbegin', `<div class="card"><strong>Setup error:</strong> ${escapeHTML(error.message)}</div>`);
  }
}

$('#schedule-search').addEventListener('input', renderSchedule);
$('#abstract-search').addEventListener('input', renderAbstracts);
$('#notify-button').addEventListener('click', enableNotifications);
window.addEventListener('scroll', setActiveNav, { passive: true });

init();
