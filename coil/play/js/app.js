'use strict';
/* Coil web: screens, layout, controls, storage and the display loop (AppModel / GameView / HomeView in the app). */
(() => {
  const $ = id => document.getElementById(id);
  const coarse = matchMedia('(pointer: coarse)').matches;
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // MARK: - Storage (best scores per mode + pace, settings)
  const STORE_KEY = 'coil.web.v1';
  const defaults = { skin: 'classic', mode: 'classic', zen: false, sound: true, music: true, pads: true, bests: {}, games: 0 };
  let S;
  try { S = Object.assign({}, defaults, JSON.parse(localStorage.getItem(STORE_KEY) || '{}')); } catch (e) { S = Object.assign({}, defaults); }
  if (!S.bests || typeof S.bests !== 'object') S.bests = {};
  if (!SKINS.some(s => s.id === S.skin)) S.skin = 'classic';
  if (!MODES.some(m => m.id === S.mode)) S.mode = 'classic';
  const save = () => { try { localStorage.setItem(STORE_KEY, JSON.stringify(S)); } catch (e) { /* private mode */ } };
  const cfg = () => runConfig(S.mode, S.zen);
  const bestFor = key => S.bests[key] || 0;
  const curSkin = () => skinById(S.skin);

  // MARK: - Sound
  const sound = new Sound();
  const applySound = () => { sound.muted = !S.sound; sound.musicOn = S.music; sound.update(); };
  applySound();
  const unlock = () => { sound.unlock(); applySound(); };
  window.addEventListener('pointerdown', unlock, { capture: true });
  window.addEventListener('keydown', unlock, { capture: true });
  const ui = () => sound.play('ui');

  // MARK: - Pixel icons (10×10, from the app's PixelIcons)
  const ICONS = {
    home: ['..........', '....##....', '...####...', '..######..', '.########.', '..######..', '..##..##..', '..##..##..', '..##..##..', '..........'],
    pause: ['..........', '..##..##..', '..##..##..', '..##..##..', '..##..##..', '..##..##..', '..##..##..', '..##..##..', '..##..##..', '..........'],
    play: ['..........', '..##......', '..###.....', '..####....', '..#####...', '..#####...', '..####....', '..###.....', '..##......', '..........'],
  };
  function iconSVG(rows) {
    let r = '';
    rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (row[i] === '#') r += `<rect x="${i}" y="${j}" width="1" height="1"/>`; });
    return `<svg viewBox="0 0 10 10" fill="currentColor" aria-hidden="true">${r}</svg>`;
  }
  const fillIcons = root => root.querySelectorAll('.ico[data-icon]').forEach(el => { el.innerHTML = iconSVG(ICONS[el.dataset.icon]); });
  fillIcons(document);

  // MARK: - Backdrop (two tiled layers of pixel ink splatter, like DriftBackground)
  (function backdrop() {
    let seed = 7;
    const rndm = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const toURL = pc => { const c = document.createElement('canvas'); pc.present(c); return c.toDataURL(); };
    const near = new PixelCanvas(96, 96, col(0x170d14));
    for (let k = 0; k < 26; k++) {
      const color = col(rndm() < 0.6 ? 0x1f121a : 0x26161f);
      const cx = rndm() * 96, cy = rndm() * 96, n = 2 + Math.trunc(rndm() * 5);
      for (let i = 0; i < n; i++) { const w = 1 + Math.trunc(rndm() * 4); near.fillRect(Math.trunc(cx + (rndm() - 0.5) * 10), Math.trunc(cy + (rndm() - 0.5) * 10), w, w, color); }
    }
    seed = 41;
    const far = new PixelCanvas(192, 192);
    for (let k = 0; k < 9; k++) {
      const color = col(rndm() < 0.5 ? 0x1c1017 : 0x211219);
      const cx = rndm() * 192, cy = rndm() * 192, n = 3 + Math.trunc(rndm() * 4);
      for (let i = 0; i < n; i++) {
        const r = 5 + Math.trunc(rndm() * 12), ox = cx + (rndm() - 0.5) * 30, oy = cy + (rndm() - 0.5) * 30;
        for (let dy = -r; dy <= r; dy++) {
          const w = Math.floor(Math.sqrt(r * r - dy * dy));
          for (const tx of [-192, 0, 192]) for (const ty of [-192, 0, 192]) far.fillRect(Math.trunc(ox) - w + tx, Math.trunc(oy) + dy + ty, w * 2 + 1, 1, color);
        }
      }
    }
    document.querySelector('#bg .near').style.backgroundImage = `url(${toURL(near)})`;
    document.querySelector('#bg .far').style.backgroundImage = `url(${toURL(far)})`;
  })();

  // MARK: - Mode icons (ModeArt in the app)
  function modeIcon(mode, sk) {
    const c = new PixelCanvas(26, 26, col(0x5c1e27));
    for (let y = 0; y < 26; y += 6) for (let x = (idiv(y, 6) % 2) * 6; x < 26; x += 12) c.fillRect(x, y, 6, 6, col(0x66232d));
    const sn = (x, y, w, h) => { c.fillRect(x - 1, y - 1, w + 2, h + 2, Pal.ink); c.fillRect(x, y, w, h, sk.body); };
    const brick = (x, y) => {
      c.fillRect(x, y, 9, 8, Pal.ink); c.fillRect(x + 1, y + 1, 7, 6, col(0x4a2d3c)); c.fillRect(x + 1, y + 1, 7, 1, col(0x6b4558));
      c.fillRect(x + 1, y + 4, 7, 1, col(0x24151e)); c.fillRect(x + 4, y + 1, 1, 3, col(0x24151e));
    };
    switch (mode) {
      case 'classic': sn(4, 15, 13, 4); c.pixel(15, 16, Pal.ink); Art.drawGrid(c, Art.food(sk.food).map(r => r.split('')), 15, 4); break;
      case 'wrap':
        for (let yy = 0; yy < 26; yy += 4) { c.fillRect(0, yy, 2, 2, Pal.ink); c.fillRect(24, yy, 2, 2, Pal.ink); }
        sn(0, 11, 7, 4); sn(19, 11, 7, 4);
        c.fillRect(10, 12, 5, 2, Pal.cream); c.fillRect(13, 11, 1, 4, Pal.cream); c.fillRect(14, 12, 1, 2, Pal.cream);
        break;
      case 'bricks': brick(3, 3); brick(14, 8); brick(6, 15); break;
      case 'portal':
        for (const [x, y, cc] of [[2, 2, Pal.orange], [14, 14, Pal.blue]]) { c.fillRect(x, y, 10, 10, cc); c.fillRect(x + 2, y + 2, 6, 6, Pal.ink); c.fillRect(x + 3, y + 3, 4, 4, Pal.red); }
        break;
      case 'twin':
        sn(4, 11, 18, 4);
        for (const [x, y] of [[5, 11], [5, 14], [20, 11], [20, 14]]) c.pixel(x, y, Pal.cream);
        c.fillRect(10, 5, 6, 1, Pal.gold); c.fillRect(10, 5, 1, 3, Pal.gold); c.fillRect(15, 19, 1, 3, Pal.gold); c.fillRect(10, 21, 6, 1, Pal.gold);
        break;
      case 'mix':
        for (const [cc, x, y] of [[Pal.orange, 3, 3], [Pal.blue, 14, 3], [col(0x4a2d3c), 3, 14], [sk.body, 14, 14]]) { c.fillRect(x - 1, y - 1, 11, 11, Pal.ink); c.fillRect(x, y, 9, 9, cc); }
        break;
    }
    return c;
  }

  // MARK: - Pixel scale: every canvas pixel covers a whole number of device pixels
  const dprNow = () => window.devicePixelRatio || 1;
  const pxScale = () => { const d = dprNow(); return Math.max(1, Math.round(d)) / d; }; // CSS px per canvas px
  function sizeCanvas(el, pc, scale) {
    pc.present(el);
    el.style.width = (pc.width * scale) + 'px';
    el.style.height = (pc.height * scale) + 'px';
  }

  // MARK: - Engine + home demo
  const engine = new GameEngine(sound);
  engine.reduceMotion = reduceMotion;
  const demo = new HomeDemo();
  function applySkin() {
    const sk = curSkin();
    engine.skin = sk; engine.theme = worldById(sk.world); engine.renderer.invalidate();
    demo.skin = sk; demo.theme = worldById(sk.world);
    document.documentElement.style.setProperty('--accent', sk.accent.css);
    $('xmasSub').textContent = sk.seasonal ? worldById(sk.world).name.toLowerCase() + ' · shuffle' : 'shuffle a world';
    styleLegendCache = {};
    updateModeChip();
    stylePads();
    if (screen === 'game') updateSide();
  }

  // MARK: - Screens + checker wipe
  let screen = 'home';
  const wipeEl = $('wipe');
  let wiping = false;
  function wipe(mid) {
    if (reduceMotion || wiping) { mid(); return; }
    wiping = true;
    const ctx = wipeEl.getContext('2d');
    const d = dprNow();
    wipeEl.width = Math.ceil(innerWidth * d); wipeEl.height = Math.ceil(innerHeight * d);
    const B = 24 * d, cols = Math.ceil(wipeEl.width / B), rows = Math.ceil(wipeEl.height / B), maxD = cols + rows;
    const t0 = performance.now(), dur = 520;
    let fired = false;
    const draw = now => {
      const k = Math.min(1, (now - t0) / dur);
      ctx.clearRect(0, 0, wipeEl.width, wipeEl.height);
      if (k >= 0.5 && !fired) { fired = true; mid(); }
      if (k < 1) {
        for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
          const dd = (x + y) / maxD;
          let f = k < 0.5 ? (k * 2 * 1.6 - dd * 0.6) : 1 - ((k - 0.5) * 2 * 1.6 - dd * 0.6);
          f = Math.max(0, Math.min(1, f));
          if (f <= 0) continue;
          const s = Math.ceil(B * f);
          ctx.fillStyle = (x + y) % 2 === 1 ? '#6b222c' : '#0b060a';
          ctx.fillRect(Math.floor(x * B + (B - s) / 2), Math.floor(y * B + (B - s) / 2), s, s);
        }
        requestAnimationFrame(draw);
      } else { wiping = false; }
    };
    requestAnimationFrame(draw);
  }
  function show(name) {
    screen = name;
    $('home').hidden = name !== 'home';
    $('game').hidden = name !== 'game';
    if (name === 'home') { layoutHome(); startLogo(); updateModeChip(); }
    if (name === 'game') layoutGame();
  }

  // MARK: - Home
  const typedEl = $('typed');
  let logoT0 = 0;
  function startLogo() {
    const logo = $('logo');
    logo.classList.remove('go'); void logo.offsetWidth; logo.classList.add('go');
    logoT0 = performance.now();
  }
  function updateTyped(now) {
    const text = 'a retro snake';
    const n = reduceMotion ? text.length : Math.max(0, Math.min(text.length, Math.trunc(((now - logoT0) / 1000 - 0.6) / 1.2 * text.length)));
    const s = text.slice(0, n);
    if (typedEl.textContent !== s) typedEl.textContent = s;
  }
  function updateModeChip() {
    const c = cfg();
    $('mcLabel').textContent = c.label;
    const b = bestFor(c.key);
    $('mcBest').textContent = b > 0 ? 'best ' + b : 'no score yet';
    modeIcon(S.mode, curSkin()).present($('modeIcon'));
  }
  // MARK: - Wide screens (desktop / tablet landscape): side panels use the extra room
  const isWide = () => { const w = innerWidth, h = innerHeight; return w >= 900 && h >= 540 && w / h >= 1.15; };
  let stripKey = '';
  function buildStrip(h) {
    const strip = $('skinStrip');
    const n = h < 820 ? 6 : 8;
    const order = [...SKINS.filter(s => s.seasonal), ...SKINS.filter(s => !s.seasonal)];
    let pick = order.slice(0, n);
    if (!pick.some(s => s.id === S.skin)) pick[n - 1] = curSkin();
    strip.style.setProperty('--cols', n === 6 ? 6 : 4);
    strip.innerHTML = pick.map(s => `<button type="button" class="stile${s.id === S.skin ? ' on' : ''}" data-skin="${s.id}" title="${s.name}: ${worldById(s.world).name}">
      <canvas data-pv="${s.id}"></canvas><b>${s.name}</b></button>`).join('');
    const scale = pxScale();
    const first = strip.querySelector('.stile');
    const cssW = first.clientWidth - 10;
    const cell = Math.max(5, Math.trunc((cssW / scale) / 8.6));
    strip.querySelectorAll('canvas[data-pv]').forEach(cv => {
      const sk = skinById(cv.dataset.pv);
      sizeCanvas(cv, Art.preview(sk, worldById(sk.world), cell), scale);
    });
  }
  $('skinStrip').addEventListener('click', e => {
    const b = e.target.closest('[data-skin]');
    if (!b || b.dataset.skin === S.skin) return;
    ui(); sound.play('turn');
    S.skin = b.dataset.skin; save(); applySkin();
    $('skinStrip').querySelectorAll('.stile').forEach(t => t.classList.toggle('on', t.dataset.skin === S.skin));
  });
  $('allSnakes').addEventListener('click', () => { ui(); openSnakes(); });
  function layoutHomeWide(on) {
    const home = $('home'), side = $('homeSide'), wrap = $('demoWrap');
    home.classList.toggle('wide', on);
    side.hidden = !on;
    if (on) {
      if (wrap.parentNode !== $('demoSlot')) $('demoSlot').appendChild(wrap);
    } else if (wrap.parentNode === $('demoSlot')) {
      const col = document.querySelector('.home-col');
      col.insertBefore(wrap, $('modeChip').previousElementSibling);
    }
  }
  function layoutHome() {
    const wideNow = isWide();
    layoutHomeWide(wideNow);
    if (wideNow) {
      const col = document.querySelector('.home-col');
      const h = $('home').clientHeight;
      col.classList.remove('compact', 'nodemo');
      col.classList.toggle('short', h < 700);
      $('logo').style.setProperty('--logo', (h < 700 ? 88 : 112) + 'px');
      const key = (h < 820 ? 6 : 8) + ':' + $('homeSide').clientWidth;
      if (key !== stripKey) { stripKey = key; buildStrip(h); }
      const scale = pxScale();
      const sideW = $('homeSide').clientWidth;
      const rest = $('homeSide').offsetHeight - $('demoSlot').offsetHeight;
      const maxW = (sideW - 6) / scale, maxH = Math.max(120, Math.min(h - 48 - rest, sideW * 0.55)) / scale;
      let cell = Math.max(6, Math.trunc(Math.min(maxW / 14.5, maxH / 7.5)));
      const size = c => { const f = BoardGeom.frameFor(c); return [14 * c + f * 2, 7 * c + f * 2]; };
      while (cell > 6 && (size(cell)[0] > maxW || size(cell)[1] > maxH)) cell--;
      demo.setCell(Math.min(cell, 44));
      demo.board = null;
      return;
    }
    const col = document.querySelector('.home-col');
    const h = $('home').clientHeight, w = col.clientWidth - 32;
    const compact = h < 620;
    // Everything but the demo needs about 600 px; the demo gets what is left (up to 150) or hides.
    const demoRoom = Math.min(150, h - 610);
    col.classList.toggle('compact', compact);
    col.classList.toggle('nodemo', !compact && demoRoom < 60);
    col.classList.toggle('short', h < 700);
    const logo = Math.min(124, Math.max(64, w * 0.26)) * (compact ? 0.72 : 1);
    $('logo').style.setProperty('--logo', Math.round(logo / 8) * 8 + 'px');
    if (!compact && demoRoom >= 60) {
      const scale = pxScale();
      const maxW = (w - 6) / scale, maxH = demoRoom / scale;
      let cell = Math.max(6, Math.trunc(Math.min(maxW / 14.5, maxH / 7.5)));
      const size = c => { const f = BoardGeom.frameFor(c); return [14 * c + f * 2, 7 * c + f * 2]; };
      while (cell > 6 && (size(cell)[0] > maxW || size(cell)[1] > maxH)) cell--;
      demo.setCell(cell);
      demo.board = null;
    }
  }
  $('playBtn').addEventListener('click', () => play());
  $('modeChip').addEventListener('click', () => { ui(); openModes(); });
  $('snakesBtn').addEventListener('click', () => { ui(); openSnakes(); });
  $('howBtn').addEventListener('click', () => { ui(); openHowTo(); });
  $('setBtn').addEventListener('click', () => { ui(); openSettings(); });
  $('xmasBtn').addEventListener('click', () => {
    const pool = SKINS.filter(s => s.seasonal && s.id !== S.skin);
    const pick = R.pick(pool);
    if (!pick) return;
    sound.play('levelUp');
    S.skin = pick.id; save(); applySkin();
    const b = $('xmasBtn'); b.animate([{ transform: 'scale(1.18)' }, { transform: 'scale(1)' }], { duration: 350, easing: 'cubic-bezier(.3,1.6,.5,1)' });
  });

  // MARK: - Game flow
  function play() {
    ui();
    closeSheet();
    wipe(() => {
      engine.bestBefore = bestFor(cfg().key);
      show('game');
      engine.newRound(cfg(), false);
    });
  }
  function playAgain() {
    ui();
    closeSheet();
    $('over').hidden = true;
    engine.bestBefore = bestFor(cfg().key);
    engine.newRound(cfg(), true);
  }
  function goHome(then) {
    ui();
    closeSheet();
    wipe(() => { engine.leave(); $('over').hidden = true; show('home'); if (then) then(); });
  }

  engine.on('round', () => {
    $('over').hidden = true;
    $('banners').innerHTML = '';
    $('flies').innerHTML = '';
    hud = {};
    renderOverlay();
    updateSide();
  });
  engine.on('phase', p => {
    renderOverlay();
    $('pads').classList.toggle('off', engine.isEnded);
    $('pauseBtn').innerHTML = `<i class="ico">${iconSVG(p === 'pause' ? ICONS.play : ICONS.pause)}</i>`;
    $('pauseBtn').setAttribute('aria-label', p === 'pause' ? 'Resume' : 'Pause');
  });
  engine.on('count', () => { if (engine.phase === 'countdown') renderOverlay(); });
  engine.on('crash', () => {
    const st = $('stage');
    if (!reduceMotion) { st.classList.remove('shake'); void st.offsetWidth; st.classList.add('shake'); }
    st.classList.add('hit');
    setTimeout(() => st.classList.remove('hit'), 220);
    if (navigator.vibrate && coarse) try { navigator.vibrate(40); } catch (e) { /* not allowed */ }
  });
  engine.on('banner', b => {
    const el = document.createElement('div');
    el.className = 'banner';
    el.textContent = b.text;
    el.style.top = (b.top * 100) + '%';
    $('banners').appendChild(el);
    setTimeout(() => el.remove(), 1150);
  });
  engine.on('fly', f => {
    const el = document.createElement('div');
    el.className = 'fly' + (f.gold ? ' gold' : '');
    el.textContent = f.text;
    $('flies').appendChild(el);
    const gr = $('game').getBoundingClientRect(), br = $('board').getBoundingClientRect(), sr = $('score').getBoundingClientRect();
    const scale = br.width / engine.geom.width;
    const [cx, cy] = engine.center(f.cell);
    const x0 = br.left - gr.left + cx * scale, y0 = br.top - gr.top + cy * scale;
    const x1 = sr.left - gr.left + sr.width / 2, y1 = sr.top - gr.top + sr.height / 2;
    const w = el.offsetWidth, h = el.offsetHeight;
    el.style.transform = `translate(${x0 - w / 2}px,${y0 - h / 2}px)`;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      el.style.transform = `translate(${x1 - w / 2}px,${y1 - h / 2}px) scale(.7)`;
      el.style.opacity = '0';
    }));
    setTimeout(() => {
      el.remove();
      const s = $('score'); s.classList.remove('bump'); void s.offsetWidth; s.classList.add('bump');
    }, 480);
  });
  engine.on('over', r => {
    const key = r.config.key;
    if (r.score > bestFor(key)) S.bests[key] = r.score;
    S.games = (S.games || 0) + 1;
    save();
    updateSide();
    showGameOver(r);
  });

  function showGameOver(r) {
    $('overScore').textContent = '0';
    $('overBest').textContent = r.best;
    $('overTag').hidden = !r.newBest;
    const c = r.config;
    $('overSetup').textContent = c.zen
      ? (r.perfect ? `${c.label.toLowerCase()} · perfect! board filled · ${r.apples} apples` : `${c.label.toLowerCase()} · fill ${r.fill}% · ${r.apples} apples`)
      : `${c.label.toLowerCase()} · length ${r.length} · ${r.apples} apples`;
    const over = $('over');
    over.hidden = false;
    over.querySelectorAll('.rise,.over-banner').forEach(el => { el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; });
    const t0 = performance.now();
    const count = now => {
      const k = reduceMotion ? 1 : Math.min(1, (now - t0) / 700);
      $('overScore').textContent = Math.round(r.score * k);
      if (k < 1 && !over.hidden) requestAnimationFrame(count);
    };
    requestAnimationFrame(count);
  }
  $('againBtn').addEventListener('click', e => { e.stopPropagation(); playAgain(); });
  $('overHome').addEventListener('click', e => { e.stopPropagation(); goHome(); });
  $('overSnakes').addEventListener('click', e => { e.stopPropagation(); goHome(() => openSnakes()); });
  $('over').addEventListener('click', e => {
    if (e.target.closest('a,button')) return;
    if (engine.overAge > 0.35) playAgain();
  });
  $('pauseBtn').addEventListener('click', () => { ui(); engine.togglePause(); });
  $('stage').addEventListener('click', () => {
    if (engine.phase === 'over') { if (engine.overAge > 0.35) playAgain(); }
    else engine.skipDeath();
  });

  // MARK: - Overlay cards (ready / countdown / pause)
  let styleLegendCache = {};
  function legendHTML(c) {
    let rows = [];
    if (c.mixed) rows = [['plain', 'just grow'], ['twin', 'flip: tail becomes head'], ['portal', 'eat one, exit the other']];
    else if (c.portal) rows = [['portal', 'eat one, exit the other']];
    else if (c.twin) rows = [['twin', 'flip: tail becomes head']];
    if (!rows.length) return '';
    return '<div class="legend">' + rows.map(([k, t]) =>
      `<div class="lr"><span class="keys"><canvas data-key="${k}" data-pair="0"></canvas>${k === 'portal' ? `<canvas data-key="portal" data-pair="1"></canvas>` : ''}</span><span>${t}</span></div>`).join('') + '</div>';
  }
  function paintKeys(root) {
    root.querySelectorAll('canvas[data-key]').forEach(cv => {
      Art.appleKey(cv.dataset.key, curSkin(), +cv.dataset.pair).present(cv);
    });
  }
  function renderOverlay() {
    const ov = $('ov');
    const c = engine.config;
    const p = engine.phase;
    let html = '';
    ov.classList.remove('on');
    if (p === 'ready') {
      const title = coarse ? 'SWIPE TO START' : 'ARROW TO START';
      const sub = coarse ? 'or tap a pad' : 'arrow keys or WASD · Space pauses';
      const hints = (S.games || 0) < 3 ? `<div class="hints">
        <span class="k">${coarse ? 'SWIPE' : 'ARROWS'}</span><span class="t">point the head</span>
        <span class="k">PADS</span><span class="t">turn left / right</span>
        <span class="k">$</span><span class="t">grab gold coins fast</span></div>` : '';
      html = `<div class="dim"></div><div class="card"><div class="ptitle blink" style="font-size:24px">${title}</div>
        <div style="font-size:19px;color:var(--cream2);margin-top:-6px">${sub}</div>${legendHTML(c)}${hints}</div>`;
    } else if (p === 'countdown') {
      html = `<div class="dim light"></div><div class="card"><div class="ptitle count" style="font-size:96px">${engine.countNumber > 0 ? engine.countNumber : 'GO!'}</div>
        <div class="label" style="font-size:13px">GET READY</div><div style="transform:scale(.85)">${legendHTML(c)}</div></div>`;
    } else if (p === 'pause') {
      ov.classList.add('on');
      html = `<div class="dim"></div><div class="card"><div class="ptitle rise" style="font-size:40px">PAUSED</div>
        <button class="btn play rise" style="--i:1" data-act="resume">RESUME</button>
        <button class="btn cream rise" style="--i:2" data-act="restart">RESTART</button>
        <div class="row rise" style="--i:3"><button class="btn gold" data-act="settings"><b>SETTINGS</b></button><button class="btn maroon" data-act="home"><b>HOME</b></button></div>
        <div style="font-size:17px;color:var(--cream2)">${coarse ? '' : 'Space or Esc to resume'}</div></div>`;
    }
    ov.innerHTML = html;
    paintKeys(ov);
    scaleCard();
  }
  function scaleCard() {
    const card = $('ov').querySelector('.card');
    if (card) card.style.setProperty('--cardscale', Math.min(1, $('board').getBoundingClientRect().width / 320));
  }
  $('ov').addEventListener('click', e => {
    const b = e.target.closest('button[data-act]');
    if (!b) return;
    e.stopPropagation();
    const act = b.dataset.act;
    if (act === 'resume') { ui(); engine.resume(); }
    else if (act === 'restart') playAgain();
    else if (act === 'settings') { ui(); openSettings(); }
    else if (act === 'home') goHome();
  });

  // MARK: - HUD
  let hud = {};
  function updateHud() {
    const e = engine, c = e.config;
    const set = (k, v, fn) => { if (hud[k] !== v) { hud[k] = v; fn(v); } };
    set('score', e.score, v => { $('score').textContent = v; });
    set('best', e.displayBest, v => { $('best').textContent = v; });
    set('coins', e.runCoins, v => { $('coins').textContent = v; });
    set('lv', e.level, v => { $('lv').textContent = 'LV ' + v; });
    set('label', c.label, v => { const t = $('modeTag'); t.hidden = v === 'CLASSIC'; t.textContent = v; });
    set('apl', e.applesThisLevel, v => {
      const pips = $('pips').children;
      for (let i = 0; i < 5; i++) { pips[i].className = i < v ? 'on' : ''; }
      if (v > 0) { const p = pips[v - 1]; p.className = 'flash'; setTimeout(() => { if (pips[v - 1] === p && e.applesThisLevel >= v) p.className = 'on'; }, 250); }
    });
    set('lvText', c.zen ? 'FILL ' + e.fill + '%' : (5 - e.applesThisLevel) + ' to level up', v => {
      const t = $('lvText'); t.textContent = v; t.classList.toggle('zen', c.zen);
    });
    set('heading', e.heading.x + ',' + e.heading.y, () => stylePads());
  }

  // MARK: - Smart pads (two pads that always show the two possible turns)
  const padA = $('padA'), padB = $('padB');
  [padA, padB].forEach(p => { const svg = p.innerHTML; p.innerHTML = `<span class="face">${svg}</span>`; });
  function padDirs() {
    const h = engine.heading;
    const vertical = h.y !== 0;
    return vertical ? [Dir.left, Dir.right] : [Dir.up, Dir.down];
  }
  function stylePads() {
    const t = engine.theme, dirs = padDirs();
    [[padA, padDark(t), dirs[0]], [padB, padLight(t), dirs[1]]].forEach(([el, fill, d]) => {
      el.style.setProperty('--pf', fill.css);
      el.style.setProperty('--pl', mixc(fill, Pal.ink, 0.25).css);
      el.style.setProperty('--pfg', lum(fill) > 140 ? '#170d14' : '#eedfbf');
      const ang = d.y < 0 ? -90 : d.y > 0 ? 90 : d.x < 0 ? 180 : 0;
      el.querySelector('svg').style.transform = `rotate(${ang}deg)`;
      el.setAttribute('aria-label', 'Move ' + (d.y < 0 ? 'up' : d.y > 0 ? 'down' : d.x < 0 ? 'left' : 'right'));
    });
  }
  [padA, padB].forEach((el, i) => {
    el.addEventListener('pointerdown', e => {
      e.preventDefault();
      e.stopPropagation();
      el.classList.add('down');
      engine.push(padDirs()[i]);
    });
    const up = () => el.classList.remove('down');
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('pointerleave', up);
    el.addEventListener('click', e => { if (e.detail === 0) engine.push(padDirs()[i]); }); // keyboard activation
  });

  // MARK: - Swipe anywhere = absolute direction, registered mid-drag so turns chain
  let swipe = null;
  const gameEl = $('game');
  gameEl.addEventListener('pointerdown', e => {
    if (e.target.closest('.pads,button,a,.over')) return;
    if (swipe) return;
    swipe = { id: e.pointerId, x: e.clientX, y: e.clientY };
  });
  gameEl.addEventListener('pointermove', e => {
    if (!swipe || e.pointerId !== swipe.id) return;
    const dx = e.clientX - swipe.x, dy = e.clientY - swipe.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) return;
    engine.push(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? Dir.right : Dir.left) : (dy > 0 ? Dir.down : Dir.up));
    swipe.x = e.clientX; swipe.y = e.clientY;
  });
  const endSwipe = e => { if (swipe && e.pointerId === swipe.id) swipe = null; };
  gameEl.addEventListener('pointerup', endSwipe);
  gameEl.addEventListener('pointercancel', endSwipe);
  // No pinch-zoom, double-tap zoom or page bounce while playing.
  document.addEventListener('gesturestart', e => e.preventDefault());
  document.addEventListener('touchmove', e => { if (!e.target.closest('.sheet-panel,.home-col')) e.preventDefault(); }, { passive: false });
  let lastTouchEnd = 0;
  document.addEventListener('touchend', e => { const n = Date.now(); if (n - lastTouchEnd < 300 && !e.target.closest('a')) e.preventDefault(); lastTouchEnd = n; }, { passive: false });
  document.addEventListener('contextmenu', e => { if (e.target.closest('#game')) e.preventDefault(); });

  // MARK: - Keyboard
  const KEYDIR = { ArrowUp: Dir.up, ArrowDown: Dir.down, ArrowLeft: Dir.left, ArrowRight: Dir.right, KeyW: Dir.up, KeyS: Dir.down, KeyA: Dir.left, KeyD: Dir.right };
  window.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const sheetOpen = !$('sheet').hidden;
    if (sheetOpen) {
      if (e.key === 'Escape') { e.preventDefault(); closeSheet(); }
      return;
    }
    if (screen === 'home') {
      if ((e.key === 'Enter' || e.key === ' ') && !(document.activeElement && document.activeElement.closest('button,a'))) { e.preventDefault(); play(); }
      return;
    }
    const d = KEYDIR[e.code];
    if (d) {
      e.preventDefault();
      if (!e.repeat && $('over').hidden) engine.push(d);
      return;
    }
    if (e.key === ' ' || e.key === 'Enter') {
      if (document.activeElement && document.activeElement.closest('button,a') && engine.phase !== 'play') return;
      e.preventDefault();
      if (e.repeat) return;
      const p = engine.phase;
      if (p === 'ready') engine.start();
      else if (p === 'play' || p === 'countdown') engine.pause();
      else if (p === 'pause') { ui(); engine.resume(); }
      else if (p === 'over') { if (engine.overAge > 0.35) playAgain(); }
      else engine.skipDeath();
    } else if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
      e.preventDefault();
      if (engine.phase === 'pause') { ui(); engine.resume(); } else engine.pause();
    }
  });

  // MARK: - Layout (board as wide as the pads; whole device pixels per canvas pixel)
  function layoutGame() {
    const g = $('game');
    if (g.hidden) return;
    const cs = getComputedStyle(g);
    const gw = g.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    const gh = g.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    const wideNow = isWide();
    layoutGameWide(wideNow);
    if (wideNow) return layoutBoard(gw, gh);
    const landscapeShort = gh < 520 && gw > gh;
    const padsOn = S.pads && !landscapeShort;
    $('pads').hidden = !padsOn;
    const padH = Math.min(84, Math.max(64, gh * 0.095));
    $('pads').style.setProperty('--padh', padH + 'px');
    const headH = $('ghead').offsetHeight || 92;
    const padsH = padsOn ? padH + 10 + 6 + 9 : 0;
    const chrome = headH + 12 + padsH + 7 + 16;
    fitBoard(Math.min(gw - 16, 720) - 6, Math.max(160, gh - chrome) - 6);
    const W = $('board').width;
    $('gameCol').style.setProperty('--colw', Math.max(W * gScale + 6, Math.min(gw - 16, 300)) + 'px');
    snapBoard();
  }
  // Pick the biggest board that fits: cell size up to 44, and on very large screens
  // two device pixels per canvas pixel (still whole pixels, still crisp).
  let gScale = 1;
  function fitBoard(availW, availH) {
    const size = c => { const f = BoardGeom.frameFor(c); return [13 * c + f * 2, 20 * c + f * 2]; };
    const best = scale => {
      const aw = Math.floor(availW / scale), ah = Math.floor(availH / scale);
      let cell = Math.max(8, Math.trunc(Math.min(aw / 13.5, ah / 20.5)));
      while (cell > 8 && (size(cell)[0] > aw || size(cell)[1] > ah)) cell--;
      while (cell < 44 && size(cell + 1)[0] <= aw && size(cell + 1)[1] <= ah) cell++;
      return Math.min(cell, 44);
    };
    let scale = pxScale(), cell = best(scale);
    if (cell >= 44) {
      const c2 = best(scale * 2);
      if (c2 >= 20 && size(c2)[1] * scale * 2 > size(cell)[1] * scale * 1.08) { scale *= 2; cell = c2; }
    }
    gScale = scale;
    engine.setGeometry(cell);
    const [W, H] = size(cell);
    const board = $('board');
    board.width = W; board.height = H;
    board.style.width = W * scale + 'px';
    board.style.height = H * scale + 'px';
  }
  function layoutGameWide(on) {
    const g = $('game'), ghead = $('ghead'), pads = $('pads'), col = $('gameCol');
    g.classList.toggle('wide', on);
    $('gLeft').hidden = !on; $('gRight').hidden = !on;
    if (on) {
      if (ghead.parentNode !== $('gLeft')) $('gLeft').prepend(ghead);
      if (pads.parentNode !== $('padSlot')) $('padSlot').appendChild(pads);
      pads.hidden = !S.pads;
      pads.style.setProperty('--padh', '72px');
      updateSide();
    } else {
      if (ghead.parentNode !== col) col.insertBefore(ghead, $('stage'));
      if (pads.parentNode !== col) col.insertBefore(pads, col.lastElementChild);
    }
  }
  function layoutBoard(gw, gh) {
    const sideW = Math.round(Math.max(230, Math.min(300, gw * 0.2)));
    const gap = Math.round(Math.max(24, Math.min(56, gw * 0.03)));
    $('game').style.setProperty('--sidew', sideW + 'px');
    $('game').style.setProperty('--gap', gap + 'px');
    fitBoard(gw - 2 * sideW - 2 * gap - 24 - 6, gh - 40 - 6);
    $('gameCol').style.setProperty('--colw', ($('board').width * gScale + 6) + 'px');
    snapBoard();
  }
  function updateSide() {
    if ($('gLeft').hidden) return;
    const c = engine.config || cfg(), sk = curSkin();
    modeIcon(c.mode || S.mode, sk).present($('gModeIcon'));
    $('gModeName').textContent = c.label || cfg().label;
    $('gModePace').textContent = c.zen ? 'ZEN · one calm pace' : 'RUSH · speeds up';
    $('gBestHere').textContent = bestFor(c.key || cfg().key);
    $('gGames').textContent = (S.games || 0) + ' games played';
    const lg = legendHTML(c);
    $('gLegend').innerHTML = lg || '<div class="gs-plain">Plain apples: +10 × level.<br>Every 4th drops a $ coin.</div>';
    paintKeys($('gLegend'));
    sizeCanvas($('gSkinPv'), Art.preview(sk, worldById(sk.world), 7), pxScale());
    $('gSkinName').textContent = sk.name;
    $('gWorldName').textContent = worldById(sk.world).name;
  }
  function snapBoard() {
    const board = $('board');
    // Snap the board to the device-pixel grid.
    board.style.transform = '';
    const r = board.getBoundingClientRect(), d = dprNow();
    const fx = (r.left * d) % 1, fy = (r.top * d) % 1;
    board.style.transform = `translate(${-fx / d}px,${-fy / d}px)`;
    configureFX();
    scaleCard();
  }
  function configureFX() {
    const g = $('game'), fxEl = $('fx');
    const gr = g.getBoundingClientRect(), br = $('board').getBoundingClientRect();
    const scale = gScale;
    const bl = br.left - gr.left, bt = br.top - gr.top;
    const ox = Math.ceil(bl / scale), oy = Math.ceil(bt / scale);
    const w = Math.ceil(gr.width / scale) + 2, h = Math.ceil(gr.height / scale) + 2;
    engine.fx.configure(w, h, ox, oy);
    fxEl.width = w; fxEl.height = h;
    fxEl.style.width = w * scale + 'px'; fxEl.style.height = h * scale + 'px';
    fxEl.style.left = (bl - ox * scale) + 'px';
    fxEl.style.top = (bt - oy * scale) + 'px';
    engine.fx.wasEmpty = false;
  }
  let layoutQueued = false;
  const relayout = () => {
    if (layoutQueued) return;
    layoutQueued = true;
    requestAnimationFrame(() => { layoutQueued = false; if (screen === 'game') layoutGame(); else layoutHome(); });
  };
  window.addEventListener('resize', relayout);
  window.addEventListener('orientationchange', relayout);
  if (window.visualViewport) visualViewport.addEventListener('resize', relayout);

  // MARK: - Sheets
  const sheet = $('sheet'), panel = $('sheetPanel');
  let sheetKind = null, pausedBySheet = false;
  function openSheet(kind, html) {
    sheetKind = kind;
    panel.innerHTML = html;
    sheet.hidden = false;
    panel.scrollTop = 0;
    if (screen === 'game' && (engine.phase === 'play' || engine.phase === 'countdown')) { engine.pause(); pausedBySheet = true; }
    const first = panel.querySelector('button');
    if (first && !coarse) first.focus({ preventScroll: true });
  }
  function closeSheet() {
    if (sheet.hidden) return;
    sheet.hidden = true;
    panel.innerHTML = '';
    sheetKind = null;
    pausedBySheet = false;
    if (screen === 'home') updateModeChip();
  }
  $('sheetScrim').addEventListener('click', () => { ui(); closeSheet(); });

  function openModes() {
    const zen = S.zen;
    const cards = MODES.map(m => {
      const b = bestFor(ladderKey(m.id, zen));
      return `<button class="mcard${m.id === S.mode ? ' on' : ''}" data-mode="${m.id}"><canvas width="26" height="26" data-icon="${m.id}"></canvas>
        <b>${m.id === 'classic' && zen ? 'ZEN CLASSIC' : m.title}</b><span>${m.desc}</span><em>${b > 0 ? 'BEST ' + b : 'NO SCORE YET'}</em></button>`;
    }).join('');
    openSheet('modes', `<h2>MODES</h2>
      <div class="seg"><button data-zen="0" class="${zen ? '' : 'on'}">RUSH</button><button data-zen="1" class="${zen ? 'on' : ''}">ZEN</button></div>
      <p>${zen ? 'One calm pace from start to finish. No rush, just fill the board.' : 'Starts slow and speeds up with every apple you eat.'}</p>
      <div class="grid2">${cards}</div>
      <p style="margin-top:12px">Every mode has its own best score, in RUSH and in ZEN.</p>
      <div class="sheet-foot"><button class="btn cream" data-act="close"><b>BACK</b></button><button class="btn play" data-act="play"><b>PLAY</b></button></div>`);
    panel.querySelectorAll('canvas[data-icon]').forEach(cv => modeIcon(cv.dataset.icon, curSkin()).present(cv));
  }
  function openSnakes() {
    const order = [...SKINS.filter(s => s.seasonal), ...SKINS.filter(s => !s.seasonal)];
    const cards = order.map(s => `<button class="scard${s.premium ? ' premium' : ''}${s.id === S.skin ? ' on' : ''}" data-skin="${s.id}">
        <canvas class="pv" data-pv="${s.id}"></canvas><b>${s.name}</b><span>${s.desc}</span>
        <em>${s.id === S.skin ? 'EQUIPPED' : (s.premium ? 'PREMIUM · FREE HERE' : worldById(s.world).name)}</em>${s.seasonal ? '<span class="newtag">NEW</span>' : ''}</button>`).join('');
    openSheet('snakes', `<h2>SNAKES</h2><p>Every snake comes with its own world. All free to play here.</p>
      <div class="grid2 snakes">${cards}</div>
      <div class="sheet-foot"><button class="btn cream" data-act="close"><b>BACK</b></button><button class="btn play" data-act="play"><b>PLAY</b></button></div>`);
    paintPreviews();
  }
  function paintPreviews() {
    const scale = pxScale();
    const first = panel.querySelector('.scard');
    if (!first) return;
    const cssW = first.clientWidth - 16;
    const cell = Math.max(6, Math.trunc((cssW / scale) / 8.6));
    panel.querySelectorAll('canvas[data-pv]').forEach(cv => {
      const sk = skinById(cv.dataset.pv);
      sizeCanvas(cv, Art.preview(sk, worldById(sk.world), cell), scale);
    });
  }
  function openSettings() {
    const tog = (k, on) => `<button class="toggle${on ? ' on' : ''}" data-tog="${k}">${on ? 'ON' : 'OFF'}</button>`;
    openSheet('settings', `<h2>SETTINGS</h2>
      <div class="setrow"><div><b>CONTROLS</b><small>Swipe, keyboard and optional arrow pads</small></div></div>
      <div class="seg small"><button data-pads="0" class="${S.pads ? '' : 'on'}">SWIPE</button><button data-pads="1" class="${S.pads ? 'on' : ''}">SWIPE + ARROWS</button></div>
      <div class="setrow"><div><b>SOUND</b><small>Blips and crunches</small></div>${tog('sound', S.sound)}</div>
      <div class="setrow"><div><b>MUSIC</b><small>Chiptune loops</small></div>${tog('music', S.music)}</div>
      <p style="margin-top:14px">Best scores are saved in this browser. Get the iPhone app for leaderboards.</p>
      <div class="sheet-foot"><button class="btn play" data-act="close"><b>${screen === 'game' && engine.phase === 'pause' ? 'BACK' : 'DONE'}</b></button></div>`);
  }
  function openHowTo() {
    openSheet('howto', `<h2>HOW TO PLAY</h2><div class="howto">
      <div class="hrow"><span class="hk">SWIPE</span><span class="ht">Point the head. Turns register mid-swipe, so you can chain them.</span></div>
      <div class="hrow"><span class="hk">KEYS</span><span class="ht"><span class="kbd">ARROWS</span> or <span class="kbd">WASD</span> to steer, <span class="kbd">SPACE</span> to start or pause, <span class="kbd">ESC</span> to pause.</span></div>
      <div class="hrow"><span class="hk">PADS</span><span class="ht">The two pads always show the two turns you can make.</span></div>
      <div class="hrow"><span class="hk">APPLES</span><span class="ht">+10 × level. Level up every 5 apples.</span></div>
      <div class="hrow"><span class="hk">$ COIN</span><span class="ht">Every 4th apple drops a gold coin worth +50. Grab it before it blinks out.</span></div>
      <h3>APPLE KEY</h3>
      <div class="legend" style="background:transparent;box-shadow:none;padding:0">
        <div class="lr"><span class="keys"><canvas data-key="plain" data-pair="0"></canvas></span><span>plain: just grow</span></div>
        <div class="lr"><span class="keys"><canvas data-key="twin" data-pair="0"></canvas></span><span>twin: flip, your tail becomes your head</span></div>
        <div class="lr"><span class="keys"><canvas data-key="portal" data-pair="0"></canvas><canvas data-key="portal" data-pair="1"></canvas></span><span>portal: eat one, exit the other</span></div>
      </div>
      <h3>PACE</h3>
      <div class="hrow"><span class="hk">RUSH</span><span class="ht">Starts slow and speeds up with every apple.</span></div>
      <div class="hrow"><span class="hk">ZEN</span><span class="ht">One calm pace. Fill the whole board for a PERFECT!</span></div>
      </div><div class="sheet-foot"><button class="btn play" data-act="close"><b>GOT IT</b></button></div>`);
    paintKeys(panel);
  }
  panel.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.act === 'close') { ui(); closeSheet(); return; }
    if (b.dataset.act === 'play') {
      if (screen === 'game') { closeSheet(); playAgain(); } else play();
      return;
    }
    if (b.dataset.zen != null) { ui(); S.zen = b.dataset.zen === '1'; save(); openModes(); return; }
    if (b.dataset.mode) {
      ui(); S.mode = b.dataset.mode; save();
      panel.querySelectorAll('.mcard').forEach(c => c.classList.toggle('on', c === b));
      return;
    }
    if (b.dataset.skin) {
      sound.play(curSkin().seasonal !== skinById(b.dataset.skin).seasonal ? 'levelUp' : 'ui');
      S.skin = b.dataset.skin; save(); applySkin();
      const top = panel.scrollTop;
      openSnakes();
      panel.scrollTop = top;
      return;
    }
    if (b.dataset.pads != null) {
      ui(); S.pads = b.dataset.pads === '1'; save();
      panel.querySelectorAll('[data-pads]').forEach(x => x.classList.toggle('on', x === b));
      if (screen === 'game') layoutGame();
      return;
    }
    if (b.dataset.tog) {
      const k = b.dataset.tog; S[k] = !S[k]; save(); applySound(); ui();
      b.classList.toggle('on', S[k]); b.textContent = S[k] ? 'ON' : 'OFF';
    }
  });

  // MARK: - Display loop
  let last = performance.now(), fxAcc = 0;
  const boardEl = $('board'), fxEl = $('fx'), demoEl = $('demo');
  function musicTrack() {
    const festive = curSkin().seasonal;
    if (screen !== 'game') return festive ? 'xmasMenu' : 'menu';
    switch (engine.phase) {
      case 'intro': case 'ready': case 'countdown': case 'play': return festive ? 'xmasGame' : 'game';
      case 'over': return festive ? 'xmasMenu' : 'menu';
      default: return null;
    }
  }
  function loop(now) {
    requestAnimationFrame(loop);
    const dt = Math.min(100, now - last);
    last = now;
    sound.setMusic(musicTrack());
    if (screen === 'game') {
      engine.frame(dt, now);
      fxAcc += dt;
      let steps = 0;
      while (fxAcc >= 1000 / 60 && steps < 8) { fxAcc -= 1000 / 60; engine.stepEffects(); steps++; }
      if (steps >= 8) fxAcc = 0;
      engine.renderer.render(engine).present(boardEl);
      if (engine.fx.render()) engine.fx.canvas.present(fxEl);
      updateHud();
    } else {
      updateTyped(now);
      const demoWrap = $('demoWrap');
      if (demoWrap.offsetParent !== null) {
        const pc = demo.frame(dt, now);
        if (demoEl.width !== pc.width || demoEl.height !== pc.height) sizeCanvas(demoEl, pc, pxScale());
        else pc.present(demoEl);
      }
    }
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (screen === 'game') engine.pause();
      sound.suspend(true);
    } else {
      sound.suspend(false);
      last = performance.now();
    }
  });
  window.addEventListener('blur', () => { if (screen === 'game' && (engine.phase === 'play' || engine.phase === 'countdown')) engine.pause(); });

  // MARK: - Start
  applySkin();
  show('home');
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(relayout);
  requestAnimationFrame(loop);

  // Debug hook for automated checks (no effect on play).
  window.__coil = { engine, sound, S, applySkin, openSnakes, openModes, openSettings, play, goHome, layoutGame, save };
})();
