// Shared by every page.

// Mobile menu
(function () {
  const btn = document.getElementById('menuBtn'), nav = document.getElementById('nav');
  if (!btn || !nav) return;
  const close = () => { nav.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); btn.textContent = 'Menu'; };
  btn.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    btn.setAttribute('aria-expanded', open);
    btn.textContent = open ? 'Close' : 'Menu';
  });
  nav.querySelectorAll('a').forEach(a => a.addEventListener('click', close));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
})();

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
  const bar = document.getElementById('nextUp');
  if (upcoming.length) {
    const g = upcoming[0];
    g.classList.add('is-next');
    if (bar) {
      const when = g.querySelector('time').firstChild.textContent.trim();
      const day = g.querySelector('time small').textContent;
      const venue = g.querySelector('.where').firstChild.textContent.trim();
      const town = g.querySelector('.where span').textContent.split(',').pop().trim();
      document.getElementById('nextUpText').textContent = `${day} ${when} / ${venue} / ${town}`;
      bar.hidden = false;
    }
  } else {
    const empty = document.getElementById('gigsEmpty');
    if (empty) empty.hidden = false;
  }
})();
