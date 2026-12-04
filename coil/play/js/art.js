'use strict';
/* Coil web: all game art (port of ios/Coil/Game/BoardRenderer.swift: boards, sprites, snake, accessories, weather). */

class BoardGeom {
  constructor(cols, rows, cell, frame) { this.cols = cols; this.rows = rows; this.cell = cell; this.frame = frame; }
  get width() { return this.cols * this.cell + this.frame * 2; }
  get height() { return this.rows * this.cell + this.frame * 2; }
  get u() { return this.cell / 10; }
  static frameFor(cell) { return Math.max(5, idiv(cell, 4)); }
  center(x, y) { return [this.frame + (x + 0.5) * this.cell, this.frame + (y + 0.5) * this.cell]; }
  equals(o) { return o && o.cols === this.cols && o.rows === this.rows && o.cell === this.cell && o.frame === this.frame; }
}

const Art = (() => {
  const sprites = {
    apple: ['....bgk.', '...kbGgk', '.kkbkkk.', 'krhhrrRk', 'krhrrrRk', 'krrrrRRk', '.kRrRRk.', '..kkkk..'],
    gem: ['...kk...', '..kBBk..', '.kBWBBk.', 'kBWBBBBk', 'kBBBBBBk', '.kBBBBk.', '..kBBk..', '...kk...'],
    bolt: ['..kkkk..', '.kSSSSk.', 'kSSkkSSk', 'kSk..kSk', 'kSk..kSk', 'kSSkkSSk', '.kSSSSk.', '..kkkk..'],
    berry: ['...gg...', '..kgk...', '.kppkk..', 'kpPppPk.', 'kppppppk', 'kpPppppk', '.kppppk.', '..kkkk..'],
    pellet: ['........', '..kkkk..', '.kNNNNk.', '.kNnNNk.', '.kNNNNk.', '.kNNNNk.', '..kkkk..', '........'],
    bauble: ['...SS...', '..kook..', '.kXXXXk.', 'kXHXXXDk', 'kXHXXXDk', 'kXXXXXDk', '.kXDDDk.', '..kkkk..'],
    present: ['.kk..kk.', 'kyykkyyk', '.kkyykk.', 'kXXyyXXk', 'kXXyyXXk', 'kyyyyyyk', 'kXXyyXDk', '.kkkkkk.'],
    bell: ['...kk...', '..kyyk..', '.kywyyk.', '.kywyyk.', 'kyyyyyyk', 'kooooook', '..kkkk..', '...ok...'],
    fish: ['........', '....kkk.', 'k..kBBBk', 'kkkBBkBk', 'kBBBBBBk', 'kkkWBBk.', 'k..kkk..', '........'],
    flake: ['...kk...', '.kkWWkk.', '.kWkkWk.', 'kWkWWkWk', 'kWkWWkWk', '.kWkkWk.', '.kkWWkk.', '...kk...'],
  };
  const variants = {
    bauble: [{ X: 'y', H: 'w', D: 'o' }, { X: 'B', H: 'W', D: 'd' }, { X: 'j', H: 'J', D: 'q' }],
    present: [{ X: 'B', D: 'd' }, { X: 'e', D: 'E' }, { X: 'v', D: 'V' }],
  };
  const coinSprite = ['..kkkk..', '.kyyyyk.', 'kyywyyok', 'kywkkyok', 'kyykyyok', 'kywkkyok', '.kooook.', '..kkkk..'];
  const colors = {
    R: col(0xa82a35), G: col(0x3d7a35), k: Pal.ink, r: Pal.red, h: Pal.redHi, g: col(0x57b04a), b: col(0x6b3a22),
    y: Pal.gold, w: Pal.goldHi, o: Pal.goldLo, B: Pal.blue, W: col(0xe6f6ff), S: col(0xa9b4c2), p: col(0x9c4fd6),
    P: col(0xe2b6ff), N: col(0x2f3b1c), n: col(0x9fbf5a), d: col(0x2f6f9f), j: col(0x2fa37a), J: col(0xa8f0d2),
    q: col(0x1b6b52), e: col(0xeedfbf), E: col(0xcdb68c), v: col(0xc48af0), V: col(0x8a5cc0),
  };
  const lightColors = [Pal.red, Pal.gold, Pal.blue, col(0xff7aa8)];
  const twinPurple = col(0xc48af0);
  const variantCache = {}, scaledCache = {};

  function scale2x(g) {
    const h = g.length, w = h ? g[0].length : 0;
    const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h) ? '.' : g[y][x];
    const out = [];
    for (let y = 0; y < h * 2; y++) out.push(new Array(w * 2).fill('.'));
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const p = g[y][x], a = at(x, y - 1), b = at(x + 1, y), c = at(x - 1, y), d = at(x, y + 1);
      out[y * 2][x * 2] = (c === a && c !== d && a !== b) ? a : p;
      out[y * 2][x * 2 + 1] = (a === b && a !== c && b !== d) ? b : p;
      out[y * 2 + 1][x * 2] = (d === c && d !== b && c !== a) ? c : p;
      out[y * 2 + 1][x * 2 + 1] = (b === d && b !== a && d !== c) ? d : p;
    }
    return out;
  }

  function scale3x(g) {
    const h = g.length, w = h ? g[0].length : 0;
    const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h) ? '.' : g[y][x];
    const out = [];
    for (let y = 0; y < h * 3; y++) out.push(new Array(w * 3).fill('.'));
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const a = at(x - 1, y - 1), b = at(x, y - 1), c = at(x + 1, y - 1);
      const d = at(x - 1, y), e = g[y][x], f = at(x + 1, y);
      const gg = at(x - 1, y + 1), hh = at(x, y + 1), i = at(x + 1, y + 1);
      const o = new Array(9).fill(e);
      if (d === b && d !== hh && b !== f) o[0] = d;
      if ((d === b && d !== hh && b !== f && e !== c) || (b === f && b !== d && f !== hh && e !== a)) o[1] = b;
      if (b === f && b !== d && f !== hh) o[2] = f;
      if ((d === b && d !== hh && b !== f && e !== gg) || (d === hh && d !== b && hh !== f && e !== a)) o[3] = d;
      if ((b === f && b !== d && f !== hh && e !== i) || (hh === f && hh !== d && f !== b && e !== c)) o[5] = f;
      if (d === hh && d !== b && hh !== f) o[6] = d;
      if ((d === hh && d !== b && hh !== f && e !== i) || (hh === f && hh !== d && f !== b && e !== gg)) o[7] = hh;
      if (hh === f && hh !== d && f !== b) o[8] = f;
      for (let k = 0; k < 9; k++) out[y * 3 + idiv(k, 3)][x * 3 + k % 3] = o[k];
    }
    return out;
  }

  /** Sprite grid upscaled with Scale2x/Scale3x (smooth diagonals, still pixel art). */
  function scaled(rows, factor) {
    const key = rows.join('') + '#' + factor;
    if (scaledCache[key]) return scaledCache[key];
    let grid = rows.map(r => r.split(''));
    let f = factor;
    while (f > 1) {
      if (f % 3 === 0) { grid = scale3x(grid); f /= 3; }
      else if (f % 2 === 0) { grid = scale2x(grid); f /= 2; }
      else {
        const ff = f;
        grid = grid.flatMap(row => { const r = row.flatMap(c => new Array(ff).fill(c)); return Array.from({ length: ff }, () => r.slice()); });
        f = 1;
      }
    }
    scaledCache[key] = grid;
    return grid;
  }

  function spriteScale(geom) { return Math.max(1, rnd(geom.cell * 0.8 / 8)); }

  function drawGrid(g, grid, x, y, squeeze) {
    const w = grid.length ? grid[0].length : 0;
    const shown = squeeze == null ? w : squeeze;
    const ox = x + idiv(w - shown, 2);
    for (let j = 0; j < grid.length; j++) {
      const row = grid[j];
      for (let i = 0; i < shown; i++) {
        const si = shown === w ? i : idiv(i * w, shown);
        const c = colors[row[si]];
        if (c) g.pixel(ox + i, y + j, c);
      }
    }
  }

  function drawSprite(g, rows, cellX, cellY, geom, dy = 0, squeeze = 1) {
    const s = spriteScale(geom);
    const grid = scaled(rows, s);
    const size = 8 * s;
    const x = geom.frame + cellX * geom.cell + idiv(geom.cell - size, 2);
    const y = geom.frame + cellY * geom.cell + idiv(geom.cell - size, 2) + dy;
    drawGrid(g, grid, x, y, squeeze < 1 ? Math.max(1, Math.trunc(size * squeeze)) : null);
  }

  function food(kind, variant = 0) {
    const base = sprites[kind] || sprites.apple;
    const vs = variants[kind];
    if (!vs) return base;
    const v = ((variant % vs.length) + vs.length) % vs.length;
    const key = kind + '#' + v;
    if (variantCache[key]) return variantCache[key];
    const map = vs[v];
    const rows = base.map(r => r.split('').map(c => map[c] || c).join(''));
    variantCache[key] = rows;
    return rows;
  }

  function hash(x, y, k = 0) {
    let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(k, 1442695041)) >>> 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
    h = (h ^ (h >>> 16)) >>> 0;
    return h / 4294967296;
  }

  const flakePoints = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0], [0, 2], [0, -2], [1, 1], [-1, -1], [1, -1], [-1, 1], [2, 2], [-2, -2], [2, -2], [-2, 2]];
  const twinklePoints = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [0, 2], [0, -2], [2, 0], [-2, 0]];

  /** Board with a framed, slightly sunken playfield (see Art.makeBoard in the app). */
  function makeBoard(geom, theme) {
    const W = geom.width, H = geom.height, C = geom.cell, F = geom.frame;
    const x = new PixelCanvas(W, H, Pal.ink);
    const pw = geom.cols * C, ph = geom.rows * C;
    const inPlay = (i, j) => i >= F - 1 && i < F + pw + 1 && j >= F - 1 && j < F + ph + 1;

    x.fillRect(1, 1, W - 2, H - 2, theme.frameFill);
    switch (theme.frameStyle) {
      case 'candy': {
        const sw = Math.max(3, F);
        for (let j = 1; j < H - 1; j++) for (let i = 1; i < W - 1; i++) {
          if (!inPlay(i, j) && idiv(i + j, sw) % 2 === 1) x.pixel(i, j, theme.frame);
        }
        break;
      }
      case 'garland': {
        const greens = [col(0x1d4a2a), col(0x2a5e37), col(0x3f8a4c), col(0x2a5e37)];
        for (let j = 1; j < H - 1; j++) for (let i = 1; i < W - 1; i++) {
          if (!inPlay(i, j)) x.pixel(i, j, greens[Math.min(3, Math.trunc(hash(i >> 1, j >> 1, 5) * 4))]);
        }
        break;
      }
      case 'icicles': {
        const lite = mixc(theme.frameFill, Pal.white, 0.35), dark = mixc(theme.frameFill, Pal.ink, 0.14);
        for (let j = 1; j < H - 1; j += 2) for (let i = 1; i < W - 1; i += 2) {
          if (inPlay(i, j)) continue;
          const h = hash(i >> 2, j >> 2, 9);
          if (h < 0.3) x.fillRect(i, j, 2, 2, lite);
          else if (h > 0.8) x.fillRect(i, j, 2, 2, dark);
        }
        break;
      }
      default: {
        x.fillRect(2, 1, W - 4, Math.max(1, idiv(F, 6)), mixc(theme.frameFill, Pal.white, 0.22));
        const inset = Math.max(1, idiv(F, 3)), thick = Math.max(1, idiv(F, 5));
        x.fillRect(inset, inset, W - inset * 2, thick, theme.frame);
        x.fillRect(inset, H - inset - thick, W - inset * 2, thick, theme.frame);
        x.fillRect(inset, inset, thick, H - inset * 2, theme.frame);
        x.fillRect(W - inset - thick, inset, thick, H - inset * 2, theme.frame);
      }
    }
    x.fillRect(F - 1, F - 1, pw + 2, ph + 2, Pal.ink);

    const mosaic = theme.texture === 'mosaic';
    if (mosaic) x.fillRect(F, F, pw, ph, theme.grout);
    const bevel = C >= 14 ? Math.max(1, idiv(C, 20)) : 0;
    const step = Math.max(4, idiv(C, 5));
    for (let cy = 0; cy < geom.rows; cy++) for (let cx = 0; cx < geom.cols; cx++) {
      const px = F + cx * C, py = F + cy * C;
      const alt = (cx + cy) % 2 === 1;
      const base = alt ? theme.b : theme.a;
      if (mosaic) {
        const gap = Math.max(1, idiv(C, 14)), r = Math.max(2, idiv(C, 5));
        const tx = px + gap, ty = py + gap, ts = C - gap * 2;
        x.roundedRect(tx, ty, ts, ts, r, base);
        x.roundedRect(tx + idiv(r, 2), ty + Math.max(1, idiv(gap, 2)), ts - r, Math.max(1, idiv(C, 12)), Math.max(1, idiv(C, 24)), mixc(base, Pal.white, 0.25));
        x.roundedRect(tx + idiv(r, 2), ty + ts - Math.max(1, idiv(C, 12)) - Math.max(1, idiv(gap, 2)), ts - r, Math.max(1, idiv(C, 12)), Math.max(1, idiv(C, 24)), mixc(base, Pal.ink, 0.16));
        continue;
      }
      x.fillRect(px, py, C, C, base);
      if (theme.texture === 'brick') {
        const th = Math.max(1, idiv(C, 16)), hc = idiv(C, 2), mortar = mixc(base, Pal.ink, 0.30);
        const bricks = [[0, 0, hc, hc], [hc, 0, C - hc, hc], [0, hc, C, C - hc]];
        bricks.forEach((r, k) => {
          const v = hash(cx * 3 + k, cy, 4);
          if (v < 0.35) x.fillRect(px + r[0], py + r[1], r[2], r[3], mixc(base, Pal.ink, 0.08));
          else if (v > 0.8) x.fillRect(px + r[0], py + r[1], r[2], r[3], mixc(base, Pal.white, 0.05));
          x.fillRect(px + r[0] + th, py + r[1] + th, r[2] - th * 2, 1, mixc(base, Pal.white, 0.10));
        });
        x.fillRect(px, py, C, th, mortar);
        x.fillRect(px, py + hc, C, th, mortar);
        x.fillRect(px + hc, py, th, hc, mortar);
        x.fillRect(px, py + hc, th, C - hc, mortar);
        continue;
      }
      if (bevel > 0) {
        x.fillRect(px, py, C, bevel, mixc(base, Pal.white, 0.12));
        x.fillRect(px, py + C - bevel, C, bevel, mixc(base, Pal.ink, 0.10));
      }
      switch (theme.texture) {
        case 'snowflake': {
          if (!alt) break;
          const m = Math.max(1, idiv(C, 12)), c0 = px + idiv(C, 2), c1 = py + idiv(C, 2);
          for (const [a, b] of flakePoints) x.fillRect(c0 + a * m - idiv(m, 2), c1 + b * m - idiv(m, 2), m, m, theme.tex);
          break;
        }
        case 'sparkle': {
          if (!alt || !(hash(cx, cy, 2) < 0.7)) break;
          const m = Math.max(1, idiv(C, 12));
          const sx = px + Math.trunc(C * (0.28 + 0.44 * hash(cx, cy, 3)));
          const sy = py + Math.trunc(C * (0.28 + 0.44 * hash(cx, cy, 4)));
          for (const [a, b] of twinklePoints) x.fillRect(sx + a * m, sy + b * m, m, m, theme.tex);
          x.fillRect(sx, sy, m, m, Pal.white);
          break;
        }
        case 'crystal': {
          const m = Math.max(1, idiv(C, 12));
          if (alt) {
            const r = Math.trunc(C * 0.30), c0 = px + idiv(C, 2), c1 = py + idiv(C, 2);
            const lit = mixc(theme.tex, Pal.white, 0.45);
            for (let k = 0; k <= r; k++) {
              x.pixel(c0 - r + k, c1 - k, lit);
              x.pixel(c0 + k, c1 - r + k, theme.tex);
              x.pixel(c0 + r - k, c1 + k, theme.tex);
              x.pixel(c0 - k, c1 + r - k, theme.tex);
            }
            x.fillRect(c0 - m, c1 - m, m, m, mixc(theme.tex, Pal.white, 0.3));
          } else if (hash(cx, cy, 6) < 0.35) {
            x.fillRect(px + Math.trunc(C * hash(cx, cy, 7) * 0.8) + 2, py + Math.trunc(C * hash(cx, cy, 8) * 0.8) + 2, m, m, theme.tex);
          }
          break;
        }
        case 'diag': {
          if (!alt) break;
          for (let i = 0; i < C; i++) for (let j = bevel; j < C - bevel; j++) {
            if ((i + j) % step === 0) x.pixel(px + i, py + j, theme.tex);
          }
          break;
        }
        case 'dots': {
          if (!alt) break;
          const d = Math.max(1, idiv(C, 12));
          let j = idiv(step, 2);
          while (j < C - d) {
            let i = idiv(j, step) % 2 === 0 ? idiv(step, 2) : step;
            while (i < C - d) { x.fillRect(px + i, py + j, d, d, theme.tex); i += step * 2; }
            j += step;
          }
          break;
        }
        case 'grid': {
          const th = Math.max(1, idiv(C, 14));
          x.fillRect(px, py, C, th, theme.tex);
          x.fillRect(px, py, th, C, theme.tex);
          x.fillRect(px, py, th, th, mixc(theme.tex, Pal.white, 0.45));
          break;
        }
        case 'weave': {
          if (!alt) break;
          const dash = Math.max(2, idiv(C, 10)), th = Math.max(1, idiv(C, 20));
          let k = idiv(C, 10);
          while (k < C - dash) {
            x.fillRect(px + k, py + idiv(C, 2), dash, th, theme.tex);
            x.fillRect(px + idiv(C, 2), py + k, th, dash, theme.tex);
            k += dash * 2;
          }
          break;
        }
      }
    }

    if (theme.texture === 'scratch') {
      const span = pw * 0.95, c = C;
      for (let j = 0; j < ph; j++) for (let i = 0; i < pw; i++) {
        const v = (i + j * 0.55) % span;
        if (v < c * 0.9) x.blend(F + i, F + j, Pal.white, 0.30);
        else if (v > c * 1.3 && v < c * 1.6) x.blend(F + i, F + j, Pal.white, 0.22);
      }
      const groove = col(0x9cc4dc);
      for (let k = 0; k < 16; k++) {
        const cx = hash(k, 1, 3) * pw, cy = hash(k, 2, 3) * ph;
        const rx = (0.25 + 0.4 * hash(k, 3, 3)) * pw, ry = rx * (0.22 + 0.2 * hash(k, 4, 3));
        const a0 = hash(k, 5, 3) * 6.28, len = 0.8 + hash(k, 6, 3) * 1.4;
        for (let a = a0; a < a0 + len; a += 0.6 / rx) {
          const sx = rnd(F + cx + Math.cos(a) * rx), sy = rnd(F + cy + Math.sin(a) * ry);
          if (sx >= F && sy >= F && sx < F + pw && sy < F + ph) {
            x.blend(sx, sy, Pal.white, 0.85);
            x.blend(sx, sy + 1, groove, 0.35);
          }
        }
      }
    }
    if (theme.glow) {
      const top = Math.trunc(ph * 0.55), warm = col(0xf5a03a);
      for (let j = top; j < ph; j++) {
        const k = (j - top) / (ph - top);
        for (let i = 0; i < pw; i++) x.blend(F + i, F + j, warm, 0.34 * k * k);
      }
    }
    if (theme.drift) {
      const snow = col(0xdbe6f0), edge = mixc(theme.a, Pal.ink, 0.25), c = C;
      for (let i = 0; i < pw; i++) {
        const hg = rnd(c * 0.14 + c * 0.12 * (Math.sin(i / (c * 1.3)) * 0.5 + 0.5) + c * 0.05 * Math.sin(i / (c * 0.45) + 1));
        x.fillRect(F + i, F + ph - hg, 1, hg, snow);
        x.pixel(F + i, F + ph - hg, Pal.white);
        x.pixel(F + i, F + ph - hg - 1, edge);
      }
    }

    const sh = Math.max(2, idiv(C, 7));
    for (let j = 0; j < sh; j++) for (let i = 0; i < pw; i++) x.darken(F + i, F + j, 0.70 + 0.30 * j / sh);
    const sh2 = Math.max(1, idiv(sh, 2));
    for (let i = 0; i < sh2; i++) for (let j = sh; j < ph; j++) x.darken(F + i, F + j, 0.82 + 0.18 * i / sh2);
    if (theme.vignette > 0) {
      const cxm = pw / 2, cym = ph * 0.45, rx = pw * 0.75, ry = ph * 0.70;
      for (let j = 0; j < ph; j++) for (let i = 0; i < pw; i++) {
        const dx = (i - cxm) / rx, dy = (j - cym) / ry;
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d <= 0.6) continue;
        const k = Math.min(1, (d - 0.6) / 0.6);
        x.darken(F + i, F + j, 1 - theme.vignette * k * k);
      }
    }
    dressTop(x, theme, W, H, C, F);
    return x;
  }

  function dressTop(x, theme, W, H, C, F) {
    const c = C, f = F;
    switch (theme.frameStyle) {
      case 'candy': case 'snowcap': {
        const snow = col(0xf4f8fc), shade = col(0xc4d5e3);
        for (let i = 1; i < W - 1; i++) {
          const b = Math.max(0, Math.sin(i / (c * 0.8) + 0.7));
          const h = Math.trunc(f * 0.6 + c * 0.22 * b * b * b) + (hash(i >> 1, 0, 11) < 0.3 ? 1 : 0);
          x.fillRect(i, 1, 1, h, snow);
          x.pixel(i, 1, Pal.white);
          x.pixel(i, h, shade);
          x.pixel(i, h + 1, Pal.ink);
        }
        break;
      }
      case 'fur': {
        const fur = col(0xfbf4e8), fs = col(0xe2d6bf);
        for (let i = 1; i < W - 1; i++) {
          const h = Math.trunc(f * 0.7 + c * 0.13 * Math.abs(Math.sin(i / (c * 0.2))));
          x.fillRect(i, 1, 1, h, fur); x.pixel(i, h, fs); x.pixel(i, h + 1, Pal.ink);
          x.fillRect(i, H - 1 - h, 1, h, fur); x.pixel(i, H - 1 - h, fs); x.pixel(i, H - 2 - h, Pal.ink);
          if (h > 2 && hash(i, 3, 12) < 0.25) {
            x.pixel(i, 2 + Math.trunc(hash(i, 4, 12) * (h - 2)), fs);
            x.pixel(i, H - 3 - Math.trunc(hash(i, 5, 12) * (h - 2)), fs);
          }
        }
        break;
      }
      case 'icicles': {
        const ice = col(0xbfe9fb), w = Math.max(3, idiv(C, 6));
        let i = F + 3;
        while (i < W - F - 4) {
          const len = Math.max(2, Math.trunc(c * (0.15 + 0.42 * hash(i, 1, 13))));
          const width = r => Math.max(1, rnd(w * (1 - r / len)));
          for (let r = 0; r < len; r++) x.fillRect(i - 1, F - 1 + r, width(r) + 2, 1, Pal.ink);
          x.pixel(i, F - 1 + len, Pal.ink);
          for (let r = 0; r < len; r++) { x.fillRect(i, F - 1 + r, width(r), 1, ice); x.pixel(i, F - 1 + r, Pal.white); }
          i += Math.max(4, Math.trunc(c * (0.45 + 0.4 * hash(i, 2, 13))));
        }
        break;
      }
    }
  }

  /** Snow, embers or ice glitter over the playfield, worked out from the clock. */
  function weather(g, theme, geom, t) {
    if (theme.weather === 'none') return;
    const C = geom.cell, F = geom.frame, pw = geom.cols * C, ph = geom.rows * C, u = geom.u;
    const m = Math.max(1, rnd(C / 12)), d = m;
    const saved = g.clip;
    g.clip = [F, F, F + pw, F + ph];
    const dot = (x, y, c) => g.fillRect(rnd(x), rnd(y), m, m, c);
    switch (theme.weather) {
      case 'snow': {
        const span = ph + 20, c = theme.weatherColor;
        for (let i = 0; i < 40; i++) {
          const big = hash(i, 2, 7) < 0.28;
          const sp = (0.018 + 0.03 * hash(i, 1, 7)) * u * (big ? 1.25 : 1);
          const x = F + hash(i, 3, 7) * pw + Math.sin(t / 1100 + i * 1.7) * C * 0.3;
          const y = F - 10 + (hash(i, 4, 7) * span + t * sp) % span;
          if (big) { dot(x, y - d, c); dot(x - d, y, c); dot(x + d, y, c); dot(x, y + d, c); dot(x, y, Pal.white); }
          else dot(x, y, c);
        }
        break;
      }
      case 'embers': {
        const h = ph;
        for (let i = 0; i < 16; i++) {
          const sp = (0.010 + 0.012 * hash(i, 1, 8)) * u;
          const y = h - (hash(i, 4, 8) * h + t * sp) % h;
          const f = 1 - y / h;
          if (f > 0.85 || Math.trunc(t / 110 + i * 3) % 6 === 0) continue;
          const x = F + hash(i, 3, 8) * pw + Math.sin(t / 500 + i) * C * 0.25;
          dot(x, F + y, f < 0.3 ? col(0xffd25a) : (f < 0.6 ? Pal.orange : col(0xb8401c)));
        }
        break;
      }
      case 'glitter': {
        const ice = col(0xbfe9fb);
        for (let i = 0; i < 28; i++) {
          const period = 1700 + hash(i, 1, 9) * 1100, tt = t + hash(i, 2, 9) * period;
          const cyc = Math.trunc(tt / period), p = (tt % period) / period;
          if (p > 0.2) continue;
          const x = F + hash(i, cyc, 10) * pw, y = F + hash(cyc, i, 10) * ph;
          if (p < 0.07 || p > 0.14) dot(x, y, ice);
          else { dot(x, y, Pal.white); dot(x - d, y, ice); dot(x + d, y, ice); dot(x, y - d, ice); dot(x, y + d, ice); }
        }
        break;
      }
    }
    g.clip = saved;
  }

  function garlandLights(g, geom, t) {
    const C = geom.cell, F = geom.frame, W = geom.width, H = geom.height;
    const st = Math.max(6, rnd(C * 1.15)), mid = idiv(F, 2), r = Math.max(1, rnd(F / 3));
    const pts = [];
    for (let x = idiv(st, 2); x < W; x += st) { pts.push([x, mid]); pts.push([x, H - 1 - mid]); }
    for (let y = st; y < H - idiv(st, 2); y += st) { pts.push([mid, y]); pts.push([W - 1 - mid, y]); }
    const phase = Math.trunc(t / 520);
    pts.forEach((p, k) => {
      const on = (k + phase) % 3 !== 0, c = lightColors[k % lightColors.length];
      g.discI(p[0], p[1], r + 1, Pal.ink);
      g.discI(p[0], p[1], r, on ? c : mixc(c, Pal.ink, 0.55));
      if (on) g.pixel(p[0] - 1, p[1] - 1, Pal.white);
    });
  }

  function liveDressing(g, theme, geom, t) {
    weather(g, theme, geom, t);
    if (theme.frameStyle === 'garland') garlandLights(g, geom, t);
  }

  function reticle(g, cx, cy, geom, t, color) {
    const k = Math.trunc(t / 280) % 2 === 0 ? 0 : Math.max(1, idiv(geom.cell, 12));
    const len = Math.max(2, idiv(geom.cell, 5)), th = Math.max(1, idiv(geom.cell, 14));
    const px = geom.frame + cx * geom.cell - k, py = geom.frame + cy * geom.cell - k, s = geom.cell + k * 2;
    g.fillRect(px, py, len, th, color); g.fillRect(px, py, th, len, color);
    g.fillRect(px + s - len, py, len, th, color); g.fillRect(px + s - th, py, th, len, color);
    g.fillRect(px, py + s - th, len, th, color); g.fillRect(px, py + s - len, th, len, color);
    g.fillRect(px + s - len, py + s - th, len, th, color); g.fillRect(px + s - th, py + s - len, th, len, color);
  }

  const brickCols = [col(0x4a2d3c), col(0x2a1822), col(0x6b4558), col(0x24151e), col(0x8a5c70)];
  function brick(g, cx, cy, geom, drop) {
    const C = geom.cell, px = geom.frame + cx * C, py = geom.frame + cy * C + drop;
    const u = Math.max(1, idiv(C, 10));
    g.setMasking(true);
    g.fillRect(px + u, geom.frame + cy * C + u * 2, C, C - u, Pal.ink);
    g.setMasking(false);
    g.applyShadow(0.6);
    g.fillRect(px, py, C, C, Pal.ink);
    g.fillRect(px + u, py + u, C - u * 2, C - u * 3, brickCols[0]);
    g.fillRect(px + u, py + C - u * 2, C - u * 2, u, brickCols[1]);
    g.fillRect(px + u, py + u, C - u * 2, u, brickCols[2]);
    g.fillRect(px + u, py + idiv(C, 2) - idiv(u, 2), C - u * 2, u, brickCols[3]);
    g.fillRect(px + idiv(C, 2), py + u * 2, u, idiv(C, 2) - u * 2 - idiv(u, 2), brickCols[3]);
    g.fillRect(px + idiv(C, 3), py + idiv(C, 2) + u, u, idiv(C, 2) - u * 3, brickCols[3]);
    g.fillRect(px + u * 2, py + u * 2, u, u, brickCols[4]);
  }

  function portalRing(g, cx, cy, geom, t, pair) {
    const c = pair === 1 ? Pal.blue : Pal.orange;
    const th = Math.max(1, idiv(geom.cell, 12));
    const px = geom.frame + cx * geom.cell - th, py = geom.frame + cy * geom.cell - th, s = geom.cell + th * 2;
    const dash = Math.max(2, idiv(geom.cell, 5));
    const ph = Math.trunc(t / 90) * (pair === 1 ? -1 : 1);
    const pts = [];
    for (let i = 0; i < s; i += th) pts.push([px + i, py]);
    for (let i = 0; i < s; i += th) pts.push([px + s - th, py + i]);
    for (let i = s - th; i >= 0; i -= th) pts.push([px + i, py + s - th]);
    for (let i = s - th; i >= 0; i -= th) pts.push([px, py + i]);
    pts.forEach((p, i) => {
      const on = ((((i + ph) % (dash * 2)) + dash * 2) % (dash * 2)) < dash;
      g.fillRect(p[0], p[1], th, th, on ? c : Pal.ink);
    });
  }

  function twinRing(g, cx, cy, geom, t) {
    const th = Math.max(1, idiv(geom.cell, 12));
    const px = geom.frame + cx * geom.cell - th, py = geom.frame + cy * geom.cell - th, s = geom.cell + th * 2;
    g.fillRect(px, py, s, th, twinPurple);
    g.fillRect(px, py + s - th, s, th, twinPurple);
    g.fillRect(px, py, th, s, twinPurple);
    g.fillRect(px + s - th, py, th, s, twinPurple);
    const pip = th * 2 + Math.max(1, idiv(geom.cell, 16));
    const swap = Math.trunc(t / 320) % 2 === 0;
    const corners = swap ? [[px, py], [px + s - pip, py + s - pip]] : [[px + s - pip, py], [px, py + s - pip]];
    for (const [x, y] of corners) {
      g.fillRect(x - 1, y - 1, pip + 2, pip + 2, Pal.ink);
      g.fillRect(x, y, pip, pip, Pal.gold);
    }
  }

  /** One apple with its ring, for the apple key. */
  function appleKey(kind, sk, pair = 0) {
    const geom = new BoardGeom(1, 1, 20, 4);
    const c = new PixelCanvas(geom.width, geom.height, col(0x3a2330));
    if (kind === 'portal') portalRing(c, 0, 0, geom, 0, pair);
    else if (kind === 'twin') twinRing(c, 0, 0, geom, 0);
    else reticle(c, 0, 0, geom, 0, Pal.cream);
    drawSprite(c, food(sk.food), 0, 0, geom);
    return c;
  }

  /** Glossy rounded tube with outline, shade, highlight, pattern, tapered tail and an expressive head. */
  function drawSnake(g, segs, d, geom, t, dead, tongue, sk, gulps = [], headFlash = false, lookAt = null, shadow = true) {
    if (!segs.length) return;
    const C = geom.cell, u = geom.u;
    const pts = segs.map(s => { const [x, y] = geom.center(s.x, s.y); return [rnd(x), rnd(y)]; });
    const runs = [];
    let total = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1];
      const len = Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
      if ((a[0] === b[0] || a[1] === b[1]) && len <= C) { runs.push({ a, b, s0: total, len }); total += len; }
      else runs.push(null);
    }
    const R = Math.max(2, rnd(C * 0.34));
    const ow = Math.max(1, rnd(u * 0.7));
    const taper = Math.trunc(C * 1.2);
    const flashing = dead && Math.trunc(t / 80) % 2 === 1;
    const body = flashing ? Pal.white : sk.body;
    const shade = flashing ? Pal.cream : mixc(sk.body, Pal.ink, 0.30);
    const gulpAt = gulps.map(q => q * C);
    const allNil = runs.every(r => r === null);

    const point = (r, q) => {
      const sx = r.b[0] > r.a[0] ? 1 : (r.b[0] < r.a[0] ? -1 : 0);
      const sy = r.b[1] > r.a[1] ? 1 : (r.b[1] < r.a[1] ? -1 : 0);
      return [r.a[0] + sx * q, r.a[1] + sy * q];
    };

    const pass = (k, ox, oy, color) => {
      for (const r of runs) {
        if (!r) continue;
        const end = r.s0 + r.len;
        if (end <= total - taper) { g.capsule(r.a[0] + ox, r.a[1] + oy, r.b[0] + ox, r.b[1] + oy, R + k, color); continue; }
        for (let q = 0; q <= r.len; q += Math.max(1, idiv(C, 12))) {
          const sd = r.s0 + q;
          const f = Math.max(0, (sd - (total - taper)) / taper);
          const rad = Math.max(k > 0 ? 1 : 0, rnd((R + k) - f * R * 0.6));
          const p = point(r, q);
          g.discI(p[0] + ox, p[1] + oy, rad, color);
        }
      }
      if (allNil) for (const p of pts) g.discI(p[0] + ox, p[1] + oy, R + k, color);
      for (const gs of gulpAt) {
        if (gs > total - taper) continue;
        for (const r of runs) {
          if (!r || gs < r.s0 || gs > r.s0 + r.len) continue;
          const p = point(r, gs - r.s0);
          g.discI(p[0] + ox, p[1] + oy, R + k + Math.max(1, idiv(C, 9)), color);
          break;
        }
      }
    };

    const h = pts[0];
    const dx = d.x, dy = d.y, nx = -dy, ny = dx;
    const push = Math.max(1, rnd(u * 1.2));
    const fx = h[0] + dx * push, fy = h[1] + dy * push;
    const headR = R + Math.max(1, rnd(u * 0.6));

    if (shadow) {
      const so = Math.max(1, rnd(u * 1.5));
      g.setMasking(true);
      pass(ow, idiv(so, 2), so, Pal.ink);
      g.capsule(h[0] + idiv(so, 2), h[1] + so, fx + idiv(so, 2), fy + so, headR + ow, Pal.ink);
      g.setMasking(false);
      g.applyShadow(0.62);
    }

    pass(ow, 0, 0, Pal.ink);
    g.capsule(h[0], h[1], fx, fy, headR + ow, Pal.ink);
    pass(0, 0, 0, shade);
    const inset = Math.max(1, rnd(u * 0.7));
    pass(-inset, -Math.max(1, idiv(inset, 2)), -Math.max(1, idiv(inset, 2)), body);

    if (!dead) {
      for (const r of runs) {
        if (!r) continue;
        for (let q = 0; q < r.len; q++) {
          const sd = r.s0 + q;
          if (!(sd > idiv(C, 2) && sd < total - taper && sd % C === idiv(C, 2))) continue;
          const p = point(r, q);
          const horiz = r.a[1] === r.b[1];
          const n = idiv(sd, C);
          switch (sk.pattern) {
            case 'dots':
              if (n % 2 === 0) g.discI(p[0], p[1], Math.max(1, idiv(R, 3)), sk.belly);
              break;
            case 'stripe':
              if (n % 2 === 0) {
                const w = Math.max(2, Math.trunc(u * 1.6)), l = R * 2 - inset * 2;
                if (horiz) g.fillRect(p[0] - idiv(w, 2), p[1] - idiv(l, 2), w, l, sk.belly);
                else g.fillRect(p[0] - idiv(l, 2), p[1] - idiv(w, 2), l, w, sk.belly);
              }
              break;
            case 'rivet': {
              const s = Math.max(1, Math.trunc(u * 0.8));
              g.fillRect(p[0] - s, p[1] - s, s, s, sk.hi);
              g.fillRect(p[0] + idiv(s, 2), p[1] + idiv(s, 2), s, s, sk.belly);
              break;
            }
            case 'stars':
              if ((sd * 7) % 3 !== 0) {
                const o = Math.trunc(hash(n, sd) * R) - idiv(R, 2);
                const sx = p[0] + (horiz ? 0 : o), sy = p[1] + (horiz ? o : 0);
                g.pixel(sx, sy, Pal.gold);
                if (n % 2 === 0) { g.pixel(sx - 1, sy, Pal.goldHi); g.pixel(sx + 1, sy, Pal.goldHi); g.pixel(sx, sy - 1, Pal.goldHi); g.pixel(sx, sy + 1, Pal.goldHi); }
              }
              break;
            case 'cane': {
              const w = Math.max(2, Math.trunc(C * 0.4)), l = R * 2 - inset * 2;
              if (horiz) g.fillRect(p[0] - idiv(w, 2), p[1] - idiv(l, 2), w, l, sk.belly);
              else g.fillRect(p[0] - idiv(l, 2), p[1] - idiv(w, 2), l, w, sk.belly);
              break;
            }
            case 'lights': {
              const lr = Math.max(1, idiv(C, 12) + 1);
              g.discI(p[0], p[1], lr + 1, Pal.ink);
              g.discI(p[0], p[1], lr, lightColors[n % lightColors.length]);
              g.pixel(p[0] - 1, p[1] - 1, Pal.white);
              break;
            }
            case 'belly': {
              const th = Math.max(1, R - inset - 1);
              if (horiz) g.fillRect(p[0] - idiv(C, 2), p[1] + 1, C + 1, th, sk.belly);
              else g.fillRect(p[0] + 1, p[1] - idiv(C, 2), th, C + 1, sk.belly);
              break;
            }
            case 'flakes':
              if (n % 2 === 1) {
                const m = Math.max(1, idiv(C, 24));
                for (const [a, b] of [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1], [-2, 0], [2, 0], [0, -2], [0, 2], [-2, -2], [2, 2], [-2, 2], [2, -2]]) {
                  g.fillRect(p[0] + a * m, p[1] + b * m, m, m, sk.belly);
                }
                g.fillRect(p[0], p[1], m, m, Pal.blue);
              }
              break;
          }
        }
      }
    }
    const hiR = Math.max(1, idiv(R, 4));
    const hiO = -Math.max(1, idiv(R, 3));
    for (const r of runs) {
      if (!r || r.s0 + r.len > total - taper) continue;
      g.capsule(r.a[0] + hiO, r.a[1] + hiO, r.b[0] + hiO, r.b[1] + hiO, hiR, sk.hi);
    }

    g.capsule(h[0], h[1], fx, fy, headR, shade);
    const hi2 = Math.max(1, idiv(inset, 2));
    g.capsule(h[0] - hi2, h[1] - hi2, fx - hi2, fy - hi2, headR - inset, headFlash ? Pal.white : body);
    g.discI(fx + hiO, fy + hiO, hiR, sk.hi);

    let lx = dx, ly = dy;
    if (lookAt && !dead) {
      const [ax, ay] = geom.center(lookAt.x, lookAt.y);
      const ddx = ax - h[0], ddy = ay - h[1];
      lx = Math.abs(ddx) > C * 0.3 ? (ddx > 0 ? 1 : -1) : 0;
      ly = Math.abs(ddy) > C * 0.3 ? (ddy > 0 ? 1 : -1) : 0;
    }
    const blink = !dead && (t + (segs.length * 997) % 3000) % 3400 < 130;
    const er = Math.max(1, rnd(u * 1.4));
    const pr = Math.max(1, idiv(er, 2));
    const spread = headR * 0.48;
    for (const side of [1, -1]) {
      const ex = fx + dx * Math.max(1, idiv(R, 4)) + rnd(nx * spread * side);
      const ey = fy + dy * Math.max(1, idiv(R, 4)) + rnd(ny * spread * side);
      if (dead) {
        const e2 = Math.max(1, idiv(er, 2));
        for (let k = -er; k <= er; k++) { g.fillRect(ex + k, ey + k, e2, e2, Pal.ink); g.fillRect(ex + k, ey - k, e2, e2, Pal.ink); }
        continue;
      }
      if (blink) { g.fillRect(ex - er, ey, er * 2 + 1, Math.max(1, idiv(er, 2)), Pal.ink); continue; }
      g.discI(ex, ey, er + 1, Pal.ink);
      g.discI(ex, ey, er, sk.eye);
      const pupil = sk.eye.v === Pal.ink.v ? Pal.cream : Pal.ink;
      g.discI(ex + lx * Math.max(1, idiv(er, 2)), ey + ly * Math.max(1, idiv(er, 2)), pr, pupil);
      g.pixel(ex - idiv(er, 2), ey - idiv(er, 2), Pal.white);
    }

    if (sk.acc !== 'none') accessory(g, sk.acc, fx, fy, headR, dx, dy, h, R, C);

    if (tongue && !dead && t % 1700 < 170) {
      const th = Math.max(1, Math.trunc(u * 0.6));
      const base = headR + Math.max(1, Math.trunc(u));
      const tx = fx + dx * base, ty = fy + dy * base;
      const len = Math.max(2, Math.trunc(u * 2.5));
      for (let k = 0; k < len; k++) g.fillRect(tx + dx * k, ty + dy * k, th, th, Pal.red);
      const ex = tx + dx * len, ey = ty + dy * len;
      const fork = Math.max(1, Math.trunc(u * 1.2));
      for (let k = 0; k < fork; k++) {
        g.fillRect(ex + dx * k + nx * (k + 1), ey + dy * k + ny * (k + 1), th, th, Pal.red);
        g.fillRect(ex + dx * k - nx * (k + 1), ey + dy * k - ny * (k + 1), th, th, Pal.red);
      }
    }
  }

  /** Christmas head pieces, tuned at 24 px cells and scaled to the board's cell size. */
  function accessory(g, a, fx, fy, r, dx, dy, h, R, C) {
    const k = C / 24;
    const s = v => { const x = rnd(v * k); return v > 0 ? Math.max(1, x) : (v < 0 ? Math.min(-1, x) : 0); };
    const box = shapes => {
      for (const [x, y, w, hh] of shapes) g.fillRect(x - 1, y - 1, w + 2, hh + 2, Pal.ink);
      for (const [x, y, w, hh, c] of shapes) g.fillRect(x, y, w, hh, c);
    };
    switch (a) {
      case 'santa': {
        const red = col(0xd8333f), wh = col(0xfbf4e8);
        const base = fy - r + 1, rows = s(8), lean = s(10);
        const cone = [];
        for (let j = 0; j < rows; j++) {
          const f = j / rows;
          const w = rnd((r * 2 - 3) * (1 - f)) + 2;
          cone.push([fx - r + 2 + Math.trunc(f * lean), base - s(3) - j, w, 1, red]);
        }
        box(cone);
        const px = fx - r + 2 + lean + 1, py = base - s(3) - rows - s(1);
        g.discI(px, py, s(2) + 1, Pal.ink);
        g.discI(px, py, s(2), wh);
        box([[fx - r, base - s(3), r * 2 + 1, s(3), wh]]);
        break;
      }
      case 'star': {
        const m = s(1), cx = fx, cy = fy - r - s(5);
        const pts = [];
        for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) {
          if (Math.abs(i) + Math.abs(j) <= 2 || (i === 0 && Math.abs(j) <= 4) || (j === 0 && Math.abs(i) <= 4)) pts.push([i, j]);
        }
        for (const [i, j] of pts) g.fillRect(cx + i * m - 1, cy + j * m - 1, m + 2, m + 2, Pal.ink);
        for (const [i, j] of pts) g.fillRect(cx + i * m, cy + j * m, m, m, Pal.gold);
        g.fillRect(cx, cy, m, m, Pal.goldHi);
        g.fillRect(cx - m, cy - m, m, m, Pal.goldHi);
        break;
      }
      case 'antlers': {
        const c = col(0x6b4226), w = s(2);
        for (const side of [-1, 1]) {
          const bx = fx + side * s(4), left = side < 0 ? idiv(w, 2) : 0, right = side > 0 ? idiv(w, 2) : 0;
          box([[bx, fy - r - s(6), w, s(6), c],
            [bx + side * s(1) - left, fy - r - s(9), w, s(3), c],
            [bx + side * s(3) - left, fy - r - s(11), w, s(4), c],
            [bx - side * s(2) - right, fy - r - s(9), w, s(3), c]]);
        }
        const nx = fx + dx * (r - 1), ny = fy + dy * (r - 1);
        g.discI(nx, ny, s(4), Pal.ink);
        g.discI(nx, ny, s(3), col(0xe0303a));
        g.pixel(nx - 1, ny - 1, col(0xffb0b0));
        break;
      }
      case 'scarf': {
        const red = Pal.red, wh = col(0xfbf4e8);
        const mx = h[0] - dx * idiv(C, 2), my = h[1] - dy * idiv(C, 2);
        if (dy === 0) {
          box([[mx - s(3), my - R - 1, s(6), R * 2 + 3, red], [mx - s(1) - s(3) * dx, my + R - 1, s(5), s(8), red]]);
          g.fillRect(mx - s(3), my - s(1), s(6), s(2), wh);
        } else {
          box([[mx - R - 1, my - s(3), R * 2 + 3, s(6), red], [mx + R - 1, my - s(1) - s(3) * dy, s(8), s(5), red]]);
          g.fillRect(mx - s(1), my - s(3), s(2), s(6), wh);
        }
        const bx = fx + dx * (r + 1), by = fy + dy * (r + 1);
        g.discI(bx, by, s(3), Pal.ink);
        g.discI(bx, by, s(2), Pal.orange);
        break;
      }
      case 'icecrown': {
        const ice = col(0xbfe9fb), base = fy - r, m = s(1);
        for (const [i, hg] of [[-5, 5], [0, 8], [5, 5]]) {
          const x = fx + s(i), top = base - s(hg);
          box([[x, top, m, s(hg), ice], [x - m, top + s(2), m * 3, s(hg) - s(2), ice]]);
          g.fillRect(x, top + s(2), m, m, Pal.white);
        }
        box([[fx - s(7), base - s(1), s(15), s(3), ice]]);
        g.fillRect(fx - s(6), base - s(1), s(13), m, Pal.white);
        break;
      }
    }
  }

  const showPath = [[6, 3], [5, 3], [5, 2], [5, 1], [4, 1], [3, 1], [3, 2], [3, 3], [2, 3], [1, 3]].map(([x, y]) => ({ x, y }));

  /** Small static board with a snake and its food (snake picker tiles). */
  function preview(sk, theme, cell, t = 2000) {
    const geom = new BoardGeom(8, 5, cell, Math.max(3, idiv(cell, 4)));
    const c = makeBoard(geom, theme);
    drawSnake(c, showPath, { x: 1, y: 0 }, geom, t, false, false, sk, [], false, { x: 7, y: 3 });
    drawSprite(c, food(sk.food), 7, 3, geom);
    liveDressing(c, theme, geom, t);
    return c;
  }

  return { sprites, coinSprite, food, drawSprite, drawGrid, scaled, makeBoard, weather, garlandLights, liveDressing,
    reticle, brick, portalRing, twinRing, appleKey, drawSnake, preview, hash, lightColors };
})();
