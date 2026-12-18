(() => {
  'use strict';

  /* ==========================================================================
     1. Subtle Stellar Starfield & Observatory Orbital Rings
     ========================================================================== */
  const canvas = document.getElementById('stellar-canvas');
  if (canvas) {
    const ctx = canvas.getContext('2d');
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let width = 0;
    let height = 0;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let stars = [];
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
      const count = Math.max(42, Math.min(115, Math.floor(area / 13500)));
      stars = Array.from({ length: count }, () => {
        const pick = Math.random();
        let color = palette[0];
        if (pick > 0.88) color = palette[1];
        else if (pick > 0.78) color = palette[2];
        else if (pick > 0.74) color = palette[4];
        else if (pick > 0.71) color = palette[3];

        return {
          x: Math.random() * width,
          y: Math.random() * height,
          r: Math.random() * 1.45 + 0.35,
          baseAlpha: Math.random() * 0.45 + 0.18,
          phase: Math.random() * Math.PI * 2,
          speed: Math.random() * 0.0014 + 0.0005,
          driftY: Math.random() * 0.03 + 0.008,
          color,
        };
      });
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
      const cy = height * 0.24;
      const maxR = Math.max(width, height) * 0.62;
      const rotation = time * 0.00003;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rotation);

      [0.42, 0.68, 0.96].forEach((scale, idx) => {
        ctx.beginPath();
        ctx.arc(0, 0, maxR * scale, 0, Math.PI * 2);
        ctx.strokeStyle = idx === 1
          ? 'rgba(110, 192, 255, 0.05)'
          : 'rgba(197, 206, 240, 0.032)';
        ctx.lineWidth = 1;
        ctx.setLineDash(idx === 0 ? [4, 10] : []);
        ctx.stroke();
      });

      ctx.restore();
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
     2. Professor Mornye Voice Player & Synced Ideal Script Highlight
     ========================================================================== */
  const audio = document.getElementById('mornye-audio');
  const player = document.getElementById('voice-player');
  const playBtn = document.getElementById('play-toggle-btn');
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
    if (!player || !playBtn || !statusEl) return;
    player.classList.toggle('is-playing', playing);
    playBtn.setAttribute('aria-pressed', String(playing));
    playBtn.setAttribute(
      'aria-label',
      playing ? 'Jeda voice Professor Mornye' : 'Putar voice Professor Mornye'
    );
    statusEl.textContent = playing
      ? 'Sedang memutar · Prof. Mornye'
      : audio && audio.currentTime > 0 && !audio.ended
        ? 'Dijeda · Klik untuk lanjut'
        : 'Putar Voice · JP Audio';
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
      statusEl.textContent = 'Selesai · Putar ulang voice';
      updateQuoteHighlight(0, false);
    });

    audio.addEventListener('error', () => {
      setPlayingState(false);
      if (statusEl) {
        statusEl.textContent = 'Browser ini belum support format .opus';
      }
    });

    playBtn.addEventListener('click', async () => {
      try {
        if (audio.paused) {
          if (audio.ended) audio.currentTime = 0;
          await audio.play();
        } else {
          audio.pause();
        }
      } catch (err) {
        if (statusEl) statusEl.textContent = 'Gagal memutar audio — coba klik lagi';
      }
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
          playBtn.click();
        }
      });
    }
  }

  /* ==========================================================================
     3. Subtle Pointer Spotlight on Project Cards
     ========================================================================== */
  const cards = document.querySelectorAll('.project-card');
  cards.forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${e.clientX - rect.left}px`);
      card.style.setProperty('--my', `${e.clientY - rect.top}px`);
    });
  });

  /* ==========================================================================
     4. Interactive Coming Soon Lab Notes (Mornye Tea Break)
     ========================================================================== */
  const comingCard = document.getElementById('coming-soon-card');
  const comingToast = document.getElementById('coming-toast');

  const labNotes = [
    '[LOG #01] Prof. Mornye lagi nyeruput teh dulu. Eksperimen PE-06 masih di-kalibrasi.',
    '[LOG #02] Syarat wajib masuk PE-LAB: namanya harus mulai dari "Pe-" (walau kadang maksa dikit).',
    '[LOG #03] Ide berikutnya masih melayang di orbit — cek GitHub @fikrisalim-ra kalau penasaran!',
    '[LOG #04] "One day, we will touch the stellar seas... setelah deploy project selanjutnya beres."',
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
