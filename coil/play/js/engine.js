'use strict';
/* Coil web: game rules and per-frame simulation (port of ios/Coil/Game/GameEngine.swift),
   the board renderer (GameRenderer) and the full-screen effects layer (FXLayer.swift). */

const Dir = {
  up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 },
  eq: (a, b) => a.x === b.x && a.y === b.y,
  opposite: (a, b) => a.x === -b.x && a.y === -b.y,
  cw: d => ({ x: -d.y, y: d.x }),
  acw: d => ({ x: d.y, y: -d.x }),
};

const R = {
  double(a = 0, b = 1) { return a + Math.random() * (b - a); },
  int(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }, // inclusive
  pick(arr) { return arr.length ? arr[Math.floor(Math.random() * arr.length)] : null; },
};

const sameCell = (a, b) => a && b && a.x === b.x && a.y === b.y;

class FXLayer {
  constructor() { this.parts = []; this.canvas = new PixelCanvas(1, 1); this.originX = 0; this.originY = 0; this.wasEmpty = true; this.reduceMotion = false; }
  configure(width, height, originX, originY) {
    if (width !== this.canvas.width || height !== this.canvas.height) { this.canvas = new PixelCanvas(width, height); this.wasEmpty = false; }
    this.originX = originX; this.originY = originY;
  }
  removeAll() { this.parts = []; }
  puff(bx, by, count = 6, size = 4, tint = Pal.white) {
    if (this.reduceMotion) return;
    const sp = Math.max(1, size / 4);
    for (let i = 0; i < count; i++) {
      const a = R.double(0, Math.PI * 2), d = Math.random() * size;
      this.parts.push({ kind: 0, x: this.originX + bx + Math.cos(a) * d, y: this.originY + by + Math.sin(a) * d,
        vx: Math.cos(a) * 0.25 * sp, vy: (Math.sin(a) * 0.25 - 0.18) * sp,
        maxR: size * 0.6 + Math.random() * size * 0.7, life: 0, dur: 26 + R.int(0, 15), tint });
    }
  }
  chunks(bx, by, count, colors, speed = 1.6, sizes = [2, 4]) {
    if (this.reduceMotion) return;
    const g = Math.max(0.12, speed * 0.08);
    for (let i = 0; i < count; i++) {
      const a = R.double(0, Math.PI * 2), v = (0.5 + Math.random()) * speed;
      this.parts.push({ kind: 1, x: this.originX + bx, y: this.originY + by, vx: Math.cos(a) * v, vy: Math.sin(a) * v - speed * 0.75,
        life: 60 + R.int(0, 39), rot: R.double(0, 6), vr: R.double(-0.25, 0.25), size: R.int(sizes[0], sizes[1]),
        color: colors[i % colors.length], gravity: g });
    }
  }
  tileChunk(bx, by, color, size, ox, oy, u) {
    if (this.reduceMotion) return;
    const dx = bx - ox, dy = by - oy;
    const d = Math.max(1, Math.hypot(dx, dy)), v = (1 + R.double(0, 1.4)) * u;
    this.parts.push({ kind: 1, x: this.originX + bx, y: this.originY + by,
      vx: dx / d * v + R.double(-0.5, 0.5) * u, vy: dy / d * v - (1.8 + R.double(0, 1.5)) * u,
      life: 110, rot: 0, vr: R.double(-0.175, 0.175), size: Math.max(2, Math.trunc(size * 0.9)), color, gravity: 0.12 * u });
  }
  step() {
    const ps = this.parts;
    for (let i = ps.length - 1; i >= 0; i--) {
      const p = ps[i];
      if (p.kind === 0) {
        p.life += 1; p.x += p.vx; p.y += p.vy; p.vx *= 0.96;
        if (p.life >= p.dur) ps.splice(i, 1);
      } else {
        p.x += p.vx; p.y += p.vy; p.vy += p.gravity; p.vx *= 0.99; p.rot += p.vr; p.life -= 1;
        if (p.life <= 0 || p.y > this.canvas.height + 40) ps.splice(i, 1);
      }
    }
  }
  /** Returns false when nothing changed since the last call. */
  render() {
    const c = this.canvas;
    if (!this.parts.length) {
      if (this.wasEmpty) return false;
      this.wasEmpty = true; c.clear(); return true;
    }
    this.wasEmpty = false;
    c.clear();
    for (const p of this.parts) {
      if (p.kind === 0) {
        const t = p.life / p.dur;
        const r = Math.max(0, rnd(p.maxR * (t < 0.3 ? t / 0.3 : 1 - (t - 0.3) / 0.7 * 0.9)));
        const o = Math.max(1, p.maxR / 6);
        c.disc(p.x + o, p.y + o, r, Pal.cream2);
        c.disc(p.x, p.y, r, p.tint);
        if (r > 3) c.disc(p.x - r * 0.3, p.y - r * 0.3, Math.max(1, idiv(r, 4)), Pal.white);
      } else {
        c.rotatedSquare(p.x, p.y, p.size, rnd(p.rot * 4) / 4, p.color, Pal.ink);
      }
    }
    return true;
  }
}

class GameEngine {
  constructor(sound) {
    this.cols = 13; this.rows = 20;
    this.sound = sound;
    this.fx = new FXLayer();
    this.renderer = new GameRenderer();
    this.listeners = {};
    this.theme = worldById('checker');
    this.skin = skinById('classic');
    this.geom = new BoardGeom(13, 20, 20, 5);
    this.config = runConfig('classic', false);
    this.bestBefore = 0;
    this.roundsThisSession = 0;
    this.reduceMotion = false;
    this.phase = 'ready';
    this.now = performance.now();
    this.scheduled = [];
    this.reset();
  }

  on(ev, fn) { (this.listeners[ev] || (this.listeners[ev] = [])).push(fn); }
  emit(ev, data) { for (const fn of this.listeners[ev] || []) fn(data); }
  setPhase(p) { if (this.phase !== p) { this.phase = p; this.emit('phase', p); } }

  get introEnd() { return (this.cols + this.rows) * this.introStep + (this.introStep < 10 ? 180 : 280); }
  get displayBest() { return Math.max(this.bestBefore, this.score); }
  get showActors() { return this.phase !== 'intro' || this.introT > this.introEnd - 120; }
  get isEnded() { return this.phase === 'dying' || this.phase === 'shatter' || this.phase === 'over'; }
  get twinOnBoard() { return this.foods.some(f => f.kind === 'twin'); }
  get currentLevel() { return 1 + idiv(this.eaten, 5); }
  get lastQueued() { return this.queue.length ? this.queue[this.queue.length - 1] : this.dir; }
  get fillPercent() { return this.perfect ? 100 : Math.min(99, idiv(this.snake.length * 100, this.cols * this.rows)); }
  get overAge() { return this.phase === 'over' ? (this.now - this.overAt) / 1000 : 0; }

  setGeometry(cell) {
    const c = Math.max(8, cell);
    const g = new BoardGeom(this.cols, this.rows, c, BoardGeom.frameFor(c));
    if (g.equals(this.geom)) return false;
    this.geom = g;
    this.renderer.invalidate();
    return true;
  }

  center(c) { return this.geom.center(c.x, c.y); }

  // MARK: frame

  frame(dt, t) {
    this.now = t;
    if (this.scheduled.length) {
      const due = this.scheduled.filter(s => s.at <= t + 1e-6);
      if (due.length) { this.scheduled = this.scheduled.filter(s => s.at > t + 1e-6); due.forEach(s => s.fn()); }
    }
    const g = this.geom;
    switch (this.phase) {
      case 'play':
        this.acc += dt;
        while (this.acc >= this.tickMs && this.phase === 'play') {
          this.acc -= this.tickMs;
          this.lastDir = this.dir;
          this.step();
        }
        break;
      case 'countdown': {
        this.countdownT -= dt;
        const n = Math.max(1, Math.ceil(this.countdownT / 700));
        if (this.countdownT <= 0) { this.countNumber = 0; this.emit('count', 0); this.startPlaying(); }
        else if (n !== this.countNumber) { this.countNumber = n; this.emit('count', n); this.sound.play('turn'); }
        break;
      }
      case 'dying': {
        if (this.perfect) break;
        this.deathTimer += dt;
        const interval = Math.max(18, 700 / Math.max(this.deathLen, 1));
        if (this.deathTimer > 380) {
          while (this.deathTimer - 380 >= interval && this.snake.length) {
            const s = this.snake.pop();
            this.deathTimer -= interval;
            const [cx, cy] = g.center(s.x, s.y);
            this.burst(s, [this.skin.body, this.skin.hi, Pal.cream], 6, 1);
            this.fx.puff(cx, cy, 2, 3 * g.u);
            this.fx.chunks(cx, cy, 1, [this.skin.body, this.skin.belly], 1.2 * g.u, this.chunkSizes);
          }
          if (!this.snake.length) this.startShatter();
        }
        break;
      }
      case 'intro':
        this.introT += dt;
        if (this.introT >= this.introEnd) {
          if (this.countAfterIntro) this.startCountdown();
          else { this.setPhase('ready'); this.sound.play('start'); }
          const [cx, cy] = g.center(this.snake[0].x, this.snake[0].y);
          this.fx.puff(cx, cy, 6, 5 * g.u);
        } else if (Math.trunc((this.introT - dt) / 90) !== Math.trunc(this.introT / 90)) {
          this.sound.play('turn');
        }
        break;
      case 'shatter': {
        this.shatterT += dt;
        const [ox, oy] = g.center(this.shatterOrigin.x, this.shatterOrigin.y);
        for (const o of this.shatterOrder) {
          const key = o.y * this.cols + o.x;
          if (!this.broken.has(key) && this.shatterT > o.d * 20) {
            this.broken.add(key);
            const [cx, cy] = g.center(o.x, o.y);
            this.fx.tileChunk(cx, cy, (o.x + o.y) % 2 === 1 ? this.theme.b : this.theme.a, g.cell, ox, oy, g.u);
            if (Math.random() < 0.08) this.fx.puff(cx, cy, 2, 4 * g.u);
          }
        }
        const total = this.cols * this.rows;
        if (Math.trunc((this.shatterT - dt) / 70) !== Math.trunc(this.shatterT / 70) && this.broken.size < total) this.sound.play('turn');
        if (this.broken.size >= total && this.shatterT > 450 + Math.hypot(this.cols, this.rows) * 20) this.gameOver();
        break;
      }
    }
    for (const f of this.foods) if (!f.landed && t - f.born >= 260) { f.landed = true; this.underPuff(f.cell, 3, Pal.cream); }
    for (const b of this.bricks) if (!b.landed && t - b.born >= 220) { b.landed = true; this.underPuff(b.cell, 4, Pal.cream); }
    this.progress = this.phase === 'play' ? Math.min(1, this.acc / this.tickMs) : 1;
  }

  get chunkSizes() { const u = this.geom.u; return [Math.max(2, Math.trunc(2 * u)), Math.max(3, Math.trunc(4 * u))]; }

  /** Fixed 60 Hz effects step. */
  stepEffects() {
    const u = this.geom.u;
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx; p.y += p.vy; p.vy += 0.08 * u; p.life -= 1;
      if (p.life <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.under.length - 1; i >= 0; i--) {
      const p = this.under[i];
      p.life += 1;
      if (p.isChip) { p.x += p.vx; p.y += p.vy; p.vx *= 0.9; p.vy *= 0.9; }
      if (p.life >= p.dur) this.under.splice(i, 1);
    }
    if (this.flash > 0) this.flash -= 1;
    if (this.headFlash > 0) this.headFlash -= 1;
    this.fx.step();
  }

  // MARK: flow

  newRound(config, countdown) {
    this.config = config;
    this.reset();
    this.result = null;
    this.fx.reduceMotion = this.reduceMotion;
    this.fx.removeAll();
    this.introT = 0;
    this.introStep = this.roundsThisSession > 0 ? 7 : 20;
    this.roundsThisSession += 1;
    this.countAfterIntro = countdown;
    this.emit('round');
    if (this.reduceMotion) { if (countdown) this.startCountdown(); else this.setPhase('ready'); }
    else this.setPhase('intro');
  }

  leave() { this.setPhase('ready'); this.fx.removeAll(); this.scheduled = []; }

  togglePause() { if (this.phase === 'pause') this.resume(); else this.pause(); }

  pause() {
    if (!(this.phase === 'play' || this.phase === 'ready' || this.phase === 'countdown')) return;
    this.pausedFrom = this.phase === 'countdown' ? 'play' : this.phase;
    this.setPhase('pause');
  }

  resume() {
    if (this.phase !== 'pause') return;
    if (this.pausedFrom === 'ready') this.setPhase('ready'); else this.startCountdown();
  }

  startCountdown() {
    this.countdownT = 2100;
    this.countNumber = 3;
    this.setPhase('countdown');
    this.emit('count', 3);
    this.sound.play('turn');
  }

  startPlaying() {
    this.acc = 0;
    if (this.startedAt === 0) this.startedAt = this.now;
    this.setPhase('play');
    this.sound.play('start');
  }

  skipDeath() {
    if (!(this.phase === 'dying' || this.phase === 'shatter')) return;
    if (this.phase === 'dying' && (this.deathTimer < 250 || this.perfect)) return;
    for (const s of this.snake) { const [cx, cy] = this.center(s); this.fx.puff(cx, cy, 1, 3 * this.geom.u); }
    this.snake = [];
    this.broken = new Set();
    for (let k = 0; k < this.cols * this.rows; k++) this.broken.add(k);
    this.gameOver();
  }

  reset() {
    const mx = idiv(this.cols, 2), my = idiv(this.rows, 2) + 2;
    this.snake = [{ x: mx, y: my }, { x: mx, y: my + 1 }, { x: mx, y: my + 2 }];
    this.dir = Dir.up; this.lastDir = Dir.up; this.queue = [];
    this.heading = Dir.up;
    this.grow = 0; this.score = 0; this.eaten = 0; this.coins = 0; this.runCoins = 0;
    this.tickMs = Pace.tickMs(0, this.config.zen);
    this.perfect = false; this.acc = 0; this.coin = null;
    this.foods = []; this.bricks = []; this.particles = []; this.under = []; this.gulps = [];
    this.headFlash = 0; this.flash = 0; this.broken = null; this.lastHead = null; this.prevTail = null;
    this.noInterp = true; this.startedAt = 0; this.progress = 1; this.deathTimer = 0; this.deathLen = 0;
    this.scheduled = [];
    this.level = 1; this.applesThisLevel = 0; this.fill = 0;
    this.countNumber = 3;
    this.fillFoods();
    this.updateLevel();
  }

  // MARK: input

  push(d) {
    if (this.phase === 'intro') return;
    if (this.phase === 'ready') this.startPlaying();
    if (!(this.phase === 'play' || this.phase === 'countdown')) return;
    const b = this.lastQueued;
    if (Dir.eq(d, b) || Dir.opposite(d, b)) return;
    if (this.queue.length < 3) {
      this.queue.push(d);
      this.heading = this.lastQueued;
      this.emit('heading');
      this.sound.play('turn');
    }
  }

  /** Space / Enter on the "swipe to start" card. */
  start() { if (this.phase === 'ready') this.startPlaying(); }

  // MARK: rules

  freeCells() {
    const occ = new Set();
    const k = c => c.y * 64 + c.x;
    for (const s of this.snake) occ.add(k(s));
    for (const f of this.foods) occ.add(k(f.cell));
    for (const b of this.bricks) occ.add(k(b.cell));
    if (this.coin) occ.add(k(this.coin.cell));
    const out = [];
    for (let y = 0; y < this.rows; y++) for (let x = 0; x < this.cols; x++) if (!occ.has(y * 64 + x)) out.push({ x, y });
    return out;
  }

  fillFoods() {
    const cfg = this.config;
    if (cfg.portal && !cfg.mixed) {
      if (this.foods.length < 2) { this.foods = []; return this.addPortalPair(); }
      return true;
    }
    const target = R.int(1, 3);
    while (!this.foods.length || this.foods.length < target) {
      if (cfg.mixed) {
        const roll = Math.random();
        const hasPair = this.foods.some(f => f.kind === 'portal');
        if (!hasPair && roll < 0.3 && this.freeCells().length >= 2) {
          if (!this.addPortalPair()) return this.foods.length > 0;
          continue;
        }
        const kind = roll < 0.55 ? 'twin' : 'plain';
        const c = R.pick(this.freeCells());
        if (!c) return this.foods.length > 0;
        this.foods.push({ cell: c, born: this.now, landed: false, pair: 0, kind });
      } else {
        const c = R.pick(this.freeCells());
        if (!c) return this.foods.length > 0;
        this.foods.push({ cell: c, born: this.now, landed: false, pair: 0, kind: cfg.twin ? 'twin' : 'plain' });
      }
    }
    return true;
  }

  addPortalPair() {
    const a = R.pick(this.freeCells());
    if (!a) return false;
    this.foods.push({ cell: a, born: this.now, landed: false, pair: 0, kind: 'portal' });
    const free = this.freeCells();
    const far = free.filter(c => Math.abs(c.x - a.x) + Math.abs(c.y - a.y) >= 4);
    const b = R.pick(far) || R.pick(free);
    if (!b) { this.foods.pop(); return false; }
    this.foods.push({ cell: b, born: this.now, landed: false, pair: 1, kind: 'portal' });
    return true;
  }

  blocked(x, y, ignoreTail) {
    if (!this.config.wrap && (x < 0 || y < 0 || x >= this.cols || y >= this.rows)) return true;
    const c = { x: (x + this.cols) % this.cols, y: (y + this.rows) % this.rows };
    if (this.bricks.some(b => sameCell(b.cell, c))) return true;
    const body = ignoreTail ? this.snake.slice(0, -1) : this.snake;
    return body.some(s => sameCell(s, c));
  }

  addBrick() {
    const h = this.snake[0], cols = this.cols, rows = this.rows, d = this.dir, wrap = this.config.wrap;
    const options = this.freeCells().filter(c => {
      if (Math.abs(c.x - h.x) + Math.abs(c.y - h.y) < 4) return false;
      for (let k = 1; k <= 4; k++) {
        let ax = h.x + d.x * k, ay = h.y + d.y * k;
        if (wrap) { ax = (ax + cols) % cols; ay = (ay + rows) % rows; }
        if (c.x === ax && c.y === ay) return false;
      }
      return true;
    });
    const c = R.pick(options);
    if (c) this.bricks.push({ cell: c, born: this.now, landed: false });
  }

  step() {
    if (this.queue.length) this.dir = this.queue.shift();
    const d = this.dir;
    const head = this.snake[0];
    let next = { x: head.x + d.x, y: head.y + d.y };
    if (this.config.wrap) next = { x: (next.x + this.cols) % this.cols, y: (next.y + this.rows) % this.rows };
    else if (next.x < 0 || next.y < 0 || next.x >= this.cols || next.y >= this.rows) return this.die();
    if (this.bricks.some(b => sameCell(b.cell, next))) return this.die();

    const fi = this.foods.findIndex(f => sameCell(f.cell, next));
    const eating = fi >= 0;
    const coining = this.coin && sameCell(this.coin.cell, next);
    const willGrow = this.grow > 0 || eating;
    const body = willGrow ? this.snake : this.snake.slice(0, -1);
    if (body.some(s => sameCell(s, next))) return this.die();

    const oldTail = this.snake[this.snake.length - 1];
    this.snake.unshift(next);
    if (eating) this.grow += 1;
    let popped = false;
    if (this.grow > 0) this.grow -= 1; else { this.snake.pop(); popped = true; }
    this.prevTail = popped ? oldTail : null;
    this.noInterp = false;
    this.gulps = this.gulps.map(q => q + 1).filter(q => q < this.snake.length);

    if (eating) {
      const lv = this.currentLevel;
      this.score += 10 * lv;
      this.eaten += 1;
      this.tickMs = Pace.tickMs(this.eaten, this.config.zen);
      this.underPuff({ x: next.x - d.x, y: next.y - d.y }, 4, Pal.white);
      this.gulps.push(0);
      this.headFlash = 2;
      this.fly(next, '+' + (10 * lv), false);
      this.sound.play('eat', this.eaten % 8);

      const eatenFood = this.foods[fi];
      if (eatenFood.kind === 'portal') {
        const partner = this.foods.find(f => f.kind === 'portal' && f.pair !== eatenFood.pair);
        this.foods = this.foods.filter(f => f.kind !== 'portal');
        if (partner) {
          this.underPuff(next, 5, Pal.orange);
          this.snake[0] = partner.cell;
          this.underPuff(partner.cell, 5, Pal.blue);
          this.sound.play('coin');
          this.noInterp = true;
          this.prevTail = null;
        }
      } else {
        this.foods.splice(fi, 1);
      }
      if (eatenFood.kind === 'twin' && this.snake.length > 1) {
        this.snake.reverse();
        this.gulps = this.gulps.map(q => this.snake.length - 1 - q);
        const a = this.snake[0], b = this.snake[1];
        const nd = { x: a.x - b.x, y: a.y - b.y };
        if (Math.abs(nd.x) > 1) nd.x = nd.x > 0 ? -1 : 1;
        if (Math.abs(nd.y) > 1) nd.y = nd.y > 0 ? -1 : 1;
        const candidates = [nd, Dir.cw(nd), Dir.acw(nd)];
        this.dir = candidates.find(c => !this.blocked(a.x + c.x, a.y + c.y, true)) || nd;
        this.lastDir = this.dir;
        this.queue = [];
        this.heading = this.dir;
        this.emit('heading');
        this.prevTail = null;
        this.noInterp = true;
        this.underPuff(a, 4, Pal.cream);
      }
      if (this.config.bricks && (!this.config.mixed || this.eaten % 2 === 0)) this.addBrick();
      if (!this.fillFoods()) {
        if (this.config.zen) return this.win();
        this.showBanner('BOARD FILLED!');
        return this.die();
      }
      if (this.eaten % 5 === 0) { this.showBanner('LEVEL UP!'); this.sound.play('levelUp'); }
      if (this.eaten % 4 === 0 && !this.coin) {
        const c = R.pick(this.freeCells());
        if (c) this.coin = { cell: c, ttl: 45 };
      }
      this.updateLevel();
    }

    if (coining) {
      this.score += 50;
      this.coins += 1; this.runCoins += 1;
      this.underPuff({ x: next.x - d.x, y: next.y - d.y }, 5, Pal.goldHi);
      this.underChips(next, 4, [Pal.gold, Pal.goldHi, Pal.goldLo]);
      this.fly(next, '+50', true);
      this.sound.play('coin');
      this.coin = null;
    } else if (this.coin) {
      this.coin.ttl -= 1;
      if (this.coin.ttl <= 0) this.coin = null;
    }
    this.heading = this.lastQueued;
  }

  die() {
    this.setPhase('dying');
    this.noInterp = true;
    this.prevTail = null;
    this.deathLen = this.snake.length;
    this.deathTimer = 0;
    this.lastHead = this.snake[0] || null;
    this.sound.play('die');
    this.flash = 6;
    this.emit('crash');
    if (this.snake.length) {
      const [cx, cy] = this.center(this.snake[0]);
      this.fx.puff(cx, cy, 10, 7 * this.geom.u);
    }
  }

  /** ZEN: the snake filled the board. PERFECT!, a sparkle shower, then Game Over. */
  win() {
    this.perfect = true;
    this.updateLevel();
    this.deathLen = this.snake.length;
    this.noInterp = true;
    this.prevTail = null;
    this.setPhase('dying');
    this.showBanner('PERFECT!');
    this.sound.play('levelUp');
    this.snake.forEach((s, i) => { if (i % 3 === 0) this.burst(s, [Pal.gold, Pal.goldHi, Pal.white], 3, 1.2); });
    this.after(1.9, () => { if (this.phase === 'dying' && this.perfect) this.gameOver(); });
  }

  startShatter() {
    if (this.reduceMotion) return this.gameOver();
    this.broken = new Set();
    this.shatterT = 0;
    this.shatterOrigin = this.lastHead || { x: idiv(this.cols, 2), y: idiv(this.rows, 2) };
    this.shatterOrder = [];
    for (let y = 0; y < this.rows; y++) for (let x = 0; x < this.cols; x++) {
      this.shatterOrder.push({ x, y, d: Math.hypot(x - this.shatterOrigin.x, y - this.shatterOrigin.y) + R.double(0, 1.2) });
    }
    this.setPhase('shatter');
  }

  gameOver() {
    this.overAt = this.now;
    const isNewBest = this.score > this.bestBefore && this.score > 0;
    this.result = {
      score: this.score, best: Math.max(this.bestBefore, this.score), newBest: isNewBest,
      length: this.deathLen, apples: this.eaten, coins: this.coins, config: this.config,
      // The crash animation empties the snake, so the fill comes from its length at the crash.
      fill: this.perfect ? 100 : Math.min(99, idiv(this.deathLen * 100, this.cols * this.rows)), perfect: this.perfect,
      seconds: this.startedAt > 0 ? Math.max(0, (this.now - this.startedAt) / 1000) : 0,
    };
    this.bestBefore = this.result.best;
    this.setPhase('over');
    this.emit('over', this.result);
  }

  updateLevel() {
    this.fill = this.fillPercent;
    this.level = this.currentLevel;
    this.applesThisLevel = this.eaten % 5;
  }

  // MARK: effects

  burst(cell, colors, count, speed) {
    const [x, y] = this.center(cell), u = this.geom.u;
    for (let i = 0; i < count; i++) {
      const a = R.double(0, Math.PI * 2), v = (0.4 + Math.random()) * speed * u;
      this.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 0.6 * u, life: 20 + R.int(0, 15), color: colors[i % colors.length] });
    }
  }
  underPuff(cell, r, color) {
    if (this.reduceMotion) return;
    const [x, y] = this.center(cell);
    this.under.push({ isChip: false, x, y, vx: 0, vy: 0, r: Math.trunc(r * this.geom.u), color, life: 0, dur: 14 });
  }
  underChips(cell, count, colors) {
    if (this.reduceMotion) return;
    const [x, y] = this.center(cell), u = this.geom.u;
    for (let i = 0; i < count; i++) {
      const a = R.double(0, Math.PI * 2), v = (0.5 + R.double(0, 0.6)) * u;
      this.under.push({ isChip: true, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: Math.max(1, Math.trunc(u)), color: colors[i % colors.length], life: 0, dur: 22 });
    }
  }
  fly(cell, text, gold) { this.emit('fly', { cell, text, gold }); }
  showBanner(text) {
    const top = (this.snake[0] ? this.snake[0].y : 0) < idiv(this.rows, 2) ? 0.76 : 0.24;
    this.emit('banner', { text, top });
  }
  after(seconds, fn) { this.scheduled.push({ at: this.now + seconds * 1000, fn }); }
}

/** Draws the game board each frame. */
class GameRenderer {
  constructor() { this.board = null; this.canvas = new PixelCanvas(1, 1, Pal.ink); this.builtFor = null; }
  invalidate() { this.builtFor = null; }

  static sparkles(canvas, snake, geom, t) {
    if (!snake.length) return;
    let seed = (Math.trunc(t / 90) * 7919 + 13) >>> 0;
    const next = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed >>> 8; };
    const s = Math.max(1, idiv(geom.cell, 12));
    const n = Math.min(46, snake.length);
    for (let i = 0; i < n; i++) {
      const c = snake[next() % snake.length];
      const [cx, cy] = geom.center(c.x, c.y);
      const x = Math.trunc(cx) + next() % idiv(geom.cell, 2) - idiv(geom.cell, 4), y = Math.trunc(cy) + next() % idiv(geom.cell, 2) - idiv(geom.cell, 4);
      const color = next() % 2 === 0 ? Pal.gold : Pal.white;
      canvas.fillRect(x - 2 * s, y - s, 5 * s, 3 * s, Pal.ink);
      canvas.fillRect(x - s, y - 2 * s, 3 * s, 5 * s, Pal.ink);
      canvas.fillRect(x - s, y, 3 * s, s, color);
      canvas.fillRect(x, y - s, s, 3 * s, color);
    }
  }

  static easeBack(k) { const c = 1.9; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); }

  segments(game) {
    const segs = game.snake.map(s => ({ x: s.x, y: s.y }));
    const p = game.progress;
    if (game.noInterp || p >= 1 || game.snake.length < 2) return segs;
    const h = game.snake[0], n = game.snake[1];
    if (Math.abs(h.x - n.x) + Math.abs(h.y - n.y) === 1) segs[0] = { x: n.x + (h.x - n.x) * p, y: n.y + (h.y - n.y) * p };
    const pt = game.prevTail, t = game.snake[game.snake.length - 1];
    if (pt && t && Math.abs(t.x - pt.x) + Math.abs(t.y - pt.y) === 1) segs.push({ x: pt.x + (t.x - pt.x) * p, y: pt.y + (t.y - pt.y) * p });
    return segs;
  }

  render(game) {
    const geom = game.geom;
    const key = geom.cell + '|' + game.theme.id;
    if (this.builtFor !== key || !this.board) {
      this.board = Art.makeBoard(geom, game.theme);
      this.canvas = this.board.clone();
      this.builtFor = key;
    }
    const board = this.board, canvas = this.canvas;
    const t = game.now, C = geom.cell, F = geom.frame, cols = game.cols, rows = game.rows, W = geom.width, H = geom.height;
    canvas.copyFrom(board);

    if (game.phase === 'intro') {
      canvas.fillRect(F, F, cols * C, rows * C, Pal.ink);
      const fast = game.introStep < 10;
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
        let k = (game.introT - (x + y) * game.introStep) / 280;
        if (fast) k *= 1.5;
        if (k <= 0) continue;
        const e = k >= 1 ? 1 : GameRenderer.easeBack(k);
        const off = rnd((1 - e) * -2.6 * C);
        canvas.blit(board, F + x * C, F + y * C, C, C, F + x * C, F + y * C + off);
      }
    }
    if (game.broken) for (const k of game.broken) canvas.fillRect(F + (k % cols) * C, F + idiv(k, cols) * C, C, C, Pal.ink);

    const dead = game.isEnded && !game.perfect;
    const actors = game.showActors && game.phase !== 'shatter' && game.phase !== 'over';
    if (actors) {
      for (const b of game.bricks) {
        const age = t - b.born;
        const drop = age < 220 ? rnd(-1.4 * C * Math.pow(1 - age / 220, 2)) : 0;
        Art.brick(canvas, b.cell.x, b.cell.y, geom, drop);
      }
      for (const f of game.foods) {
        const age = t - f.born;
        const drop = age < 260 ? rnd(-1.6 * C * Math.pow(1 - age / 260, 2)) : 0;
        const bob = age >= 260 ? (Math.trunc(t / 350) % 2) * Math.max(1, idiv(C, 12)) : 0;
        if (f.kind === 'portal') Art.portalRing(canvas, f.cell.x, f.cell.y, geom, t, f.pair);
        else if (f.kind === 'twin') Art.twinRing(canvas, f.cell.x, f.cell.y, geom, t);
        else Art.reticle(canvas, f.cell.x, f.cell.y, geom, t, reticleColor(game.theme));
        Art.drawSprite(canvas, Art.food(game.skin.food, f.cell.x + f.cell.y * 2), f.cell.x, f.cell.y, geom, drop - bob);
      }
    }
    const coin = game.coin;
    if (coin && !dead && (coin.ttl > 12 || Math.trunc(t / 90) % 2 === 1)) {
      Art.reticle(canvas, coin.cell.x, coin.cell.y, geom, t + 140, Pal.gold);
      const bob = (Math.trunc(t / 250) % 2) * Math.max(1, idiv(C, 12));
      const squeeze = [1.0, 0.75, 0.38, 0.75][Math.trunc(t / 140) % 4];
      Art.drawSprite(canvas, Art.coinSprite, coin.cell.x, coin.cell.y, geom, -bob, squeeze);
    }

    canvas.clip = [F, F, F + cols * C, F + rows * C];
    for (const u of game.under) {
      const k = u.life / u.dur;
      if (u.isChip) {
        if (idiv(u.life, 3) % 2 === 1 || k < 0.6) {
          const s = u.r;
          canvas.fillRect(Math.trunc(u.x) - s, Math.trunc(u.y) - s, s * 3, s * 3, Pal.ink);
          canvas.fillRect(Math.trunc(u.x), Math.trunc(u.y), s, s, u.color);
        }
      } else {
        const r = Math.max(1, rnd(u.r * (k < 0.35 ? 0.6 + k : 1.2 - k)));
        canvas.disc(u.x + geom.u, u.y + geom.u, r, Pal.cream2);
        canvas.disc(u.x, u.y, r, u.color);
      }
    }
    canvas.clip = null;

    if (game.showActors && game.snake.length) {
      const lookAt = game.foods.length ? game.foods[0].cell : (game.coin ? game.coin.cell : null);
      Art.drawSnake(canvas, this.segments(game), dead ? game.lastDir : game.dir, geom, t, dead,
        game.phase === 'play' || game.phase === 'ready' || game.phase === 'countdown', game.skin, game.gulps, game.headFlash > 0, lookAt);
      if (game.twinOnBoard && !dead && game.snake.length > 1) {
        const tail = game.snake[game.snake.length - 1];
        const [tx, ty] = geom.center(tail.x, tail.y);
        const e = Math.max(1, idiv(C, 12));
        canvas.fillRect(Math.trunc(tx) - e * 2, Math.trunc(ty) - e, e * 2, e, game.skin.eye);
        canvas.fillRect(Math.trunc(tx) + e, Math.trunc(ty) - e, e * 2, e, game.skin.eye);
      }
    }
    for (const p of game.particles) {
      const s = Math.max(1, Math.trunc(geom.u * (p.life > 12 ? 2 : 1)));
      canvas.fillRect(Math.trunc(p.x), Math.trunc(p.y), s, s, p.color);
    }
    if (game.perfect && game.phase === 'dying') GameRenderer.sparkles(canvas, game.snake, geom, t);
    if (game.phase !== 'shatter' && game.phase !== 'over') Art.weather(canvas, game.theme, geom, t);
    if (game.flash > 0) canvas.flashWhite(game.flash * 0.06);

    if (game.phase !== 'shatter' && game.phase !== 'over') {
      canvas.blit(board, 0, 0, W, F, 0, 0);
      canvas.blit(board, 0, H - F, W, F, 0, H - F);
      canvas.blit(board, 0, 0, F, H, 0, 0);
      canvas.blit(board, W - F, 0, F, H, W - F, 0);
      if (game.config.wrap) {
        const ph = Math.trunc(t / 120) % 4;
        const inset = Math.max(1, idiv(F, 3)), th = Math.max(1, idiv(F, 5)), dash = Math.max(2, idiv(C, 6));
        for (let i = 0; i < W; i += dash) {
          if ((idiv(i, dash) + ph) % 2 === 0) {
            canvas.fillRect(i, inset, dash, th, Pal.ink);
            canvas.fillRect(W - i - dash, H - inset - th, dash, th, Pal.ink);
          }
        }
        for (let j = 0; j < H; j += dash) {
          if ((idiv(j, dash) + ph) % 2 === 0) {
            canvas.fillRect(inset, H - j - dash, th, dash, Pal.ink);
            canvas.fillRect(W - inset - th, j, th, dash, Pal.ink);
          }
        }
      }
      if (game.theme.frameStyle === 'garland') Art.garlandLights(canvas, geom, t);
    }
    return canvas;
  }
}

/** The little looping snake on the Home screen (14×7 board). */
class HomeDemo {
  constructor() {
    this.cols = 14; this.rows = 7;
    const l = [];
    for (let x = 2; x <= 11; x++) l.push({ x, y: 1 });
    for (let y = 2; y <= 5; y++) l.push({ x: 11, y });
    for (let x = 10; x >= 2; x--) l.push({ x, y: 5 });
    for (let y = 4; y >= 2; y--) l.push({ x: 2, y });
    this.loop = l;
    this.apples = [{ x: 7, y: 1 }, { x: 11, y: 4 }, { x: 5, y: 5 }, { x: 2, y: 3 }];
    this.index = 0; this.acc = 0; this.length = 5; this.apple = 0; this.gulp = -1; this.puffs = [];
    this.board = null; this.canvas = null; this.builtFor = '';
    this.geom = new BoardGeom(14, 7, 16, 4);
    this.theme = worldById('checker'); this.skin = skinById('classic');
  }
  setCell(cell) { const c = Math.max(6, cell); this.geom = new BoardGeom(this.cols, this.rows, c, BoardGeom.frameFor(c)); }
  at(k) { const n = this.loop.length; return this.loop[((this.index - k) % n + n) % n]; }
  frame(dt, t) {
    const geom = this.geom, n = this.loop.length;
    this.acc += dt;
    while (this.acc > 170) {
      this.acc -= 170;
      this.index = (this.index + 1) % n;
      const h = this.loop[this.index];
      if (sameCell(h, this.apples[this.apple])) {
        this.apple = (this.apple + 1) % this.apples.length;
        this.length = this.length >= 14 ? 5 : this.length + 1;
        const [cx, cy] = geom.center(h.x, h.y), u = geom.u;
        for (let i = 0; i < 5; i++) {
          const a = R.double(0, Math.PI * 2);
          this.puffs.push({ x: cx + Math.cos(a) * 3 * u, y: cy + Math.sin(a) * 3 * u, vx: Math.cos(a) * 0.3 * u, vy: (Math.sin(a) * 0.3 - 0.2) * u,
            life: 0, dur: 22 + R.int(0, 9), maxR: (2 + R.double(0, 2)) * u });
        }
        this.gulp = 0;
      }
    }
    this.gulp = this.gulp >= 0 ? this.gulp + dt / 170 : -1;
    if (this.gulp > this.length) this.gulp = -1;
    const key = geom.cell + '|' + this.theme.id;
    if (!this.board || key !== this.builtFor) {
      this.board = Art.makeBoard(geom, this.theme);
      this.canvas = this.board.clone();
      this.builtFor = key;
    }
    const c = this.canvas;
    c.copyFrom(this.board);
    const a = this.apples[this.apple];
    Art.drawSprite(c, Art.food(this.skin.food), a.x, a.y, geom, -(Math.trunc(t / 350) % 2) * Math.max(1, idiv(geom.cell, 12)));
    const p = this.acc / 170;
    const lerp = (f, to) => ({ x: f.x + (to.x - f.x) * p, y: f.y + (to.y - f.y) * p });
    const segs = [lerp(this.at(0), this.loop[(this.index + 1) % n])];
    for (let k = 0; k < this.length; k++) segs.push({ x: this.at(k).x, y: this.at(k).y });
    segs.push(lerp(this.at(this.length), this.at(this.length - 1)));
    const nx = this.loop[(this.index + 1) % n];
    const d = { x: nx.x - this.at(0).x, y: nx.y - this.at(0).y };
    Art.drawSnake(c, segs, d, geom, t, false, true, this.skin, this.gulp >= 0 ? [Math.trunc(this.gulp) + 1] : [], false, a);
    for (let i = this.puffs.length - 1; i >= 0; i--) {
      const q = this.puffs[i];
      q.life += 1; q.x += q.vx; q.y += q.vy;
      const k = q.life / q.dur;
      if (k >= 1) { this.puffs.splice(i, 1); continue; }
      const r = rnd(q.maxR * (k < 0.3 ? k / 0.3 : 1 - (k - 0.3) / 0.7));
      c.disc(q.x + geom.u, q.y + geom.u, r, Pal.cream2);
      c.disc(q.x, q.y, r, Pal.white);
    }
    Art.liveDressing(c, this.theme, geom, t);
    return c;
  }
}
