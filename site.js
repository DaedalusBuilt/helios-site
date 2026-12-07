// Shared header, jump menu, section chips, page links, footer, mode switch and lightbox.
// Each page sets <body data-page="...">. Sections with data-title become chips and menu entries.
(() => {
  // The real Gantt chart (Google Sheets share link).
  const GANTT = 'https://docs.google.com/spreadsheets/d/1KYcc6O_RsMk_lxLpbM6rGgAk2upFQfle/edit?usp=sharing';

  const PAGES = [
    ['home', './', 'Home', '00'],
    ['about', 'about.html', 'About me', '01'],
    ['project', 'project.html', 'My project', '02'],
    ['proposal', 'proposal.html', 'Proposal', '03'],
    ['journeys', 'journeys.html', 'Journeys', '04'],
    ['reflections', 'reflections.html', 'Reflections', '05'],
    ['research', 'research.html', 'Research', '06'],
  ];
  const here = document.body.dataset.page;
  const root = document.documentElement;

  // mode: dark (night panel) by default; remembered per visitor when storage works
  const store = { get: () => { try { return localStorage.getItem('helios-mode'); } catch { return null; } },
                  set: v => { try { localStorage.setItem('helios-mode', v); } catch {} } };
  const saved = store.get();
  if (saved === 'light' || saved === 'dark') root.setAttribute('data-theme', saved);

  // icons, drawn once
  document.body.insertAdjacentHTML('afterbegin', `<svg width="0" height="0" style="position:absolute" aria-hidden="true">
    <symbol id="i-arrow" viewBox="0 0 16 16"><path d="M2 8h11M9 4l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="square"/></symbol>
    <symbol id="i-menu" viewBox="0 0 16 16"><path d="M2 4h12M2 8h12M2 12h12" stroke="currentColor" stroke-width="1.6"/></symbol>
    <symbol id="i-cube" viewBox="0 0 16 16"><path d="M8 1.5 14 5v6l-6 3.5L2 11V5zM2 5l6 3.5L14 5M8 8.5v6" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></symbol>
    <symbol id="i-doc" viewBox="0 0 16 16"><path d="M3.5 1.5h6l3 3v10h-9zM9.5 1.5v3h3M5.5 8h5M5.5 11h5" fill="none" stroke="currentColor" stroke-width="1.4"/></symbol>
    <symbol id="i-sun" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10.25" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="12" cy="12" r="3.6" fill="currentColor"/><path d="M12 3.6v2.6M12 17.8v2.6M3.6 12h2.6M17.8 12h2.6M6.06 6.06l1.84 1.84M16.1 16.1l1.84 1.84M6.06 17.94l1.84-1.84M16.1 7.9l1.84-1.84" stroke="currentColor" stroke-width="1.5"/></symbol>
  </svg>`);

  const gantt = cls => GANTT
    ? `<a class="${cls || ''}" href="${GANTT}" target="_blank" rel="noopener">Gantt chart</a>`
    : `<span class="needs ${cls || ''}" title="Link to the real Gantt chart still needed">Gantt chart (link needed)</span>`;
  document.querySelectorAll('[data-gantt]').forEach(el => { el.outerHTML = gantt(el.className); });

  // header
  const head = document.createElement('header');
  head.className = 'site-nav';
  head.innerHTML = `<div class="nav wrap">
    <a class="mark" href="./"><svg aria-hidden="true"><use href="#i-sun"/></svg>HELIOS</a>
    <span class="who">Asher Greer · Dawson School capstone 2026</span>
    <nav class="nav-links" aria-label="Pages">
      ${PAGES.map(([k, h, t]) => `<a href="${h}"${k === here ? ' aria-current="page"' : ''}>${t}</a>`).join('')}
      <a href="project/">3D tour</a>
    </nav>
    <a class="btn btn-secondary btn-sm home-btn" href="./"${here === 'home' ? ' aria-current="page"' : ''}>Home</a>
    <button class="btn btn-secondary btn-sm jump" type="button" aria-haspopup="dialog"><svg aria-hidden="true"><use href="#i-menu"/></svg>Jump to</button></div>`;
  document.body.prepend(head);

  const secs = [...document.querySelectorAll('section[data-title][id]')];

  // jump menu
  const jm = document.createElement('dialog');
  jm.className = 'jm';
  jm.setAttribute('aria-label', 'Jump to a page or section');
  jm.innerHTML = `<div class="in">
    <div class="top"><span class="k">Pages</span><button class="btn btn-quiet btn-sm x" type="button">Close</button></div>
    <nav class="pages">${PAGES.map(([k, h, t, n]) => `<a href="${h}"${k === here ? ' aria-current="page"' : ''}><span>${n}</span>${t}</a>`).join('')}
      <a href="project/"><span>3D</span>3D tour</a></nav>
    ${secs.length ? `<span class="k">On this page</span><nav class="secs">${secs.map(s => `<a href="#${s.id}">${s.dataset.title}</a>`).join('')}</nav>` : ''}
    <span class="k">Also</span><div class="secs">${gantt()}</div>
  </div>`;
  document.body.append(jm);
  head.querySelector('.jump').onclick = () => jm.showModal();
  jm.querySelector('.x').onclick = () => jm.close();
  jm.addEventListener('click', e => { if (e.target === jm || e.target.closest('a')) jm.close(); });

  // section chips under the header
  if (secs.length > 1) {
    const bar = document.createElement('div');
    bar.className = 'onpage';
    bar.innerHTML = `<nav class="wrap" aria-label="On this page">${secs.map(s => `<a href="#${s.id}">${s.dataset.title}</a>`).join('')}</nav>`;
    head.after(bar);
    const chips = [...bar.querySelectorAll('a')];
    const mark = () => {
      let cur = 0;
      secs.forEach((s, i) => { if (s.getBoundingClientRect().top < innerHeight * 0.35) cur = i; });
      chips.forEach((c, i) => {
        const on = i === cur;
        if (on && !c.classList.contains('on')) c.scrollIntoView({ block: 'nearest', inline: 'center' });
        c.classList.toggle('on', on);
        if (on) c.setAttribute('aria-current', 'true'); else c.removeAttribute('aria-current');
      });
    };
    addEventListener('scroll', mark, { passive: true }); mark();
  }

  // previous / next
  const i = PAGES.findIndex(p => p[0] === here);
  const main = document.querySelector('main');
  if (i > 0 && main) {
    const prev = PAGES[i - 1], next = PAGES[i + 1];
    const d = document.createElement('div');
    d.className = 'wrap';
    d.innerHTML = `<nav class="pager" aria-label="Previous and next page">
      <a href="${prev[1]}"><b>${prev[2]}</b><span>Previous</span></a>
      ${next ? `<a class="next" href="${next[1]}"><b>${next[2]}</b><span>Next</span></a>`
             : `<a class="next" href="project/"><b>3D tour</b><span>See it</span></a>`}</nav>`;
    main.append(d);
  }

  // footer with the mode switch
  const foot = document.createElement('footer');
  foot.className = 'site-foot';
  foot.innerHTML = `<div class="wrap">
    <span>Helios · Asher Greer · Dawson School capstone, 2026<br><a href="tel:+13039991960">(303) 999-1960</a> · <a href="mailto:asher@ashergreer.com">asher@ashergreer.com</a></span>
    <nav aria-label="All pages">${PAGES.map(([, h, t]) => `<a href="${h}">${t}</a>`).join('')}<a href="project/">3D tour</a>${gantt()}</nav>
    <div class="mode" role="group" aria-label="Colour mode"><button type="button" data-mode="dark">Night</button><button type="button" data-mode="light">Day</button></div></div>`;
  document.body.append(foot);
  const modeBtns = foot.querySelectorAll('[data-mode]');
  const paintMode = () => { const m = root.getAttribute('data-theme') || 'dark'; modeBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === m))); };
  modeBtns.forEach(b => b.addEventListener('click', () => { root.setAttribute('data-theme', b.dataset.mode); store.set(b.dataset.mode); paintMode(); }));
  paintMode();

  // back to top
  const up = document.createElement('button');
  up.className = 'totop'; up.type = 'button'; up.setAttribute('aria-label', 'Back to top');
  up.innerHTML = '<svg aria-hidden="true"><use href="#i-arrow"/></svg>';
  up.onclick = () => scrollTo({ top: 0 });
  document.body.append(up);
  addEventListener('scroll', () => up.classList.toggle('on', scrollY > innerHeight), { passive: true });

  if (location.hash.length > 1) {
    const go = () => { const t = document.getElementById(decodeURIComponent(location.hash.slice(1))); if (t) t.scrollIntoView(); };
    requestAnimationFrame(go); addEventListener('load', go, { once: true });
  }

  // click an image to see it large
  const lb = document.createElement('dialog');
  lb.className = 'lb';
  lb.innerHTML = '<img alt=""><p></p>';
  document.body.append(lb);
  lb.addEventListener('click', () => lb.close());
  document.addEventListener('click', e => {
    const img = e.target.closest('img.zoom');
    if (!img || !lb.showModal) return;
    lb.querySelector('img').src = img.currentSrc || img.src;
    lb.querySelector('p').textContent = img.alt;
    lb.showModal();
  });
})();
