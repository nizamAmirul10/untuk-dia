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
  update();

  room.addEventListener('click', (e) => {
    const paper = e.target.closest('.paper');
    if (paper) develop(paper.closest('.print[data-no]'));
  });
  room.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const paper = e.target.closest && e.target.closest('.paper[role="button"]');
    if (!paper) return;
    e.preventDefault();
    develop(paper.closest('.print[data-no]'));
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
    prints.forEach((fig) => { fig.classList.remove('is-dev', 'is-developing'); arm(fig); });
    update();
    prints[0].querySelector('.paper').focus({ preventScroll: true });
    room.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
  });
})();
