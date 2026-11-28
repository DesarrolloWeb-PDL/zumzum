/**
 * Landing de la institución — consume la API pública de Libres Cobros
 * (GET /api/public/landing/<slug>) y renderiza: portada publicitaria,
 * eventos (carteles), historia, autoridades, contactos y apariencia.
 */
(function () {
  const config = window.LC_CONFIG || {};
  const apiBase = (config.apiBase || '').replace(/\/$/, '');
  const slug = config.slug;
  const appRoot = apiBase; // app de Libres Cobros (mismo origen que la API por defecto)

  const $ = (id) => document.getElementById(id);

  function setText(id, value) {
    const el = $(id);
    if (el) el.textContent = value || '';
  }

  function setLogo(id, src, name) {
    const img = $(id);
    const fallback = $(id.replace('logo', 'fallback'));
    if (src) {
      img.src = src;
      img.alt = name;
      img.hidden = false;
      if (fallback) fallback.hidden = true;
    } else if (fallback) {
      fallback.textContent = (name || '?').charAt(0).toUpperCase();
      fallback.hidden = false;
      if (img) img.hidden = true;
    }
  }

  const reduceMotion =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---- Parallax (hero + fondos de sección): la imagen va60px más lenta ----
  const parallaxItems = [];
  function registerParallax(layer) {
    const parent = layer.parentElement;
    if (parent) parallaxItems.push({ layer, parent });
  }
  let parallaxRaf = 0;
  function updateParallax() {
    parallaxRaf = 0;
    for (const item of parallaxItems) {
      const rect = item.parent.getBoundingClientRect();
      if (rect.bottom < -80 || rect.top > window.innerHeight + 80) continue;
      const p = Math.min(1, Math.max(0, -rect.top / Math.max(1, rect.height)));
      item.layer.style.transform = `translate3d(0, ${Math.round(-60 + p * 120)}px, 0)`;
    }
  }
  function requestParallax() {
    if (reduceMotion || parallaxRaf) return;
    parallaxRaf = requestAnimationFrame(updateParallax);
  }
  window.addEventListener('scroll', requestParallax, { passive: true });
  window.addEventListener('resize', requestParallax, { passive: true });

  // ---- Header sticky: shrink0.4s al hacer scroll (estilo salgueiro) ----
  const siteHeader = document.querySelector('.site-header');
  function updateHeader() {
    if (siteHeader) siteHeader.classList.toggle('scrolled', window.scrollY > 16);
  }
  window.addEventListener('scroll', updateHeader, { passive: true });

  // ---- Reveal on scroll (entrada suave; sin JS nada queda oculto) ----
  function setupReveal() {
    if (reduceMotion || !('IntersectionObserver' in window)) return;
    const targets = document.querySelectorAll(
      '.section:not([hidden]) .section-head, .event-card, .team-card, .contact-card, .prose'
    );
    if (!targets.length) return;
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('in');
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    targets.forEach((el) => {
      el.classList.add('reveal');
      io.observe(el);
    });
  }

  // ---- Ticker de novedades en el hero (titulares rotativos) ----
  let stopTicker = null;
  function startTicker(events) {
    const ticker = $('hero-ticker');
    const item = $('ticker-item');
    if (!ticker || !item) return null;
    const items = events.filter((e) => e.title);
    if (!items.length) return null;

    let index = 0;
    const show = () => {
      const ev = items[index % items.length];
      item.textContent = '';
      if (ev.date) {
        const date = document.createElement('span');
        date.className = 'ticker-date';
        date.textContent = `${ev.date} ·`;
        item.appendChild(date);
      }
      item.appendChild(document.createTextNode(ev.title));
      if (ev.link) {
        item.href = ev.link;
        item.target = '_blank';
        item.rel = 'noopener';
        item.classList.remove('plain');
      } else {
        item.removeAttribute('href');
        item.classList.add('plain');
      }
      ticker.hidden = false;
    };
    show();

    if (items.length < 2 || reduceMotion) return () => { ticker.hidden = true; };

    const interval = window.setInterval(() => {
      item.classList.add('fading');
      window.setTimeout(() => {
        index += 1;
        show();
        item.classList.remove('fading');
      }, 400);
    }, 4500);
    return () => {
      window.clearInterval(interval);
      ticker.hidden = true;
    };
  }

  // ---- Fondos de sección con parallax (cover) ----
  const SECTION_BG = { events: 'eventos', history: 'historia', authorities: 'autoridades', contacts: 'contacto' };
  function applySectionBackgrounds(backgrounds) {
    Object.keys(SECTION_BG).forEach((key) => {
      const section = $(SECTION_BG[key]);
      if (!section) return;
      const image = backgrounds && backgrounds[key];
      let layer = section.querySelector('.cover-layer');
      if (image) {
        if (!layer) {
          layer = document.createElement('div');
          layer.className = 'cover-layer';
          section.insertBefore(layer, section.firstChild);
          const scrim = document.createElement('div');
          scrim.className = 'cover-scrim';
          section.insertBefore(scrim, layer.nextSibling);
          registerParallax(layer);
        }
        layer.style.backgroundImage = `url("${image}")`;
        section.classList.add('has-cover');
      } else if (layer) {
        layer.remove();
        const scrim = section.querySelector('.cover-scrim');
        if (scrim) scrim.remove();
        section.classList.remove('has-cover');
      }
    });
    requestParallax();
  }

  function applyAppearance(appearance) {
    document.documentElement.dataset.theme = appearance.dark ? 'dark' : 'light';
    document.body.dataset.heroStyle = appearance.heroStyle === 'brand' ? 'brand' : 'overlay';

    // Hide disabled sections (and their nav links).
    const map = { events: 'eventos', history: 'historia', authorities: 'autoridades', contacts: 'contacto' };
    Object.keys(map).forEach((key) => {
      const enabled = appearance.sections[key] !== false;
      const section = $(map[key]);
      if (section) section.hidden = !enabled;
      document.querySelectorAll(`[data-nav-section="${key}"]`).forEach((link) => {
        link.hidden = !enabled;
      });
    });
  }

  function renderCover(cover, club) {
    const title = $('hero-title');
    const kicker = $('hero-kicker');
    const subtitle = $('hero-subtitle');
    const cta = $('hero-cta');
    const bg = $('hero-bg');

    if (cover && cover.image) {
      bg.style.backgroundImage = `url("${cover.image}")`;
      document.body.dataset.heroImage = 'true';
    } else {
      document.body.dataset.heroImage = 'false';
    }

    const hasCustom = cover && (cover.title || cover.subtitle);
    if (hasCustom) {
      kicker.hidden = false;
      kicker.textContent = club.name;
      title.textContent = cover.title || club.name;
      subtitle.hidden = !cover.subtitle;
      subtitle.textContent = cover.subtitle || '';
    } else {
      kicker.hidden = true;
      title.textContent = club.name;
      subtitle.hidden = false;
      subtitle.textContent = 'Bienvenido/a — encontrá toda la información del club.';
    }

    if (cover && cover.ctaLabel && cover.ctaHref) {
      cta.hidden = false;
      cta.textContent = cover.ctaLabel;
      cta.href = cover.ctaHref;
    } else {
      cta.hidden = true;
    }
  }

  function renderEvents(events) {
    const grid = $('events-grid');
    grid.innerHTML = '';
    if (!events.length) return;

    events.forEach((event) => {
      const card = document.createElement(event.link ? 'a' : 'article');
      card.className = 'event-card';
      if (event.link) {
        card.href = event.link;
        card.target = '_blank';
        card.rel = 'noopener';
      }

      const media = document.createElement('div');
      media.className = 'event-media';
      if (event.image) {
        const img = document.createElement('img');
        img.src = event.image;
        img.alt = event.title || 'Flyer del evento';
        img.loading = 'lazy';
        media.appendChild(img);
      } else {
        media.classList.add('event-media-placeholder');
        media.textContent = (event.title || 'Evento').charAt(0).toUpperCase();
      }
      card.appendChild(media);

      const body = document.createElement('div');
      body.className = 'event-body';
      if (event.date) {
        const date = document.createElement('p');
        date.className = 'event-date';
        date.textContent = event.date;
        body.appendChild(date);
      }
      const title = document.createElement('h3');
      title.textContent = event.title || 'Evento';
      body.appendChild(title);
      if (event.link) {
        const more = document.createElement('span');
        more.className = 'event-more';
        more.textContent = 'Ver más →';
        body.appendChild(more);
      }
      card.appendChild(body);
      grid.appendChild(card);
    });
  }

  function renderHistory(history) {
    const body = $('history-body');
    body.innerHTML = '';
    if (!history || !history.trim()) return;
    history.split(/\n{2,}/).forEach((paragraph) => {
      const p = document.createElement('p');
      p.textContent = paragraph.trim();
      body.appendChild(p);
    });
  }

  function renderAuthorities(authorities) {
    const grid = $('team-grid');
    grid.innerHTML = '';
    if (!authorities.length) return;

    authorities.forEach((authority) => {
      const card = document.createElement('article');
      card.className = 'team-card';
      const avatar = document.createElement('div');
      avatar.className = 'team-avatar';
      avatar.textContent = (authority.name || '?').charAt(0).toUpperCase();
      const name = document.createElement('h3');
      name.textContent = authority.name;
      const role = document.createElement('p');
      role.textContent = authority.role || '';
      card.appendChild(avatar);
      card.appendChild(name);
      card.appendChild(role);
      grid.appendChild(card);
    });
  }

  function renderContacts(contacts) {
    const grid = $('contacts-grid');
    grid.innerHTML = '';
    if (!contacts.length) return;

    contacts.forEach((contact) => {
      const card = document.createElement('article');
      card.className = 'contact-card';

      const area = document.createElement('p');
      area.className = 'contact-area';
      area.textContent = contact.area;
      card.appendChild(area);

      if (contact.phone) {
        const phone = document.createElement('a');
        phone.className = 'contact-phone';
        phone.href = `tel:${contact.phone.replace(/[^\d+]/g, '')}`;
        phone.textContent = contact.phone;
        card.appendChild(phone);
      }
      if (contact.email) {
        const email = document.createElement('a');
        email.className = 'contact-email';
        email.href = `mailto:${contact.email}`;
        email.textContent = contact.email;
        card.appendChild(email);
      }
      if (contact.note) {
        const note = document.createElement('p');
        note.className = 'contact-note';
        note.textContent = contact.note;
        card.appendChild(note);
      }
      grid.appendChild(card);
    });
  }

  function applyLinks(club, landingUrl) {
    const portalHref = `${appRoot}/pagos/${club.slug}`;
    $('header-cta').href = portalHref;
    $('header-cta').hidden = false;
    $('footer-portal').href = portalHref;
    $('footer-admin').href = `${appRoot}/login`;
    $('footer-app').href = `${appRoot}/`;
    void landingUrl;
  }

  function render(data) {
    const club = data.club;
    const landing = data.landing || {};

    document.title = `${club.name}`;
    setText('meta-description', `${club.name} — información, eventos y contacto del club.`);
    setText('brand-name', club.name);
    setText('hero-title', club.name);
    setText('footer-name', club.name);
    setText('footer-legal', club.name);
    setText('footer-watermark', club.siglas || club.slug);
    setText('year', String(new Date().getFullYear()));

    setLogo('brand-logo', club.logoUrl, club.name);
    setLogo('footer-logo', club.logoUrl, club.name);

    // Brand colors from the institution config.
    const root = document.documentElement.style;
    root.setProperty('--primary', club.primaryColor || '#16a34a');
    root.setProperty('--secondary', club.secondaryColor || '#4ade80');
    root.setProperty('--accent', club.accentColor || '#15803d');

    applyLinks(club, landing.url);
    applyAppearance(landing.appearance || { dark: false, sections: {}, heroStyle: 'overlay' });
    renderCover(landing.cover, club);
    renderEvents(landing.events || []);
    renderHistory(landing.history);
    renderAuthorities(landing.authorities || []);
    renderContacts(landing.contacts || []);

    // Sections with no content stay hidden even when enabled.
    if (!(landing.events || []).length) $('eventos').hidden = true;
    if (!(landing.history || '').trim()) $('historia').hidden = true;
    if (!(landing.authorities || []).length) $('autoridades').hidden = true;
    if (!(landing.contacts || []).length) $('contacto').hidden = true;

    // Salgueiro-style extras: section parallax covers, hero ticker, reveals.
    applySectionBackgrounds(landing.backgrounds || {});
    if (stopTicker) stopTicker();
    stopTicker = null;
    const sections = (landing.appearance && landing.appearance.sections) || {};
    if (sections.events !== false) stopTicker = startTicker(landing.events || []);
    setupReveal();
    requestParallax();

    document.body.classList.add('ready');
  }

  async function load() {
    $('load-error').hidden = true;
    try {
      const response = await fetch(`${apiBase}/api/public/landing/${encodeURIComponent(slug)}`);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      render(data);
    } catch (error) {
      console.error('Landing load failed:', error);
      $('load-error').hidden = false;
    }
  }

  // Mobile menu.
  $('menu-toggle').addEventListener('click', () => {
    const nav = $('nav');
    const open = nav.classList.toggle('open');
    $('menu-toggle').setAttribute('aria-expanded', String(open));
    $('menu-toggle').textContent = open ? '✕' : '☰';
  });
  document.querySelectorAll('#nav a').forEach((link) => {
    link.addEventListener('click', () => {
      $('nav').classList.remove('open');
      $('menu-toggle').setAttribute('aria-expanded', 'false');
      $('menu-toggle').textContent = '☰';
    });
  });

  $('retry').addEventListener('click', load);
  updateHeader();
  const heroBg = $('hero-bg');
  if (heroBg) registerParallax(heroBg);
  requestParallax();
  load();
})();
