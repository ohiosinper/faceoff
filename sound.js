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
  const raw = {}, voices = {}, PITCH = { zahi: .93, mahi: .98, kutta: .87, bilai: 1.16 }, talking = {};
  for (const n of ['win', 'hit1', 'hit2', 'hit3', 't1', 't2', 't3', 't4', 't5']) fetch('voice/' + n + '.mp3?v=17').then(r => r.ok ? r.arrayBuffer() : null).then(b => { if (b) { raw[n] = b; if (ac) decode(); } }).catch(() => {});
  function decode() { for (const n in raw) { const b = raw[n]; delete raw[n]; ac.decodeAudioData(b, a => { voices[n] = a; }, () => {}); } }
  function voice(n, who, v = 1, dly = 0) {
    if (!ok() || !voices[n]) return false;
    try {
      if (talking[who]) try { talking[who].stop(); } catch (e) {}
      const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = voices[n]; s.playbackRate.value = n === 'win' ? 1 : PITCH[who] || 1; g.gain.value = 1.5 * v; s.connect(g); g.connect(out); s.start(ac.currentTime + dly); talking[who] = s; return true;
    } catch (e) { return false; }
  }
  const ok = () => ac && ac.state === 'running' && !muted;
  function env(v, at, dur) { const g = ac.createGain(); g.gain.setValueAtTime(Math.max(v, .0002), at); g.gain.exponentialRampToValueAtTime(.0001, at + dur); g.connect(out); return g; }
  function hiss(v, dur, f, q = .7, type = 'lowpass', f2, dly = 0) { const at = ac.currentTime + dly, s = ac.createBufferSource(), b = ac.createBiquadFilter(); s.buffer = noise; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, at); if (f2) b.frequency.exponentialRampToValueAtTime(f2, at + dur); s.connect(b); b.connect(env(v, at, dur)); s.start(at, Math.random() * .4, dur + .05); }
  function tone(v, dur, f, f2, type = 'sine', dly = 0) { const at = ac.currentTime + dly, o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, at); if (f2) o.frequency.exponentialRampToValueAtTime(f2, at + dur); o.connect(env(v, at, dur)); o.start(at); o.stop(at + dur + .02); }
  const S = {
    deagle: v => { hiss(.9 * v, .28, 3800, .6, 'lowpass', 300); tone(.8 * v, .2, 190, 42); tone(.12 * v, .05, 1800, 500, 'square'); },
    revolver: v => { hiss(.75 * v, .2, 5200, .6, 'lowpass', 500); tone(.6 * v, .14, 240, 60); },
    ak47: v => { hiss(.6 * v, .12, 4400, .8, 'lowpass', 600); tone(.5 * v, .09, 170, 60, 'triangle'); },
    sniper: v => { hiss(1.1 * v, .7, 6500, .5, 'lowpass', 180); tone(1 * v, .4, 150, 30); hiss(.25 * v, .9, 900, 1, 'bandpass', 300, .12); hiss(.3 * v, .05, 2600, 4, 'bandpass', 0, .62); hiss(.35 * v, .06, 1800, 4, 'bandpass', 0, .8); },
    reload: v => { hiss(.35 * v, .05, 2200, 5, 'bandpass'); hiss(.4 * v, .06, 1500, 5, 'bandpass', 0, .22); tone(.12 * v, .05, 900, 500, 'square', .22); },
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
    play(n, v = 1) { if (ok() && S[n] && v > .02) try { S[n](Math.min(1.2, v)); } catch (e) {} },
    hush(who) { if (talking[who]) try { talking[who].stop(); } catch (e) {} },
    voice, get voices() { return Object.keys(voices).length; },
    get muted() { return muted; },
    toggle() { muted = !muted; unlock(); if (out) out.gain.value = muted ? 0 : .55; try { localStorage.setItem('bs-mute', muted ? '1' : '0'); } catch (e) {} return muted; }
  };
})();
