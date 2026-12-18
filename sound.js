// All sounds are synthesised, so there are no audio files to load.
const Snd = (() => {
  let ac, out, noise, muted = false;
  try { muted = localStorage.getItem('bs-mute') === '1'; } catch (e) {}
  function unlock() {
    if (!ac) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      ac = new AC(); out = ac.createGain(); out.gain.value = muted ? 0 : .55;
      const comp = ac.createDynamicsCompressor(); out.connect(comp); comp.connect(ac.destination);
      noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ac.state !== 'running') ac.resume().catch(() => {});
    decode();
  }
  // Bangla voice lines. One recording per line; each fighter plays it at their own pitch.
  const raw = {}, voices = {}, PITCH = { zahi: .88, mahi: .97, aunty: 1.1, manik: .92, kutta: .84, bilai: 1.2 }, talking = {};
  for (const n of ['win', 'hit1', 'hit2', 'hit3', 't1', 't2', 't3', 't4', 't5', 't6', 't7', 'huh', 'lose']) fetch('voice/' + n + '.mp3?v=25').then(r => r.ok ? r.arrayBuffer() : null).then(b => { if (b) { raw[n] = b; if (ac) decode(); } }).catch(() => {});
  function decode() { for (const n in raw) { const b = raw[n]; delete raw[n]; ac.decodeAudioData(b, a => { voices[n] = a; }, () => {}); } }
  // each fighter's voice gets its own colour, and some put a sound of their own before a taunt
  const lfo = (hz, depth, to, at) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = hz; g.gain.value = depth; o.connect(g); g.connect(to); o.start(at); o.stop(at + 6); };
  const filt = (type, f, gain, q = .8) => { const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.gain.value = gain; b.Q.value = q; return b; };
  const chain = (src, ...ns) => { let p = src; for (const x of ns) { p.connect(x); p = x; } return p; };
  const STYLE = {
    zahi: (s, at) => { const m = ac.createGain(), d = ac.createDelay(), e = ac.createGain(); d.delayTime.value = .1; e.gain.value = .25; const f = chain(s, filt('lowshelf', 280, 6)); f.connect(m); f.connect(d); d.connect(e); e.connect(m); return m; },  // deep and smooth
    mahi: (s, at) => { lfo(5.5, .04, s.playbackRate, at); return chain(s, filt('lowpass', 2900, 0), filt('peaking', 450, 3)); },  // wobbly, sad
    aunty: (s, at) => chain(s, filt('highshelf', 2400, 7), filt('peaking', 1150, 3)),  // bright and shrill
    kutta: (s, at) => { const w = ac.createWaveShaper(), c = new Float32Array(512); for (let i = 0; i < 512; i++) { const x = i / 255.5 - 1; c[i] = Math.tanh(3.2 * x); } w.curve = c; return chain(s, filt('peaking', 300, 5), w, filt('lowpass', 3200, 0)); },  // rough growl
    manik: (s, at) => { lfo(7, .07, s.playbackRate, at); return chain(s, filt('peaking', 900, 4)); },  // bleating
    bilai: (s, at) => { const t = ac.createGain(); t.gain.value = .7; s.connect(t); lfo(10, .32, t.gain, at); return t; },  // shaking with fear
  };
  function meow(at, v) {
    const o = ac.createOscillator(), a = filt('bandpass', 900, 0, 4), b = filt('bandpass', 2500, 0, 5), g = ac.createGain(), d = .55;
    o.type = 'sawtooth'; o.frequency.setValueAtTime(520, at); o.frequency.linearRampToValueAtTime(820, at + .18); o.frequency.linearRampToValueAtTime(600, at + d);
    a.frequency.setValueAtTime(650, at); a.frequency.linearRampToValueAtTime(1400, at + .2); a.frequency.linearRampToValueAtTime(750, at + d);
    g.gain.setValueAtTime(.0001, at); g.gain.exponentialRampToValueAtTime(.9 * v, at + .05); g.gain.setValueAtTime(.9 * v, at + .3); g.gain.exponentialRampToValueAtTime(.0001, at + d);
    o.connect(a); o.connect(b); a.connect(g); b.connect(g); g.connect(out); o.start(at); o.stop(at + d + .05); return d + .05;
  }
  function bark(at, v) {
    for (const t0 of [0, .22]) {
      const t = at + t0, o = ac.createOscillator(), f = filt('bandpass', 950, 0, 1.6), g = ac.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(560, t); o.frequency.exponentialRampToValueAtTime(230, t + .14);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(1.1 * v, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + .16); o.connect(f); f.connect(g); g.connect(out); o.start(t); o.stop(t + .2);
      hiss(.5 * v, .08, 1400, 1.2, 'bandpass', 0, t - ac.currentTime);
    }
    return .42;
  }
  function huh(at, v) { if (!voices.huh) return 0; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = voices.huh; g.gain.value = 1.5 * v; chain(s, filt('highshelf', 2400, 5), g).connect(out); s.start(at); return voices.huh.duration + .08; }
  function bleat(at, v) {
    const o = ac.createOscillator(), f = filt('bandpass', 1100, 0, 2), g = ac.createGain(), d = .6; o.type = 'sawtooth'; o.frequency.setValueAtTime(420, at); o.frequency.linearRampToValueAtTime(380, at + d);
    lfo(12, 30, o.frequency, at); g.gain.setValueAtTime(.0001, at); g.gain.exponentialRampToValueAtTime(.8 * v, at + .05); g.gain.setValueAtTime(.8 * v, at + .4); g.gain.exponentialRampToValueAtTime(.0001, at + d);
    o.connect(f); f.connect(g); g.connect(out); o.start(at); o.stop(at + d + .05); return d + .05;
  }
  const BEFORE = { bilai: meow, kutta: bark, aunty: huh, manik: bleat };
  function voice(n, who, v = 1, dly = 0) {
    if (!ok() || !voices[n]) return false;
    try {
      if (talking[who]) try { talking[who].stop(); } catch (e) {}
      let at = ac.currentTime + dly; if (/^t\d$/.test(n) && BEFORE[who]) at += BEFORE[who](at, v);
      const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = voices[n]; s.playbackRate.value = n === 'win' ? 1 : PITCH[who] || 1; g.gain.value = 1.5 * v;
      (STYLE[who] && n !== 'win' ? STYLE[who](s, at) : s).connect(g); g.connect(out); s.start(at); talking[who] = s; return true;
    } catch (e) { return false; }
  }

  const ok = () => ac && ac.state === 'running' && !muted;
  function env(v, at, dur) { const g = ac.createGain(); g.gain.setValueAtTime(Math.max(v, .0002), at); g.gain.exponentialRampToValueAtTime(.0001, at + dur); g.connect(out); return g; }
  function hiss(v, dur, f, q = .7, type = 'lowpass', f2, dly = 0) { const at = ac.currentTime + dly, s = ac.createBufferSource(), b = ac.createBiquadFilter(); s.buffer = noise; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, at); if (f2) b.frequency.exponentialRampToValueAtTime(f2, at + dur); s.connect(b); b.connect(env(v, at, dur)); s.start(at, Math.random() * .4, dur + .05); }
  function tone(v, dur, f, f2, type = 'sine', dly = 0) { const at = ac.currentTime + dly, o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, at); if (f2) o.frequency.exponentialRampToValueAtTime(f2, at + dur); o.connect(env(v, at, dur)); o.start(at); o.stop(at + dur + .02); }
  const S = {
    // each shot: a sharp crack, the bang itself, a low thump, then the gun's own mechanics or echo
    deagle: v => { hiss(.7 * v, .035, 4200, 1.2, 'bandpass'); hiss(1.15 * v, .42, 2600, .7, 'lowpass', 160); tone(1.05 * v, .3, 125, 38); tone(.35 * v, .08, 70, 45, 'square'); hiss(.22 * v, .6, 650, 1.4, 'bandpass', 260, .06); },
    revolver: v => { hiss(.6 * v, .025, 5600, 1.4, 'bandpass'); hiss(.85 * v, .24, 4600, .7, 'lowpass', 420); tone(.65 * v, .16, 185, 62); tone(.1 * v, .22, 2150, 2080, 'triangle', .01); tone(.12 * v, .03, 950, 620, 'square', .13); },
    ak47: v => { hiss(.55 * v, .022, 3100, 1.5, 'bandpass'); hiss(.8 * v, .11, 3600, .8, 'lowpass', 520); tone(.7 * v, .085, 145, 52, 'triangle'); hiss(.16 * v, .045, 1900, 3, 'bandpass', 0, .045); },
    sniper: v => { hiss(.9 * v, .04, 7000, 1, 'bandpass'); hiss(1.3 * v, .85, 6200, .5, 'lowpass', 140); tone(1.15 * v, .55, 112, 28); hiss(.32 * v, .9, 760, 1.2, 'bandpass', 300, .16); hiss(.16 * v, .7, 620, 1.2, 'bandpass', 250, .48);
      hiss(.32 * v, .05, 2400, 4, 'bandpass', 0, .72); tone(.12 * v, .04, 1300, 800, 'square', .72); hiss(.38 * v, .09, 1700, 3, 'bandpass', 1200, .86); tone(.14 * v, .04, 1100, 700, 'square', .98); },
    uzi: v => { hiss(.45 * v, .018, 3600, 1.6, 'bandpass'); hiss(.6 * v, .07, 4200, .8, 'lowpass', 700); tone(.45 * v, .06, 190, 80, 'triangle'); hiss(.12 * v, .03, 2600, 3, 'bandpass', 0, .03); },
    m14: v => { hiss(.75 * v, .03, 4800, 1.2, 'bandpass'); hiss(1 * v, .3, 4400, .6, 'lowpass', 260); tone(.9 * v, .22, 135, 40); hiss(.24 * v, .45, 700, 1.3, 'bandpass', 280, .08); hiss(.2 * v, .04, 2600, 4, 'bandpass', 0, .14); },
    shotgun: v => { hiss(1.2 * v, .05, 2200, .8, 'bandpass'); hiss(1.25 * v, .5, 2000, .6, 'lowpass', 120); tone(1.2 * v, .32, 95, 32); tone(.4 * v, .1, 60, 40, 'square'); hiss(.3 * v, .7, 520, 1.2, 'bandpass', 200, .06);
      hiss(.5 * v, .08, 1700, 2.5, 'bandpass', 900, .38); tone(.18 * v, .04, 900, 600, 'square', .4); hiss(.55 * v, .07, 1300, 2.5, 'bandpass', 2400, .52); tone(.2 * v, .04, 1300, 800, 'square', .58); },
    // reloads follow each gun's own steps and timing
    reload: (v, id) => {
      const tink = (d, f) => tone(.1 * v, .07, f, f * .97, 'triangle', d), clk = (d, f = 1400) => { hiss(.35 * v, .03, 3200, 4, 'bandpass', 0, d); tone(.16 * v, .03, f, f * .6, 'square', d); };
      const out = d => { clk(d, 1100); hiss(.3 * v, .12, 1600, 2, 'bandpass', 900, d + .02); }, inn = d => { tone(.45 * v, .07, 230, 120, 'triangle', d); hiss(.4 * v, .06, 1300, 2, 'bandpass', 0, d); clk(d + .05, 1500); };
      const rack = (d, back = .1) => { hiss(.42 * v, .09, 3000, 2, 'bandpass', 1400, d); clk(d + .02, 1300); hiss(.48 * v, .07, 2400, 2, 'bandpass', 3400, d + back); clk(d + back + .04, 1700); };
      if (id === 'revolver') { clk(0, 900); [.22, .28, .33, .37, .41, .5].forEach((d, i) => tink(d, 3000 + i * 260)); [.75, .9, 1.05, 1.2, 1.32, 1.44].forEach(d => clk(d, 1800)); clk(1.62, 1000); tone(.2 * v, .06, 500, 300, 'triangle', 1.64); }
      else if (id === 'sniper') { clk(0, 900); hiss(.4 * v, .14, 1900, 2, 'bandpass', 1100, .05); [.55, .85, 1.15, 1.45].forEach(d => { clk(d, 1600); tone(.18 * v, .05, 380, 220, 'triangle', d); }); hiss(.4 * v, .12, 1500, 2, 'bandpass', 2600, 1.85); clk(2.02, 1100); }
      else if (id === 'ak47') { out(0); hiss(.18 * v, .05, 5000, 2, 'bandpass', 0, .15); inn(.95); rack(1.62, .14); }
      else if (id === 'uzi') { out(0); inn(.65); rack(1.2, .09); }
      else if (id === 'm14') { out(0); inn(.9); rack(1.55, .16); }
      else if (id === 'shotgun') { [.15, .5, .85, 1.2, 1.55, 1.9].forEach(d => { clk(d, 1200); tone(.3 * v, .06, 260, 150, 'triangle', d + .02); }); rack(2.12, .14); }
      else { out(0); inn(.72); rack(1.1, .1); }
    },
    ready: v => { hiss(.45 * v, .05, 3000, 5, 'bandpass'); tone(.12 * v, .05, 1400, 900, 'square', .03); },
    empty: v => tone(.15 * v, .04, 1100, 700, 'square'),
    step: v => hiss(.16 * v, .06, 500, 1),
    jump: v => tone(.2 * v, .16, 240, 520, 'sine'),
    land: v => { hiss(.3 * v, .09, 420, 1); tone(.2 * v, .08, 110, 60); },
    cover: v => { hiss(.3 * v, .08, 1600, 2, 'bandpass'); tone(.18 * v, .07, 320, 140, 'triangle'); },
    tick: v => tone(.3 * v, .07, 950, 1250, 'square'),
    head: v => { tone(.35 * v, .35, 1760, 1740, 'triangle'); tone(.3 * v, .45, 2637, 2620, 'sine', .05); },
    hurt: v => { tone(.7 * v, .18, 160, 55, 'triangle'); hiss(.4 * v, .1, 900, 1); },
    zahi: v => tone(.22 * v, .22, 190, 105, 'sawtooth'), mahi: v => tone(.22 * v, .2, 250, 140, 'sawtooth'),
    aunty: v => { tone(.24 * v, .2, 880, 1180, 'sawtooth'); tone(.2 * v, .16, 1250, 620, 'sawtooth', .12); },
    manik: v => { [0, .07, .14, .21].forEach((d, i) => tone(.26 * v, .09, 430 - i * 20, 400 - i * 25, 'sawtooth', d)); },
    kutta: v => { tone(.3 * v, .1, 620, 260, 'sawtooth'); tone(.3 * v, .12, 560, 210, 'sawtooth', .13); },
    bilai: v => { tone(.22 * v, .16, 620, 1050, 'sawtooth'); tone(.22 * v, .28, 1050, 480, 'sawtooth', .14); },
    beep: v => tone(.28 * v, .12, 620, 620, 'square'), go: v => tone(.32 * v, .45, 1040, 1040, 'square'),
    click: v => { tone(.42 * v, .05, 1250, 820, 'square'); tone(.3 * v, .07, 260, 170, 'triangle'); hiss(.22 * v, .03, 3500, 2, 'bandpass'); },
    key: v => { tone(.2 * v, .03, 1700, 1300, 'square'); hiss(.14 * v, .02, 4200, 3, 'bandpass'); },
    heart: v => { tone(.5 * v, .12, 70, 45); tone(.4 * v, .12, 64, 42, 'sine', .18); },
    scope: v => tone(.12 * v, .08, 1300, 1900, 'sine'),
    win: v => { [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => { tone(.24 * v, .3, f, f, 'square', i * .13); tone(.2 * v, .35, f / 2, f / 2, 'triangle', i * .13); }); },
    lose: v => [440, 415, 370, 311].forEach((f, i) => tone(.24 * v, .42, f, f * .95, 'triangle', i * .28)),
  };
  addEventListener('pointerdown', unlock, true); addEventListener('keydown', unlock, true); addEventListener('touchend', unlock, true);
  return {
    play(n, v = 1, x) { if (ok() && S[n] && v > .02) try { S[n](Math.min(1.2, v), x); } catch (e) {} },
    hush(who) { if (talking[who]) try { talking[who].stop(); } catch (e) {} },
    voice, get voices() { return Object.keys(voices).length; },
    get muted() { return muted; },
    toggle() { muted = !muted; unlock(); if (out) out.gain.value = muted ? 0 : .55; try { localStorage.setItem('bs-mute', muted ? '1' : '0'); } catch (e) {} return muted; }
  };
})();
