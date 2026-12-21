// Shared by every page.
const ES = document.documentElement.lang === 'es';

// Spanish pages: write each show's date and weekday from data-date, so new dates need no translating
if (ES) document.querySelectorAll('.gig').forEach(g => {
  const t = g.querySelector('time'); if (!t || !g.dataset.date) return;
  const [y, m, d] = g.dataset.date.split('-').map(Number), dt = new Date(y, m - 1, d);
  const mon = dt.toLocaleDateString('es', { month: 'short' }).replace('.', '');
  const wd = dt.toLocaleDateString('es', { weekday: 'long' });
  t.firstChild.textContent = `${d} ${mon}`;
  const sm = t.querySelector('small'); if (sm) sm.textContent = wd.charAt(0).toUpperCase() + wd.slice(1);
});

// Mobile menu
(function () {
  const btn = document.getElementById('menuBtn'), nav = document.getElementById('nav');
  if (!btn || !nav) return;
  const close = () => { nav.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); btn.textContent = ES ? 'Menú' : 'Menu'; };
  btn.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    btn.setAttribute('aria-expanded', open);
    btn.textContent = open ? (ES ? 'Cerrar' : 'Close') : (ES ? 'Menú' : 'Menu');
  });
  nav.querySelectorAll('a').forEach(a => a.addEventListener('click', close));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
})();

// "3:30–6:30 pm", "2–5 pm", "8 pm" -> { start: [h, m], end: [h, m] }. No end time means a 3-hour show.
function gigTimes(text) {
  const m = text.match(/(\d{1,2})(?::(\d{2}))?\s*(am|pm)?(?:\s*[–-]\s*(\d{1,2})(?::(\d{2}))?)?\s*(am|pm)/i);
  if (!m) return { start: [19, 0], end: [22, 0] };
  const to24 = (h, ap) => (+h % 12) + (ap.toLowerCase() === 'pm' ? 12 : 0);
  const endAp = m[6], startAp = m[3] || endAp;
  let start = [to24(m[1], startAp), +(m[2] || 0)];
  if (!m[4]) return { start, end: [Math.min(start[0] + 3, 23), start[1]] };
  const end = [to24(m[4], endAp), +(m[5] || 0)];
  if (!m[3] && start[0] > end[0]) start[0] -= 12; // "11–2 pm" starts at 11 am
  return { start, end };
}

// "Tonight", "Tomorrow", "This Saturday", "In 9 days" for a show that is `days` away and starts at `hour`
function countdown(days, weekday, hour) {
  if (ES) {
    if (days === 0) return hour >= 17 ? 'Esta noche' : 'Hoy';
    if (days === 1) return 'Mañana';
    if (days < 7) return 'Este ' + weekday.toLowerCase();
    return `En ${days} días`;
  }
  if (days === 0) return hour >= 17 ? 'Tonight' : 'Today';
  if (days === 1) return 'Tomorrow';
  if (days < 7) return 'This ' + weekday;
  return `In ${days} days`;
}

let nextGig = null; // { day: 'Fri', date: 'Dec 11', venue, town, hrs, when } once the shows list has been read

// Shows list (home page): hide past dates, mark the next one, fill the "Next up" bar
(function () {
  const gigs = [...document.querySelectorAll('.gig')];
  if (!gigs.length) return;
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const upcoming = gigs.filter(g => {
    const [y, m, d] = g.dataset.date.split('-').map(Number);
    const keep = new Date(y, m - 1, d) >= today;
    if (!keep) g.remove();
    return keep;
  });
  // One-tap links under each show: Google Calendar, .ics (Apple/Outlook), map, and a Facebook event if data-fb is set
  const pad = n => String(n).padStart(2, '0');
  const stamp = d => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
  upcoming.forEach(g => {
    const venue = g.querySelector('.where').firstChild.textContent.trim();
    const place = g.querySelector('.where span').textContent.trim();
    const hrs = g.querySelector('.hrs').textContent.trim();
    const [y, m, d] = g.dataset.date.split('-').map(Number);
    const t = gigTimes(hrs);
    const start = new Date(y, m - 1, d, t.start[0], t.start[1]);
    const end = new Date(y, m - 1, d, t.end[0], t.end[1]);
    const title = `Jim & Rob Acoustic Duo at ${venue}`, where = `${venue}, ${place}, WI`;
    const gcal = 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(title) +
      `&dates=${stamp(start)}/${stamp(end)}&location=` + encodeURIComponent(where) + '&details=' + encodeURIComponent('jimandrobacoustic.com');
    const ics = 'data:text/calendar;charset=utf-8,' + encodeURIComponent(['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Jim and Rob//Shows//EN', 'BEGIN:VEVENT',
      `UID:${g.dataset.date}-${venue.replace(/\W+/g, '')}@jimandrobacoustic.com`, `DTSTAMP:${stamp(new Date())}`, `DTSTART:${stamp(start)}`, `DTEND:${stamp(end)}`,
      `SUMMARY:${title}`, `LOCATION:${where.replace(/,/g, '\\,')}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n'));
    const links = [['Google Calendar', gcal], ['Apple / Outlook', ics, `jim-and-rob-${g.dataset.date}.ics`],
      [ES ? 'Mapa' : 'Map', 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(where)]];
    if (g.dataset.fb) links.push([ES ? 'Evento en Facebook' : 'Facebook event', g.dataset.fb]);
    const box = document.createElement('div');
    box.className = 'gig-links';
    links.forEach(([label, href, file]) => {
      const a = document.createElement('a');
      a.textContent = label; a.href = href;
      if (file) a.download = file; else { a.target = '_blank'; a.rel = 'noopener'; }
      a.setAttribute('aria-label', `${label}: ${venue}, ${g.querySelector('time').firstChild.textContent.trim()}`);
      box.append(a);
    });
    g.append(box);
  });

  const bar = document.getElementById('nextUp');
  if (upcoming.length) {
    upcoming[0].classList.add('is-next');
    const g = upcoming[0], [y, m, d] = g.dataset.date.split('-').map(Number);
    const weekday = g.querySelector('time small').textContent.trim();
    nextGig = {
      day: weekday.slice(0, 3), date: g.querySelector('time').firstChild.textContent.trim(),
      venue: g.querySelector('.where').firstChild.textContent.trim(),
      town: g.querySelector('.where span').textContent.split(',').pop().trim(),
      hrs: g.querySelector('.hrs').textContent.trim(),
      when: countdown(Math.round((new Date(y, m - 1, d) - today) / 864e5), weekday, gigTimes(g.querySelector('.hrs').textContent).start[0])
    };
    // Ticket in the home page hero
    const ticket = document.getElementById('nextShow');
    if (ticket) {
      const el = (tag, cls, text) => { const e = document.createElement(tag); e.className = cls; e.textContent = text; return e; };
      const dnum = (nextGig.date.match(/\d+/) || [''])[0], dmon = nextGig.date.replace(dnum, '').trim();
      const stub = el('span', 'stub', nextGig.day), num = el('b', '', dnum);
      stub.append(num, dmon); // FRI / 11 / DEC
      const info = el('span', 'info', '');
      info.append(el('span', 'when', `${ES ? 'Próximo show' : 'Next show'} · ${nextGig.when}`), el('span', 'venue', nextGig.venue), el('span', 'town', `${nextGig.town} · ${nextGig.hrs}`));
      ticket.append(stub, info);
      ticket.setAttribute('aria-label', ES ? `Próximo show ${nextGig.when.toLowerCase()}: ${nextGig.venue}, ${nextGig.town}, ${nextGig.day} ${nextGig.date}, ${nextGig.hrs}. Ver todas las fechas.` : `Next show ${nextGig.when.toLowerCase()}: ${nextGig.venue}, ${nextGig.town}, ${nextGig.day} ${nextGig.date}, ${nextGig.hrs}. See all dates.`);
      ticket.hidden = false;
    }
    if (bar) {
      // Marquee: every upcoming show, written twice so the scroll loops without a gap
      const line = g => {
        const when = g.querySelector('time').firstChild.textContent.trim();
        const day = g.querySelector('time small').textContent.slice(0, 3);
        const venue = g.querySelector('.where').firstChild.textContent.trim();
        const town = g.querySelector('.where span').textContent.split(',').pop().trim();
        return `${day} ${when} / ${venue} / ${town}`;
      };
      const track = document.getElementById('marquee');
      for (let copy = 0; copy < 2; copy++) {
        const group = document.createElement('div');
        if (copy) group.setAttribute('aria-hidden', 'true');
        upcoming.forEach(g => { const s = document.createElement('span'); s.textContent = line(g); group.append(s); });
        track.append(group);
      }
      track.style.animationDuration = Math.max(20, upcoming.length * 7) + 's';
      bar.hidden = false;
    }
  } else {
    const empty = document.getElementById('gigsEmpty');
    if (empty) empty.hidden = false;
  }
})();

// Pause button: stops the marquee, the meters and the neon buzz
(function () {
  const b = document.getElementById('pauseMotion');
  if (!b) return;
  b.addEventListener('click', () => {
    const still = document.documentElement.classList.toggle('still');
    b.setAttribute('aria-pressed', still);
    b.textContent = still ? 'Play' : (ES ? 'Pausa' : 'Pause');
  });
})();

// Tossed photos: css/tour.css hides them until they scroll into view
(function () {
  if (!matchMedia('(prefers-reduced-motion: no-preference)').matches) return;
  const io = new IntersectionObserver(entries => entries.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { threshold: 0.15 });
  document.querySelectorAll('.shots img, img.print, .hero-photo img, .duo-photo img').forEach((img, i) => {
    img.style.setProperty('--toss', (i % 2 ? 7 : -6) + 'deg');
    io.observe(img);
  });
})();

// Phones: bottom bar with the next show and "Book us" on every page (css/tour.css shows it under 880px)
(function () {
  const dock = document.createElement('nav');
  dock.className = 'dock'; dock.setAttribute('aria-label', ES ? 'Accesos rápidos' : 'Quick links');
  const onHome = !!document.getElementById('shows');
  const next = document.createElement('a');
  next.className = 'next'; next.href = onHome ? '#shows' : 'index.html#shows';
  const small = document.createElement('small'), span = document.createElement('span');
  small.textContent = nextGig ? nextGig.when : (ES ? 'Fechas' : 'Shows');
  span.textContent = nextGig ? `${nextGig.venue} · ${nextGig.town}` : (ES ? 'Dónde vernos' : 'Where to catch us');
  next.append(small, span);
  const book = document.createElement('a');
  book.className = 'book-us'; book.textContent = ES ? 'Contrátanos' : 'Book us';
  book.href = document.getElementById('book') ? '#book' : 'index.html#book';
  dock.append(next, book);
  document.body.append(dock); document.body.classList.add('has-dock');
})();

// The silent hero loop stays still for people who turn motion off
(function () {
  const v = document.getElementById('heroLoop');
  if (v && matchMedia('(prefers-reduced-motion: reduce)').matches) { v.removeAttribute('autoplay'); v.pause(); }
})();
