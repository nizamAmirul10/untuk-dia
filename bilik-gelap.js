/* Dewan 4: Bilik Gelap.
   Tekan kertas untuk cuci gambar. Bila semua dah siap, suis lampu boleh dipetik.
   Takde simpan apa-apa: setiap kali buka atau refresh, semua kertas kosong semula. */
(() => {
  const room = document.getElementById('bilik-gelap');
  if (!room) return;

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const prints = [...room.querySelectorAll('.print[data-no]')];
  const total = prints.length;
  const countNum = room.querySelector('.dr-count b');
  const countText = room.querySelector('.dr-count span');
  const pipsBox = room.querySelector('.dr-pips');
  const sw = room.querySelector('.switch');
  const swLabel = room.querySelector('.switch-label');
  const reset = room.querySelector('.dr-reset');
  const sfx = () => window.muziumSfx || {};

  let state = { dev: [], lit: false };

  // Mood muram: semua kertas jatuh dari tali & bergulung.
  // Tekan sekali: kertas terbuka & tergantung balik. Tekan lagi: cuci.
  // Kertas gugur (berpusing jatuh) bila tali tu mula nampak kat skrin.
  const muram = document.body.classList.contains('muram');
  const fallen = muram ? prints : [];
  const seen = new Set();
  // Bola kertas renyuk untuk setiap gambar. Kedudukan & arah baling lain-lain.
  fallen.forEach((f, i) => {
    const ball = document.createElement('span');
    ball.className = 'renyuk';
    ball.setAttribute('aria-hidden', 'true');
    ball.appendChild(document.createElement('i'));
    ball.style.setProperty('--bx', ((i * 37) % 50 - 25) + 'px');
    ball.style.setProperty('--by', ((i * 23) % 24 - 8) + 'px');
    ball.style.setProperty('--dari', (i % 2 ? 1 : -1) * (220 + (i % 3) * 70) + 'px');
    ball.style.setProperty('--pusing', ((i * 53) % 360) + 'deg');
    f.querySelector('.paper').appendChild(ball);
  });
  function tumble(line) {
    line.querySelectorAll('.print.jatuh').forEach((f, i) => {
      f.classList.remove('gugur'); void f.offsetWidth;
      f.style.setProperty('--gugur-delay', (i * 220) + 'ms');
      f.classList.add('gugur');
    });
  }
  if (muram && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting || seen.has(e.target)) return;
        seen.add(e.target);
        tumble(e.target);
      });
    }, { threshold: 0.35 });
    room.querySelectorAll('.line').forEach((l) => io.observe(l));
  } else if (muram) {
    room.querySelectorAll('.line').forEach((l) => { seen.add(l); });
  }
  function drop() {
    fallen.forEach((f) => {
      f.classList.add('jatuh');
      f.querySelector('.paper').setAttribute('aria-label', 'Sangkut balik gambar No. ' + f.dataset.no);
    });
    seen.forEach(tumble);
  }
  function hang(fig) {
    fig.classList.remove('jatuh', 'gugur');
    fig.classList.add('is-hanging');
    fig.querySelector('.paper').setAttribute('aria-label', 'Cuci gambar No. ' + fig.dataset.no);
    const s = sfx();
    if (s.click) s.click();
    if (navigator.vibrate) navigator.vibrate(8);
    setTimeout(() => fig.classList.remove('is-hanging'), reduce ? 0 : 1600);
  }
  // Tekan kertas: kalau jatuh, sangkut dulu. Kalau tergantung, cuci.
  function press(fig) {
    if (!fig) return;
    if (fig.classList.contains('jatuh')) hang(fig);
    else develop(fig);
  }

  const pips = prints.map(() => pipsBox.appendChild(document.createElement('i')));

  function arm(fig) {
    const paper = fig.querySelector('.paper');
    paper.setAttribute('role', 'button');
    paper.setAttribute('aria-label', 'Cuci gambar No. ' + fig.dataset.no);
    paper.tabIndex = 0;
  }
  function disarm(fig) {
    const paper = fig.querySelector('.paper');
    paper.removeAttribute('role');
    paper.removeAttribute('aria-label');
    paper.tabIndex = -1;
  }

  function update() {
    const n = state.dev.length;
    const done = n >= total;
    countNum.textContent = n;
    countText.textContent = state.lit ? ' / ' + total + ' · Baca hujung ↓'
      : done ? ' / ' + total + ' siap!'
      : ' / ' + total + ' kertas dicuci';
    pips.forEach((p, i) => p.classList.toggle('on', i < n));
    room.classList.toggle('is-complete', done);
    sw.disabled = !done;
    swLabel.textContent = state.lit ? 'Tutup lampu' : done ? 'Hidupkan lampu' : 'Lampu berkunci';
  }

  function develop(fig) {
    if (!fig || fig.classList.contains('is-dev')) return;
    fig.classList.add('is-dev', 'is-developing');
    disarm(fig);
    state.dev.push(fig.dataset.no);
    update();

    const s = sfx();
    if (s.swish) s.swish();
    if (s.plip) { setTimeout(s.plip, 1150); setTimeout(s.plip, 2650); } // ikut masa titisan air
    if (navigator.vibrate) navigator.vibrate(12);
    setTimeout(() => fig.classList.remove('is-developing'), reduce ? 0 : 4300);
  }

  function lightsOn() {
    state.lit = true;
    update();
    if (reduce) { room.classList.add('is-lit'); return; }
    room.classList.add('is-flicker');
    setTimeout(() => room.classList.add('is-lit'), 420);
    setTimeout(() => room.classList.remove('is-flicker'), 1000);
  }
  function lightsOff() {
    state.lit = false;
    update();
    room.classList.remove('is-lit');
  }

  // mula: semua kertas kosong
  prints.forEach(arm);
  drop();
  update();

  room.addEventListener('click', (e) => {
    const paper = e.target.closest('.paper');
    if (paper) press(paper.closest('.print[data-no]'));
  });
  room.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const paper = e.target.closest && e.target.closest('.paper[role="button"]');
    if (!paper) return;
    e.preventDefault();
    press(paper.closest('.print[data-no]'));
  });

  sw.addEventListener('click', () => {
    if (!room.classList.contains('is-complete')) return;
    const s = sfx();
    if (s.click) s.click();
    if (state.lit) lightsOff(); else lightsOn();
  });

  reset.addEventListener('click', () => {
    state = { dev: [], lit: false };
    room.classList.remove('is-lit');
    prints.forEach((fig) => { fig.classList.remove('is-dev', 'is-developing', 'is-hanging'); arm(fig); });
    drop();
    update();
    prints[0].querySelector('.paper').focus({ preventScroll: true });
    room.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
  });
})();
