(() => {
  'use strict';

  /* ==========================================================================
     1. Stellar Starfield, Orbital Rings & Occasional Shooting Stars
     ========================================================================== */
  const canvas = document.getElementById('stellar-canvas');
  if (canvas) {
    const ctx = canvas.getContext('2d');
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let width = 0;
    let height = 0;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let stars = [];
    let shootingStar = null;
    let nextShootTime = 3500;
    let rafId = null;

    const palette = [
      '241, 244, 255', // starlight white
      '110, 192, 255', // halo sapphire
      '169, 146, 246', // ribbon lavender
      '240, 90, 132',  // mornye ruby glint
      '223, 200, 150', // academic gold
    ];

    function buildStars() {
      const area = width * height;
      const count = Math.max(46, Math.min(125, Math.floor(area / 13000)));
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
      const cx = width * 0.5;
      const cy = height * 0.22;
      const maxR = Math.max(width, height) * 0.62;
      const rotation = time * 0.000028;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rotation);

      [0.4, 0.66, 0.94].forEach((scale, idx) => {
        ctx.beginPath();
        ctx.arc(0, 0, maxR * scale, 0, Math.PI * 2);
        ctx.strokeStyle = idx === 1
          ? 'rgba(110, 192, 255, 0.052)'
          : 'rgba(197, 206, 240, 0.032)';
        ctx.lineWidth = 1;
        ctx.setLineDash(idx === 0 ? [4, 10] : []);
        ctx.stroke();
      });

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

      drawShootingStar(time);
    }

    function loop(time) {
      draw(time);
      rafId = window.requestAnimationFrame(loop);
    }

    resize();
    window.addEventListener('resize', resize, { passive: true });

    if (!prefersReducedMotion) {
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
     3. Category Filter, Instant Search & Grid/List View Toggle
     ========================================================================== */
  const filterBtns = Array.from(document.querySelectorAll('.filter-pill'));
  const searchInput = document.getElementById('project-search');
  const searchClear = document.getElementById('search-clear');
  const sections = Array.from(document.querySelectorAll('.category-section'));
  const projectCards = Array.from(document.querySelectorAll('.project-card'));
  const comingWrap = document.querySelector('.coming-wrap');
  const emptyState = document.getElementById('empty-state');
  const resetFiltersBtn = document.getElementById('reset-filters');
  const viewBtns = Array.from(document.querySelectorAll('.view-btn'));
  const viewContainers = Array.from(document.querySelectorAll('[data-view-container]'));

  const originalCounts = new Map();
  document.querySelectorAll('[data-count-for]').forEach((el) => {
    originalCounts.set(el.dataset.countFor, el.textContent);
  });

  let activeCategory = 'all';
  let searchQuery = '';

  function applyFilters() {
    const q = searchQuery.trim().toLowerCase();
    let totalVisible = 0;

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
          totalVisible += 1;
        }
      });

      section.hidden = visibleInSection === 0;
      if (!section.hidden) {
        section.classList.add('is-visible');
      }

      const countBadge = section.querySelector('[data-count-for]');
      if (countBadge) {
        countBadge.textContent = q.length > 0
          ? `${String(visibleInSection).padStart(2, '0')} MATCH`
          : (originalCounts.get(cat) || '');
      }
    });

    if (comingWrap) {
      const showComing = q.length === 0 && (activeCategory === 'all' || activeCategory === 'pe-lab');
      comingWrap.hidden = !showComing;
    }

    if (emptyState) {
      emptyState.hidden = totalVisible > 0;
    }
  }

  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      activeCategory = btn.dataset.filter || 'all';
      filterBtns.forEach((b) => {
        const isCurrent = b === btn;
        b.classList.toggle('is-active', isCurrent);
        b.setAttribute('aria-selected', String(isCurrent));
      });
      applyFilters();
    });
  });

  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      searchQuery = e.target.value;
      applyFilters();
    });
  }

  if (searchClear && searchInput) {
    searchClear.addEventListener('click', () => {
      searchInput.value = '';
      searchQuery = '';
      applyFilters();
      searchInput.focus();
    });
  }

  if (resetFiltersBtn) {
    resetFiltersBtn.addEventListener('click', () => {
      activeCategory = 'all';
      searchQuery = '';
      if (searchInput) searchInput.value = '';
      filterBtns.forEach((b) => {
        const isAll = b.dataset.filter === 'all';
        b.classList.toggle('is-active', isAll);
        b.setAttribute('aria-selected', String(isAll));
      });
      applyFilters();
    });
  }

  // Ensure top-bar anchor links unhide filtered sections before scrolling
  document.querySelectorAll('.top-bar__nav .nav-link').forEach((link) => {
    link.addEventListener('click', () => {
      const targetId = (link.getAttribute('href') || '').replace(/^#/, '');
      const targetEl = targetId ? document.getElementById(targetId) : null;
      if (targetEl && targetEl.hidden) {
        activeCategory = 'all';
        searchQuery = '';
        if (searchInput) searchInput.value = '';
        filterBtns.forEach((b) => {
          const isAll = b.dataset.filter === 'all';
          b.classList.toggle('is-active', isAll);
          b.setAttribute('aria-selected', String(isAll));
        });
        applyFilters();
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
        applyFilters();
      } else {
        searchInput.blur();
      }
    }
  });

  // Grid / List View Switcher
  function setViewMode(mode) {
    const isList = mode === 'list';
    viewContainers.forEach((grid) => grid.classList.toggle('is-list', isList));
    viewBtns.forEach((btn) => btn.classList.toggle('is-active', btn.dataset.view === mode));
    try {
      window.localStorage.setItem('pe-lab-view', mode);
    } catch (_) {
      // Ignore storage errors in private mode
    }
  }

  viewBtns.forEach((btn) => {
    btn.addEventListener('click', () => setViewMode(btn.dataset.view || 'grid'));
  });

  try {
    const savedView = window.localStorage.getItem('pe-lab-view');
    if (savedView === 'list' || savedView === 'grid') {
      setViewMode(savedView);
    }
  } catch (_) {
    // Default grid
  }

  /* ==========================================================================
     4. Copy Link Buttons + Floating Toast Feedback
     ========================================================================== */
  const copyToast = document.getElementById('copy-toast');
  let toastTimer = null;

  function showCopyToast(message) {
    if (!copyToast) return;
    copyToast.textContent = message;
    copyToast.classList.add('is-visible');
    if (toastTimer) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      copyToast.classList.remove('is-visible');
    }, 2200);
  }

  async function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return;
    }
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
  }

  document.querySelectorAll('.copy-btn').forEach((btn) => {
    btn.addEventListener('click', async (e) => {
      e.preventDefault();
      e.stopPropagation();
      const url = btn.dataset.copy;
      if (!url) return;

      try {
        await copyText(url);
        btn.classList.add('is-copied');
        const cardTitle = btn.closest('.project-card')?.querySelector('.project-card__title')?.textContent?.trim();
        showCopyToast(cardTitle ? `Link ${cardTitle} disalin!` : 'Link disalin ke clipboard!');
        window.setTimeout(() => btn.classList.remove('is-copied'), 1400);
      } catch (_) {
        showCopyToast('Gagal menyalin link — coba salin manual ya.');
      }
    });
  });

  /* ==========================================================================
     5. Professor Mornye Voice Player + Top-Bar Mini Voice Sync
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
  const progressThumb = document.getElementById('voice-progress-thumb');
  const quoteBox = document.getElementById('ideal-quote');
  const quoteLines = quoteBox ? Array.from(quoteBox.querySelectorAll('.ideal-quote__line')) : [];

  function formatTime(sec) {
    if (!Number.isFinite(sec) || sec < 0) return '00:00';
    const mins = Math.floor(sec / 60);
    const secs = Math.floor(sec % 60);
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  function updateQuoteHighlight(ratio, isActivePlayback) {
    if (!quoteBox || quoteLines.length === 0) return;

    if (!isActivePlayback) {
      quoteBox.classList.remove('is-tracking');
      quoteLines.forEach((line) => line.classList.remove('is-active'));
      return;
    }

    quoteBox.classList.add('is-tracking');
    quoteLines.forEach((line) => {
      const start = parseFloat(line.dataset.start || '0');
      const end = parseFloat(line.dataset.end || '1');
      const active = ratio >= start && ratio < end;
      line.classList.toggle('is-active', active);
    });
  }

  function syncPlayerUI() {
    if (!audio) return;
    const duration = audio.duration || 0;
    const current = audio.currentTime || 0;
    const ratio = duration > 0 ? Math.min(1, Math.max(0, current / duration)) : 0;
    const pct = ratio * 100;

    if (progressFill) progressFill.style.width = `${pct}%`;
    if (progressThumb) progressThumb.style.left = `${pct}%`;
    if (progressBar) progressBar.setAttribute('aria-valuenow', String(Math.round(pct)));
    if (timeEl) timeEl.textContent = `${formatTime(current)} / ${formatTime(duration)}`;

    const isPlaying = !audio.paused && !audio.ended;
    updateQuoteHighlight(ratio, isPlaying || (current > 0 && !audio.ended));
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
    audio.addEventListener('loadedmetadata', syncPlayerUI);
    audio.addEventListener('durationchange', syncPlayerUI);
    audio.addEventListener('timeupdate', syncPlayerUI);

    audio.addEventListener('play', () => setPlayingState(true));
    audio.addEventListener('pause', () => {
      setPlayingState(false);
      if (audio.currentTime === 0) updateQuoteHighlight(0, false);
    });
    audio.addEventListener('ended', () => {
      setPlayingState(false);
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
     6. Subtle Pointer Spotlight on Project Cards
     ========================================================================== */
  projectCards.forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${e.clientX - rect.left}px`);
      card.style.setProperty('--my', `${e.clientY - rect.top}px`);
    });
  });

  /* ==========================================================================
     7. Interactive Coming Soon Lab Notes (Mornye Tea Break)
     ========================================================================== */
  const comingCard = document.getElementById('coming-soon-card');
  const comingToast = document.getElementById('coming-toast');

  const labNotes = [
    '[LOG #01] Prof. Mornye lagi nyeruput teh dulu. Eksperimen PE-09 masih di-kalibrasi.',
    '[LOG #02] Aturan masuk PE-LAB sekarang makin ketat: wajib awalan "Pe-", yang bukan langsung pindah rak!',
    '[LOG #03] Portofolio utama & Digital Garden Fikri lagi ngantre di papan tulis — pantengin terus ya.',
    '[LOG #04] "One day, we will touch the stellar seas... setelah deploy eksperimen berikutnya beres."',
  ];

  let noteIdx = 0;
  if (comingCard && comingToast) {
    comingCard.addEventListener('click', () => {
      comingToast.hidden = false;
      comingToast.textContent = labNotes[noteIdx % labNotes.length];
      noteIdx += 1;
    });
  }
})();
