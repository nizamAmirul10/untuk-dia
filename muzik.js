/* Pintu masuk, lagu, dan bunyi kecil.
   Browser cuma bagi lagu main lepas orang tekan sesuatu. Sebab tu ada tiket di depan:
   dia tekan tiket, lagu terus mula.
   Bunyi kecil (kertas koyak, air cuci gambar, titis air, suis) dibuat terus dengan
   Web Audio, jadi takde fail bunyi tambahan. */
(() => {
  const root = document.documentElement;
  const gate = document.getElementById('gate');
  const ticket = gate && gate.querySelector('.ticket');
  const song = document.getElementById('lagu');
  const player = document.querySelector('.player');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const VOLUME = 0.8;

  /* ---------- bunyi kecil ---------- */
  let ctx = null;
  function ac() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function noise(a, seconds, crackle) {
    const buf = a.createBuffer(1, Math.ceil(a.sampleRate * seconds), a.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) {
      const n = Math.random() * 2 - 1;
      d[i] = crackle ? n * (Math.random() < 0.25 ? 1 : 0.2) : n;
    }
    const src = a.createBufferSource();
    src.buffer = buf;
    return src;
  }
  function envelope(a, t, peak, attack, release) {
    const g = a.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + release);
    return g;
  }

  const sfx = {
    // kertas tiket dikoyak
    tear() {
      const a = ac(); if (!a) return;
      const t = a.currentTime;
      const src = noise(a, 0.55, true);
      const bp = a.createBiquadFilter();
      bp.type = 'bandpass'; bp.Q.value = 1.1;
      bp.frequency.setValueAtTime(1100, t);
      bp.frequency.exponentialRampToValueAtTime(4200, t + 0.4);
      src.connect(bp).connect(envelope(a, t, 0.32, 0.02, 0.45)).connect(a.destination);
      src.start(t); src.stop(t + 0.55);
    },
    // air bergoyang dalam dulang cuci gambar
    swish() {
      const a = ac(); if (!a) return;
      const t = a.currentTime;
      const src = noise(a, 1.5);
      const bp = a.createBiquadFilter();
      bp.type = 'bandpass'; bp.Q.value = 0.8;
      bp.frequency.setValueAtTime(380, t);
      bp.frequency.exponentialRampToValueAtTime(1500, t + 0.5);
      bp.frequency.exponentialRampToValueAtTime(600, t + 1.4);
      src.connect(bp).connect(envelope(a, t, 0.1, 0.4, 1.05)).connect(a.destination);
      src.start(t); src.stop(t + 1.5);
    },
    // setitik air jatuh dari kertas
    plip() {
      const a = ac(); if (!a) return;
      const t = a.currentTime;
      const o = a.createOscillator();
      o.type = 'sine';
      o.frequency.setValueAtTime(450, t);
      o.frequency.exponentialRampToValueAtTime(1400, t + 0.05);
      o.connect(envelope(a, t, 0.07, 0.006, 0.14)).connect(a.destination);
      o.start(t); o.stop(t + 0.2);
    },
    // suis lampu dipetik
    click() {
      const a = ac(); if (!a) return;
      const t = a.currentTime;
      const src = noise(a, 0.05);
      const hp = a.createBiquadFilter();
      hp.type = 'highpass'; hp.frequency.value = 1800;
      src.connect(hp).connect(envelope(a, t, 0.45, 0.002, 0.04)).connect(a.destination);
      src.start(t); src.stop(t + 0.05);
      const o = a.createOscillator();
      o.frequency.setValueAtTime(160, t);
      o.frequency.exponentialRampToValueAtTime(60, t + 0.06);
      o.connect(envelope(a, t, 0.25, 0.002, 0.07)).connect(a.destination);
      o.start(t); o.stop(t + 0.1);
    },
  };
  window.muziumSfx = sfx;

  /* ---------- lagu ---------- */
  let raf = 0;
  function fadeTo(target, ms) {
    cancelAnimationFrame(raf);
    const from = song.volume;
    const start = performance.now();
    const step = (now) => {
      const k = Math.min(1, Math.max(0, (now - start) / ms));
      song.volume = from + (target - from) * k; // iPhone abaikan ni, lagu terus main kuat biasa
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  }
  function setPlaying(on) {
    if (player) player.setAttribute('aria-pressed', on ? 'true' : 'false');
  }
  function play(fadeMs) {
    if (!song) return;
    song.volume = 0;
    const p = song.play();
    if (p && p.catch) p.catch(() => setPlaying(false));
    fadeTo(VOLUME, fadeMs);
  }

  if (song) {
    song.addEventListener('play', () => setPlaying(true));
    song.addEventListener('pause', () => setPlaying(false));
    song.addEventListener('error', () => { if (player) player.hidden = true; });
  }
  if (player && song) {
    player.addEventListener('click', () => (song.paused ? play(800) : song.pause()));
  }

  // Tukar app / tutup tab: lagu berhenti. Balik semula: sambung.
  let resume = false;
  document.addEventListener('visibilitychange', () => {
    if (!song || !root.classList.contains('entered')) return;
    if (document.hidden) {
      resume = !song.paused;
      if (resume) song.pause();
    } else if (resume) {
      resume = false;
      play(1200);
    }
  });

  /* ---------- tiket ---------- */
  const behind = [document.querySelector('.sky'), document.querySelector('main')].filter(Boolean);

  // Buka kali pertama: mula dari atas (cuaca).
  // Refresh: lepas tekan tiket, terus ke awal Bilik Gelap dan mula semula di situ.
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  const navEntry = performance.getEntriesByType ? performance.getEntriesByType('navigation')[0] : null;
  const isReload = navEntry ? navEntry.type === 'reload'
    : !!(performance.navigation && performance.navigation.type === 1);

  function goToStart() {
    const room = isReload && document.getElementById('bilik-gelap');
    if (room) room.scrollIntoView({ block: 'start' });
    else window.scrollTo(0, 0);
  }

  function enter() {
    // Lagu mesti mula dalam tekan yang sama, kalau tak browser sekat.
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
    play(2800);
    sfx.tear();
    if (player && song) player.hidden = false;
    goToStart(); // pindah di belakang tiket, jadi bila tiket hilang dia dah sampai
    gate.classList.add('is-leaving');
    behind.forEach((el) => { el.inert = false; });
    setTimeout(() => {
      root.classList.add('entered');
      goToStart(); // betulkan semula kalau gambar atas baru siap load
    }, reduce ? 0 : 1450);
  }

  if (gate && ticket) {
    behind.forEach((el) => { el.inert = true; });
    ticket.addEventListener('click', enter, { once: true });
  } else {
    root.classList.add('entered');
  }
})();
