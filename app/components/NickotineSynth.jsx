"use client";

import { useEffect, useRef, useState } from "react";
import { AudioLines, ChevronDown, CircleHelp, Disc3, Download, Headphones, KeyboardMusic, Play, Power, RotateCcw, Save, SlidersHorizontal, Sparkles, Square, Waves } from "lucide-react";
import "./nickotine-synth.css";

const PRESETS = {
  "Neon Glass": { wave: "sawtooth", cutoff: 4200, resonance: 3, attack: 0.02, decay: 0.28, sustain: 0.68, release: 0.42, octave: 0, detune: 7, reverb: 0.18 },
  "Midnight Bass": { wave: "square", cutoff: 780, resonance: 8, attack: 0.005, decay: 0.22, sustain: 0.42, release: 0.16, octave: -1, detune: 2, reverb: 0.04 },
  "Aurora Pad": { wave: "triangle", cutoff: 2600, resonance: 2, attack: 0.8, decay: 1.4, sustain: 0.82, release: 2.2, octave: 0, detune: 14, reverb: 0.42 },
  "Digital Pluck": { wave: "sawtooth", cutoff: 5400, resonance: 5, attack: 0.002, decay: 0.48, sustain: 0.08, release: 0.3, octave: 1, detune: 4, reverb: 0.12 }
};
const NOTES = ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"];
const KEYMAP = ["a","w","s","e","d","f","t","g","y","h","u","j","k","o","l","p",";"];

export default function NickotineSynth() {
  const [preset, setPreset] = useState("Neon Glass");
  const [params, setParams] = useState(PRESETS["Neon Glass"]);
  const [playing, setPlaying] = useState(false);
  const [master, setMaster] = useState(72);
  const [activeNotes, setActiveNotes] = useState([]);
  const audio = useRef(null);
  const voices = useRef(new Map());
  const masterGain = useRef(null);
  const filterRef = useRef(null);
  const reverbRef = useRef(null);
  const paramsRef = useRef(params);
  paramsRef.current = params;

  function ensureAudio() {
    if (audio.current) {
      if (audio.current.state === "suspended") audio.current.resume();
      return audio.current;
    }
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const masterNode = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    const convolver = ctx.createConvolver();
    const wet = ctx.createGain();
    const dry = ctx.createGain();
    const merger = ctx.createGain();
    const impulse = ctx.createBuffer(2, ctx.sampleRate * 1.8, ctx.sampleRate);
    for (let channel = 0; channel < 2; channel++) {
      const data = impulse.getChannelData(channel);
      for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / data.length, 2.8);
    }
    convolver.buffer = impulse;
    filter.type = "lowpass";
    filter.connect(dry);
    filter.connect(convolver);
    convolver.connect(wet);
    dry.connect(merger);
    wet.connect(merger);
    merger.connect(masterNode);
    masterNode.connect(ctx.destination);
    masterNode.gain.value = master / 100;
    wet.gain.value = paramsRef.current.reverb;
    dry.gain.value = 1;
    filter.frequency.value = paramsRef.current.cutoff;
    filter.Q.value = paramsRef.current.resonance;
    audio.current = ctx;
    masterGain.current = masterNode;
    filterRef.current = filter;
    reverbRef.current = wet;
    return ctx;
  }

  function noteOn(note, velocity = 0.82) {
    const ctx = ensureAudio();
    noteOff(note);
    const p = paramsRef.current;
    const base = 440 * Math.pow(2, (note - 69 + p.octave * 12) / 12);
    const amp = ctx.createGain();
    const oscA = ctx.createOscillator();
    const oscB = ctx.createOscillator();
    const voiceGain = ctx.createGain();
    oscA.type = p.wave;
    oscB.type = p.wave;
    oscA.frequency.value = base;
    oscB.frequency.value = base;
    oscA.detune.value = -p.detune;
    oscB.detune.value = p.detune;
    voiceGain.gain.value = 0.5;
    amp.gain.setValueAtTime(0.0001, ctx.currentTime);
    amp.gain.linearRampToValueAtTime(Math.max(0.0001, velocity), ctx.currentTime + p.attack);
    amp.gain.linearRampToValueAtTime(Math.max(0.0001, velocity * p.sustain), ctx.currentTime + p.attack + p.decay);
    oscA.connect(voiceGain);
    oscB.connect(voiceGain);
    voiceGain.connect(amp);
    amp.connect(filterRef.current || ctx.destination);
    oscA.start();
    oscB.start();
    voices.current.set(note, { oscA, oscB, amp, voiceGain });
    setActiveNotes((old) => old.includes(note) ? old : [...old, note]);
    setPlaying(true);
  }

  function noteOff(note) {
    const voice = voices.current.get(note);
    if (!voice || !audio.current) return;
    const ctx = audio.current;
    const release = paramsRef.current.release;
    voice.amp.gain.cancelScheduledValues(ctx.currentTime);
    voice.amp.gain.setTargetAtTime(0.0001, ctx.currentTime, Math.max(0.015, release / 5));
    const end = ctx.currentTime + Math.max(0.08, release);
    voice.oscA.stop(end);
    voice.oscB.stop(end);
    voices.current.delete(note);
    setActiveNotes((old) => old.filter((n) => n !== note));
    if (voices.current.size === 0) setPlaying(false);
  }

  function update(key, value) {
    const next = { ...paramsRef.current, [key]: value };
    paramsRef.current = next;
    setParams(next);
    if (key === "cutoff" && filterRef.current) filterRef.current.frequency.setTargetAtTime(value, audio.current.currentTime, 0.025);
    if (key === "resonance" && filterRef.current) filterRef.current.Q.setTargetAtTime(value, audio.current.currentTime, 0.025);
    if (key === "reverb" && reverbRef.current) reverbRef.current.gain.setTargetAtTime(value, audio.current.currentTime, 0.025);
  }

  function loadPreset(name) {
    setPreset(name);
    setParams(PRESETS[name]);
    paramsRef.current = PRESETS[name];
    if (filterRef.current) {
      filterRef.current.frequency.setTargetAtTime(PRESETS[name].cutoff, audio.current.currentTime, 0.03);
      filterRef.current.Q.setTargetAtTime(PRESETS[name].resonance, audio.current.currentTime, 0.03);
      reverbRef.current.gain.setTargetAtTime(PRESETS[name].reverb, audio.current.currentTime, 0.03);
    }
  }

  useEffect(() => {
    function down(e) {
      if (e.repeat || e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
      const index = KEYMAP.indexOf(e.key.toLowerCase());
      if (index >= 0) noteOn(60 + index);
    }
    function up(e) {
      const index = KEYMAP.indexOf(e.key.toLowerCase());
      if (index >= 0) noteOff(60 + index);
    }
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      voices.current.forEach((v) => { try { v.oscA.stop(); v.oscB.stop(); } catch {} });
      if (audio.current) audio.current.close();
    };
  }, []);

  function exportPreset() {
    const blob = new Blob([JSON.stringify({ name: preset, parameters: params }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "nickotine-" + preset.toLowerCase().replaceAll(" ", "-") + ".json"; a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="nickotine">
      <header className="ns-topbar">
        <div className="ns-brand"><span className="ns-logo"><Waves size={21} /></span><div><strong>NICK'OTINE-SYNTH</strong><small>DUAL OSCILLATOR SOUND LAB <i>•</i> v0.1</small></div></div>
        <div className="ns-top-actions"><span className="ns-live"><i /> AUDIO ENGINE ON DEMAND</span><button title="Help"><CircleHelp size={16} /></button><button title="Export preset" onClick={exportPreset}><Download size={16} /></button></div>
      </header>
      <div className="ns-toolbar"><div className="ns-preset"><span>PRESET</span><select value={preset} onChange={(e) => loadPreset(e.target.value)}>{Object.keys(PRESETS).map((name) => <option key={name}>{name}</option>)}</select><ChevronDown size={13} /></div><button onClick={() => loadPreset("Neon Glass")}><RotateCcw size={13} /> INIT</button><button onClick={exportPreset}><Save size={13} /> EXPORT PRESET</button><span className="ns-toolbar-spacer" /><span className="ns-mode"><Sparkles size={13} /> EASY MODE</span></div>
      <main className="ns-main">
        <section className="ns-hero">
          <div className="ns-section-head"><div><span className="ns-eyebrow">01 / OSCILLATORS</span><h2>Shape your sound.</h2></div><span className="ns-chip"><Disc3 size={12} /> 2 OSC UNISON</span></div>
          <div className="ns-osc-card">
            <div className="ns-wave-display"><div className="ns-wave-grid" /><svg viewBox="0 0 800 180" preserveAspectRatio="none" aria-label="Oscillator waveform"><defs><linearGradient id="nsWave" x1="0" x2="1"><stop offset="0%" stopColor="#55d7ed" /><stop offset="100%" stopColor="#9b8cff" /></linearGradient></defs><path d={params.wave === "sine" ? "M0 90 C50 0 150 0 200 90 S350 180 400 90 S550 0 600 90 S750 180 800 90" : params.wave === "square" ? "M0 130 L0 40 L200 40 L200 130 L400 130 L400 40 L600 40 L600 130 L800 130" : params.wave === "triangle" ? "M0 130 L100 40 L200 130 L300 40 L400 130 L500 40 L600 130 L700 40 L800 130" : "M0 130 L55 35 L90 110 L145 25 L190 130 L245 38 L290 115 L345 22 L390 130 L445 35 L490 110 L545 25 L590 130 L645 38 L690 115 L745 22 L800 130"} fill="none" stroke="url(#nsWave)" strokeWidth="3" vectorEffect="non-scaling-stroke" /></svg><div className="ns-wave-label"><span>OSC A + B</span><span>WAVEFORM MODE</span></div></div>
            <div className="ns-osc-controls"><label>WAVEFORM<select value={params.wave} onChange={(e) => update("wave", e.target.value)}><option value="sawtooth">Sawtooth</option><option value="square">Square</option><option value="triangle">Triangle</option><option value="sine">Sine</option></select></label><label>OCTAVE<select value={params.octave} onChange={(e) => update("octave", Number(e.target.value))}><option value="-2">-2</option><option value="-1">-1</option><option value="0">0</option><option value="1">+1</option><option value="2">+2</option></select></label><div className="ns-knob-control"><span>UNISON DETUNE</span><input type="range" min="0" max="35" value={params.detune} onChange={(e) => update("detune", Number(e.target.value))} /><b>{params.detune} ct</b></div><div className="ns-knob-control"><span>MASTER LEVEL</span><input type="range" min="0" max="100" value={master} onChange={(e) => { setMaster(Number(e.target.value)); if (masterGain.current && audio.current) masterGain.current.gain.setTargetAtTime(Number(e.target.value) / 100, audio.current.currentTime, 0.02); }} /><b>{master}%</b></div></div>
          </div>
        </section>
        <div className="ns-module-grid">
          <section className="ns-module"><div className="ns-section-head"><div><span className="ns-eyebrow">02 / FILTER</span><h3>Filter & tone</h3></div><SlidersHorizontal size={17} /></div><div className="ns-slider"><div><span>CUTOFF</span><b>{Math.round(params.cutoff).toLocaleString()} Hz</b></div><input type="range" min="100" max="12000" step="10" value={params.cutoff} onChange={(e) => update("cutoff", Number(e.target.value))} /></div><div className="ns-slider"><div><span>RESONANCE</span><b>{params.resonance.toFixed(1)}</b></div><input type="range" min="0.1" max="18" step="0.1" value={params.resonance} onChange={(e) => update("resonance", Number(e.target.value))} /></div><div className="ns-filter-visual"><div style={{ height: (100 - params.cutoff / 12000 * 80) + "%" }} /><span>LOW PASS 24 dB</span></div></section>
          <section className="ns-module"><div className="ns-section-head"><div><span className="ns-eyebrow">03 / ENVELOPE</span><h3>Amplitude ADSR</h3></div><AudioLines size={17} /></div>{[["attack","ATTACK",0,2,0.01,"s"],["decay","DECAY",0,3,0.01,"s"],["sustain","SUSTAIN",0,1,0.01,"%"],["release","RELEASE",0,4,0.01,"s"]].map(([key,label,min,max,step,unit]) => <div className="ns-slider" key={key}><div><span>{label}</span><b>{key === "sustain" ? Math.round(params[key] * 100) : params[key].toFixed(2)}{unit}</b></div><input type="range" min={min} max={max} step={step} value={params[key]} onChange={(e) => update(key, Number(e.target.value))} /></div>)}</section>
          <section className="ns-module ns-effects"><div className="ns-section-head"><div><span className="ns-eyebrow">04 / FX BUS</span><h3>Space & texture</h3></div><Headphones size={17} /></div><div className="ns-slider"><div><span>CONVOLUTION REVERB</span><b>{Math.round(params.reverb * 100)}%</b></div><input type="range" min="0" max="0.8" step="0.01" value={params.reverb} onChange={(e) => update("reverb", Number(e.target.value))} /></div><div className="ns-fx-tags"><span>REVERB</span><span>STEREO</span><span>UNISON</span></div></section>
        </div>
        <section className="ns-keyboard"><div className="ns-section-head"><div><span className="ns-eyebrow">05 / PERFORMANCE</span><h3>Play the instrument</h3></div><span className="ns-chip"><KeyboardMusic size={12} /> QWERTY + TOUCH READY</span></div><div className="ns-keys">{Array.from({ length: 17 }, (_, i) => { const note = 60 + i; const black = [1,3,6,8,10,13,15].includes(i); return <button key={note} className={(black ? "ns-black" : "ns-white") + (activeNotes.includes(note) ? " ns-key-active" : "")} onPointerDown={(e) => { e.preventDefault(); noteOn(note); }} onPointerUp={() => noteOff(note)} onPointerLeave={() => noteOff(note)} onPointerCancel={() => noteOff(note)} aria-label={NOTES[note % 12] + " " + (Math.floor(note / 12) - 1)}>{!black && <span>{NOTES[note % 12]}</span>}</button>; })}</div><p className="ns-hint"><Power size={12} /> Tap a key or use your keyboard: A W S E D F T G Y H U J K O L P ;</p></section>
      </main>
      <footer className="ns-footer"><span><i /> ENGINE IDLE / ON DEMAND</span><span>44.1 kHz <b>•</b> POLYPHONIC <b>•</b> 2 OSCILLATORS</span><span>NICK'OTINE-SYNTH <b>—</b> A KINGMAIM CREATION</span></footer>
    </div>
  );
}
