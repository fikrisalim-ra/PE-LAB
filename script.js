(() => {
  'use strict';

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ==========================================================================
     1. Stellar Starfield, Parallax Orbital Rings, Shooting Stars & Constellations
     ========================================================================== */
  const canvas = document.getElementById('stellar-canvas');
  if (canvas) {
    const ctx = canvas.getContext('2d');
    let width = 0;
    let height = 0;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let stars = [];
    let shootingStar = null;
    let nextShootTime = 3500;
    let rafId = null;

    // Gentle cursor state for subtle parallax & starlight constellation threads
    const pointer = { x: -999, y: -999, tx: -999, ty: -999, active: false };
    const parallax = { x: 0, y: 0 };

    const palette = [
      '241, 244, 255', // starlight white
      '110, 192, 255', // halo sapphire
      '169, 146, 246', // ribbon lavender
      '240, 90, 132',  // mornye ruby glint
      '223, 200, 150', // academic gold
    ];

    function buildStars() {
      const area = width * height;
      const count = Math.max(62, Math.min(160, Math.floor(area / 10500)));
      stars = Array.from({ length: count }, () => {
        const pick = Math.random();
        let color = palette[0];
        if (pick > 0.87) color = palette[1];
        else if (pick > 0.77) color = palette[2];
        else if (pick > 0.73) color = palette[4];
        else if (pick > 0.70) color = palette[3];

        return {
          x: Math.random() * width,
          y: Math.random() * height,
          r: Math.random() * 1.45 + 0.35,
          baseAlpha: Math.random() * 0.45 + 0.18,
          phase: Math.random() * Math.PI * 2,
          speed: Math.random() * 0.0014 + 0.0005,
          driftY: Math.random() * 0.028 + 0.008,
          color,
        };
      });
    }

    function spawnShootingStar(time) {
      const startX = width * (0.25 + Math.random() * 0.65);
      const startY = height * (0.04 + Math.random() * 0.25);
      const angle = (Math.PI * 0.72) + (Math.random() * 0.16 - 0.08);
      const speed = 7.5 + Math.random() * 4;
      shootingStar = {
        x: startX,
        y: startY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        len: 70 + Math.random() * 55,
        life: 0,
        maxLife: 46 + Math.random() * 18,
      };
      nextShootTime = time + 6500 + Math.random() * 6500;
    }

    function resize() {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      buildStars();
      draw(0);
    }

    function drawOrbitalArcs(time) {
      const cx = width * 0.5 + parallax.x;
      const cy = height * 0.22 + parallax.y;
      const maxR = Math.max(width, height) * 0.62;
      const rotation = time * 0.000028;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rotation);

      [0.4, 0.66, 0.94].forEach((scale, idx) => {
        ctx.beginPath();
        ctx.arc(0, 0, maxR * scale, 0, Math.PI * 2);
        ctx.strokeStyle = idx === 1
          ? 'rgba(110, 192, 255, 0.055)'
          : 'rgba(197, 206, 240, 0.032)';
        ctx.lineWidth = 1;
        ctx.setLineDash(idx === 0 ? [4, 10] : []);
        ctx.stroke();
      });

      ctx.restore();
    }

    function drawConstellations() {
      if (prefersReducedMotion || !pointer.active) return;
      const radius = 185;
      const radiusSq = radius * radius;
      const nearby = [];

      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        const dx = s.x - pointer.x;
        const dy = s.y - pointer.y;
        const distSq = dx * dx + dy * dy;
        if (distSq < radiusSq) {
          nearby.push({ star: s, dist: Math.sqrt(distSq) });
        }
      }

      if (nearby.length === 0) return;
      nearby.sort((a, b) => a.dist - b.dist);
      const picked = nearby.slice(0, 6);

      ctx.save();

      // Starlight links & live star bloom around cursor
      for (let i = 0; i < picked.length; i++) {
        const a = picked[i];
        const strength = 1 - a.dist / radius;
        const alpha = strength * 0.44;

        ctx.beginPath();
        ctx.moveTo(pointer.x, pointer.y);
        ctx.lineTo(a.star.x, a.star.y);
        ctx.strokeStyle = `rgba(110, 192, 255, ${alpha.toFixed(3)})`;
        ctx.lineWidth = 1.1;
        ctx.stroke();

        // Connect neighboring stars to form clear geometric constellation triangles
        for (let j = i + 1; j < picked.length; j++) {
          const b = picked[j];
          const pairDist = Math.hypot(a.star.x - b.star.x, a.star.y - b.star.y);
          if (pairDist < 155) {
            const pairAlpha = (1 - pairDist / 155) * 0.32;
            ctx.beginPath();
            ctx.moveTo(a.star.x, a.star.y);
            ctx.lineTo(b.star.x, b.star.y);
            ctx.strokeStyle = `rgba(182, 162, 252, ${pairAlpha.toFixed(3)})`;
            ctx.lineWidth = 0.95;
            ctx.stroke();
          }
        }

        // Illuminate anchored star node with soft sapphire halo bloom
        const bloomAlpha = strength * 0.42;
        ctx.beginPath();
        ctx.arc(a.star.x, a.star.y, a.star.r + 3.6, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(110, 192, 255, ${bloomAlpha.toFixed(3)})`;
        ctx.fill();

        ctx.beginPath();
        ctx.arc(a.star.x, a.star.y, a.star.r + 0.65, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 255, ${(0.55 + strength * 0.45).toFixed(3)})`;
        ctx.fill();
      }

      ctx.restore();
    }

    function drawShootingStar(time) {
      if (prefersReducedMotion) return;
      if (!shootingStar && time >= nextShootTime) {
        spawnShootingStar(time);
      }
      if (!shootingStar) return;

      const s = shootingStar;
      s.x += s.vx;
      s.y += s.vy;
      s.life += 1;

      const progress = s.life / s.maxLife;
      const alpha = progress < 0.2
        ? progress / 0.2
        : Math.max(0, 1 - (progress - 0.2) / 0.8);

      const mag = Math.hypot(s.vx, s.vy) || 1;
      const tailX = s.x - (s.vx / mag) * s.len;
      const tailY = s.y - (s.vy / mag) * s.len;

      const grad = ctx.createLinearGradient(s.x, s.y, tailX, tailY);
      grad.addColorStop(0, `rgba(220, 240, 255, ${(alpha * 0.85).toFixed(3)})`);
      grad.addColorStop(0.4, `rgba(110, 192, 255, ${(alpha * 0.35).toFixed(3)})`);
      grad.addColorStop(1, 'rgba(110, 192, 255, 0)');

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(tailX, tailY);
      ctx.strokeStyle = grad;
      ctx.lineWidth = 1.6;
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.restore();

      if (s.life >= s.maxLife) {
        shootingStar = null;
      }
    }

    function draw(time) {
      if (!prefersReducedMotion) {
        if (pointer.active) {
          pointer.x += (pointer.tx - pointer.x) * 0.14;
          pointer.y += (pointer.ty - pointer.y) * 0.14;
          const targetPx = ((pointer.x / Math.max(1, width)) - 0.5) * 20;
          const targetPy = ((pointer.y / Math.max(1, height)) - 0.5) * 14;
          parallax.x += (targetPx - parallax.x) * 0.05;
          parallax.y += (targetPy - parallax.y) * 0.05;
        } else {
          parallax.x *= 0.96;
          parallax.y *= 0.96;
        }
      }

      ctx.clearRect(0, 0, width, height);
      drawOrbitalArcs(time);

      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        const twinkle = prefersReducedMotion
          ? 0.5
          : (Math.sin(time * s.speed + s.phase) + 1) * 0.5;
        const alpha = s.baseAlpha + twinkle * 0.42;

        if (!prefersReducedMotion) {
          s.y -= s.driftY;
          if (s.y < -4) {
            s.y = height + 4;
            s.x = Math.random() * width;
          }
        }

        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${s.color}, ${alpha.toFixed(3)})`;
        ctx.fill();
      }

      drawConstellations();
      drawShootingStar(time);
    }

    function loop(time) {
      draw(time);
      rafId = window.requestAnimationFrame(loop);
    }

    resize();
    window.addEventListener('resize', resize, { passive: true });

    if (!prefersReducedMotion) {
      window.addEventListener(
        'pointermove',
        (e) => {
          if (e.pointerType !== 'mouse') return;
          pointer.tx = e.clientX;
          pointer.ty = e.clientY;
          if (!pointer.active) {
            pointer.x = e.clientX;
            pointer.y = e.clientY;
            pointer.active = true;
          }
        },
        { passive: true }
      );

      document.addEventListener('mouseleave', () => {
        pointer.active = false;
      });

      rafId = window.requestAnimationFrame(loop);
      document.addEventListener('visibilitychange', () => {
        if (document.hidden && rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = null;
        } else if (!document.hidden && !rafId) {
          rafId = window.requestAnimationFrame(loop);
        }
      });
    }
  }

  /* ==========================================================================
     2. Smooth Scroll Reveal (with instant fallback)
     ========================================================================== */
  const revealEls = document.querySelectorAll('.reveal:not(.is-visible)');
  if ('IntersectionObserver' in window && revealEls.length > 0) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.06, rootMargin: '0px 0px -24px 0px' }
    );
    revealEls.forEach((el) => observer.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('is-visible'));
  }

  /* ==========================================================================
     3. Reading Progress Beam, Navbar Elevation, Scroll-Spy & Back-to-Top
     ========================================================================== */
  const topBar = document.querySelector('.top-bar');
  const scrollProgress = document.getElementById('scroll-progress');
  const backTopBtn = document.getElementById('back-top-btn');
  const navLinks = Array.from(document.querySelectorAll('.top-bar__nav .nav-link[data-nav]'));
  const spyTargets = navLinks
    .map((link) => ({ link, el: document.getElementById(link.dataset.nav) }))
    .filter((item) => item.el);

  let scrollTicking = false;

  function updateScrollUI() {
    const scrollY = window.scrollY || window.pageYOffset;
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);

    if (topBar) {
      topBar.classList.toggle('is-scrolled', scrollY > 24);
    }

    if (scrollProgress) {
      const pct = Math.min(100, Math.max(0, (scrollY / maxScroll) * 100));
      scrollProgress.style.width = `${pct.toFixed(2)}%`;
    }

    if (backTopBtn) {
      backTopBtn.classList.toggle('is-visible', scrollY > 420);
    }

    if (spyTargets.length > 0) {
      const triggerY = scrollY + 180;
      let activeId = null;

      for (let i = 0; i < spyTargets.length; i++) {
        const { el } = spyTargets[i];
        if (el.hidden) continue;
        const top = el.getBoundingClientRect().top + scrollY;
        if (top <= triggerY) {
          activeId = el.id;
        }
      }

      if (scrollY + window.innerHeight >= document.documentElement.scrollHeight - 40) {
        for (let i = spyTargets.length - 1; i >= 0; i--) {
          if (!spyTargets[i].el.hidden) {
            activeId = spyTargets[i].el.id;
            break;
          }
        }
      }

      spyTargets.forEach(({ link, el }) => {
        link.classList.toggle('is-active', el.id === activeId);
      });
    }

    scrollTicking = false;
  }

  window.addEventListener(
    'scroll',
    () => {
      if (!scrollTicking) {
        scrollTicking = true;
        window.requestAnimationFrame(updateScrollUI);
      }
    },
    { passive: true }
  );

  if (backTopBtn) {
    backTopBtn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  updateScrollUI();

  /* ==========================================================================
     4. Animated Category Filter, Sliding Pill Indicator, Search & FLIP Grid/List
     ========================================================================== */
  const filterPillsWrap = document.getElementById('filter-pills');
  const filterIndicator = document.getElementById('filter-indicator');
  const filterBtns = Array.from(document.querySelectorAll('.filter-pill'));
  const searchInput = document.getElementById('project-search');
  const searchClear = document.getElementById('search-clear');
  const sections = Array.from(document.querySelectorAll('.category-section'));
  const projectCards = Array.from(document.querySelectorAll('.project-card'));
  const comingWrap = document.querySelector('.coming-wrap');
  const comingCard = document.getElementById('coming-soon-card');
  const emptyState = document.getElementById('empty-state');
  const resetFiltersBtn = document.getElementById('reset-filters');
  const viewToggle = document.getElementById('view-toggle');
  const viewBtns = Array.from(document.querySelectorAll('.view-btn'));
  const viewContainers = Array.from(document.querySelectorAll('[data-view-container]'));

  const originalCounts = new Map();
  document.querySelectorAll('[data-count-for]').forEach((el) => {
    originalCounts.set(el.dataset.countFor, el.textContent);
  });

  let activeCategory = 'all';
  let searchQuery = '';

  // Position the gliding pill indicator smoothly behind the active filter tab
  function positionFilterIndicator(instant = false) {
    if (!filterPillsWrap || !filterIndicator) return;
    const activeBtn = filterBtns.find((b) => b.classList.contains('is-active'));
    if (!activeBtn) return;

    if (instant) {
      filterIndicator.style.transition = 'none';
    }

    filterIndicator.style.width = `${activeBtn.offsetWidth}px`;
    filterIndicator.style.height = `${activeBtn.offsetHeight}px`;
    filterIndicator.style.transform = `translate3d(${activeBtn.offsetLeft}px, ${activeBtn.offsetTop}px, 0)`;
    filterPillsWrap.classList.add('has-indicator');

    if (instant) {
      // Force layout before re-enabling smooth transitions
      void filterIndicator.offsetWidth;
      filterIndicator.style.transition = '';
    }
  }

  // Trigger clean staggered entrance animation for visible cards & sections
  function animateVisibleItems(visibleSections, visibleCards, includeComing) {
    if (prefersReducedMotion) return;

    visibleSections.forEach((sec) => {
      sec.classList.remove('is-entering');
    });
    visibleCards.forEach((card) => {
      card.classList.remove('is-entering');
    });
    if (comingCard) {
      comingCard.classList.remove('is-entering');
    }

    // Single synchronous reflow to cleanly restart keyframe animations
    void document.body.offsetHeight;

    visibleSections.forEach((sec) => {
      sec.classList.add('is-entering');
    });

    visibleCards.forEach((card, idx) => {
      card.style.setProperty('--stagger', `${Math.min(idx, 8) * 32}ms`);
      card.classList.add('is-entering');
    });

    if (includeComing && comingCard) {
      const delay = Math.min(visibleCards.length, 8) * 32;
      comingCard.style.setProperty('--stagger', `${delay}ms`);
      comingCard.classList.add('is-entering');
    }
  }

  // Clean up animation classes after completion so hover states stay crisp
  projectCards.forEach((card) => {
    card.addEventListener('animationend', (e) => {
      if (e.animationName === 'cardFloatIn') {
        card.classList.remove('is-entering');
        card.style.removeProperty('--stagger');
      }
    });
  });

  if (comingCard) {
    comingCard.addEventListener('animationend', (e) => {
      if (e.animationName === 'cardFloatIn') {
        comingCard.classList.remove('is-entering');
        comingCard.style.removeProperty('--stagger');
      } else if (e.animationName === 'orbitHighlight') {
        comingCard.classList.remove('is-highlighted');
      }
    });
  }

  function applyFilters({ animate = false } = {}) {
    const q = searchQuery.trim().toLowerCase();
    const visibleSections = [];
    const visibleCards = [];

    if (searchClear) {
      searchClear.hidden = q.length === 0;
    }

    sections.forEach((section) => {
      const cat = section.dataset.section;
      const cardsInSection = Array.from(section.querySelectorAll('.project-card'));
      let visibleInSection = 0;

      const catAllowed = activeCategory === 'all' || activeCategory === cat;

      cardsInSection.forEach((card) => {
        const haystack = `${card.dataset.search || ''} ${card.textContent || ''}`.toLowerCase();
        const matches = catAllowed && (q.length === 0 || haystack.includes(q));
        card.hidden = !matches;
        if (matches) {
          visibleInSection += 1;
          visibleCards.push(card);
        }
      });

      section.hidden = visibleInSection === 0;
      if (!section.hidden) {
        section.classList.add('is-visible');
        visibleSections.push(section);
      }

      const countBadge = section.querySelector('[data-count-for]');
      if (countBadge) {
        countBadge.textContent = q.length > 0
          ? `${String(visibleInSection).padStart(2, '0')} MATCH`
          : (originalCounts.get(cat) || '');
      }
    });

    const showComing = q.length === 0 && (activeCategory === 'all' || activeCategory === 'pe-lab');
    if (comingWrap) {
      comingWrap.hidden = !showComing;
    }

    if (emptyState) {
      emptyState.hidden = visibleCards.length > 0;
    }

    if (animate) {
      animateVisibleItems(visibleSections, visibleCards, showComing);
    }

    updateScrollUI();
  }

  function selectCategory(cat, { animate = true } = {}) {
    activeCategory = cat;
    filterBtns.forEach((b) => {
      const isCurrent = (b.dataset.filter || 'all') === cat;
      b.classList.toggle('is-active', isCurrent);
      b.setAttribute('aria-selected', String(isCurrent));
    });
    positionFilterIndicator(false);
    applyFilters({ animate });
  }

  function resetAllFilters({ animate = true } = {}) {
    searchQuery = '';
    if (searchInput) searchInput.value = '';
    selectCategory('all', { animate });
  }

  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextCat = btn.dataset.filter || 'all';
      if (nextCat === activeCategory && !searchQuery) return;
      selectCategory(nextCat, { animate: true });
    });
  });

  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      searchQuery = e.target.value;
      applyFilters({ animate: true });
    });
  }

  if (searchClear && searchInput) {
    searchClear.addEventListener('click', () => {
      searchInput.value = '';
      searchQuery = '';
      applyFilters({ animate: true });
      searchInput.focus();
    });
  }

  if (resetFiltersBtn) {
    resetFiltersBtn.addEventListener('click', () => resetAllFilters({ animate: true }));
  }

  // Ensure top-bar anchor links unhide filtered sections before scrolling
  navLinks.forEach((link) => {
    link.addEventListener('click', () => {
      const targetEl = document.getElementById(link.dataset.nav);
      if (targetEl && targetEl.hidden) {
        resetAllFilters({ animate: true });
      }
    });
  });

  // Hero Interactive Stat Chips (jump smoothly to projects or Coming Soon)
  document.querySelectorAll('[data-jump]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const dest = btn.dataset.jump;
      if (dest === 'all-projects') {
        if (activeCategory !== 'all' || searchQuery) {
          resetAllFilters({ animate: true });
        }
        const target = document.getElementById('pe-lab');
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else if (dest === 'coming-soon') {
        if (searchQuery || (activeCategory !== 'all' && activeCategory !== 'pe-lab')) {
          resetAllFilters({ animate: true });
        }
        if (comingCard) {
          comingCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
          comingCard.classList.remove('is-highlighted');
          void comingCard.offsetWidth;
          comingCard.classList.add('is-highlighted');
        }
      }
    });
  });

  // Keyboard shortcut: "/" to focus search, "Escape" to clear
  document.addEventListener('keydown', (e) => {
    if (!searchInput) return;
    const tag = (document.activeElement && document.activeElement.tagName) || '';
    const isTyping = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';

    if (e.key === '/' && !isTyping && !e.ctrlKey && !e.metaKey) {
      e.preventDefault();
      searchInput.focus();
    } else if (e.key === 'Escape' && document.activeElement === searchInput) {
      if (searchInput.value) {
        searchInput.value = '';
        searchQuery = '';
        applyFilters({ animate: true });
      } else {
        searchInput.blur();
      }
    }
  });

  // Initial sliding indicator placement + re-measure on resize & font load
  positionFilterIndicator(true);
  window.addEventListener('resize', () => positionFilterIndicator(true), { passive: true });
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => positionFilterIndicator(true));
  }

  // Grid / List View Switcher with smooth FLIP card transition
  let currentViewMode = 'grid';

  function setViewMode(mode, { animate = true } = {}) {
    const isList = mode === 'list';
    const shouldFlip = animate && !prefersReducedMotion && mode !== currentViewMode;
    const visibleCards = shouldFlip
      ? projectCards.filter((card) => !card.hidden && !card.closest('.category-section')?.hidden)
      : [];

    // FIRST: capture current positions before layout change
    const firstRects = new Map();
    visibleCards.forEach((card) => {
      card.style.transition = '';
      card.style.transform = '';
      firstRects.set(card, card.getBoundingClientRect());
    });

    currentViewMode = mode;
    viewContainers.forEach((grid) => grid.classList.toggle('is-list', isList));
    viewBtns.forEach((btn) => btn.classList.toggle('is-active', btn.dataset.view === mode));
    if (viewToggle) {
      viewToggle.classList.toggle('is-list-mode', isList);
    }

    // LAST -> INVERT -> PLAY
    if (shouldFlip && visibleCards.length > 0) {
      visibleCards.forEach((card) => {
        const first = firstRects.get(card);
        const last = card.getBoundingClientRect();
        if (!first) return;
        const dx = first.left - last.left;
        const dy = first.top - last.top;
        if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) return;

        card.style.transition = 'none';
        card.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
      });

      void document.body.offsetHeight;

      visibleCards.forEach((card) => {
        if (!card.style.transform) return;
        card.style.transition = 'transform 0.38s cubic-bezier(0.22, 1, 0.36, 1)';
        card.style.transform = '';

        const cleanup = () => {
          card.style.transition = '';
        };
        card.addEventListener('transitionend', cleanup, { once: true });
        window.setTimeout(cleanup, 420);
      });
    }

    try {
      window.localStorage.setItem('pe-lab-view', mode);
    } catch (_) {
      // Ignore storage errors in private mode
    }

    updateScrollUI();
  }

  viewBtns.forEach((btn) => {
    btn.addEventListener('click', () => setViewMode(btn.dataset.view || 'grid', { animate: true }));
  });

  try {
    const savedView = window.localStorage.getItem('pe-lab-view');
    if (savedView === 'list' || savedView === 'grid') {
      setViewMode(savedView, { animate: false });
    }
  } catch (_) {
    // Default grid
  }

  /* ==========================================================================
     5. Professor Mornye Voice Player + Top-Bar Sync + Click-to-Seek Ideal Lines
     ========================================================================== */
  const audio = document.getElementById('mornye-audio');
  const player = document.getElementById('voice-player');
  const playBtn = document.getElementById('play-toggle-btn');
  const muteBtn = document.getElementById('mute-toggle-btn');
  const miniVoiceBtn = document.getElementById('mini-voice-btn');
  const miniVoiceLabel = document.getElementById('mini-voice-label');
  const statusEl = document.getElementById('voice-status');
  const timeEl = document.getElementById('voice-time');
  const progressBar = document.getElementById('voice-progress');
  const progressFill = document.getElementById('voice-progress-fill');
  const progressMarkers = document.getElementById('voice-progress-markers');
  const progressThumb = document.getElementById('voice-progress-thumb');
  const quoteBox = document.getElementById('ideal-quote');
  const quoteLines = quoteBox ? Array.from(quoteBox.querySelectorAll('.ideal-quote__line')) : [];

  function formatTime(sec) {
    if (!Number.isFinite(sec) || sec < 0) return '00:00';
    const mins = Math.floor(sec / 60);
    const secs = Math.floor(sec % 60);
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  // Render subtle chapter ticks on timeline at paragraph boundaries (14s, 29s, 45.5s)
  let markersRendered = false;
  function renderTimelineMarkers(duration) {
    if (markersRendered || !progressMarkers || !Number.isFinite(duration) || duration <= 0) return;
    progressMarkers.innerHTML = '';
    quoteLines.forEach((line) => {
      const startSec = parseFloat(line.dataset.startSec || '0');
      if (startSec > 0 && startSec < duration) {
        const tick = document.createElement('span');
        tick.className = 'voice-marker';
        tick.style.left = `${(startSec / duration) * 100}%`;
        progressMarkers.appendChild(tick);
      }
    });
    markersRendered = true;
  }

  function updateQuoteHighlight(currentSec, isActivePlayback) {
    if (!quoteBox || quoteLines.length === 0) return;

    if (!isActivePlayback) {
      quoteBox.classList.remove('is-tracking');
      quoteLines.forEach((line) => line.classList.remove('is-active'));
      return;
    }

    quoteBox.classList.add('is-tracking');
    quoteLines.forEach((line) => {
      const startSec = parseFloat(line.dataset.startSec || '0');
      const endSec = parseFloat(line.dataset.endSec || '9999');
      const active = currentSec >= startSec && currentSec < endSec;
      line.classList.toggle('is-active', active);
    });
  }

  function syncPlayerUI() {
    if (!audio) return;
    const duration = audio.duration || 0;
    const current = audio.currentTime || 0;
    const ratio = duration > 0 ? Math.min(1, Math.max(0, current / duration)) : 0;
    const pct = ratio * 100;

    if (duration > 0) renderTimelineMarkers(duration);
    if (progressFill) progressFill.style.width = `${pct}%`;
    if (progressThumb) progressThumb.style.left = `${pct}%`;
    if (progressBar) progressBar.setAttribute('aria-valuenow', String(Math.round(pct)));
    if (timeEl) timeEl.textContent = `${formatTime(current)} / ${formatTime(duration)}`;
    if (miniVoiceBtn) miniVoiceBtn.style.setProperty('--voice-pct', `${pct.toFixed(1)}%`);

    const isPlaying = !audio.paused && !audio.ended;
    updateQuoteHighlight(current, isPlaying || (current > 0 && !audio.ended));
  }

  function setPlayingState(playing) {
    if (player) player.classList.toggle('is-playing', playing);
    if (miniVoiceBtn) miniVoiceBtn.classList.toggle('is-playing', playing);
    if (miniVoiceLabel) miniVoiceLabel.textContent = playing ? 'Playing' : 'Voice';

    if (playBtn) {
      playBtn.setAttribute('aria-pressed', String(playing));
      playBtn.setAttribute(
        'aria-label',
        playing ? 'Jeda voice Professor Mornye' : 'Putar voice Professor Mornye'
      );
    }

    if (statusEl) {
      statusEl.textContent = playing
        ? 'Sedang memutar · Prof. Mornye'
        : audio && audio.currentTime > 0 && !audio.ended
          ? 'Dijeda · Klik untuk lanjut'
          : 'Putar Voice · JP Audio';
    }
  }

  async function togglePlayback() {
    if (!audio) return;
    try {
      if (audio.paused) {
        if (audio.ended) audio.currentTime = 0;
        await audio.play();
      } else {
        audio.pause();
      }
    } catch (_) {
      if (statusEl) statusEl.textContent = 'Gagal memutar audio — coba klik lagi';
    }
  }

  if (audio && playBtn) {
    let pendingSeekSec = null;

    audio.addEventListener('loadedmetadata', () => {
      if (pendingSeekSec !== null && Number.isFinite(audio.duration) && audio.duration > 0) {
        audio.currentTime = Math.min(audio.duration, pendingSeekSec);
        pendingSeekSec = null;
      }
      syncPlayerUI();
    });
    audio.addEventListener('durationchange', syncPlayerUI);
    audio.addEventListener('timeupdate', syncPlayerUI);

    audio.addEventListener('play', () => setPlayingState(true));
    audio.addEventListener('pause', () => {
      setPlayingState(false);
      if (audio.currentTime === 0) updateQuoteHighlight(0, false);
    });
    audio.addEventListener('ended', () => {
      setPlayingState(false);
      if (miniVoiceBtn) miniVoiceBtn.style.setProperty('--voice-pct', '0%');
      if (statusEl) statusEl.textContent = 'Selesai · Putar ulang voice';
      updateQuoteHighlight(0, false);
    });

    audio.addEventListener('error', () => {
      setPlayingState(false);
      if (statusEl) statusEl.textContent = 'Browser ini belum support format .opus';
    });

    playBtn.addEventListener('click', togglePlayback);

    if (miniVoiceBtn) {
      miniVoiceBtn.addEventListener('click', togglePlayback);
    }

    if (muteBtn) {
      muteBtn.addEventListener('click', () => {
        audio.muted = !audio.muted;
        muteBtn.classList.toggle('is-muted', audio.muted);
        muteBtn.setAttribute('aria-label', audio.muted ? 'Nyalakan suara' : 'Bisukan audio');
      });
    }

    // Click any Ideal quote paragraph to seek & play straight from its exact second!
    quoteLines.forEach((line) => {
      line.addEventListener('click', async () => {
        const startSec = parseFloat(line.dataset.startSec || '0');
        try {
          if (Number.isFinite(audio.duration) && audio.duration > 0) {
            audio.currentTime = Math.min(audio.duration, startSec);
            syncPlayerUI();
          } else {
            pendingSeekSec = startSec;
          }
          await audio.play();
        } catch (_) {
          if (statusEl) statusEl.textContent = 'Gagal memutar audio — coba klik lagi';
        }
      });
    });

    if (progressBar) {
      let isSeeking = false;

      const seekAtClientX = (clientX) => {
        if (!Number.isFinite(audio.duration) || audio.duration <= 0) return;
        const rect = progressBar.getBoundingClientRect();
        const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
        audio.currentTime = ratio * audio.duration;
        syncPlayerUI();
      };

      progressBar.addEventListener('pointerdown', (e) => {
        isSeeking = true;
        progressBar.setPointerCapture(e.pointerId);
        seekAtClientX(e.clientX);
      });

      progressBar.addEventListener('pointermove', (e) => {
        if (isSeeking) seekAtClientX(e.clientX);
      });

      progressBar.addEventListener('pointerup', () => {
        isSeeking = false;
      });

      progressBar.addEventListener('keydown', (e) => {
        if (!Number.isFinite(audio.duration) || audio.duration <= 0) return;
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          audio.currentTime = Math.min(audio.duration, audio.currentTime + 3);
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          audio.currentTime = Math.max(0, audio.currentTime - 3);
        } else if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          togglePlayback();
        }
      });
    }
  }

  /* ==========================================================================
     6. Subtle Pointer Spotlight & Top-Edge Prismatic Glint on Project Cards
     ========================================================================== */
  projectCards.forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${e.clientX - rect.left}px`);
      card.style.setProperty('--my', `${e.clientY - rect.top}px`);
    });
  });

  /* ==========================================================================
     7. Interactive Coming Soon Lab Notes (Mornye Tea Break — Smooth Re-Pop)
     ========================================================================== */
  const comingToast = document.getElementById('coming-toast');

  const labNotes = [
    '[LOG #01] Prof. Mornye lagi nyeruput teh dulu. Eksperimen PE-10 masih di-kalibrasi.',
    '[LOG #02] Aturan masuk PE-LAB sekarang makin ketat: wajib awalan "Pe-", yang bukan langsung pindah rak!',
    '[LOG #03] Portofolio utama & Digital Garden Fikri lagi ngantre di papan tulis — pantengin terus ya.',
    '[LOG #04] "One day, we will touch the stellar seas... setelah deploy eksperimen berikutnya beres."',
  ];

  let noteIdx = 0;
  if (comingCard && comingToast) {
    comingCard.addEventListener('click', () => {
      comingToast.hidden = false;
      comingToast.textContent = labNotes[noteIdx % labNotes.length];
      comingToast.classList.remove('is-pop');
      void comingToast.offsetWidth;
      comingToast.classList.add('is-pop');
      noteIdx += 1;
    });
  }

  /* ==========================================================================
     8. Mobile PC-Recommended Advisory Modal (Dismissible)
     ========================================================================== */
  const pcModal = document.getElementById('pc-modal');
  const pcModalThumb = document.getElementById('pc-modal-thumb');
  const pcModalCode = document.getElementById('pc-modal-code');
  const pcModalTitle = document.getElementById('pc-modal-title');
  const pcModalDesc = document.getElementById('pc-modal-desc');
  const pcModalSkip = document.getElementById('pc-modal-skip');
  const pcModalContinue = document.getElementById('pc-modal-continue');

  function isMobileDevice() {
    return window.matchMedia('(pointer: coarse)').matches || window.innerWidth <= 768;
  }

  function hasSkippedPcWarning() {
    try {
      return window.sessionStorage.getItem('pe-lab-skip-pc-warn') === '1';
    } catch (_) {
      return false;
    }
  }

  let lastTriggerEl = null;

  function closePcModal() {
    if (!pcModal || pcModal.hidden) return;
    pcModal.hidden = true;
    document.body.style.overflow = '';
    if (lastTriggerEl && typeof lastTriggerEl.focus === 'function') {
      lastTriggerEl.focus();
      lastTriggerEl = null;
    }
  }

  function openPcModal(card) {
    if (!pcModal) return;
    lastTriggerEl = card;

    const title = card.querySelector('.project-card__title')?.textContent?.trim() || 'Project Ini';
    const code = card.querySelector('.project-code')?.textContent?.trim() || 'PE-LAB';
    const reason = card.dataset.pcReason
      || `${title} didesain utama untuk layar PC / laptop demi pengalaman terbaik. Kamu tetap bisa lanjut buka di HP kalau mau coba.`;
    const thumbImg = card.querySelector('.project-card__thumb img');
    const isContain = card.querySelector('.project-card__thumb')?.classList.contains('project-card__thumb--contain');

    if (pcModalCode) pcModalCode.textContent = `${code} · DESKTOP FIRST`;
    if (pcModalTitle) pcModalTitle.textContent = `${title} lebih enak di PC`;
    if (pcModalDesc) pcModalDesc.textContent = reason;
    if (pcModalContinue) pcModalContinue.setAttribute('href', card.getAttribute('href') || '#');
    if (pcModalSkip) pcModalSkip.checked = false;

    if (pcModalThumb) {
      pcModalThumb.innerHTML = '';
      pcModalThumb.classList.toggle('is-contain', Boolean(isContain));
      if (thumbImg) {
        const clone = thumbImg.cloneNode(true);
        clone.removeAttribute('loading');
        pcModalThumb.appendChild(clone);
      }
    }

    pcModal.hidden = false;
    document.body.style.overflow = 'hidden';
    if (pcModalContinue) pcModalContinue.focus();
  }

  if (pcModal) {
    projectCards.forEach((card) => {
      if (card.dataset.pcRecommended !== 'true') return;
      card.addEventListener('click', (e) => {
        if (!isMobileDevice() || hasSkippedPcWarning()) return;
        e.preventDefault();
        openPcModal(card);
      });
    });

    pcModal.querySelectorAll('[data-modal-close]').forEach((el) => {
      el.addEventListener('click', closePcModal);
    });

    if (pcModalContinue) {
      pcModalContinue.addEventListener('click', () => {
        if (pcModalSkip && pcModalSkip.checked) {
          try {
            window.sessionStorage.setItem('pe-lab-skip-pc-warn', '1');
          } catch (_) {
            // Ignore sessionStorage errors
          }
        }
        closePcModal();
      });
    }

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !pcModal.hidden) {
        closePcModal();
      }
    });
  }

  /* ==========================================================================
     9. Compact Professor Mornye Stellar Reticle Cursor + Click Ripple (Desktop)
     ========================================================================== */
  const cursorCore = document.getElementById('cursor-core');
  const cursorRing = document.getElementById('cursor-ring');
  const supportsFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  if (cursorCore && cursorRing && supportsFinePointer && !prefersReducedMotion) {
    let activated = false;
    let targetX = -100;
    let targetY = -100;
    let ringX = -100;
    let ringY = -100;
    let ringRaf = null;

    const interactiveSelector = 'a, button, [role="slider"], .ideal-quote__line, .pc-modal__check';
    const textInputSelector = 'input[type="search"], input[type="text"], textarea, select';

    function animateRing() {
      const dx = targetX - ringX;
      const dy = targetY - ringY;
      ringX += dx * 0.22;
      ringY += dy * 0.22;
      cursorRing.style.transform = `translate3d(${ringX.toFixed(2)}px, ${ringY.toFixed(2)}px, 0)`;

      if (Math.abs(dx) > 0.15 || Math.abs(dy) > 0.15) {
        ringRaf = window.requestAnimationFrame(animateRing);
      } else {
        ringX = targetX;
        ringY = targetY;
        cursorRing.style.transform = `translate3d(${ringX}px, ${ringY}px, 0)`;
        ringRaf = null;
      }
    }

    function ensureRingLoop() {
      if (!ringRaf) {
        ringRaf = window.requestAnimationFrame(animateRing);
      }
    }

    function spawnClickRipple(x, y) {
      const ripple = document.createElement('span');
      ripple.className = 'cursor-ripple';
      ripple.style.setProperty('--rx', `${x}px`);
      ripple.style.setProperty('--ry', `${y}px`);
      document.body.appendChild(ripple);
      ripple.addEventListener('animationend', () => ripple.remove(), { once: true });
      window.setTimeout(() => ripple.remove(), 450);
    }

    window.addEventListener(
      'pointermove',
      (e) => {
        if (e.pointerType !== 'mouse') return;

        targetX = e.clientX;
        targetY = e.clientY;

        if (!activated) {
          activated = true;
          ringX = targetX;
          ringY = targetY;
          document.body.classList.add('has-custom-cursor');
          cursorCore.classList.add('is-visible');
          cursorRing.classList.add('is-visible');
          cursorRing.style.transform = `translate3d(${ringX}px, ${ringY}px, 0)`;
        }

        // Core tracks 1:1 with zero lerp lag; ::before handles smooth lock-on morph
        cursorCore.style.transform = `translate3d(${targetX}px, ${targetY}px, 0)`;
        ensureRingLoop();

        const targetEl = e.target instanceof Element ? e.target : null;
        const isText = Boolean(targetEl && targetEl.closest(textInputSelector));
        const isInteractive = !isText && Boolean(targetEl && targetEl.closest(interactiveSelector));

        cursorCore.classList.toggle('is-hidden', isText);
        cursorRing.classList.toggle('is-hidden', isText);
        cursorCore.classList.toggle('is-hover', isInteractive);
        cursorRing.classList.toggle('is-hover', isInteractive);
      },
      { passive: true }
    );

    window.addEventListener(
      'pointerdown',
      (e) => {
        if (e.pointerType !== 'mouse' || !activated) return;
        cursorCore.classList.add('is-pressed');
        cursorRing.classList.add('is-pressed');
        if (!cursorCore.classList.contains('is-hidden')) {
          spawnClickRipple(e.clientX, e.clientY);
        }
      },
      { passive: true }
    );

    window.addEventListener(
      'pointerup',
      () => {
        cursorCore.classList.remove('is-pressed');
        cursorRing.classList.remove('is-pressed');
      },
      { passive: true }
    );

    document.addEventListener('mouseleave', () => {
      cursorCore.classList.remove('is-visible');
      cursorRing.classList.remove('is-visible');
    });

    document.addEventListener('mouseenter', () => {
      if (activated) {
        cursorCore.classList.add('is-visible');
        cursorRing.classList.add('is-visible');
      }
    });

    window.addEventListener('blur', () => {
      cursorCore.classList.remove('is-visible');
      cursorRing.classList.remove('is-visible');
      cursorCore.classList.remove('is-pressed');
      cursorRing.classList.remove('is-pressed');
    });
  }
})();
