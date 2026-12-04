'use strict';
/* Coil web: square-wave sound effects (SoundFX.swift) and the chiptune loops composed in code (Music.swift).
   Menu and game loops are original; the Christmas loops are Coil's own arrangement of the public-domain
   tunes "Jingle Bells" and "Deck the Halls". Everything is synthesised here: no recordings or samples. */

function composerFactory() {
  const SR = 44100;
  const C = [48, false], F = [41, false], G = [43, false], D = [50, false], Dm = [50, true];

  const songs = {
    menu: {
      bpm: 100,
      chords: [[48, false], [45, true], [41, false], [43, false], [48, false], [45, true], [41, false], [43, false]],
      lead: ['E5 _ _ G5 _ _ E5 _', 'C5 _ _ E5 _ D5 C5 _', 'A4 _ _ C5 _ _ F5 _', 'D5 _ _ _ B4 _ _ _',
        'E5 _ _ G5 _ _ C6 _', 'B5 _ A5 _ E5 _ _ _', 'F5 _ E5 _ D5 _ C5 _', 'D5 _ _ _ . . . .'],
      drums: 'light', bass: 'half', intro: 0, bells: false, harmony: [0, 0],
    },
    game: {
      bpm: 150,
      chords: [[45, true], [41, false], [48, false], [43, false], [45, true], [41, false], [48, false], [40, false],
        [38, true], [45, true], [41, false], [43, false], [38, true], [45, true], [40, false], [40, false]],
      lead: ['A4 _ C5 E5 _ D5 C5 B4', 'C5 _ A4 _ F4 . A4 C5', 'E5 _ G5 E5 _ D5 C5 D5', 'B4 _ _ G4 . B4 D5 _',
        'A4 _ C5 E5 _ D5 C5 B4', 'C5 _ A4 _ F5 _ E5 D5', 'E5 _ C5 _ G4 _ C5 E5', 'D5 _ B4 _ G#4 _ B4 _',
        'F5 _ E5 D5 _ A4 _ D5', 'E5 _ _ C5 _ A4 C5 E5', 'F5 _ E5 _ C5 _ A4 _', 'G5 _ F5 E5 _ D5 B4 _',
        'D5 _ F5 _ A5 _ G5 F5', 'E5 _ C5 _ A4 _ C5 E5', 'D5 _ C5 B4 _ G#4 _ B4', 'E5 _ _ _ . . . .'],
      drums: 'full', bass: 'octaves', intro: 0, bells: false, harmony: [0, 0],
    },
  };

  const chorus = ['E5 _ E5 _ E5 _ _ _', 'E5 _ E5 _ E5 _ _ _', 'E5 _ G5 _ C5 _ _ D5', 'E5 _ _ _ _ _ _ _',
    'F5 _ F5 _ F5 _ _ F5', 'F5 _ E5 _ E5 _ E5 E5', 'E5 _ D5 _ D5 _ E5 _', 'D5 _ _ _ G5 _ _ _',
    'E5 _ E5 _ E5 _ _ _', 'E5 _ E5 _ E5 _ _ _', 'E5 _ G5 _ C5 _ _ D5', 'E5 _ _ _ _ _ _ _',
    'F5 _ F5 _ F5 _ _ F5', 'F5 _ E5 _ E5 _ E5 E5', 'G5 _ G5 _ F5 _ D5 _', 'C5 _ _ _ _ _ _ _'];
  const verse = ['G4 _ E5 _ D5 _ C5 _', 'G4 _ _ _ _ _ G4 G4', 'G4 _ E5 _ D5 _ C5 _', 'A4 _ _ _ _ _ _ _',
    'A4 _ F5 _ E5 _ D5 _', 'B4 _ _ _ _ _ _ _', 'G5 _ G5 _ F5 _ D5 _', 'E5 _ _ _ _ _ _ _',
    'G4 _ E5 _ D5 _ C5 _', 'G4 _ _ _ _ _ G4 G4', 'G4 _ E5 _ D5 _ C5 _', 'A4 _ _ _ _ _ _ _',
    'A4 _ F5 _ E5 _ D5 _', 'G5 _ G5 _ G5 _ G5 _', 'A5 _ G5 _ F5 _ D5 _', 'C5 _ _ _ _ _ _ _'];
  const deck = ['G5 _ _ F5 E5 _ D5 _', 'C5 _ D5 _ E5 _ C5 _', 'D5 E5 F5 D5 E5 _ _ D5', 'C5 _ B4 _ C5 _ _ _',
    'G5 _ _ F5 E5 _ D5 _', 'C5 _ D5 _ E5 _ C5 _', 'D5 E5 F5 D5 E5 _ _ D5', 'C5 _ B4 _ C5 _ _ _',
    'D5 _ _ E5 F5 _ D5 _', 'E5 _ _ F5 G5 _ D5 _', 'E5 F#5 G5 _ A5 B5 C6 _', 'B5 _ A5 _ G5 _ _ _',
    'G5 _ _ F5 E5 _ D5 _', 'C5 _ D5 _ E5 _ C5 _', 'A5 A5 A5 A5 G5 _ _ F5', 'E5 _ D5 _ C5 _ _ _'];
  const xmasChords = [C, G, ...[C, C, C, F, Dm, G, G, C, C, C, C, F, Dm, G, G, C],
    ...[C, C, C, C, F, C, D, G, C, C, C, C, F, C, G, C], ...[C, C, C, C, F, C, D, G, C, C, C, C, F, C, G, C],
    ...[C, C, G, C, C, C, G, C, G, C, D, G, C, C, F, C]];
  const xmasLead = ['. . . . . . . .', '. . . . . . . .', ...verse, ...chorus, ...chorus, ...deck];
  songs.xmasGame = { bpm: 150, chords: xmasChords, lead: xmasLead, drums: 'full', bass: 'octaves', intro: 2, bells: true, harmony: [34, 50] };
  songs.xmasMenu = { bpm: 100, chords: xmasChords, lead: xmasLead, drums: 'light', bass: 'half', intro: 2, bells: true, harmony: [34, 50] };

  let noiseState = 0xACE1;
  function noise() {
    const bit = ((noiseState >> 0) ^ (noiseState >> 1)) & 1;
    noiseState = (noiseState >> 1) | (bit << 15);
    return (noiseState & 1) === 0 ? 1 : -1;
  }
  function midiNote(s) {
    const names = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
    const base = names[s[0]];
    if (base == null) return null;
    let rest = s.slice(1), semis = base;
    if (rest[0] === '#') { semis += 1; rest = rest.slice(1); }
    const oct = parseInt(rest, 10);
    return isNaN(oct) ? null : (oct + 1) * 12 + semis;
  }
  const freq = m => 440 * Math.pow(2, (m - 69) / 12);

  function note(out, voice, midi, start, dur, vibrato) {
    const f = freq(midi), s0 = Math.trunc(start * SR), n = Math.trunc((dur + voice.release) * SR);
    let phase = 0;
    for (let k = 0; k < n; k++) {
      const idx = s0 + k;
      if (idx >= out.length) break;
      const t = k / SR;
      let env = t < 0.004 ? t / 0.004 : Math.max(0.7, 1 - (t - 0.004) * 4);
      if (t > dur) env *= Math.max(0, 1 - (t - dur) / voice.release);
      const vib = vibrato && t > 0.18 ? 1 + 0.006 * Math.sin(2 * Math.PI * 5.5 * t) : 1;
      phase += f * vib / SR;
      phase -= Math.floor(phase);
      const v = voice.tri ? 4 * Math.abs(phase - 0.5) - 1 : (phase < voice.duty ? 1 : -1);
      out[idx] += v * env * voice.gain;
    }
  }
  function kick(out, start, gain) {
    const s0 = Math.trunc(start * SR), n = Math.trunc(0.14 * SR);
    let phase = 0;
    for (let k = 0; k < n && s0 + k < out.length; k++) {
      const t = k / SR;
      phase += (45 + 110 * Math.exp(-t * 30)) / SR;
      out[s0 + k] += Math.sin(2 * Math.PI * phase) * gain * Math.exp(-t * 22);
    }
  }
  function snare(out, start, gain) {
    const s0 = Math.trunc(start * SR), n = Math.trunc(0.13 * SR);
    for (let k = 0; k < n && s0 + k < out.length; k++) {
      const t = k / SR;
      const body = Math.sin(2 * Math.PI * 190 * t) * Math.exp(-t * 40) * 0.5;
      out[s0 + k] += (noise() * Math.exp(-t * 26) + body) * gain;
    }
  }
  function bell(out, start, gain) {
    const s0 = Math.trunc(start * SR), n = Math.trunc(0.07 * SR);
    let prev = 0;
    for (let k = 0; k < n && s0 + k < out.length; k++) {
      const t = k / SR, x = noise();
      const env = Math.exp(-t * 55) + 0.6 * (t > 0.018 ? Math.exp(-(t - 0.018) * 70) : 0);
      out[s0 + k] += (x - prev) * 0.5 * gain * env;
      prev = x;
    }
  }
  function hat(out, start, gain) {
    const s0 = Math.trunc(start * SR), n = Math.trunc(0.03 * SR);
    let prev = 0;
    for (let k = 0; k < n && s0 + k < out.length; k++) {
      const t = k / SR, x = noise();
      out[s0 + k] += (x - prev) * 0.5 * gain * Math.exp(-t * 120);
      prev = x;
    }
  }

  function render(track) {
    const song = songs[track];
    const fast = track === 'game' || track === 'xmasGame';
    const eighth = 60 / song.bpm / 2, bar = eighth * 8;
    const out = new Float32Array(Math.trunc(bar * song.chords.length * SR));
    const lead = { duty: 0.25, gain: fast ? 0.05 : 0.045, release: 0.05 };
    const bass = { tri: true, gain: 0.11, release: 0.03 };
    const arp = { duty: 0.125, gain: fast ? 0.018 : 0.016, release: 0.01 };
    const second = { duty: 0.125, gain: 0.03, release: 0.04 };
    song.chords.forEach(([root, minor], b) => {
      const t0 = b * bar, third = minor ? 3 : 4;
      if (song.bass === 'half') {
        note(out, bass, root, t0, bar / 2 - 0.02);
        note(out, bass, root + 7, t0 + bar / 2, bar / 2 - 0.02);
      } else {
        for (let i = 0; i < 8; i++) note(out, bass, root + (i % 2 === 0 ? 0 : 12), t0 + i * eighth, eighth * 0.8);
      }
      if (song.bells) for (let i = 0; i < 8; i++) bell(out, t0 + i * eighth, (i % 2 === 0 ? 0.05 : 0.03) * (fast ? 1 : 0.7));
      if (b < song.intro) return;
      const tones = [root + 24, root + 24 + third, root + 31, root + 36];
      const steps = fast ? 16 : 8, st = bar / steps;
      for (let i = 0; i < steps; i++) note(out, arp, tones[i % 4], t0 + i * st, st * 0.6);
      for (let i = 0; i < 16; i++) {
        const t = t0 + i * bar / 16;
        if (song.drums === 'full') {
          if (i === 0 || i === 8 || i === 10) kick(out, t, 0.16);
          if (i === 4 || i === 12) snare(out, t, 0.07);
          if (i % 2 === 0) hat(out, t, i % 4 === 2 ? 0.035 : 0.02);
        } else {
          if (i === 0) kick(out, t, 0.1);
          if (i % 4 === 2) hat(out, t, 0.018);
        }
      }
      const tokens = song.lead[b].split(' ');
      let i = 0;
      while (i < tokens.length) {
        const midi = midiNote(tokens[i]);
        if (midi == null) { i++; continue; }
        let len = 1;
        while (i + len < tokens.length && tokens[i + len] === '_') len++;
        note(out, lead, midi, t0 + i * eighth, len * eighth - 0.02, len >= 3);
        if (b >= song.harmony[0] && b < song.harmony[1]) note(out, second, midi - 12, t0 + i * eighth, len * eighth - 0.03);
        i += len;
      }
    });
    for (let k = 0; k < out.length; k++) out[k] = Math.tanh(out[k] * 1.4) / 1.4;
    return out;
  }

  return { render, SR };
}
const Composer = composerFactory();

/** Renders music loops off the main thread (the Christmas loops take a while); falls back to a timer. */
const MusicWorker = (() => {
  try {
    const src = 'const Composer=(' + composerFactory.toString() + ')();' +
      'onmessage=e=>{const d=Composer.render(e.data);postMessage({track:e.data,data:d},[d.buffer]);};';
    const url = URL.createObjectURL(new Blob([src], { type: 'text/javascript' }));
    return new Worker(url);
  } catch (e) { return null; }
})();

class Sound {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.musicOn = true;
    this.buffers = {};
    this.music = {};
    this.rendering = {};
    this.wanted = null;
    this.playing = null;
    this.musicNode = null;
  }

  /** Called on the first touch / key press (browsers only allow audio after a gesture). */
  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.sfxGain = this.ctx.createGain(); this.sfxGain.gain.value = 1; this.sfxGain.connect(this.ctx.destination);
    this.musicGain = this.ctx.createGain(); this.musicGain.gain.value = 0.45; this.musicGain.connect(this.ctx.destination);
    const syn = (notes, gain) => this.synth(notes, gain);
    for (let n = 0; n < 8; n++) this.buffers['eat' + n] = syn([[520 + n * 30, 0.05], [780 + n * 40, 0.06]], 0.09);
    this.buffers.coin = syn([[988, 0.05], [1319, 0.12]], 0.09);
    this.buffers.turn = syn([[220, 0.02]], 0.04);
    this.buffers.die = syn([[300, 0.08], [200, 0.1], [120, 0.18]], 0.09);
    this.buffers.levelUp = syn([[523, 0.06], [659, 0.06], [784, 0.1]], 0.09);
    this.buffers.start = syn([[392, 0.05], [523, 0.08]], 0.09);
    this.buffers.ui = syn([[440, 0.025]], 0.035);
    this.ensure('menu');
    this.ensure('game');
  }

  synth(notes, gain) {
    const sr = 44100, total = notes.reduce((a, n) => a + n[1], 0), frames = Math.trunc((total + 0.04) * sr);
    const buf = this.ctx.createBuffer(1, frames, sr), out = buf.getChannelData(0);
    let phase = 0;
    for (let i = 0; i < frames; i++) {
      const t = i / sr;
      let elapsed = 0, f = notes[notes.length - 1][0];
      for (const [nf, d] of notes) { if (t < elapsed + d) { f = nf; break; } elapsed += d; }
      let amp = gain;
      if (t > total - 0.01) amp = Math.max(0, gain * (1 - (t - (total - 0.01)) / 0.04));
      phase += f / sr; if (phase >= 1) phase -= 1;
      out[i] = phase < 0.5 ? amp : -amp;
    }
    return buf;
  }

  play(name, n) {
    if (this.muted || !this.ctx) return;
    const b = this.buffers[name === 'eat' ? 'eat' + (n || 0) : name];
    if (!b) return;
    const s = this.ctx.createBufferSource();
    s.buffer = b; s.connect(this.sfxGain); s.start();
  }

  /** Render a music loop in the background (yields first so the UI stays responsive). */
  ensure(track) {
    if (!this.ctx || this.music[track] || this.rendering[track]) return;
    this.rendering[track] = true;
    const done = data => {
      const buf = this.ctx.createBuffer(1, data.length, Composer.SR);
      buf.getChannelData(0).set(data);
      this.music[track] = buf;
      this.rendering[track] = false;
      this.playing = null;
      this.update();
    };
    if (MusicWorker) {
      if (!this.workerHooked) {
        this.workerHooked = true;
        this.pending = {};
        MusicWorker.onmessage = e => { const f = this.pending[e.data.track]; delete this.pending[e.data.track]; if (f) f(e.data.data); };
        MusicWorker.onerror = () => { /* fall back for anything still waiting */
          const waiting = Object.keys(this.pending); this.pending = {};
          waiting.forEach(t => setTimeout(() => { this.rendering[t] = false; this.musicWorkerFailed = true; this.ensure(t); }, 0));
        };
      }
      if (!this.musicWorkerFailed) { this.pending[track] = done; MusicWorker.postMessage(track); return; }
    }
    setTimeout(() => done(Composer.render(track)), 30);
  }

  setMusic(track) { if (track !== this.wanted) { this.wanted = track; this.update(); } }

  update() {
    if (!this.ctx) return;
    const target = this.musicOn ? this.wanted : null;
    if (target && target.startsWith('xmas')) {
      this.ensure(target);
      this.ensure(target === 'xmasMenu' ? 'xmasGame' : 'xmasMenu');
    }
    const plain = target === 'xmasMenu' ? 'menu' : (target === 'xmasGame' ? 'game' : target);
    const buf = target ? (this.music[target] || this.music[plain]) : null;
    const key = buf ? (this.music[target] ? target : plain) : null;
    if (key === this.playing) return;
    if (this.musicNode) { try { this.musicNode.stop(); } catch (e) { /* already stopped */ } this.musicNode = null; }
    this.playing = null;
    if (!buf) return;
    const s = this.ctx.createBufferSource();
    s.buffer = buf; s.loop = true; s.connect(this.musicGain); s.start();
    this.musicNode = s;
    this.playing = key;
  }

  suspend(on) { if (this.ctx) { if (on) this.ctx.suspend(); else this.ctx.resume(); } }
}
