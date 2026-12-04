'use strict';
/* Coil web: snakes, worlds, modes and pace (port of ios/Coil/Game/Catalog.swift). All sets are free on the web. */

const Pal = {
  ink: col(0x170d14), cream: col(0xeedfbf), cream2: col(0xcdb68c), red: col(0xe04545), redHi: col(0xffc2b0),
  gold: col(0xf2c03a), goldHi: col(0xfff2b0), goldLo: col(0xb97a17), white: col(0xffffff),
  orange: col(0xf08a2a), blue: col(0x5ab0e8),
};

function skin(id, name, body, belly, hi, eye, pattern, food, desc, world, accent, extra) {
  return Object.assign({ id, name, body: col(body), belly: col(belly), hi: col(hi), eye: col(eye), pattern, food, desc, world,
    accent: col(accent), premium: false, acc: 'none', seasonal: false }, extra || {});
}

const SKINS = [
  skin('classic', 'CLASSIC', 0x9fd451, 0x6ea534, 0xe2f8b0, 0xeedfbf, 'dots', 'apple', 'The one that started it all.', 'checker', 0x9fd451),
  skin('lcd', 'LCD', 0x3b4a22, 0x56692f, 0x8fae55, 0xc7d59a, 'none', 'pellet', 'Pocket-phone green. Eats pixels.', 'lcd', 0x8fae55),
  skin('mint', 'MINT', 0x7fe0c0, 0x2f8f7a, 0xdcfff3, 0xeedfbf, 'dots', 'berry', 'Cool, calm, slightly fizzy.', 'candy', 0x7fe0c0),
  skin('coral', 'CORAL', 0xff7aa8, 0x3fc1b0, 0xffd6e5, 0xeedfbf, 'stripe', 'berry', 'Reef snake with a sweet tooth.', 'ocean', 0xff7aa8),
  skin('sunset', 'SUNSET', 0xff9f5a, 0xe04545, 0xffe2b8, 0x170d14, 'stripe', 'apple', 'Warm stripes from the end of the day.', 'tabletop', 0xff9f5a),
  skin('tiger', 'TIGER', 0xf08a2a, 0x170d14, 0xffd29a, 0xeedfbf, 'stripe', 'apple', 'Fast, loud and stripy.', 'jungle', 0xf08a2a),
  skin('jade', 'JADE', 0x2fa37a, 0x1b6b52, 0xa8f0d2, 0xeedfbf, 'dots', 'apple', 'Polished green stone. Cool under pressure.', 'mosaic', 0x2fa37a),
  skin('cobra', 'COBRA', 0x3a2a40, 0xeedfbf, 0x7a6286, 0xf2c03a, 'stripe', 'apple', 'Desert hunter. Hood up, eyes gold.', 'sandstone', 0xf2c03a),
  skin('ghost', 'GHOST', 0xd9d2f0, 0x9c8fd0, 0xffffff, 0x170d14, 'dots', 'berry', 'Boo. Likes dark berries.', 'wine', 0xc48af0),
  skin('midnight', 'MIDNIGHT', 0x2a3570, 0xf2c03a, 0x8d9be8, 0xeedfbf, 'stars', 'gem', 'Made of night sky.', 'moonlit', 0x8d9be8),
  skin('robo', 'ROBO', 0xa9b4c2, 0x5d6b7d, 0xffffff, 0x5ab0e8, 'rivet', 'bolt', 'Runs on bolts. Lives in the arcade.', 'arcade', 0x5ad1ff, { premium: true }),
  skin('dragon', 'DRAGON', 0xe04545, 0xf2c03a, 0xffb3a3, 0xf2c03a, 'stripe', 'gem', 'Hoards gems in the embers.', 'ember', 0xf08a2a, { premium: true }),
  skin('aurora', 'AURORA', 0x4fd1c5, 0x9c4fd6, 0xe6fff9, 0x170d14, 'stripe', 'gem', 'Glows across a starry sky.', 'starry', 0x4fd1c5, { premium: true }),
  skin('golden', 'GOLDEN', 0xf2c03a, 0xb97a17, 0xfff2b0, 0x170d14, 'rivet', 'gem', 'Pure gold on royal velvet.', 'royal', 0xf2c03a, { premium: true }),
  skin('candycane', 'CANDY CANE', 0xfbf4e8, 0xe04545, 0xffffff, 0x170d14, 'cane', 'bauble', 'Peppermint stripes and a Santa hat.', 'snowfall', 0xe04545, { acc: 'santa', seasonal: true }),
  skin('evergreen', 'EVERGREEN', 0x2f8f4a, 0xf2c03a, 0xa6e3a1, 0xeedfbf, 'lights', 'present', 'Strung with lights. Star on top.', 'fireside', 0x57b04a, { acc: 'star', seasonal: true }),
  skin('reindeer', 'REINDEER', 0x8a5a3a, 0xe9d3b0, 0xc08d62, 0x170d14, 'dots', 'bell', 'Antlers up, red nose glowing.', 'northpole', 0xe9d3b0, { acc: 'antlers', seasonal: true }),
  skin('penguin', 'PENGUIN', 0x232a3a, 0xf4f6fb, 0x5a6680, 0xeedfbf, 'belly', 'fish', 'Scarf on, fish in sight.', 'icerink', 0x5ab0e8, { acc: 'scarf', seasonal: true }),
  skin('frost', 'FROST', 0x8fd3f0, 0xffffff, 0xe6f6ff, 0x170d14, 'flakes', 'flake', 'Cold as ice. Crowned in icicles.', 'icecave', 0x8fd3f0, { acc: 'icecrown', seasonal: true }),
];
function skinById(id) { return SKINS.find(s => s.id === id) || SKINS[0]; }

function world(id, name, a, b, tex, texture, frameFill, frame, vignette, extra) {
  return Object.assign({ id, name, a: col(a), b: col(b), tex: col(tex), texture, frameFill: col(frameFill), frame: col(frame),
    grout: col(0x170d14), vignette, frameStyle: 'plain', weather: 'none', weatherColor: Pal.white, glow: false, drift: false },
    extra || {});
}

const WORLDS = [
  world('checker', 'CHECKER', 0xe9d8b4, 0x9a3a45, 0x8a313b, 'diag', 0x170d14, 0xeedfbf, 0.10),
  world('lcd', 'LCD', 0xc7d59a, 0xb4c47f, 0xa2b46c, 'dots', 0x2b3517, 0xc7d59a, 0.14),
  world('candy', 'CANDY', 0xfde6ee, 0xf2a7c3, 0xe692b2, 'diag', 0x5a2440, 0xfde6ee, 0.10),
  world('ocean', 'OCEAN', 0xdcecef, 0x2f6f8f, 0x2a6482, 'diag', 0x12263a, 0xdcecef, 0.12),
  world('tabletop', 'TABLETOP', 0xefe2c4, 0xe2cfa8, 0xd6bf93, 'dots', 0x8e2f3a, 0xeedfbf, 0.18),
  world('jungle', 'JUNGLE', 0x3d6b45, 0x2f5a3a, 0x274d31, 'diag', 0x15261a, 0xf2c03a, 0.22),
  world('mosaic', 'MOSAIC', 0xeedfbf, 0xc9707a, 0x170d14, 'mosaic', 0x8e2f3a, 0xf2c03a, 0.14, { grout: col(0x3a2330) }),
  world('sandstone', 'SANDSTONE', 0xf2dcab, 0xd9a066, 0x6b3f22, 'mosaic', 0x6b3f22, 0xf2c03a, 0.14, { grout: col(0x5a341c) }),
  world('wine', 'WINE', 0x7a2a36, 0x6a2230, 0x9a3a45, 'weave', 0x2a0f16, 0xeedfbf, 0.30),
  world('moonlit', 'MOONLIT', 0xe8e6f2, 0xcfd0e6, 0xb0b3d6, 'dots', 0x1b2150, 0xf2c03a, 0.12),
  world('arcade', 'ARCADE', 0x1e1236, 0x170e2b, 0x6a3fd0, 'grid', 0x0b0614, 0x5ad1ff, 0.22),
  world('ember', 'EMBER', 0x302725, 0x251e1c, 0xc25a2a, 'dots', 0x140b09, 0xf08a2a, 0.26),
  world('starry', 'STARRY', 0x2f3456, 0x262a48, 0x6a74b8, 'dots', 0x0e1022, 0x4fd1c5, 0.28),
  world('royal', 'ROYAL', 0x3b2350, 0x301c42, 0x6a4a8c, 'diag', 0x1a0f24, 0xf2c03a, 0.24),
  world('snowfall', 'SNOWFALL', 0x22415f, 0x1a3450, 0x3e6890, 'snowflake', 0xc8323d, 0xfbf4e8, 0.24,
    { frameStyle: 'candy', weather: 'snow', drift: true }),
  world('fireside', 'FIRESIDE', 0x7c3028, 0x6b2822, 0x170d14, 'brick', 0x2a5e37, 0xd4a02a, 0.30,
    { frameStyle: 'garland', weather: 'embers', glow: true }),
  world('northpole', 'NORTH POLE', 0xf5f8fc, 0xe1ebf4, 0x9dbbd3, 'sparkle', 0xb3202c, 0xf2c03a, 0.10,
    { frameStyle: 'fur', weather: 'snow', weatherColor: col(0x86a8c2) }),
  world('icerink', 'ICE RINK', 0xe3f2fb, 0xcbe5f4, 0xffffff, 'scratch', 0x1d3456, 0xe04545, 0.10,
    { frameStyle: 'snowcap', weather: 'snow', weatherColor: col(0x8db2cc) }),
  world('icecave', 'ICE CAVE', 0x193c50, 0x133244, 0x2f6e8a, 'crystal', 0x8fd0ec, 0xffffff, 0.28,
    { frameStyle: 'icicles', weather: 'glitter' }),
];
function worldById(id) { return WORLDS.find(w => w.id === id) || WORLDS[0]; }

function lum(c) { return idiv(c.r * 3 + c.g * 6 + c.b, 10); }
/** Target brackets around the food: dark on light squares, cream on dark boards. */
function reticleColor(t) { return lum(t.a) > 140 ? Pal.ink : Pal.cream; }
/** Steering pads use the darkest and brightest colours of the world. */
function padDark(t) { const d = lum(t.b) < lum(t.a) ? t.b : t.a; return lum(d) > 150 ? t.frameFill : d; }
function padLight(t) { const l = lum(t.b) < lum(t.a) ? t.a : t.b; return lum(l) < 120 ? t.frame : l; }

const MODES = [
  { id: 'classic', title: 'CLASSIC', desc: 'Walls bite. The original.' },
  { id: 'wrap', title: 'WRAP', desc: 'No walls. Slide off one side, come back on the other.' },
  { id: 'bricks', title: 'BRICKS', desc: "Every apple drops a brick. Don't hit them." },
  { id: 'portal', title: 'PORTAL', desc: 'Two linked apples. Eat one, pop out of the other.' },
  { id: 'twin', title: 'TWIN', desc: 'Every apple flips you. Your tail becomes your head.' },
  { id: 'mix', title: 'MIX', desc: 'Every rule at once. Plain, twin and portal apples.' },
];

/** Stats key per mode and pace ("wrap", "zen", "zen.wrap"), as in the app. */
function ladderKey(mode, zen) { return zen ? (mode === 'classic' ? 'zen' : 'zen.' + mode) : mode; }
function ladderLabel(mode, zen) { const t = mode.toUpperCase(); return zen ? 'ZEN ' + t : t; }

/** Run pacing: RUSH eases from ~202 ms to a 100 ms floor; ZEN stays at the starting pace. */
const Pace = {
  fastest: 100,
  tick(n) {
    const curve = this.fastest + 50 * Math.pow(0.94, n);
    const ease = 1 + 0.35 * Math.max(0, 1 - n / 40);
    return curve * ease;
  },
  tickMs(n, zen) { return zen ? this.zenMs : this.tick(n); },
};
Pace.zenMs = Pace.tick(0);

function runConfig(mode, zen) {
  const rules = mode === 'classic' ? [] : (mode === 'mix' ? ['wrap', 'bricks', 'portal', 'twin'] : [mode]);
  const r = {
    mode, zen: !!zen,
    wrap: rules.includes('wrap'), bricks: rules.includes('bricks'), portal: rules.includes('portal'), twin: rules.includes('twin'),
    mixed: mode === 'mix',
  };
  r.key = ladderKey(mode, r.zen);
  r.label = ladderLabel(mode, r.zen);
  return r;
}
