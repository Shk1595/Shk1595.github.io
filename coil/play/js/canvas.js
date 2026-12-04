'use strict';
/* Coil web: software pixel canvas (port of ios/Coil/Game/PixelCanvas.swift).
   Colours are packed for a little-endian Uint32Array view of ImageData (0xAABBGGRR). */

/** Swift's rounded(): half away from zero. */
function rnd(x) { return x < 0 ? -Math.round(-x) : Math.round(x); }
/** Swift integer division (truncates toward zero). */
function idiv(a, b) { return Math.trunc(a / b); }

function col(hex) {
  const r = (hex >> 16) & 255, g = (hex >> 8) & 255, b = hex & 255;
  return mkcol(r, g, b);
}
function mkcol(r, g, b) {
  return { r, g, b, v: ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0, css: 'rgb(' + r + ',' + g + ',' + b + ')' };
}
/** Blend toward another colour (t = 0 → c, 1 → o). */
function mixc(c, o, t) {
  const m = (a, b) => Math.max(0, Math.min(255, rnd(a + (b - a) * t)));
  return mkcol(m(c.r, o.r), m(c.g, o.g), m(c.b, o.b));
}

class PixelCanvas {
  constructor(width, height, fill) {
    this.width = Math.max(1, width | 0);
    this.height = Math.max(1, height | 0);
    this.opaque = !!fill;
    this.pixels = new Uint32Array(this.width * this.height);
    if (fill) this.pixels.fill(fill.v);
    this.clip = null;
    this.mask = null;
    this.masking = false;
    this._img = null;
  }

  setMasking(on) {
    this.masking = on;
    if (on && (!this.mask || this.mask.length !== this.pixels.length)) this.mask = new Uint8Array(this.pixels.length);
  }

  clear() { this.pixels.fill(0); }

  copyFrom(o) { if (o.width === this.width && o.height === this.height) this.pixels.set(o.pixels); }

  clone() {
    const c = new PixelCanvas(this.width, this.height);
    c.opaque = this.opaque;
    c.pixels.set(this.pixels);
    return c;
  }

  fillRect(x, y, w, h, color) {
    let x0 = Math.max(0, x), y0 = Math.max(0, y);
    let x1 = Math.min(this.width, x + w), y1 = Math.min(this.height, y + h);
    const c = this.clip;
    if (c) { x0 = Math.max(x0, c[0]); y0 = Math.max(y0, c[1]); x1 = Math.min(x1, c[2]); y1 = Math.min(y1, c[3]); }
    if (x0 >= x1 || y0 >= y1) return;
    const W = this.width;
    if (this.masking) {
      const m = this.mask;
      for (let row = y0; row < y1; row++) m.fill(1, row * W + x0, row * W + x1);
      return;
    }
    const p = this.pixels, v = color.v;
    for (let row = y0; row < y1; row++) p.fill(v, row * W + x0, row * W + x1);
  }

  /** Darken every masked pixel by `keep` and reset the mask. */
  applyShadow(keep) {
    const m = this.mask;
    if (!m) return;
    const f = Math.floor(Math.max(0, Math.min(1, keep)) * 256);
    const p = this.pixels;
    for (let i = 0; i < p.length; i++) {
      if (m[i] === 0) continue;
      m[i] = 0;
      const v = p[i];
      if ((v >>> 24) === 0) continue;
      const r = ((v & 255) * f) >> 8, g = (((v >> 8) & 255) * f) >> 8, b = (((v >> 16) & 255) * f) >> 8;
      p[i] = ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;
    }
  }

  pixel(x, y, color) { this.fillRect(x, y, 1, 1, color); }

  darken(x, y, keep) {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return;
    const i = y * this.width + x, v = this.pixels[i];
    if ((v >>> 24) === 0) return;
    const f = Math.floor(Math.max(0, Math.min(1, keep)) * 256);
    const r = ((v & 255) * f) >> 8, g = (((v >> 8) & 255) * f) >> 8, b = (((v >> 16) & 255) * f) >> 8;
    this.pixels[i] = ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;
  }

  blend(x, y, color, t) {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return;
    const i = y * this.width + x, v = this.pixels[i];
    if ((v >>> 24) === 0) return;
    const m = (a, b) => Math.max(0, Math.min(255, rnd(a + (b - a) * t)));
    const r = m(v & 255, color.r), g = m((v >> 8) & 255, color.g), b = m((v >> 16) & 255, color.b);
    this.pixels[i] = ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;
  }

  roundedRect(x, y, w, h, r, color) {
    if (w <= 0 || h <= 0) return;
    r = Math.max(0, Math.min(r, idiv(Math.min(w, h), 2)));
    for (let j = 0; j < h; j++) {
      let cut = 0;
      if (j < r) {
        const dy = r - j - 0.5;
        cut = r - rnd(Math.sqrt(Math.max(0, r * r - dy * dy)));
      } else if (j >= h - r) {
        const dy = j - (h - r) + 0.5;
        cut = r - rnd(Math.sqrt(Math.max(0, r * r - dy * dy)));
      }
      this.fillRect(x + cut, y + j, w - cut * 2, 1, color);
    }
  }

  disc(cx, cy, r, color) {
    if (r < 0) return;
    for (let dy = -r; dy <= r; dy++) {
      const w = Math.floor(Math.sqrt(r * r - dy * dy) + 0.3);
      this.fillRect(rnd(cx - w), rnd(cy + dy), w * 2 + 1, 1, color);
    }
  }

  discI(x, y, r, color) {
    if (r <= 0) { this.pixel(x, y, color); return; }
    for (let dy = -r; dy <= r; dy++) {
      const w = Math.floor(Math.sqrt(r * r - dy * dy) + 0.3);
      this.fillRect(x - w, y + dy, w * 2 + 1, 1, color);
    }
  }

  capsule(x1, y1, x2, y2, r, color) {
    r = Math.max(0, r);
    if (y1 === y2) {
      const a = Math.min(x1, x2), b = Math.max(x1, x2);
      for (let dy = -r; dy <= r; dy++) {
        const w = Math.floor(Math.sqrt(r * r - dy * dy) + 0.3);
        this.fillRect(a - w, y1 + dy, b - a + w * 2 + 1, 1, color);
      }
    } else {
      const a = Math.min(y1, y2), b = Math.max(y1, y2);
      for (let dx = -r; dx <= r; dx++) {
        const w = Math.floor(Math.sqrt(r * r - dx * dx) + 0.3);
        this.fillRect(x1 + dx, a - w, 1, b - a + w * 2 + 1, color);
      }
    }
  }

  /** Copy a w×h region of src at (sx, sy) to (dx, dy); transparent source pixels are skipped. */
  blit(src, sx, sy, w, h, dx, dy) {
    const sw = src.width, sp = src.pixels, p = this.pixels, W = this.width, c = this.clip;
    for (let j = 0; j < h; j++) {
      const ty = dy + j, syy = sy + j;
      if (ty < 0 || ty >= this.height || syy < 0 || syy >= src.height) continue;
      if (c && (ty < c[1] || ty >= c[3])) continue;
      for (let i = 0; i < w; i++) {
        const tx = dx + i, sxx = sx + i;
        if (tx < 0 || tx >= W || sxx < 0 || sxx >= sw) continue;
        if (c && (tx < c[0] || tx >= c[2])) continue;
        const v = sp[syy * sw + sxx];
        if (v !== 0) p[ty * W + tx] = v;
      }
    }
  }

  rotatedSquare(cx, cy, size, angle, color, outline) {
    const h = size / 2;
    const reach = Math.ceil((h + 1) * 1.42) + 1;
    const c = Math.cos(angle), s = Math.sin(angle);
    const icx = rnd(cx), icy = rnd(cy);
    if (icx + reach < 0 || icy + reach < 0 || icx - reach >= this.width || icy - reach >= this.height) return;
    for (let dy = -reach; dy <= reach; dy++) {
      const fy = dy + 0.5;
      for (let dx = -reach; dx <= reach; dx++) {
        const fx = dx + 0.5;
        const u = fx * c + fy * s, v = -fx * s + fy * c;
        if (Math.abs(u) <= h && Math.abs(v) <= h) this.pixel(icx + dx, icy + dy, color);
        else if (Math.abs(u) <= h + 1 && Math.abs(v) <= h + 1) this.pixel(icx + dx, icy + dy, outline);
      }
    }
  }

  flashWhite(alpha) {
    const a = Math.max(0, Math.min(1, alpha));
    if (a <= 0) return;
    const p = this.pixels;
    for (let i = 0; i < p.length; i++) {
      const v = p[i];
      if ((v >>> 24) === 0) continue;
      const r = v & 255, g = (v >> 8) & 255, b = (v >> 16) & 255;
      p[i] = ((255 << 24) | (Math.trunc(b + (255 - b) * a) << 16) | (Math.trunc(g + (255 - g) * a) << 8) | Math.trunc(r + (255 - r) * a)) >>> 0;
    }
  }

  /** Put the pixels on a <canvas> element (resizing it to match). */
  present(el) {
    if (el.width !== this.width || el.height !== this.height) { el.width = this.width; el.height = this.height; }
    if (!this._img || this._img.width !== this.width || this._img.height !== this.height) {
      this._img = new ImageData(new Uint8ClampedArray(this.pixels.buffer), this.width, this.height);
    }
    const ctx = el._ctx || (el._ctx = el.getContext('2d'));
    ctx.putImageData(this._img, 0, 0);
  }
}
