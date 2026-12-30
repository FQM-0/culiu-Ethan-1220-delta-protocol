/* ============================================================
   DELTA PROTOCOL — script.js
   A single-player tactical extraction FPS built on Three.js r160.
   ============================================================ */
import * as THREE from './vendor/three.module.js';
import { GLTFLoader } from './vendor/loaders/GLTFLoader.js';
import { clone as cloneSkeleton } from './vendor/utils/SkeletonUtils.js';
import { RoomEnvironment } from './vendor/environments/RoomEnvironment.js';

/* ============================================================
   01 · DOM HELPERS & UTILITIES
   ============================================================ */
const $ = (id) => document.getElementById(id);
const deg = (d) => d * Math.PI / 180;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const damp = (cur, target, lambda, dt) => lerp(cur, target, 1 - Math.exp(-lambda * dt));
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const money = (n) => '$' + Math.round(n).toLocaleString('en-US');
const fmtTime = (sec) => {
  const s = Math.max(0, Math.ceil(sec));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};
const shortAngle = (a) => {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
};
const UP = new THREE.Vector3(0, 1, 0);
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();
const _v4 = new THREE.Vector3();

const D = {
  app: $('app'), canvas: $('game'), fx: $('fxCanvas'),
  dmgVignette: $('dmgVignette'), lowHp: $('lowHp'), flash: $('flash'),
  hud: $('hud'), minimap: $('minimap'), compass: $('compass'), bearingVal: $('bearingVal'),
  timerVal: $('timerVal'), haulVal: $('haulVal'), killsVal: $('killsVal'), muteBtn: $('muteBtn'),
  missionPanel: $('missionPanel'), contractStatus: $('contractStatus'),
  objDrive: $('objDrive'), objDriveSub: $('objDriveSub'), objDriveState: $('objDriveState'),
  objExfil: $('objExfil'), objExfilSub: $('objExfilSub'), objExfilState: $('objExfilState'),
  missionHint: $('missionHint'), killfeed: $('killfeed'), toasts: $('toasts'),
  crosshair: $('crosshair'), hitmarker: $('hitmarker'),
  interact: $('interact'), interactLabel: $('interactLabel'), interactSub: $('interactSub'), interactPct: $('interactPct'), interactFill: $('interactFill'),
  stanceVal: $('stanceVal'), hpFill: $('hpFill'), hpVal: $('hpVal'), armorFill: $('armorFill'), armorVal: $('armorVal'),
  stamFill: $('stamFill'), stamVal: $('stamVal'), medVal: $('medVal'), lightVal: $('lightVal'),
  weaponPanel: $('weaponPanel'), weaponClass: $('weaponClass'), fireMode: $('fireMode'), weaponName: $('weaponName'), weaponRole: $('weaponRole'),
  ammoVal: $('ammoVal'), reserveVal: $('reserveVal'), ammoPips: $('ammoPips'), reloadFill: $('reloadFill'), swapHint: $('swapHint'), fragVal: $('fragVal'),
  startScreen: $('startScreen'), deployBtn: $('deployBtn'), stashCredits: $('stashCredits'), stashExtracts: $('stashExtracts'), stashRaids: $('stashRaids'), stashBest: $('stashBest'),
  pauseScreen: $('pauseScreen'), resumeBtn: $('resumeBtn'), abandonBtn: $('abandonBtn'),
  resultScreen: $('resultScreen'), resultKicker: $('resultKicker'), resultTag: $('resultTag'), resultTitle: $('resultTitle'), resultDesc: $('resultDesc'), resultRating: $('resultRating'),
  statTime: $('statTime'), statKills: $('statKills'), statAccuracy: $('statAccuracy'), statCaches: $('statCaches'), statLoot: $('statLoot'), statPayout: $('statPayout'),
  manifestTitle: $('manifestTitle'), manifestTotal: $('manifestTotal'), manifestList: $('manifestList'), redeployBtn: $('redeployBtn'), menuBtn: $('menuBtn'),
  loader: $('loader'), loaderFill: $('loaderFill'), loaderText: $('loaderText'), loaderPct: $('loaderPct'),
};

/* ============================================================
   02 · GAME DATA
   ============================================================ */
const SAVE_KEY = 'delta_protocol_save_v1';
const BOUNDS = { minX: -5.9, maxX: 41.25, minZ: -5.5, maxZ: 37.8 };
const SPAWN = { x: 5.0, z: 35.2, yaw: 0.04 };
const LZ = { x: 32.4, z: 31.7, r: 2.85 };
const LZ_TOTAL = 7;
const SENS = 0.00205;

const CFG = {
  raidTime: 720,
  exfilHold: 4.6,
  radius: 0.42,
  enemyRadius: 0.36,
  eye: 1.66,
  eyeCrouch: 1.08,
  walk: 4.25,
  sprint: 6.55,
  crouch: 2.45,
  adsMul: 0.62,
  jumpV: 4.35,
  gravity: 13.5,
  baseFov: 70,
  fovAdsAk: 47,
  fovAdsP9: 52,
  contractBonus: 7500,
  driveValue: 5000,
};

const WEAPONS = {
  ak: {
    id: 'ak', name: 'AK-47 VANGUARD', short: 'AK-47', cls: 'PRIMARY · 7.62×39', role: 'ASSAULT RIFLE',
    mag: 30, reserve: 150, dmg: 34, headMul: 2.25, rpm: 600, auto: true, reload: 2.85,
    spreadHip: 1.75, spreadAds: 0.38, spreadMove: 1.15, bloomPerShot: 0.2, bloomMax: 1.5,
    recoil: 0.58, recoilH: 0.24, kickZ: 0.036, kickRot: 1.25, range: 70, noise: 18,
  },
  p9: {
    id: 'p9', name: 'P9 SERVICE', short: 'P9', cls: 'SECONDARY · 9×19', role: 'SIDEARM',
    mag: 8, reserve: 48, dmg: 31, headMul: 2.05, rpm: 360, auto: false, reload: 1.6,
    spreadHip: 0.95, spreadAds: 0.3, spreadMove: 0.55, bloomPerShot: 0.26, bloomMax: 1.2,
    recoil: 0.82, recoilH: 0.28, kickZ: 0.05, kickRot: 1.9, range: 40, noise: 12,
  },
};

const RARITY = {
  common: '#a9b7c3',
  uncommon: '#74e6a8',
  rare: '#7bdcff',
  epic: '#d8a4ff',
  legendary: '#ffb347',
};

const LOOT_TABLE = [
  { name: 'Encrypted SSD', value: 1350, rarity: 'rare' },
  { name: 'Helix Keycard', value: 920, rarity: 'uncommon' },
  { name: 'Gold Dog Tags', value: 760, rarity: 'uncommon' },
  { name: 'Military Radio', value: 540, rarity: 'common' },
  { name: 'Thermal Scope', value: 1100, rarity: 'rare' },
  { name: 'Silver Bullion', value: 1650, rarity: 'epic' },
  { name: 'Prototype Battery', value: 1480, rarity: 'rare' },
  { name: 'Sat-Nav Module', value: 890, rarity: 'uncommon' },
  { name: 'Field Med Kit', value: 420, rarity: 'common' },
  { name: 'Diamond Drill Bits', value: 1850, rarity: 'epic' },
  { name: 'Ration Pack', value: 310, rarity: 'common' },
  { name: 'Crypto Ledger', value: 1220, rarity: 'rare' },
  { name: 'Old Master Tape', value: 680, rarity: 'common' },
];

const LOOT_SPOTS = [
  { id: 'crate_sw', kind: 'crate', x: 12.8, z: 34.4, yaw: 0.35, model: 'crate', label: 'MILITARY CRATE', hold: 1.1, items: 3 },
  { id: 'ammo_sw', kind: 'ammo', x: 0.9, z: 32.1, yaw: -0.5, model: 'ammo', label: 'AMMO CACHE', hold: 0.9, ammo: 30 },
  { id: 'crate_w', kind: 'crate', x: 15.6, z: 12.2, yaw: -0.25, model: 'crate', label: 'MILITARY CRATE', hold: 1.1, items: 3 },
  { id: 'crate_n', kind: 'crate', x: 14.5, z: 0.0, yaw: 0.1, model: 'crate', label: 'MILITARY CRATE', hold: 1.1, items: 2 },
  { id: 'crate_e', kind: 'crate', x: 27.0, z: 10.2, yaw: 0.55, model: 'crate', label: 'MILITARY CRATE', hold: 1.1, items: 3 },
  { id: 'ammo_e', kind: 'ammo', x: 39.9, z: 27.6, yaw: 0.2, model: 'ammo', label: 'AMMO CACHE', hold: 0.9, ammo: 30 },
  { id: 'crate_se', kind: 'crate', x: 27.5, z: 32.8, yaw: -0.4, model: 'crate', label: 'MILITARY CRATE', hold: 1.1, items: 3 },
  { id: 'cipher', kind: 'command', x: 27.6, z: 18.4, yaw: 0.15, model: 'crate', label: 'COMMAND CASE', hold: 3.0, objective: true },
];

const COVER_DEFS = [
  { model: 'barrier', x: 10.4, z: 25.8, yaw: 0.18 },
  { model: 'barrier', x: 8.1, z: 18.8, yaw: 1.25 },
  { model: 'barrier', x: 25.6, z: 17.0, yaw: 1.42 },
  { model: 'barrier', x: 26.8, z: 3.1, yaw: 0.12 },
  { model: 'barrier', x: 16.6, z: -2.4, yaw: 0.1 },
  { model: 'wood', x: 16.9, z: 24.2, yaw: 0.35 },
  { model: 'wood', x: 31.2, z: 12.4, yaw: 1.1 },
  { model: 'wood', x: 8.6, z: 29.2, yaw: 0.2 },
  { model: 'barrel', x: 17.2, z: 18.6, yaw: 0 },
  { model: 'barrel', x: 17.75, z: 18.75, yaw: 0 },
  { model: 'barrel', x: 24.9, z: 20.0, yaw: 0 },
  { model: 'barrel', x: 34.2, z: 23.2, yaw: 0 },
];

const ENEMY_DEFS = [
  { id: 'h1', name: 'HELIX RIFLEMAN', x: 13.0, z: 26.0, patrol: [[13.0, 26.0], [15.2, 22.2], [12.2, 19.0]], heavy: false },
  { id: 'h2', name: 'HELIX RIFLEMAN', x: 15.6, z: 17.2, patrol: [[15.6, 17.2], [12.2, 11.2], [8.2, 16.0]], heavy: false },
  { id: 'h3', name: 'HELIX RIFLEMAN', x: 10.0, z: 1.4, patrol: [[10.0, 1.4], [18.0, 1.3], [11.0, -3.4]], heavy: false },
  { id: 'h4', name: 'HELIX HEAVY', x: 27.6, z: 20.6, patrol: [[27.6, 20.6], [28.0, 17.4], [25.8, 14.2]], heavy: true },
  { id: 'h5', name: 'HELIX RIFLEMAN', x: 26.4, z: 11.6, patrol: [[26.4, 11.6], [28.6, 8.6], [26.4, 3.4]], heavy: false },
  { id: 'h6', name: 'HELIX RIFLEMAN', x: 29.2, z: 1.0, patrol: [[29.2, 1.0], [29.6, -3.0], [26.0, 3.0]], heavy: false },
  { id: 'h7', name: 'HELIX RIFLEMAN', x: 25.6, z: 31.0, patrol: [[25.6, 31.0], [28.5, 33.8], [24.8, 34.6]], heavy: false },
  { id: 'h8', name: 'HELIX RIFLEMAN', x: 39.8, z: 29.4, patrol: [[39.8, 29.4], [39.9, 25.8], [39.6, 33.0]], heavy: false },
  { id: 'h9', name: 'HELIX HEAVY', x: 6.2, z: 23.0, patrol: [[6.2, 23.0], [5.2, 16.4], [4.8, 21.0]], heavy: true },
];

const QRF_DEFS = [
  { id: 'q1', name: 'QRF RIFLEMAN', x: 29.5, z: 0.2, delay: 4.5, heavy: false, patrol: [[29.5, 0.2]] },
  { id: 'q2', name: 'QRF RIFLEMAN', x: 25.8, z: 12.4, delay: 6.5, heavy: false, patrol: [[25.8, 12.4]] },
  { id: 'q3', name: 'QRF HEAVY', x: 39.6, z: 24.0, delay: 9.5, heavy: true, patrol: [[39.6, 24.0]] },
];

const TOWER_DEFS = [
  { x: 15.4, z: 6.35, h: 8.7, color: 0xffb066, intensity: 150, dist: 34, shadow: false, targetX: -1.2, targetZ: 3.0 },
  { x: 9.8, z: -5.65, h: 8.3, color: 0xbcd8ff, intensity: 130, dist: 32, shadow: false, targetX: 0.8, targetZ: 3.2 },
  { x: 27.4, z: 26.95, h: 8.8, color: 0xffb066, intensity: 165, dist: 35, shadow: true, targetX: -0.5, targetZ: -2.0 },
  { x: 35.8, z: 34.6, h: 8.7, color: 0xffbe7a, intensity: 170, dist: 36, shadow: true, targetX: -1.8, targetZ: -1.4 },
  { x: 1.1, z: 34.0, h: 8.3, color: 0xbcd8ff, intensity: 120, dist: 31, shadow: false, targetX: 3.0, targetZ: -0.8 },
  { x: 38.6, z: 8.6, h: 8.4, color: 0xffb066, intensity: 115, dist: 30, shadow: false, targetX: -1.2, targetZ: 1.5 },
];

const PROFILE_DEFAULT = { credits: 0, raids: 0, extracts: 0, kills: 0, bestHaul: 0 };

function loadProfile() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return { ...PROFILE_DEFAULT };
    const parsed = JSON.parse(raw);
    return {
      credits: Number(parsed.credits) || 0,
      raids: Number(parsed.raids) || 0,
      extracts: Number(parsed.extracts) || 0,
      kills: Number(parsed.kills) || 0,
      bestHaul: Number(parsed.bestHaul) || 0,
    };
  } catch (err) {
    return { ...PROFILE_DEFAULT };
  }
}
function saveProfile() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(G.profile)); } catch (err) { /* storage can be disabled */ }
}

/* ============================================================
   03 · GLOBAL STATE
   ============================================================ */
const G = {
  ready: false, mode: 'menu', profile: loadProfile(),
  everLocked: false, suppressPause: false, testMode: false,
  loot: [], enemies: [], colliders: [], nav: null, lootTemplateReady: false,
  lastContactToast: -99, qrfWarned: false,
};
let renderer, scene, camera, clock;
let P = null;      // player state
let R = null;      // raid state
let input = null;  // input state
const assets = {};
const S = {};      // three.js scene objects

/* ============================================================
   04 · AUDIO ENGINE (fully synthesized with WebAudio)
   ============================================================ */
const Audio = {
  ctx: null, master: null, noiseBuf: null, muted: false, ambSrc: null, ambGain: null, ambOn: false, lastHurt: 0,

  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}); return; }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.6;
      this.master.connect(this.ctx.destination);
      const len = Math.floor(this.ctx.sampleRate * 2);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      this.noiseBuf = buf;
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    } catch (err) { this.ctx = null; }
  },

  setMuted(m) {
    this.muted = m;
    if (this.master) this.master.gain.value = m ? 0 : 0.6;
  },

  noise({ dur = 0.15, gain = 0.4, type = 'lowpass', freq = 1200, endFreq = null, q = 0.8, when = 0, attack = 0.002, delay = 0 }) {
    if (!this.ctx || this.muted) return;
    try {
      const ctx = this.ctx, t0 = ctx.currentTime + when + delay;
      const src = ctx.createBufferSource(); src.buffer = this.noiseBuf; src.loop = true;
      const flt = ctx.createBiquadFilter(); flt.type = type; flt.frequency.setValueAtTime(freq, t0); flt.Q.value = q;
      if (endFreq) flt.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), t0 + dur);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t0 + attack);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(flt); flt.connect(g); g.connect(this.master);
      src.start(t0, Math.random() * 1.4); src.stop(t0 + dur + 0.04);
    } catch (err) { /* ignore audio failure */ }
  },

  tone({ freq = 440, endFreq = null, dur = 0.12, gain = 0.25, type = 'sine', when = 0, attack = 0.004, delay = 0 }) {
    if (!this.ctx || this.muted) return;
    try {
      const ctx = this.ctx, t0 = ctx.currentTime + when + delay;
      const osc = ctx.createOscillator(); osc.type = type; osc.frequency.setValueAtTime(Math.max(20, freq), t0);
      if (endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t0 + dur);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t0 + attack);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(g); g.connect(this.master);
      osc.start(t0); osc.stop(t0 + dur + 0.04);
    } catch (err) { /* ignore audio failure */ }
  },

  gunshot(kind = 'ak', distance = 0) {
    if (!this.ctx || this.muted) return;
    const far = clamp(distance / 42, 0, 1);
    const vol = clamp(1 / (1 + distance * 0.075), 0.05, 1);
    const lp = lerp(2600, 520, far);
    if (kind === 'ak') {
      this.tone({ freq: 165, endFreq: 42, dur: 0.16, gain: 0.85 * vol, type: 'sine' });
      this.noise({ dur: 0.14, gain: 0.85 * vol, type: 'bandpass', freq: 2100, endFreq: 700, q: 0.6 });
      this.noise({ dur: 0.24, gain: 0.62 * vol, type: 'lowpass', freq: lp, endFreq: 180, q: 0.7 });
      this.noise({ dur: 0.025, gain: 0.5 * vol, type: 'highpass', freq: 4200, q: 0.5 });
    } else if (kind === 'p9') {
      this.tone({ freq: 210, endFreq: 70, dur: 0.09, gain: 0.58 * vol, type: 'triangle' });
      this.noise({ dur: 0.085, gain: 0.75 * vol, type: 'bandpass', freq: 2500, endFreq: 1100, q: 0.8 });
      this.noise({ dur: 0.15, gain: 0.36 * vol, type: 'lowpass', freq: lerp(1900, 480, far), endFreq: 200, q: 0.7 });
    } else {
      this.tone({ freq: 140, endFreq: 46, dur: 0.12, gain: 0.5 * vol, type: 'sine' });
      this.noise({ dur: 0.11, gain: 0.55 * vol, type: 'bandpass', freq: 1500, endFreq: 600, q: 0.7 });
      this.noise({ dur: 0.2, gain: 0.34 * vol, type: 'lowpass', freq: lp, endFreq: 180, q: 0.7 });
    }
  },

  dry() { this.tone({ freq: 950, endFreq: 540, dur: 0.035, gain: 0.12, type: 'square' }); },
  click(freq = 820, dur = 0.035, gain = 0.12) { this.tone({ freq, endFreq: freq * 0.72, dur, gain, type: 'square' }); },

  reload(kind, duration) {
    if (!this.ctx || this.muted) return;
    const total = duration;
    this.click(600, 0.04, 0.16);
    this.noise({ dur: 0.07, gain: 0.24, type: 'bandpass', freq: 1400, q: 1.2, delay: 0.06 });
    this.noise({ dur: 0.06, gain: 0.22, type: 'bandpass', freq: 1900, q: 1.4, delay: Math.max(0.15, total * 0.42) });
    this.click(720, 0.045, 0.18);
    if (this.ctx) {
      const ctx = this.ctx;
      try {
        const src = ctx.createBufferSource(); src.buffer = this.noiseBuf; src.loop = true;
        const flt = ctx.createBiquadFilter(); flt.type = 'bandpass'; flt.frequency.setValueAtTime(420, ctx.currentTime + total * 0.26); flt.frequency.linearRampToValueAtTime(900, ctx.currentTime + total * 0.5); flt.Q.value = 2.2;
        const g = ctx.createGain(); const a = ctx.currentTime + total * 0.26; const b = ctx.currentTime + total * 0.5;
        g.gain.setValueAtTime(0.0001, a); g.gain.exponentialRampToValueAtTime(0.14, a + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, b);
        src.connect(flt); flt.connect(g); g.connect(this.master); src.start(a, 0.2); src.stop(b + 0.05);
      } catch (err) { /* ignore */ }
    }
    this.click(540, 0.055, 0.2);
    this.click(880, 0.05, 0.2);
    this.tone({ freq: 190, endFreq: 160, dur: 0.06, gain: 0.16, type: 'triangle', delay: total * 0.86 });
  },

  hit(head = false, kill = false) {
    if (kill) { this.tone({ freq: 1250, endFreq: 900, dur: 0.06, gain: 0.2, type: 'triangle' }); this.tone({ freq: 1750, dur: 0.08, gain: 0.14, type: 'triangle', delay: 0.055 }); }
    else if (head) { this.tone({ freq: 1600, endFreq: 1180, dur: 0.055, gain: 0.22, type: 'triangle' }); this.noise({ dur: 0.03, gain: 0.2, type: 'highpass', freq: 3200 }); }
    else { this.tone({ freq: 1100, endFreq: 820, dur: 0.04, gain: 0.16, type: 'triangle' }); }
  },

  ui(up = true) { this.tone({ freq: up ? 620 : 420, endFreq: up ? 880 : 320, dur: 0.07, gain: 0.1, type: 'triangle' }); },
  loot() { [660, 880, 1175].forEach((f, i) => this.tone({ freq: f, dur: 0.07, gain: 0.12, type: 'triangle', delay: i * 0.055 })); },
  objective() { [392, 523, 659, 784].forEach((f, i) => this.tone({ freq: f, dur: 0.18, gain: 0.14, type: 'triangle', delay: i * 0.09 })); },
  alert() { this.tone({ freq: 760, endFreq: 540, dur: 0.11, gain: 0.16, type: 'square' }); this.tone({ freq: 760, endFreq: 540, dur: 0.11, gain: 0.16, type: 'square', delay: 0.16 }); },
  exfilReady() { [523, 659, 784].forEach((f, i) => this.tone({ freq: f, dur: 0.16, gain: 0.12, type: 'triangle', delay: i * 0.08 })); },
  heal() { this.noise({ dur: 0.22, gain: 0.18, type: 'bandpass', freq: 620, endFreq: 1500, q: 1.4 }); this.tone({ freq: 440, endFreq: 620, dur: 0.3, gain: 0.08, type: 'sine', delay: 0.08 }); },
  step(vol = 0.2, crouch = false) {
    this.noise({ dur: crouch ? 0.05 : 0.075, gain: vol, type: 'lowpass', freq: crouch ? 260 : 420, endFreq: 120, q: 0.7 });
    this.noise({ dur: 0.03, gain: vol * 0.45, type: 'bandpass', freq: 1300, q: 1.1, delay: 0.01 });
  },
  hurt() {
    const now = performance.now();
    if (now - this.lastHurt < 90) return;
    this.lastHurt = now;
    this.tone({ freq: 120, endFreq: 55, dur: 0.16, gain: 0.48, type: 'sine' });
    this.noise({ dur: 0.12, gain: 0.36, type: 'lowpass', freq: 620, endFreq: 160, q: 0.8 });
  },
  death() {
    this.tone({ freq: 190, endFreq: 42, dur: 1.1, gain: 0.34, type: 'sawtooth' });
    this.noise({ dur: 1.0, gain: 0.34, type: 'lowpass', freq: 900, endFreq: 80, q: 0.7 });
  },
  explosion() {
    this.tone({ freq: 110, endFreq: 28, dur: 0.75, gain: 0.95, type: 'sine' });
    this.noise({ dur: 0.85, gain: 0.95, type: 'lowpass', freq: 1900, endFreq: 90, q: 0.6 });
    this.noise({ dur: 0.18, gain: 0.6, type: 'bandpass', freq: 900, q: 0.7 });
  },
  stinger(win) {
    if (win) { [262, 330, 392, 523].forEach((f, i) => this.tone({ freq: f, dur: 0.5, gain: 0.13, type: 'triangle', delay: i * 0.13 })); }
    else { [196, 155, 110].forEach((f, i) => this.tone({ freq: f, dur: 0.65, gain: 0.14, type: 'triangle', delay: i * 0.18 })); }
  },

  startAmbience() {
    if (!this.ctx || this.ambOn) return;
    try {
      const ctx = this.ctx;
      const src = ctx.createBufferSource(); src.buffer = this.noiseBuf; src.loop = true;
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 520; lp.Q.value = 0.4;
      const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 160;
      const g = ctx.createGain(); g.gain.value = 0.085;
      src.connect(hp); hp.connect(lp); lp.connect(g); g.connect(this.master); src.start();
      this.ambSrc = src; this.ambGain = g; this.ambOn = true;
    } catch (err) { /* ignore */ }
  },
  stopAmbience() {
    if (!this.ambOn) return;
    try { this.ambSrc.stop(); this.ambSrc.disconnect(); this.ambGain.disconnect(); } catch (err) { /* ignore */ }
    this.ambSrc = null; this.ambGain = null; this.ambOn = false;
  },
  setAmbience(level) { if (this.ambGain && this.ctx) this.ambGain.gain.setTargetAtTime(level, this.ctx.currentTime, 0.15); },
};

/* ============================================================
   05 · CANVAS TEXTURES (VFX ONLY)
   ============================================================ */
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeGlowTexture() {
  return canvasTex(128, 128, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.18, 'rgba(255,255,255,0.92)');
    g.addColorStop(0.42, 'rgba(255,255,255,0.36)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  });
}

function makeFlareTexture() {
  return canvasTex(128, 128, (ctx, w, h) => {
    ctx.translate(w / 2, h / 2);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 56);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.14, 'rgba(255,238,200,0.95)');
    g.addColorStop(0.35, 'rgba(255,160,70,0.55)');
    g.addColorStop(1, 'rgba(255,110,20,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 58, 0, Math.PI * 2); ctx.fill();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + Math.random() * 0.5;
      const len = i % 2 === 0 ? 58 : 34;
      const grd = ctx.createLinearGradient(0, 0, Math.cos(a) * len, Math.sin(a) * len);
      grd.addColorStop(0, 'rgba(255,236,190,0.95)');
      grd.addColorStop(1, 'rgba(255,120,30,0)');
      ctx.strokeStyle = grd; ctx.lineWidth = i % 2 === 0 ? 5 : 3; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len); ctx.stroke();
    }
  });
}

function makeSmokeTexture(seed = 1) {
  return canvasTex(128, 128, (ctx, w, h) => {
    let s = seed * 16807 % 2147483647;
    const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
    ctx.clearRect(0, 0, w, h);
    for (let i = 0; i < 16; i++) {
      const x = w / 2 + (rnd() - 0.5) * 46;
      const y = h / 2 + (rnd() - 0.5) * 46;
      const r = 18 + rnd() * 32;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, 'rgba(255,255,255,0.20)');
      g.addColorStop(0.5, 'rgba(255,255,255,0.10)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
  });
}

function makeMoonTexture() {
  return canvasTex(128, 128, (ctx, w, h) => {
    const g = ctx.createRadialGradient(56, 52, 4, 64, 64, 40);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.55, '#dbe7f7');
    g.addColorStop(0.9, '#9fb4d2');
    g.addColorStop(1, 'rgba(120,140,170,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(64, 64, 38, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 0.16; ctx.fillStyle = '#5e7697';
    [[54, 58, 8], [72, 70, 6], [60, 78, 5], [75, 52, 4], [48, 72, 4]].forEach(([x, y, r]) => { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); });
  });
}

function makeLZDecalTexture() {
  return canvasTex(512, 512, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.translate(w / 2, h / 2);
    ctx.strokeStyle = 'rgba(140,255,190,0.95)';
    ctx.fillStyle = 'rgba(140,255,190,0.95)';
    ctx.lineWidth = 9;
    ctx.beginPath(); ctx.arc(0, 0, 228, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 3;
    ctx.setLineDash([26, 16]);
    ctx.beginPath(); ctx.arc(0, 0, 204, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    // corner brackets
    ctx.lineWidth = 11;
    for (let i = 0; i < 4; i++) {
      ctx.save(); ctx.rotate(i * Math.PI / 2);
      ctx.beginPath(); ctx.moveTo(-150, -120); ctx.lineTo(-120, -150); ctx.lineTo(-60, -150); ctx.stroke();
      ctx.restore();
    }
    ctx.font = '700 70px "Bebas Neue", Impact, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('LZ EAGLE', 0, -42);
    ctx.font = '700 25px Barlow, Arial, sans-serif';
    ctx.fillText('E X F I L   P O I N T', 0, 14);
    ctx.font = '700 96px "Bebas Neue", Impact, sans-serif';
    ctx.globalAlpha = 0.28;
    ctx.fillText('H', 0, 96);
  });
}

/* ============================================================
   06 · SCENE OBJECTS
   ============================================================ */
const VM = {
  ready: false, akRig: null, akRoot: null, akMuzzle: null,
  pistolMount: null, pistolTip: null,
  armsMeshes: [], gunMeshes: [], leftBones: [], bones: {},
  mixer: null, actions: {}, akMode: 'idle', frozen: false, akReturnT: 0,
  clipDur: { idle: 10.04, fire: 0.46, reload: 6.88 },
  pose: { ads: 0, kickZ: 0, kickRot: 0, kickYaw: 0, bobT: 0, bobAmt: 0, swayX: 0, swayY: 0, land: 0 },
  flashSprite: null, flashLight: null, flashT: 0, flashMax: 0.06,
  enemyFlash: null, enemyFlashT: 0,
  light: null, lightTarget: null,
  bobAmt: 0, strafe: 0,
};

const AK_RIG_BASE = { pos: new THREE.Vector3(0.04, -0.02, 0.0), rot: new THREE.Euler(deg(5), deg(185), 0) };
const AK_ADS_OFFSET = { pos: new THREE.Vector3(-0.064, 0.026, 0.018), rot: new THREE.Euler(deg(-0.3), deg(0.6), deg(0)) };
const P9_HIP = { pos: new THREE.Vector3(0.16, -0.16, -0.34), rot: new THREE.Euler(deg(2), deg(14), deg(-4)) };
const P9_ADS = { pos: new THREE.Vector3(0.138, -0.139, -0.338), rot: new THREE.Euler(deg(2), deg(14), deg(-4)) };

function eachMaterial(obj, fn) {
  obj.traverse((o) => {
    if (!o.isMesh) return;
    if (Array.isArray(o.material)) o.material.forEach(fn);
    else if (o.material) fn(o.material);
  });
}

/* ============================================================
   07 · ASSET LOADING
   ============================================================ */
async function loadAllAssets() {
  const gltfLoader = new GLTFLoader();
  const texLoader = new THREE.TextureLoader();
  const steps = [
    ['LOADING CONTAINER YARD', async () => { assets.level = await gltfLoader.loadAsync('assets/models/level.glb'); }],
    ['LOADING AK-47 VIEWMODEL', async () => { assets.ak = await gltfLoader.loadAsync('assets/models/ak47.glb'); }],
    ['LOADING HELIX OPERATORS', async () => { assets.soldier = await gltfLoader.loadAsync('assets/models/Soldier.glb'); }],
    ['LOADING SERVICE PISTOL', async () => { assets.pistol = await gltfLoader.loadAsync('assets/models/ph_service_pistol/service_pistol_1k.gltf'); }],
    ['LOADING MILITARY CRATES', async () => { assets.crate = await gltfLoader.loadAsync('assets/models/ph_old_military_crate/old_military_crate_1k.gltf'); }],
    ['LOADING FIELD SUPPLIES', async () => { assets.wood = await gltfLoader.loadAsync('assets/models/ph_wooden_military_crate/wooden_military_crate_1k.gltf'); }],
    ['LOADING PORT BARRIERS', async () => { assets.barrier = await gltfLoader.loadAsync('assets/models/ph_concrete_road_barrier/concrete_road_barrier_1k.gltf'); }],
    ['LOADING FUEL DRUMS', async () => { assets.barrel = await gltfLoader.loadAsync('assets/models/ph_Barrel_01/Barrel_01_1k.gltf'); }],
    ['LOADING AMMO CACHES', async () => { assets.ammo = await gltfLoader.loadAsync('assets/models/ph_ammo_box/ammo_box_1k.gltf'); }],
    ['PAVING ASPHALT', async () => { assets.asphaltDiff = await texLoader.loadAsync('assets/textures/asphalt_diff.jpg'); }],
    ['PAVING ASPHALT', async () => { assets.asphaltNor = await texLoader.loadAsync('assets/textures/asphalt_nor.jpg'); }],
    ['PAVING ASPHALT', async () => { assets.asphaltRough = await texLoader.loadAsync('assets/textures/asphalt_rough.jpg'); }],
  ];
  let done = 0;
  for (const [label, fn] of steps) {
    D.loaderText.textContent = label;
    await fn();
    done++;
    const pct = Math.round(done / steps.length * 100);
    D.loaderFill.style.width = pct + '%';
    D.loaderPct.textContent = pct + '%';
  }
  D.loaderText.textContent = 'FINALIZING BERTH 09';
}

/* ============================================================
   08 · RENDERER / CAMERA / RESIZE
   ============================================================ */
function probeGlName() {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    if (!gl) return '';
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const n = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : (gl.getParameter(gl.RENDERER) || '');
    const lose = gl.getExtension('WEBGL_lose_context');
    if (lose) lose.loseContext();
    return String(n);
  } catch (err) { return ''; }
}

function setupRenderer() {
  const probe = probeGlName();
  G.lowPower = /swiftshader|llvmpipe|software/i.test(probe) || new URLSearchParams(location.search).has('lowfx');
  renderer = new THREE.WebGLRenderer({ canvas: D.canvas, antialias: !G.lowPower, powerPreference: 'high-performance' });
  // Software renderers get a reduced internal resolution + no shadow passes so the raid stays interactive.
  renderer.setPixelRatio(G.lowPower ? 0.7 : Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  renderer.shadowMap.enabled = !G.lowPower;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  let gpuName = probe;
  try {
    const gl = renderer.getContext();
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    gpuName = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : (gl.getParameter(gl.RENDERER) || probe);
  } catch (err) { gpuName = probe; }
  G.gpuName = String(gpuName);

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x070d15);
  scene.fog = new THREE.FogExp2(0x0b1923, 0.0125);

  camera = new THREE.PerspectiveCamera(CFG.baseFov, window.innerWidth / window.innerHeight, 0.035, 420);
  camera.rotation.order = 'YXZ';
  scene.add(camera);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new RoomEnvironment();
  scene.environment = pmrem.fromScene(envScene, 0.04).texture;
  pmrem.dispose();

  clock = new THREE.Clock();
  window.addEventListener('resize', onResize);
  onResize();
}

function onResize() {
  const w = window.innerWidth, h = window.innerHeight;
  if (renderer) renderer.setSize(w, h, false);
  if (camera) { camera.aspect = w / h; camera.updateProjectionMatrix(); }
  const c = D.fx;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  c.width = Math.round(w * dpr);
  c.height = Math.round(h * dpr);
  c.style.width = w + 'px';
  c.style.height = h + 'px';
}

/* ============================================================
   09 · ENVIRONMENT BUILD
   ============================================================ */
function setupSky() {
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {
      topColor: { value: new THREE.Color(0x02060f) },
      midColor: { value: new THREE.Color(0x0d2638) },
      horizonColor: { value: new THREE.Color(0xd17c45) },
      glowColor: { value: new THREE.Color(0xff9a52) },
      cloudColor: { value: new THREE.Color(0x172532) },
      sunDir: { value: new THREE.Vector3(-0.68, 0.035, -0.73).normalize() },
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec3 vDir;
      uniform vec3 topColor; uniform vec3 midColor; uniform vec3 horizonColor; uniform vec3 glowColor; uniform vec3 cloudColor; uniform vec3 sunDir;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p){
        vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
        return mix(mix(hash(i), hash(i+vec2(1.0,0.0)), f.x), mix(hash(i+vec2(0.0,1.0)), hash(i+vec2(1.0,1.0)), f.x), f.y);
      }
      float fbm(vec2 p){ float v=0.0, a=0.5; for(int i=0;i<4;i++){ v+=a*noise(p); p*=2.03; a*=0.5; } return v; }
      void main(){
        vec3 dir = normalize(vDir);
        float h = clamp(dir.y, 0.0, 1.0);
        vec3 col = mix(horizonColor, midColor, smoothstep(0.0, 0.18, h));
        col = mix(col, topColor, smoothstep(0.12, 0.7, h));
        float sunAmt = max(dot(dir, normalize(sunDir)), 0.0);
        col += glowColor * pow(sunAmt, 14.0) * 0.38 * (1.0 - smoothstep(0.0, 0.35, h));
        col += glowColor * pow(sunAmt, 110.0) * 0.8;
        col += vec3(1.0, 0.86, 0.62) * smoothstep(0.99955, 0.99988, sunAmt) * 4.5;
        // layered cloud deck near the horizon
        float band = smoothstep(0.015, 0.11, h) * (1.0 - smoothstep(0.22, 0.5, h));
        vec2 uv = vec2(atan(dir.x, dir.z) * 1.9, h * 7.5);
        float cl = fbm(uv * 1.45 + vec2(1.7, 3.1));
        float cloud = smoothstep(0.46, 0.78, cl) * band;
        vec3 ccol = mix(vec3(0.075, 0.105, 0.15), vec3(0.9, 0.42, 0.22), pow(sunAmt, 4.0) * 0.75 + 0.12);
        col = mix(col, ccol, cloud * 0.72);
        // faint stars high in the sky
        vec2 sp = vec2(atan(dir.x, dir.z) * 70.0, dir.y * 115.0);
        float st = step(0.9962, hash(floor(sp))) * smoothstep(0.28, 0.65, h);
        col += vec3(0.75, 0.84, 1.0) * st * (0.45 + 0.55 * sin(hash(floor(sp) + 3.0) * 40.0));
        col = mix(col, vec3(0.035, 0.06, 0.085), smoothstep(0.0, -0.12, dir.y));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(280, 40, 20), skyMat);
  sky.frustumCulled = false;
  sky.renderOrder = -20;
  scene.add(sky);
  S.sky = sky;

  // Moon
  const moonMat = new THREE.SpriteMaterial({ map: makeMoonTexture(), color: 0xd5e4ff, transparent: true, opacity: 0.95, fog: false, depthWrite: false });
  const moon = new THREE.Sprite(moonMat);
  moon.position.set(96, 118, -150);
  moon.scale.set(19, 19, 1);
  scene.add(moon);
}

function setupLights() {
  const hemi = new THREE.HemisphereLight(0x7b9cc4, 0x2d2119, 0.86);
  scene.add(hemi);

  const moon = new THREE.DirectionalLight(0xa8c4f2, 1.55);
  moon.position.set(-34, 46, -26);
  moon.target.position.set(19, 0, 17);
  scene.add(moon.target);
  moon.castShadow = !G.lowPower;
  const sm = G.lowPower ? 1024 : 2048;
  moon.shadow.mapSize.set(sm, sm);
  moon.shadow.camera.left = -42; moon.shadow.camera.right = 42;
  moon.shadow.camera.top = 42; moon.shadow.camera.bottom = -42;
  moon.shadow.camera.near = 1; moon.shadow.camera.far = 130;
  moon.shadow.bias = -0.0007;
  moon.shadow.normalBias = 0.045;
  scene.add(moon);
  S.moon = moon;

  const warm = new THREE.DirectionalLight(0xff9c64, 0.5);
  warm.position.set(40, 16, 36);
  warm.target.position.set(20, 0, 20);
  scene.add(warm.target);
  scene.add(warm);
}

function setupTowers() {
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x252d36, metalness: 0.75, roughness: 0.46, envMapIntensity: 0.6 });
  const headMat = new THREE.MeshStandardMaterial({ color: 0x1a2028, metalness: 0.6, roughness: 0.5 });
  const beaconMat = new THREE.MeshBasicMaterial({ color: 0xff5348, toneMapped: false });
  const glowTexture = makeGlowTexture();
  S.towers = [];

  TOWER_DEFS.forEach((def, idx) => {
    const g = new THREE.Group();
    g.position.set(def.x, 0, def.z);
    // weighted base
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.38, 0.72), poleMat);
    base.position.y = 0.19; base.castShadow = true; base.receiveShadow = true; g.add(base);
    // mast
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.1, def.h, 8), poleMat);
    mast.position.y = def.h / 2 + 0.3; mast.castShadow = true; g.add(mast);
    // crossarm
    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.065, 0.08), poleMat);
    arm.position.y = def.h - 0.1; arm.castShadow = true; g.add(arm);
    // lamp heads
    const lampMat = new THREE.MeshStandardMaterial({ color: 0x222222, emissive: new THREE.Color(def.color), emissiveIntensity: 6.5, roughness: 0.4, metalness: 0.4 });
    for (const off of [-0.52, 0.52]) {
      const housing = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.15, 0.34), headMat);
      housing.position.set(off, def.h - 0.03, 0); housing.castShadow = true; g.add(housing);
      const lens = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.24), lampMat);
      lens.rotation.x = Math.PI / 2; lens.position.set(off, def.h - 0.115, 0); g.add(lens);
    }
    // red aviation beacon on mast top
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), beaconMat);
    beacon.position.y = def.h + 0.1; g.add(beacon);

    // halo sprite
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture, color: def.color, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    halo.position.set(0, def.h - 0.12, 0);
    halo.scale.set(3.3, 3.3, 1);
    halo.renderOrder = 5;
    g.add(halo);
    S.towers.push({ halo, baseScale: 3.3, phase: idx * 1.37 });

    scene.add(g);

    // On software renderers (headless tests), keep only a subset of real lights for speed.
    if (G.lowPower && (idx === 1 || idx === 4 || idx === 5)) return;

    // shadow-casting spot light aimed into the yard
    const spot = new THREE.SpotLight(def.color, def.intensity, def.dist, 1.06, 0.82, 1.85);
    spot.position.set(def.x, def.h, def.z);
    spot.target.position.set(def.x + def.targetX * 5.0, 0, def.z + def.targetZ * 5.0);
    if (def.shadow && !G.lowPower) {
      spot.castShadow = true;
      spot.shadow.mapSize.set(1024, 1024);
      spot.shadow.camera.near = 1.5;
      spot.shadow.camera.far = 38;
      spot.shadow.bias = -0.0012;
      spot.shadow.normalBias = 0.03;
    }
    scene.add(spot.target);
    scene.add(spot);
  });
}

function setupRain() {
  const N = G.lowPower ? 360 : 820;
  const positions = new Float32Array(N * 6);
  const drops = new Float32Array(N * 5); // x,y,z,len,speed
  for (let i = 0; i < N; i++) {
    drops[i * 5] = rand(-14, 14);
    drops[i * 5 + 1] = rand(0.2, 13);
    drops[i * 5 + 2] = rand(-14, 14);
    drops[i * 5 + 3] = rand(0.28, 0.62);
    drops[i * 5 + 4] = rand(15, 23);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.LineBasicMaterial({ color: 0xbcd8ee, transparent: true, opacity: 0.19, blending: THREE.AdditiveBlending, depthWrite: false });
  const rain = new THREE.LineSegments(geo, mat);
  rain.frustumCulled = false;
  scene.add(rain);
  S.rain = { mesh: rain, drops, positions, count: N };
}

function updateRain(dt) {
  if (!S.rain) return;
  const { drops, positions, count, mesh } = S.rain;
  const cx = camera.position.x, cz = camera.position.z;
  const wind = 1.25;
  for (let i = 0; i < count; i++) {
    const o = i * 5;
    let x = drops[o], y = drops[o + 1], z = drops[o + 2];
    const len = drops[o + 3], sp = drops[o + 4];
    y -= sp * dt;
    x += wind * dt;
    if (y < 0.08) { y = rand(10.5, 13.5); x = cx + rand(-14, 14); z = cz + rand(-14, 14); }
    if (x < cx - 15) x += 30; else if (x > cx + 15) x -= 30;
    if (z < cz - 15) z += 30; else if (z > cz + 15) z -= 30;
    drops[o] = x; drops[o + 1] = y; drops[o + 2] = z;
    const p = i * 6;
    positions[p] = x; positions[p + 1] = y; positions[p + 2] = z;
    positions[p + 3] = x - wind * 0.022; positions[p + 4] = y - len; positions[p + 5] = z;
  }
  mesh.geometry.attributes.position.needsUpdate = true;
}

function setupLevel() {
  const root = assets.level.scene;
  root.updateMatrixWorld(true);
  scene.add(root);

  // Asphalt PBR on the yard floor
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const diff = assets.asphaltDiff; diff.colorSpace = THREE.SRGBColorSpace; diff.wrapS = diff.wrapT = THREE.RepeatWrapping; diff.repeat.set(16, 16); diff.anisotropy = maxAniso;
  const nor = assets.asphaltNor; nor.wrapS = nor.wrapT = THREE.RepeatWrapping; nor.repeat.set(16, 16); nor.anisotropy = maxAniso;
  const rough = assets.asphaltRough; rough.wrapS = rough.wrapT = THREE.RepeatWrapping; rough.repeat.set(16, 16); rough.anisotropy = maxAniso;
  const floorMat = new THREE.MeshStandardMaterial({
    map: diff, normalMap: nor, roughnessMap: rough, roughness: 0.68, metalness: 0.16,
    color: 0x8e9aa4, normalScale: new THREE.Vector2(1.15, 1.15), envMapIntensity: 0.55,
  });

  const containers = [];
  root.traverse((o) => {
    if (o.isLight) { o.visible = false; return; }
    if (!o.isMesh) return;
    o.castShadow = true;
    o.receiveShadow = true;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    mats.forEach((m) => {
      if (!m) return;
      m.envMapIntensity = 0.42;
    });
    if (o.name === 'Cube') {
      o.material = floorMat;
      o.castShadow = false;
      o.receiveShadow = true;
      return;
    }
    const box = new THREE.Box3().setFromObject(o);
    const size = box.getSize(new THREE.Vector3());
    if (box.min.y < 0.7 && size.y > 1.4) {
      const c = { minX: box.min.x, maxX: box.max.x, minZ: box.min.z, maxZ: box.max.z, minY: box.min.y, maxY: box.max.y, tag: 'container', name: o.name };
      G.colliders.push(c);
      containers.push(c);
    }
  });
  G.containerBoxes = containers;

  // Dark ground apron beyond the platform, so the yard sits in a wider port
  const apron = new THREE.Mesh(
    new THREE.PlaneGeometry(520, 520),
    new THREE.MeshStandardMaterial({ color: 0x090e14, roughness: 0.82, metalness: 0.2, envMapIntensity: 0.35 })
  );
  apron.rotation.x = -Math.PI / 2;
  apron.position.set(19, -0.09, 17);
  apron.receiveShadow = true;
  scene.add(apron);

  // Distant port silhouettes, cranes and lights
  addPortBackdrop();

  // A faint wet sheen strip set into the yard for depth
  const puddleMat = new THREE.MeshStandardMaterial({ color: 0x0c1a24, roughness: 0.08, metalness: 0.82, transparent: true, opacity: 0.42, envMapIntensity: 1.15, depthWrite: false });
  const puddleGeo = new THREE.CircleGeometry(1, 20);
  [[5.6, 21.8, 2.6, 1.5, 0.3], [12.2, 28.6, 3.1, 1.6, -0.2], [29.4, 30.6, 2.8, 1.7, 0.1], [26.4, 13.5, 2.4, 1.4, 0.5], [7.4, 12.8, 2.2, 1.3, -0.4], [20.2, 2.4, 2.8, 1.2, 0.1]].forEach(([x, z, sx, sz, rot]) => {
    const p = new THREE.Mesh(puddleGeo, puddleMat);
    p.rotation.x = -Math.PI / 2; p.rotation.z = rot;
    p.scale.set(sx, sz, 1);
    p.position.set(x, 0.012, z);
    p.renderOrder = 1;
    scene.add(p);
  });
}

function addPortBackdrop() {
  const group = new THREE.Group();
  const dark = new THREE.MeshStandardMaterial({ color: 0x0b1219, roughness: 0.9, metalness: 0.1 });
  const warn = new THREE.MeshStandardMaterial({ color: 0x1b1512, emissive: 0xb44a1e, emissiveIntensity: 2.2, roughness: 0.6 });
  // distant gantry cranes
  for (const [bx, bz, ry, sc] of [[-46, -22, 0.5, 1.25], [78, -10, -0.45, 1.35], [62, 74, 2.5, 1.2]]) {
    const crane = new THREE.Group();
    crane.position.set(bx, 0, bz); crane.rotation.y = ry; crane.scale.setScalar(sc);
    const legMat = dark;
    for (const lx of [-4, 4]) for (const lz of [-3.4, 3.4]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.65, 30, 0.65), legMat);
      leg.position.set(lx, 15, lz); crane.add(leg);
    }
    for (const hy of [10, 27]) {
      const beamX = new THREE.Mesh(new THREE.BoxGeometry(9, 0.7, 0.7), legMat); beamX.position.set(0, hy, 0); crane.add(beamX);
    }
    const boom = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.0, 40), legMat);
    boom.position.set(0, 30, 13); boom.rotation.x = -0.14; crane.add(boom);
    const cab = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.4, 3.6), dark); cab.position.set(0, 25, 0); crane.add(cab);
    for (const zz of [2, 14, 27]) {
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.4, 0.4), warn); lamp.position.set(0, 31 - (zz - 2) * 0.12, zz); crane.add(lamp);
    }
    group.add(crane);
  }
  // distant container blocks on the apron
  const blockMat = new THREE.MeshStandardMaterial({ color: 0x121b24, roughness: 0.82, metalness: 0.2 });
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2 + 0.2;
    const r = 64 + (i % 5) * 5;
    const b = new THREE.Mesh(new THREE.BoxGeometry(i % 3 === 0 ? 26 : 12, i % 3 === 0 ? 16 : 9, 9), blockMat);
    b.position.set(19 + Math.cos(a) * r, (i % 3 === 0 ? 8 : 4.5), 17 + Math.sin(a) * r);
    b.rotation.y = -a;
    group.add(b);
  }
  scene.add(group);
}

/* ---- Prop instantiation ---- */
function instantiateProp(key, height) {
  const src = assets[key].scene.clone(true);
  src.updateMatrixWorld(true);
  src.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
      o.frustumCulled = true;
    }
  });
  const box = new THREE.Box3().setFromObject(src);
  const size = box.getSize(new THREE.Vector3());
  const s = height / Math.max(0.001, size.y);
  const wrap = new THREE.Group();
  src.scale.multiplyScalar(s);
  src.position.set(-((box.min.x + box.max.x) / 2) * s, -box.min.y * s, -((box.min.z + box.max.z) / 2) * s);
  wrap.add(src);
  wrap.traverse((o) => {
    if (o.isMesh && o.material) {
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      mats.forEach((m) => { if (m && 'envMapIntensity' in m) m.envMapIntensity = 0.62; });
    }
  });
  return wrap;
}

function addColliderBox(worldBox, tag, extra = {}) {
  G.colliders.push({
    minX: worldBox.min.x, maxX: worldBox.max.x, minZ: worldBox.min.z, maxZ: worldBox.max.z,
    minY: worldBox.min.y, maxY: worldBox.max.y, tag, ...extra,
  });
}

function setupProps() {
  const sizing = { barrier: 0.86, wood: 0.96, barrel: 0.94, crate: 0.62, ammo: 0.36 };
  // cover props
  for (const def of COVER_DEFS) {
    const obj = instantiateProp(def.model, sizing[def.model]);
    obj.position.set(def.x, 0, def.z);
    obj.rotation.y = def.yaw || 0;
    scene.add(obj);
    obj.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(obj);
    addColliderBox(box, 'prop');
  }

  // loot containers
  for (const def of LOOT_SPOTS) {
    let obj;
    if (def.model === 'ammo') {
      obj = instantiateProp('ammo', sizing.ammo);
      // ammo boxes sit on the ground; add a small tarp of crates? keep simple
      obj.position.set(def.x, 0, def.z);
      obj.rotation.y = def.yaw || 0;
      const box = new THREE.Box3().setFromObject(obj);
      // ammo caches don't block the player; they are low and flat
      addColliderBox(new THREE.Box3(new THREE.Vector3(def.x - 0.2, 0, def.z - 0.2), new THREE.Vector3(def.x + 0.2, 0.3, def.z + 0.2)), 'prop');
    } else if (def.kind === 'command') {
      obj = new THREE.Group();
      const b1 = instantiateProp('crate', 0.68);
      const b2 = instantiateProp('crate', 0.5); b2.position.y = 0.68; b2.rotation.y = 0.38;
      obj.add(b1, b2);
      obj.position.set(def.x, 0, def.z);
      obj.rotation.y = def.yaw || 0;
      obj.updateMatrixWorld(true);
      addColliderBox(new THREE.Box3().setFromObject(obj), 'prop');
    } else {
      obj = instantiateProp('crate', sizing.crate);
      obj.position.set(def.x, 0, def.z);
      obj.rotation.y = def.yaw || 0;
      obj.updateMatrixWorld(true);
      addColliderBox(new THREE.Box3().setFromObject(obj), 'prop');
    }
    scene.add(obj);

    // beacon
    const topY = def.kind === 'command' ? 1.42 : (def.model === 'ammo' ? 0.5 : 0.82);
    const color = def.kind === 'command' ? 0x7bdcff : (def.model === 'ammo' ? 0x9fe8ff : 0xffb347);
    const beacon = new THREE.Group();
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), new THREE.MeshBasicMaterial({ color, toneMapped: false }));
    gem.position.y = 0.16;
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: S.glowTex || (S.glowTex = makeGlowTexture()), color, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));
    halo.scale.set(0.85, 0.85, 1);
    halo.position.y = 0.16;
    beacon.add(gem, halo);
    beacon.position.y = topY;
    obj.add(beacon);

    const spot = { def, group: obj, opened: false, beacon, beaconGem: gem, halo, light: null, beam: null };
    if (def.kind === 'command') {
      const beamMat = new THREE.MeshBasicMaterial({ color: 0x6fd7ff, transparent: true, opacity: 0.15, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.46, 7.2, 20, 1, true), beamMat);
      beam.position.y = 4.5;
      obj.add(beam);
      spot.beam = beam;
      const light = new THREE.PointLight(0x6fd7ff, 16, 10, 2);
      light.position.y = 2.1;
      obj.add(light);
      spot.light = light;
    }
    G.loot.push(spot);
  }
}

function setBeaconState(spot) {
  const hidden = spot.opened;
  spot.beacon.visible = !hidden;
  if (spot.beam) spot.beam.visible = !hidden;
  if (spot.light) spot.light.intensity = hidden ? 0 : 16;
}

/* ---- Extraction zone visuals ---- */
function setupLZ() {
  const g = new THREE.Group();
  g.position.set(LZ.x, 0, LZ.z);
  scene.add(g);
  S.lzGroup = g;

  const decalMat = new THREE.MeshBasicMaterial({ map: makeLZDecalTexture(), transparent: true, opacity: 0.86, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
  const decal = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 6.2), decalMat);
  decal.rotation.x = -Math.PI / 2;
  decal.position.y = 0.025;
  decal.renderOrder = 2;
  g.add(decal);
  S.lzDecal = decal;

  const ringMat = new THREE.MeshBasicMaterial({ color: 0xffb066, transparent: true, opacity: 0.65, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  const ring = new THREE.Mesh(new THREE.RingGeometry(LZ.r - 0.07, LZ.r + 0.07, 72), ringMat);
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.035; ring.renderOrder = 3;
  g.add(ring);
  const ring2Mat = ringMat.clone(); ring2Mat.opacity = 0.26;
  const ring2 = new THREE.Mesh(new THREE.RingGeometry(LZ.r + 0.34, LZ.r + 0.39, 72), ring2Mat);
  ring2.rotation.x = -Math.PI / 2; ring2.position.y = 0.034; ring2.renderOrder = 3;
  g.add(ring2);
  // dashed inner rotation ring
  const innerMat = ringMat.clone(); innerMat.opacity = 0.35;
  const inner = new THREE.Mesh(new THREE.RingGeometry(LZ.r - 0.65, LZ.r - 0.6, 48, 1, 0, Math.PI * 2), innerMat);
  inner.rotation.x = -Math.PI / 2; inner.position.y = 0.036;
  g.add(inner);

  const pillarMat = new THREE.MeshBasicMaterial({ color: 0x69f0a5, transparent: true, opacity: 0.045, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  const pillar = new THREE.Mesh(new THREE.CylinderGeometry(LZ.r, LZ.r, 16, 40, 1, true), pillarMat);
  pillar.position.y = 8;
  pillar.visible = false;
  g.add(pillar);
  S.lzPillar = pillar;

  const light = new THREE.PointLight(0x69f0a5, 0, 24, 2);
  light.position.y = 2.2;
  g.add(light);
  S.lzLight = light;

  // Green smoke sprites
  const smokeTex = makeSmokeTexture(7);
  S.lzSmoke = [];
  const smokeGroup = new THREE.Group();
  smokeGroup.visible = false;
  g.add(smokeGroup);
  S.lzSmokeGroup = smokeGroup;
  for (let i = 0; i < 18; i++) {
    const mat = new THREE.SpriteMaterial({ map: smokeTex, color: new THREE.Color(i % 3 === 0 ? 0x93ffc4 : 0x4fe18f), transparent: true, opacity: 0, depthWrite: false });
    const sp = new THREE.Sprite(mat);
    sp.userData = { phase: i / 18, ang: rand(0, Math.PI * 2), radius: rand(0.2, 1.6), rate: rand(0.11, 0.19), rise: rand(2.4, 4.0), drift: rand(-0.5, 0.5), scale: rand(1.9, 3.3) };
    smokeGroup.add(sp);
    S.lzSmoke.push(sp);
  }
}

function updateLZVisuals() {
  if (!S.lzGroup) return;
  const unlocked = !!(R && R.exfilUnlocked);
  const activeCol = unlocked ? 0x69f0a5 : 0xffb066;
  S.lzGroup.children.forEach((c) => {
    if (c.isMesh && c.geometry && c.geometry.type === 'RingGeometry') {
      if (c.material) c.material.color.setHex(activeCol);
      if (c.material) c.material.opacity = unlocked ? 0.72 : 0.42;
    }
  });
  S.lzDecal.material.opacity = unlocked ? 0.88 : 0.4;
  S.lzPillar.visible = unlocked;
  S.lzSmokeGroup.visible = unlocked;
  S.lzLight.intensity = unlocked ? 24 : 0;
  S.lzLight.color.setHex(activeCol);
}

function updateAmbientFx(dt, time) {
  // tower halo flicker
  if (S.towers) {
    for (const t of S.towers) {
      const pulse = 0.93 + Math.sin(time * 1.7 + t.phase) * 0.05;
      t.halo.scale.set(t.baseScale * pulse, t.baseScale * pulse, 1);
    }
  }
  // exfil smoke
  if (S.lzSmokeGroup && S.lzSmokeGroup.visible) {
    for (const sp of S.lzSmoke) {
      const u = sp.userData;
      const p = (time * u.rate + u.phase) % 1;
      const r = u.radius + p * 1.1;
      sp.position.set(Math.cos(u.ang + p * 0.8) * r + u.drift * p * 2.0, 0.25 + p * 5.6 * (u.rise / 3.2), Math.sin(u.ang + p * 0.8) * r);
      const sc = u.scale * (0.55 + p * 1.1);
      sp.scale.set(sc, sc, 1);
      sp.material.opacity = Math.sin(Math.min(1, p * 1.25) * Math.PI) * 0.3;
      sp.material.rotation = u.ang + p * 0.9;
    }
  }
}

/* ---- Helix operator template ---- */
function prepareSoldierTemplate() {
  const root = assets.soldier.scene;
  root.updateMatrixWorld(true);
  root.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = false;
      o.frustumCulled = false;
    }
  });
  S.soldierTemplate = root;
  S.soldierAnims = assets.soldier.animations;
  // check which side the visor sits on to determine forward axis
  let visorZ = 0;
  root.traverse((o) => {
    if (o.isMesh && /visor/i.test(o.name || '')) {
      const b = new THREE.Box3().setFromObject(o);
      visorZ = (b.min.z + b.max.z) / 2;
    }
  });
  S.soldierFrontZ = visorZ;
}

/* ============================================================
   10 · VIEWMODEL (AK-47 + P9 SERVICE)
   ============================================================ */
function setupViewmodel() {
  // AK arms + rifle rig
  const akRoot = assets.ak.scene;
  VM.akRoot = akRoot;
  const rig = new THREE.Group();
  rig.position.copy(AK_RIG_BASE.pos);
  rig.rotation.copy(AK_RIG_BASE.rot);
  rig.scale.setScalar(0.05);
  rig.add(akRoot);
  camera.add(rig);
  VM.akRig = rig;

  akRoot.traverse((o) => {
    if (o.isBone) VM.bones[o.name] = o;
    if (o.isMesh) {
      o.frustumCulled = false;
      o.castShadow = false;
      o.receiveShadow = false;
      const n = o.name || '';
      if (/SMDImport/.test(n)) {
        VM.gunMeshes.push(o);
        if (o.material) { o.material.envMapIntensity = 0.72; o.material.roughness = Math.max(0.34, (o.material.roughness ?? 0.6) * 0.9); o.material.metalness = 0.6; }
      } else {
        VM.armsMeshes.push(o);
        if (o.material) { o.material.envMapIntensity = 0.34; o.material.roughness = 0.86; }
      }
    }
  });

  // Muzzle marker based on the original reference rig
  const muz = new THREE.Object3D();
  muz.position.set(-0.3, -0.5, 8.35);
  akRoot.add(muz);
  VM.akMuzzle = muz;
  for (const n of ['upper_armL', 'forearmL', 'handL']) if (VM.bones[n]) VM.leftBones.push(VM.bones[n]);

  VM.mixer = new THREE.AnimationMixer(akRoot);
  const mk = (name, loop, ts) => {
    const clip = THREE.AnimationClip.findByName(assets.ak.animations, name);
    const action = VM.mixer.clipAction(clip);
    action.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, loop ? Infinity : 1);
    action.clampWhenFinished = !loop;
    action.timeScale = ts;
    action.enabled = true;
    if (clip) VM.clipDur[name] = clip.duration;
    return action;
  };
  VM.actions.idle = mk('idle', true, 1.0);
  VM.actions.fire = mk('fire', false, 2.6);
  VM.actions.reload = mk('reload_empty', false, 2.45);
  VM.actions.idle.setEffectiveWeight(1);
  VM.actions.idle.play();
  VM.mixer.setTime(0.8);
  VM.akMode = 'idle';

  // P9 sidearm, built from Poly Haven service pistol (CC0)
  const pScene = assets.pistol.scene;
  pScene.updateMatrixWorld(true);
  pScene.traverse((o) => {
    if (!o.isMesh) return;
    const keep = /^service_pistol_(pistol_|slide_|hammer_|trigger_)a$/.test(o.name || '');
    o.visible = keep;
    if (keep) {
      o.castShadow = false;
      o.receiveShadow = false;
      o.frustumCulled = false;
      if (o.material) {
        o.material.envMapIntensity = 0.72;
        o.material.roughness = Math.max(0.3, (o.material.roughness ?? 0.6) * 0.88);
        o.material.metalness = 0.62;
      }
    }
  });
  const box = new THREE.Box3();
  pScene.traverse((o) => {
    if (o.isMesh && o.visible) {
      o.geometry.computeBoundingBox();
      const b = o.geometry.boundingBox.clone();
      b.applyMatrix4(o.matrixWorld);
      box.union(b);
    }
  });
  const center = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());
  const mount = new THREE.Group();
  const inner = new THREE.Group();
  inner.position.copy(center).multiplyScalar(-1);
  inner.rotation.y = Math.PI / 2;
  inner.add(pScene);
  mount.add(inner);
  const targetLen = 0.275;
  mount.scale.setScalar(targetLen / Math.max(0.001, size.x));
  mount.position.copy(P9_HIP.pos);
  mount.rotation.copy(P9_HIP.rot);
  mount.visible = false;
  camera.add(mount);
  VM.pistolMount = mount;
  // Tip marker inside the normalized pistol space
  const tip = new THREE.Object3D();
  tip.position.set(0, 0.018, -0.137);
  mount.add(tip);
  VM.pistolTip = tip;

  // Muzzle flash sprite + light (camera space)
  const flashTex = makeFlareTexture();
  const flashMat = new THREE.SpriteMaterial({ map: flashTex, color: 0xffd28a, transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, fog: false });
  const flash = new THREE.Sprite(flashMat);
  flash.scale.set(0.38, 0.38, 1);
  flash.visible = false;
  flash.renderOrder = 20;
  camera.add(flash);
  VM.flashSprite = flash;
  const flashLight = new THREE.PointLight(0xffa85a, 0, 9, 2);
  camera.add(flashLight);
  VM.flashLight = flashLight;

  // Enemy muzzle flash (world space shared sprite)
  const efMat = new THREE.SpriteMaterial({ map: flashTex, color: 0xffa050, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const ef = new THREE.Sprite(efMat);
  ef.scale.set(0.65, 0.65, 1);
  ef.visible = false;
  scene.add(ef);
  VM.enemyFlash = ef;

  // Weapon-mounted tactical light
  const spot = new THREE.SpotLight(0xdcebff, 0, 34, 0.42, 0.55, 1.25);
  spot.position.set(0.14, -0.1, -0.05);
  const tgt = new THREE.Object3D();
  tgt.position.set(0.02, -0.02, -12);
  camera.add(spot, tgt);
  spot.target = tgt;
  VM.light = spot;
  VM.lightTarget = tgt;

  VM.ready = true;
  setWeaponVisual('ak');
}

function akPlay(name, fade = 0.08, restart = true) {
  if (VM.frozen || !VM.ready) return;
  const next = VM.actions[name];
  const cur = VM.actions[VM.akMode];
  if (!next) return;
  if (VM.akMode === name && !restart) return;
  if (cur === next) { next.reset().play(); return; }
  next.enabled = true;
  next.setEffectiveTimeScale(name === 'reload' ? VM.clipDur.reload / WEAPONS.ak.reload : (name === 'fire' ? 2.6 : 1.0));
  next.setEffectiveWeight(1);
  if (restart) next.reset();
  next.play();
  if (cur) cur.crossFadeTo(next, fade, false);
  VM.akMode = name;
}

function setWeaponVisual(id) {
  if (!VM.ready) return;
  if (id === 'p9') {
    VM.mixer.stopAllAction();
    const idle = VM.actions.idle;
    idle.reset(); idle.setEffectiveWeight(1); idle.play();
    VM.mixer.setTime(1.2);
    VM.akMode = 'pistol';
    VM.frozen = true;
    VM.gunMeshes.forEach((m) => { m.visible = false; });
    VM.leftBones.forEach((b) => b.scale.setScalar(0.0001));
    VM.pistolMount.visible = true;
  } else {
    VM.frozen = false;
    VM.leftBones.forEach((b) => b.scale.setScalar(1));
    VM.gunMeshes.forEach((m) => { m.visible = true; });
    VM.pistolMount.visible = false;
    VM.mixer.stopAllAction();
    VM.akMode = 'idle';
    VM.actions.idle.reset().setEffectiveWeight(1).play();
    VM.actions.fire.stop(); VM.actions.reload.stop();
    VM.mixer.setTime(0.8);
  }
  VM.pose.kickZ = 0; VM.pose.kickRot = 0; VM.pose.kickYaw = 0;
}

function showViewmodel(visible) {
  if (!VM.ready) return;
  VM.akRig.visible = visible && (!P || P.weapon === 'ak');
  VM.pistolMount.visible = visible && !!P && P.weapon === 'p9';
  if (!visible) { VM.flashSprite.visible = false; VM.flashLight.intensity = 0; }
}

function getMuzzleCameraLocal(out) {
  if (!P) return out.set(0.05, 0.02, -0.6);
  if (P.weapon === 'p9' && VM.pistolTip) {
    camera.updateMatrixWorld(true);
    VM.pistolTip.getWorldPosition(out);
    camera.worldToLocal(out);
    return out;
  }
  camera.updateMatrixWorld(true);
  VM.akMuzzle.getWorldPosition(out);
  camera.worldToLocal(out);
  return out;
}

function triggerMuzzleFlash() {
  const local = getMuzzleCameraLocal(_v1);
  VM.flashSprite.position.copy(local);
  VM.flashSprite.material.rotation = rand(0, Math.PI * 2);
  const s = rand(0.22, 0.34) * (1 - VM.pose.ads * 0.38) * (P && P.weapon === 'p9' ? 0.7 : 1);
  VM.flashSprite.scale.set(s, s, 1);
  VM.flashSprite.visible = true;
  VM.flashT = VM.flashMax;
  VM.flashLight.position.copy(local);
  VM.flashLight.intensity = 11;
}

function updateViewModel(dt) {
  if (!VM.ready || !P || !R) return;
  const pose = VM.pose;
  const def = WEAPONS[P.weapon];
  const wState = P.weapons[P.weapon];
  // ADS blend
  const canAds = (input.ads || input.testAds) && !P.sprinting && !wState.reloading && P.switchT <= 0 && P.usingMed <= 0;
  pose.ads = damp(pose.ads, canAds ? 1 : 0, 12, dt);
  const ads = pose.ads;

  // weapon kick spring
  pose.kickZ = damp(pose.kickZ, 0, 13, dt);
  pose.kickRot = damp(pose.kickRot, 0, 12, dt);
  pose.kickYaw = damp(pose.kickYaw, 0, 12, dt);
  // sway
  pose.swayX = damp(pose.swayX, 0, 9, dt);
  pose.swayY = damp(pose.swayY, 0, 9, dt);

  // bob
  const speedN = clamp(P.speed / CFG.sprint, 0, 1);
  const wantBob = (P.onGround && P.speed > 0.5) ? 1 : 0;
  pose.bobAmt = damp(pose.bobAmt, wantBob, 8, dt);
  if (wantBob) pose.bobT += dt * (P.sprinting ? 12.2 : P.crouching ? 6.6 : 8.8);
  const bobScale = pose.bobAmt * (1 - ads * 0.74);
  let bx = Math.sin(pose.bobT) * 0.0105 * bobScale * (P.sprinting ? 1.75 : 1);
  let by = -Math.abs(Math.cos(pose.bobT)) * 0.0095 * bobScale * (P.sprinting ? 1.5 : 1);

  // equip + reload + sprint lowers
  const equipN = P.switchT > 0 ? clamp(P.switchT / 0.36, 0, 1) : 0;
  const equipY = -Math.sin(equipN * Math.PI) * 0.2 - equipN * 0.08;
  const sprintLower = P.sprinting ? 1 : 0;
  P.sprintLower = damp(P.sprintLower ?? 0, sprintLower, 10, dt);
  const sprintY = -P.sprintLower * 0.035;
  const sprintRoll = P.sprintLower * deg(-7);
  const landY = -P.landDip * 0.5;

  // reload drop for the sidearm (AK has an animated reload)
  let reloadDrop = 0, reloadRoll = 0;
  if (wState.reloading && P.weapon === 'p9') {
    const f = clamp(1 - wState.reloadT / wState.reloadDur, 0, 1);
    reloadDrop = Math.sin(f * Math.PI) * 0.24;
    reloadRoll = Math.sin(f * Math.PI) * deg(-26);
  }
  // medical dip
  const medDip = P.usingMed > 0 ? Math.sin(clamp(1 - P.usingMed / 1.6, 0, 1) * Math.PI) * 0.07 : 0;

  const swayAmp = 1 - ads * 0.55;
  const sx = pose.swayX * swayAmp;
  const sy = pose.swayY * swayAmp;

  if (P.weapon === 'ak') {
    // Rig base + ADS shift + bob/sway/kick
    const px = AK_RIG_BASE.pos.x + AK_ADS_OFFSET.pos.x * ads + bx + sx;
    const py = AK_RIG_BASE.pos.y + AK_ADS_OFFSET.pos.y * ads + by + sy + equipY + sprintY + landY - medDip - reloadDrop * 0.25;
    const pz = AK_RIG_BASE.pos.z + AK_ADS_OFFSET.pos.z * ads + pose.kickZ;
    VM.akRig.position.set(px, py, pz);
    VM.akRig.rotation.set(
      AK_RIG_BASE.rot.x + AK_ADS_OFFSET.rot.x * ads - pose.kickRot * deg(1),
      AK_RIG_BASE.rot.y + AK_ADS_OFFSET.rot.y * ads + pose.kickYaw * deg(1) + sx * 1.9,
      AK_RIG_BASE.rot.z + AK_ADS_OFFSET.rot.z * ads + sprintRoll + sx * 1.4
    );
  } else {
    // P9 base hip/ads + bob/sway/kick/reload
    const px = lerp(P9_HIP.pos.x, P9_ADS.pos.x, ads) + bx * 0.85 + sx * 0.8;
    const py = lerp(P9_HIP.pos.y, P9_ADS.pos.y, ads) + by * 0.9 + sy * 0.8 + equipY + sprintY + landY - medDip - reloadDrop;
    const pz = lerp(P9_HIP.pos.z, P9_ADS.pos.z, ads) + pose.kickZ * 1.25;
    VM.pistolMount.position.set(px, py, pz);
    VM.pistolMount.rotation.set(
      lerp(P9_HIP.rot.x, P9_ADS.rot.x, ads) - pose.kickRot * deg(1.05),
      lerp(P9_HIP.rot.y, P9_ADS.rot.y, ads) + pose.kickYaw * deg(1) + sx * 1.4,
      lerp(P9_HIP.rot.z, P9_ADS.rot.z, ads) + reloadRoll + sprintRoll * 0.5 + sx * 1.0
    );
    // Keep the (single) visible arm in its base hip pose so the hand stays wrapped around the grip.
    VM.akRig.position.set(
      AK_RIG_BASE.pos.x,
      AK_RIG_BASE.pos.y + equipY + sprintY + landY - medDip - reloadDrop * 0.9,
      AK_RIG_BASE.pos.z
    );
    VM.akRig.rotation.set(AK_RIG_BASE.rot.x, AK_RIG_BASE.rot.y, AK_RIG_BASE.rot.z);
  }

  // Muzzle flash decay
  if (VM.flashT > 0) {
    VM.flashT -= dt;
    const k = clamp(VM.flashT / VM.flashMax, 0, 1);
    VM.flashSprite.material.opacity = k;
    VM.flashSprite.visible = k > 0.02;
    VM.flashLight.intensity = 11 * k;
  } else if (VM.flashSprite.visible) {
    VM.flashSprite.visible = false;
    VM.flashLight.intensity = 0;
  }
  if (VM.enemyFlashT > 0) {
    VM.enemyFlashT -= dt;
    VM.enemyFlash.material.opacity = clamp(VM.enemyFlashT / 0.055, 0, 1);
    VM.enemyFlash.visible = VM.enemyFlashT > 0;
  }

  // Tactical light
  if (VM.light) VM.light.intensity = P.lightOn ? 72 : 0;

  // AK animation return from fire
  if (!VM.frozen) {
    if (VM.akReturnT > 0) {
      VM.akReturnT -= dt;
      if (VM.akReturnT <= 0 && VM.akMode === 'fire' && !wState.reloading) {
        akPlay('idle', 0.15, true);
      }
    }
    if (VM.frozen) { /* switched to pistol this frame */ }
    else VM.mixer.update(dt);
  }
}

/* ============================================================
   11 · COLLISION / RAY CASTING
   ============================================================ */
function rayBox(ox, oy, oz, dx, dy, dz, b, maxT) {
  let tmin = 0, tmax = maxT;
  // X
  if (Math.abs(dx) < 1e-8) {
    if (ox < b.minX || ox > b.maxX) return Infinity;
  } else {
    let t1 = (b.minX - ox) / dx, t2 = (b.maxX - ox) / dx;
    if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
    if (t1 > tmin) tmin = t1;
    if (t2 < tmax) tmax = t2;
    if (tmin > tmax) return Infinity;
  }
  // Y
  if (Math.abs(dy) < 1e-8) {
    if (oy < b.minY || oy > b.maxY) return Infinity;
  } else {
    let t1 = (b.minY - oy) / dy, t2 = (b.maxY - oy) / dy;
    if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
    if (t1 > tmin) tmin = t1;
    if (t2 < tmax) tmax = t2;
    if (tmin > tmax) return Infinity;
  }
  // Z
  if (Math.abs(dz) < 1e-8) {
    if (oz < b.minZ || oz > b.maxZ) return Infinity;
  } else {
    let t1 = (b.minZ - oz) / dz, t2 = (b.maxZ - oz) / dz;
    if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
    if (t1 > tmin) tmin = t1;
    if (t2 < tmax) tmax = t2;
    if (tmin > tmax) return Infinity;
  }
  return tmin;
}

function rayWorldDist(ox, oy, oz, dx, dy, dz, maxDist) {
  let best = maxDist;
  let bestTag = null;
  const cols = G.colliders;
  for (let i = 0; i < cols.length; i++) {
    const c = cols[i];
    const t = rayBox(ox, oy, oz, dx, dy, dz, c, best);
    if (t < best) { best = t; bestTag = c.tag; }
  }
  if (dy < -1e-6) {
    const tg = -oy / dy;
    if (tg >= 0 && tg < best) { best = tg; bestTag = 'ground'; }
  }
  if (dy > 1e-6) {
    // no ceiling, but keep a sanity ceiling so rounds don't fly forever
    const tc = (26 - oy) / dy;
    if (tc > 0 && tc < best) { best = tc; bestTag = 'sky'; }
  }
  return { t: best, tag: bestTag };
}

function rayWorld(ox, oy, oz, dx, dy, dz, maxDist) {
  const r = rayWorldDist(ox, oy, oz, dx, dy, dz, maxDist);
  return { t: r.t, tag: r.tag, x: ox + dx * r.t, y: oy + dy * r.t, z: oz + dz * r.t };
}

function hasLOS(ax, ay, az, bx, by, bz) {
  const dx = bx - ax, dy = by - ay, dz = bz - az;
  const d = Math.hypot(dx, dy, dz);
  if (d < 0.001) return true;
  const r = rayWorldDist(ax, ay, az, dx / d, dy / d, dz / d, d);
  return r.t >= d - 0.22;
}

function moveCircle(ent, dx, dz, r) {
  const sx = ent.x, sz = ent.z;
  const cols = G.colliders;
  let nx = ent.x + dx;
  for (let i = 0; i < cols.length; i++) {
    const c = cols[i];
    if (c.maxY < 0.25) continue;
    if (nx + r > c.minX && nx - r < c.maxX && ent.z + r > c.minZ && ent.z - r < c.maxZ) {
      if (dx > 0) nx = Math.min(nx, c.minX - r);
      else if (dx < 0) nx = Math.max(nx, c.maxX + r);
    }
  }
  nx = clamp(nx, BOUNDS.minX, BOUNDS.maxX);
  let nz = ent.z + dz;
  for (let i = 0; i < cols.length; i++) {
    const c = cols[i];
    if (c.maxY < 0.25) continue;
    if (nx + r > c.minX && nx - r < c.maxX && nz + r > c.minZ && nz - r < c.maxZ) {
      if (dz > 0) nz = Math.min(nz, c.minZ - r);
      else if (dz < 0) nz = Math.max(nz, c.maxZ + r);
    }
  }
  nz = clamp(nz, BOUNDS.minZ, BOUNDS.maxZ);
  ent.x = nx; ent.z = nz;
  return Math.hypot(nx - sx, nz - sz);
}

/* ============================================================
   12 · NAVIGATION GRID + A*
   ============================================================ */
function buildNavGrid() {
  const minX = -6.5, minZ = -7.5, cell = 1, cols = 50, rows = 50;
  const walk = new Uint8Array(cols * rows);
  const clearance = 0.62;
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const cx = minX + (i + 0.5) * cell, cz = minZ + (j + 0.5) * cell;
      let ok = cx > BOUNDS.minX + 0.35 && cx < BOUNDS.maxX - 0.35 && cz > BOUNDS.minZ + 0.35 && cz < BOUNDS.maxZ - 0.35;
      if (ok) {
        for (let k = 0; k < G.colliders.length; k++) {
          const c = G.colliders[k];
          if (c.maxY < 0.25) continue;
          if (cx > c.minX - clearance && cx < c.maxX + clearance && cz > c.minZ - clearance && cz < c.maxZ + clearance) { ok = false; break; }
        }
      }
      walk[j * cols + i] = ok ? 1 : 0;
    }
  }
  const nav = { minX, minZ, cell, cols, rows, walk };
  nav.cellOf = (x, z) => {
    const i = clamp(Math.floor((x - minX) / cell), 0, cols - 1);
    const j = clamp(Math.floor((z - minZ) / cell), 0, rows - 1);
    return j * cols + i;
  };
  nav.center = (idx) => {
    const i = idx % cols, j = Math.floor(idx / cols);
    return { x: minX + (i + 0.5) * cell, z: minZ + (j + 0.5) * cell };
  };
  nav.nearest = (idx) => {
    if (walk[idx]) return idx;
    const i0 = idx % cols, j0 = Math.floor(idx / cols);
    for (let r = 1; r <= 6; r++) {
      for (let dj = -r; dj <= r; dj++) {
        for (let di = -r; di <= r; di++) {
          if (Math.max(Math.abs(di), Math.abs(dj)) !== r) continue;
          const ni = i0 + di, nj = j0 + dj;
          if (ni < 0 || nj < 0 || ni >= cols || nj >= rows) continue;
          const n = nj * cols + ni;
          if (walk[n]) return n;
        }
      }
    }
    return -1;
  };
  G.nav = nav;
}

function findPath(sx, sz, tx, tz) {
  const nav = G.nav;
  if (!nav) return [];
  const { cols, rows, walk, cell, minX, minZ } = nav;
  const startCell = nav.cellOf(sx, sz);
  const goalRaw = nav.cellOf(tx, tz);
  const start = nav.nearest(startCell);
  const goal = nav.nearest(goalRaw);
  if (start < 0 || goal < 0) return [];

  if (start === goal) {
    const c = nav.center(goal);
    if (walk[goalRaw]) return [{ x: tx, z: tz }];
    return [c];
  }

  const total = cols * rows;
  const gScore = new Float32Array(total).fill(Infinity);
  const came = new Int32Array(total).fill(-1);
  const closed = new Uint8Array(total);
  const heapF = [], heapI = [];
  const push = (f, idx) => {
    let n = heapF.length;
    heapF.push(f); heapI.push(idx);
    while (n > 0) {
      const p = (n - 1) >> 1;
      if (heapF[p] <= heapF[n]) break;
      const tf = heapF[p]; heapF[p] = heapF[n]; heapF[n] = tf;
      const ti = heapI[p]; heapI[p] = heapI[n]; heapI[n] = ti;
      n = p;
    }
  };
  const pop = () => {
    const topF = heapF[0], topI = heapI[0];
    const lastF = heapF.pop(), lastI = heapI.pop();
    if (heapF.length) {
      heapF[0] = lastF; heapI[0] = lastI;
      let n = 0;
      const len = heapF.length;
      while (true) {
        let l = n * 2 + 1, r = l + 1, m = n;
        if (l < len && heapF[l] < heapF[m]) m = l;
        if (r < len && heapF[r] < heapF[m]) m = r;
        if (m === n) break;
        const tf = heapF[m]; heapF[m] = heapF[n]; heapF[n] = tf;
        const ti = heapI[m]; heapI[m] = heapI[n]; heapI[n] = ti;
        n = m;
      }
    }
    return [topF, topI];
  };
  const gi = goal % cols, gj = Math.floor(goal / cols);
  const oct = (i, j) => {
    const dx = Math.abs(i - gi), dz = Math.abs(j - gj);
    return (dx + dz) + (Math.SQRT2 - 2) * Math.min(dx, dz);
  };
  gScore[start] = 0;
  push(oct(start % cols, Math.floor(start / cols)), start);
  const dirs = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2]];
  let found = false;
  let guard = 0;
  while (heapF.length && guard++ < 6000) {
    const [, cur] = pop();
    if (closed[cur]) continue;
    closed[cur] = 1;
    if (cur === goal) { found = true; break; }
    const ci = cur % cols, cj = Math.floor(cur / cols);
    for (let k = 0; k < 8; k++) {
      const di = dirs[k][0], dj = dirs[k][1], cost = dirs[k][2];
      const ni = ci + di, nj = cj + dj;
      if (ni < 0 || nj < 0 || ni >= cols || nj >= rows) continue;
      const nidx = nj * cols + ni;
      if (!walk[nidx] || closed[nidx]) continue;
      if (di !== 0 && dj !== 0) {
        if (!walk[cj * cols + ni] || !walk[nj * cols + ci]) continue;
      }
      const ng = gScore[cur] + cost;
      if (ng < gScore[nidx] - 1e-5) {
        gScore[nidx] = ng;
        came[nidx] = cur;
        push(ng + oct(ni, nj), nidx);
      }
    }
  }
  if (!found) return [];
  const rev = [];
  let cur = goal;
  while (cur !== -1 && cur !== start) { rev.push(cur); cur = came[cur]; }
  rev.reverse();
  const pts = rev.map((idx) => nav.center(idx));
  if (walk[goalRaw] && pts.length) {
    const c = nav.center(goalRaw);
    if (Math.hypot(tx - c.x, tz - c.z) < 0.6) pts[pts.length - 1] = { x: tx, z: tz };
  }
  return pts;
}

function followPath(e, speed, dt, tol = 0.35) {
  if (!e.path || e.pathIdx >= e.path.length) return { done: true, speed: 0 };
  let loops = 0;
  while (e.pathIdx < e.path.length && loops < 2) {
    const wp = e.path[e.pathIdx];
    const dx = wp.x - e.x, dz = wp.z - e.z;
    const d = Math.hypot(dx, dz);
    if (d <= tol) { e.pathIdx++; loops++; continue; }
    const ux = dx / d, uz = dz / d;
    const step = Math.min(d, speed * dt);
    const moved = moveCircle(e, ux * step, uz * step, e.radius);
    e.vx = ux * (moved / Math.max(dt, 1e-5));
    e.vz = uz * (moved / Math.max(dt, 1e-5));
    if (e.pathIdx >= e.path.length) return { done: true, speed: moved / Math.max(dt, 1e-5) };
    return { done: false, speed: moved / Math.max(dt, 1e-5) };
  }
  if (e.pathIdx >= e.path.length) return { done: true, speed: 0 };
  return { done: false, speed: 0 };
}

/* ============================================================
   13 · ENEMY OPERATORS (Helix Security)
   ============================================================ */
const _enemyRay = { t: 0, head: false };

function faceYaw(dx, dz) {
  return Math.atan2(-dx, -dz) + (S.faceOffset || 0);
}

function raySphere(ox, oy, oz, dx, dy, dz, cx, cy, cz, r) {
  const lx = ox - cx, ly = oy - cy, lz = oz - cz;
  const b = lx * dx + ly * dy + lz * dz;
  const c = lx * lx + ly * ly + lz * lz - r * r;
  const disc = b * b - c;
  if (disc < 0) return null;
  const sq = Math.sqrt(disc);
  const t1 = -b - sq, t2 = -b + sq;
  if (t1 > 0.04) return t1;
  if (t2 > 0.04) return t2;
  return null;
}

function rayVerticalCapsule(ox, oy, oz, dx, dy, dz, cx, cz, y0, y1, r) {
  let best = Infinity;
  const rx = ox - cx, rz = oz - cz;
  const a = dx * dx + dz * dz;
  const b = 2 * (rx * dx + rz * dz);
  const c = rx * rx + rz * rz - r * r;
  if (a > 1e-8) {
    const disc = b * b - 4 * a * c;
    if (disc >= 0) {
      const sq = Math.sqrt(disc);
      const t1 = (-b - sq) / (2 * a), t2 = (-b + sq) / (2 * a);
      for (const t of [t1, t2]) {
        if (t > 0.04 && t < best) {
          const y = oy + dy * t;
          if (y >= y0 && y <= y1) best = t;
        }
      }
    }
  }
  const ts1 = raySphere(ox, oy, oz, dx, dy, dz, cx, y0, cz, r);
  if (ts1 !== null && ts1 < best) best = ts1;
  const ts2 = raySphere(ox, oy, oz, dx, dy, dz, cx, y1, cz, r);
  if (ts2 !== null && ts2 < best) best = ts2;
  return best < Infinity ? best : null;
}

function raycastEnemies(ox, oy, oz, dx, dy, dz, maxT) {
  let best = null;
  let bestT = maxT;
  for (let i = 0; i < G.enemies.length; i++) {
    const e = G.enemies[i];
    if (e.dead) continue;
    const s = e.scale;
    const headT = raySphere(ox, oy, oz, dx, dy, dz, e.x, 1.62 * s, e.z, 0.215 * s);
    const bodyT = rayVerticalCapsule(ox, oy, oz, dx, dy, dz, e.x, e.z, 0.34 * s, 1.38 * s, 0.36 * s);
    let t = null, head = false;
    if (headT !== null && (bodyT === null || headT <= bodyT + 0.25)) { t = headT; head = true; }
    else if (bodyT !== null) { t = bodyT; head = false; }
    if (t !== null && t > 0.05 && t < bestT) { bestT = t; best = { enemy: e, t, head }; }
  }
  return best;
}

function spawnEnemy(def) {
  const template = S.soldierTemplate;
  const model = cloneSkeleton(template);
  const heavy = !!def.heavy;
  const scale = heavy ? 1.17 : 0.97;
  model.scale.setScalar(scale);
  model.rotation.set(0, 0, 0);
  model.position.set(0, 0, 0);

  const matCache = new Map();
  const armorMats = [];
  const visorMats = [];
  const tint = heavy ? new THREE.Color(0x8f5148) : new THREE.Color(0x7f91a0);
  model.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true;
    o.receiveShadow = false;
    o.frustumCulled = false;
    const isVisor = /visor/i.test(o.name || '') || (o.material && /visor/i.test(o.material.name || ''));
    const src = o.material;
    if (!src) return;
    const key = src.uuid + (isVisor ? 'v' : 'a');
    if (!matCache.has(key)) {
      const m = src.clone();
      if (isVisor) {
        m.color = new THREE.Color(0x1c0503);
        m.emissive = new THREE.Color(heavy ? 0xff341c : 0xff5a24);
        m.emissiveIntensity = 2.8;
        m.toneMapped = true;
        visorMats.push(m);
      } else {
        m.color = (m.color || new THREE.Color(0xffffff)).clone().multiply(tint);
        if (m.emissive) { m.emissive = new THREE.Color(0x000000); m.emissiveIntensity = 0; }
        m.envMapIntensity = 0.36;
        m.roughness = Math.min(1, (m.roughness ?? 0.8) * 1.04);
        armorMats.push(m);
      }
      matCache.set(key, m);
    }
    o.material = matCache.get(key);
  });

  const group = new THREE.Group();
  group.add(model);
  const patrol = def.patrol || [[def.x, def.z]];
  const firstYaw = patrol.length > 1 ? faceYaw(patrol[1][0] - def.x, patrol[1][1] - def.z) : faceYaw(0, -1);
  group.position.set(def.x, 0, def.z);
  group.rotation.y = firstYaw;
  scene.add(group);

  const mixer = new THREE.AnimationMixer(model);
  const anims = {};
  for (const name of ['Idle', 'Walk', 'Run']) {
    const clip = THREE.AnimationClip.findByName(S.soldierAnims, name) || S.soldierAnims.find((c) => c.name.toLowerCase() === name.toLowerCase());
    if (!clip) continue;
    const act = mixer.clipAction(clip);
    act.play();
    act.setEffectiveWeight(name === 'Idle' ? 1 : 0);
    act.setEffectiveTimeScale(name === 'Walk' ? 1.12 : name === 'Run' ? 1.18 : 0.95);
    act.enabled = true;
    anims[name] = act;
  }
  mixer.update(0);

  const e = {
    id: def.id, name: def.name || (heavy ? 'HELIX HEAVY' : 'HELIX RIFLEMAN'), heavy,
    scale, radius: CFG.enemyRadius * (heavy ? 1.12 : 1),
    x: def.x, z: def.z, yaw: firstYaw, group, model, mixer, anims,
    armorMats, visorMats,
    hp: heavy ? 235 : 105, maxHp: heavy ? 235 : 105,
    dead: false, searched: false, deadT: 0, fallDir: 1, hitFlashT: 0,
    alerted: false, mode: 'patrol', state: 'patrol',
    patrol, patrolIdx: patrol.length > 1 ? 1 : 0, waitT: rand(0.4, 1.8),
    path: [], pathIdx: 0, repathT: 0, vx: 0, vz: 0,
    lastKnown: { x: def.x, z: def.z }, alertT: 0, searchT: 0,
    canSee: false, reactT: rand(0.2, 0.5), fireCd: rand(0.3, 0.9), burstLeft: 0, burstT: 0, burstInt: heavy ? 0.095 : 0.12,
    strafeDir: Math.random() < 0.5 ? -1 : 1, strafeT: rand(0.6, 1.8),
    sight: heavy ? 33 : 31, fireRange: heavy ? 34 : 32, viewAngle: deg(118),
    animW: [1, 0, 0], seed: Math.random() * 10,
  };
  G.enemies.push(e);
  return e;
}

function clearEnemies() {
  for (const e of G.enemies) {
    if (e.group) {
      scene.remove(e.group);
      e.group.traverse((o) => { if (o.isMesh && o.material && o.material.dispose) o.material.dispose(); });
    }
    if (e.mixer) e.mixer.stopAllAction();
  }
  G.enemies.length = 0;
}

function spawnInitialEnemies() {
  clearEnemies();
  for (const def of ENEMY_DEFS) {
    const e = spawnEnemy({ ...def, patrol: def.patrol.map((p) => [p[0], p[1]]) });
    e.patrolIdx = def.patrol.length > 1 ? 1 : 0;
  }
}

function contactToast(e) {
  if (!R || R.ended) return;
  if (R.elapsed - G.lastContactToast < 3.2) return;
  G.lastContactToast = R.elapsed;
  showToast('CONTACT — ' + e.name, 'Helix security has spotted you. Break line of sight.', 'red', 2600);
  addKillfeed('CONTACT', e.name, 'enemy');
  Audio.alert();
}

function alertEnemy(e, x, z, mode = 'search', silent = false) {
  if (e.dead) return;
  const was = e.alerted;
  const prevMode = e.mode;
  e.alerted = true;
  e.alertT = 0;
  e.searchT = 0;
  if (mode === 'combat') {
    e.mode = 'combat'; e.state = 'combat';
    e.lastKnown.x = x; e.lastKnown.z = z;
  } else {
    if (!was || prevMode !== 'combat') { e.mode = 'search'; e.state = 'search'; }
    if (!was) {
      e.lastKnown.x = x + rand(-1.8, 1.8);
      e.lastKnown.z = z + rand(-1.8, 1.8);
    }
  }
  if (!was) {
    e.path = []; e.pathIdx = 0; e.repathT = 0;
    e.fireCd = rand(0.45, 0.9);
    e.burstLeft = 0;
    e.reactT = rand(0.3, 0.65);
    e.waitT = 0;
    if (mode === 'combat' && !silent) contactToast(e);
  }
}

function alertByNoise(x, z, radius, silent = true) {
  for (const e of G.enemies) {
    if (e.dead || e.alerted) continue;
    const d = Math.hypot(e.x - x, e.z - z);
    if (d < radius) {
      alertEnemy(e, x, z, 'search', silent);
      e.reactT = rand(0.45, 0.95);
    }
  }
}

function applyEnemyFlash(e) {
  const f = clamp(e.hitFlashT, 0, 1) * 0.9;
  for (const m of e.armorMats) {
    if (m.emissive) m.emissive.setRGB(f, f * 0.24, f * 0.1);
  }
}

function damageEnemy(e, amount, head, hitPoint, hitDir) {
  if (e.dead) return;
  e.hp -= amount;
  e.hitFlashT = 1;
  applyEnemyFlash(e);
  if (!e.alerted) alertEnemy(e, P.x, P.z, 'combat', true);
  else { e.lastKnown.x = P.x; e.lastKnown.z = P.z; e.alertT = 0; e.mode = 'combat'; e.state = 'combat'; }
  alertByNoise(e.x, e.z, 10, true);
  // hit spray
  if (hitPoint) {
    spawnSparks(hitPoint, 6, head ? [1.0, 0.82, 0.45] : [1.0, 0.35, 0.25], 3.2);
    spawnPuff(hitPoint, head ? 0xff5a4a : 0x8b2a22, 0.28, 0.24, 0.35);
  }
  if (e.hp <= 0) {
    killEnemy(e, head);
  }
}

function killEnemy(e, head = false) {
  if (e.dead) return;
  if (!R || R.ended) return;
  e.dead = true; e.hp = 0;
  e.alerted = false; e.mode = 'dead'; e.state = 'dead';
  e.burstLeft = 0;
  e.deadT = 0;
  e.fallDir = head ? -1 : 1;
  e.model.rotation.x = 0;
  e.model.position.y = 0;
  R.kills++;
  addKillfeed('ROOK', e.name + (head ? ' · HEADSHOT' : ''), 'green');
  Audio.hit(head, true);
  alertByNoise(e.x, e.z, 9, true);
}

function enemyShoot(e, dist) {
  if (!R || R.ended || e.dead) return;
  const dx = P.x - e.x, dz = P.z - e.z;
  const d = Math.hypot(dx, dz) || 1;
  const ux = dx / d, uz = dz / d;
  const s = e.scale;
  const ox = e.x + ux * 0.42 - uz * 0.17;
  const oy = 1.4 * s;
  const oz = e.z + uz * 0.42 + ux * 0.17;
  const tx0 = P.x, ty0 = camera.position.y - 0.24, tz0 = P.z;

  let acc = e.heavy ? 0.6 : 0.58;
  acc *= clamp(1.12 - dist * 0.018, 0.3, 0.9);
  if (P.sprinting) acc *= 0.66;
  else if (P.crouching) acc *= 0.84;
  else if (P.speed > 1.0) acc *= 0.86;
  if (!P.onGround) acc *= 0.8;
  if (dist < 4.2) acc *= 0.8;
  let tx = tx0, ty = ty0, tz = tz0;
  const roll = Math.random() < acc;
  if (!roll) {
    const side = Math.random() < 0.5 ? -1 : 1;
    const off = rand(0.4, 1.0);
    tx += -uz * side * off; tz += ux * side * off; ty += rand(-0.5, 0.6);
  }
  let rx = tx - ox, ry = ty - oy, rz = tz - oz;
  const rl = Math.hypot(rx, ry, rz) || 1;
  rx /= rl; ry /= rl; rz /= rl;
  const worldT = rayWorldDist(ox, oy, oz, rx, ry, rz, rl + 0.6).t;
  const blocked = worldT < rl - 0.35;
  const endT = Math.min(rl, worldT);
  const ex = ox + rx * endT, ey = oy + ry * endT, ez = oz + rz * endT;

  spawnTracer({ x: ox, y: oy, z: oz }, { x: ex, y: ey, z: ez }, 0xff9d5a, 0.075, 0.85);
  if (blocked || (!roll && worldT < rl - 0.05)) {
    spawnSparks({ x: ex, y: ey, z: ez }, 4, [1.0, 0.72, 0.35], 2.6);
  }
  // world-space muzzle flash
  VM.enemyFlash.position.set(ox + rx * 0.22, oy + ry * 0.22 + 0.02, oz + rz * 0.22);
  VM.enemyFlash.material.rotation = rand(0, Math.PI * 2);
  VM.enemyFlash.scale.setScalar(e.heavy ? 0.9 : 0.64);
  VM.enemyFlash.visible = true;
  VM.enemyFlashT = 0.055;
  Audio.gunshot(e.heavy ? 'enemyHeavy' : 'enemy', dist);
  if (roll && !blocked) {
    damagePlayer(e.heavy ? rand(10.5, 13.5) : rand(6.5, 9.5), e.x, e.z);
  }
}

function updateEnemyDead(e, dt) {
  if (e.deadT < 1) {
    e.deadT = Math.min(1, e.deadT + dt / 0.52);
    const t = 1 - Math.pow(1 - e.deadT, 2);
    e.model.rotation.x = -e.fallDir * t * Math.PI / 2 * 0.96;
    e.model.position.y = t * 0.03;
  }
}

function updateEnemy(e, dt) {
  if (R.ended) return;
  if (e.dead) { updateEnemyDead(e, dt); return; }

  if (e.hitFlashT > 0) {
    e.hitFlashT = Math.max(0, e.hitFlashT - dt * 3.4);
    applyEnemyFlash(e);
  }
  if (e.reactT > 0) e.reactT = Math.max(0, e.reactT - dt);
  e.fireCd -= dt;
  e.strafeT -= dt;

  const dx = P.x - e.x, dz = P.z - e.z;
  const dist = Math.hypot(dx, dz) || 1;
  const eye = { x: e.x, y: 1.6 * e.scale, z: e.z };
  const playerEye = { x: P.x, y: camera.position.y, z: P.z };
  const los = dist < e.sight + 10 && hasLOS(eye.x, eye.y, eye.z, playerEye.x, playerEye.y, playerEye.z);
  e.canSee = los;

  // -------- detection
  if (!e.alerted) {
    let detect = false;
    const detRange = e.sight * (P.crouching ? 0.58 : 1) * (P.sprinting ? 1.08 : 1);
    if (los) {
      if (dist < 4.4) detect = true;
      else if (dist < detRange) {
        const fx = -Math.sin(e.yaw - (S.faceOffset || 0)), fz = -Math.cos(e.yaw - (S.faceOffset || 0));
        const dot = (fx * dx + fz * dz) / dist;
        if (dot > Math.cos(e.viewAngle / 2)) detect = true;
      }
    }
    if (detect) {
      alertEnemy(e, P.x, P.z, 'combat', false);
    }
  }

  let moveSpeed = 0;
  let targetYaw = e.yaw;
  e.vx = 0; e.vz = 0;

  if (!e.alerted) {
    // -------- PATROL
    e.mode = 'patrol'; e.state = 'patrol';
    if (e.waitT > 0) {
      e.waitT -= dt;
      if (e.waitT <= 0 && e.patrol.length > 1) {
        e.patrolIdx = (e.patrolIdx + 1) % e.patrol.length;
        e.path = []; e.pathIdx = 0;
      }
    } else {
      const wp = e.patrol[e.patrolIdx] || [e.x, e.z];
      e.repathT -= dt;
      if (!e.path || e.pathIdx >= e.path.length || e.repathT <= 0) {
        if (!e.path || e.pathIdx >= e.path.length) {
          e.path = findPath(e.x, e.z, wp[0], wp[1]); e.pathIdx = 0; e.repathT = 2.4;
        }
      }
      const res = followPath(e, e.heavy ? 1.28 : 1.52, dt, 0.5);
      moveSpeed = res.speed;
      if (moveSpeed > 0.08) targetYaw = faceYaw(e.vx, e.vz);
      if (res.done) {
        e.waitT = rand(1.1, 2.8);
        e.path = []; e.pathIdx = 0;
      }
    }
  } else {
    // -------- ALERTED
    if (los && e.alerted) {
      const inCombat = e.mode === 'combat' || e.alertT < 0.3;
      if (inCombat) {
        e.mode = 'combat'; e.state = 'combat';
        e.lastKnown.x = P.x; e.lastKnown.z = P.z;
        e.alertT = 0;
      }
    }
    e.alertT += dt;

    if (e.mode === 'combat') {
      const aimYaw = faceYaw(dx, dz);
      const idealMin = e.heavy ? 5.0 : 6.4;
      const idealMax = e.heavy ? 13.5 : 17.5;

      if (los) {
        targetYaw = aimYaw;

        // fire control
        if (e.burstLeft > 0) {
          e.burstT -= dt;
          if (e.burstT <= 0) {
            enemyShoot(e, dist);
            e.burstLeft--;
            e.burstT = e.burstInt;
            if (e.burstLeft <= 0) e.fireCd = e.heavy ? rand(1.55, 2.25) : rand(1.3, 2.05);
            if (R.ended) return;
          }
        } else if (e.reactT <= 0 && e.fireCd <= 0 && dist < e.fireRange) {
          e.burstLeft = e.heavy ? 3 + Math.floor(rand(0, 2)) : 2 + Math.floor(rand(0, 2));
          e.burstT = 0.03;
          e.burstInt = e.heavy ? 0.095 : 0.122;
        }

        // range keeping + strafing
        const ux = dx / dist, uz = dz / dist;
        let mx = 0, mz = 0;
        if (dist > idealMax) { mx += ux * 1.0; mz += uz * 1.0; }
        else if (dist < idealMin) { mx -= ux * 1.0; mz -= uz * 1.0; }
        if (e.strafeT <= 0) {
          e.strafeDir = Math.random() < 0.5 ? -1 : 1;
          e.strafeT = rand(0.9, 2.2);
        }
        const strafeW = (dist <= idealMax && dist >= idealMin) ? 1.0 : 0.38;
        mx += -uz * e.strafeDir * strafeW;
        mz += ux * e.strafeDir * strafeW;
        const ml = Math.hypot(mx, mz) || 1;
        const spd = dist > idealMax ? (e.heavy ? 2.9 : 3.7) : (e.heavy ? 1.15 : 1.55);
        const moved = moveCircle(e, (mx / ml) * spd * dt, (mz / ml) * spd * dt, e.radius);
        moveSpeed = moved / Math.max(dt, 1e-4);
        if (moved < spd * dt * 0.3) {
          e.strafeDir *= -1;
          e.strafeT = rand(0.6, 1.2);
        }
        e.path = []; e.pathIdx = 0;
      } else {
        // lost sight while in combat: push to last known position
        const ldx = e.lastKnown.x - e.x, ldz = e.lastKnown.z - e.z;
        const ld = Math.hypot(ldx, ldz);
        if (ld > 0.95) {
          e.repathT -= dt;
          if (!e.path || e.pathIdx >= e.path.length || e.repathT <= 0) {
            e.path = findPath(e.x, e.z, e.lastKnown.x, e.lastKnown.z);
            e.pathIdx = 0; e.repathT = 0.65;
          }
          const res = followPath(e, e.heavy ? 3.25 : 4.1, dt, 0.42);
          moveSpeed = res.speed;
          if (moveSpeed > 0.08) targetYaw = faceYaw(e.vx, e.vz);
          if (res.done) { e.searchT += dt; targetYaw = faceYaw(dx, dz); }
        } else {
          e.searchT += dt;
          targetYaw = faceYaw(dx, dz) + Math.sin(R.elapsed * 1.5 + e.seed) * 0.7;
        }
        if (e.alertT > (e.heavy ? 15 : 12)) {
          e.alerted = false; e.mode = 'patrol'; e.state = 'patrol';
          e.path = []; e.pathIdx = 0; e.burstLeft = 0; e.waitT = 0.25; e.searchT = 0;
          if (!e.heavy) addKillfeed('HELIX LOST', 'CONTACT', '');
          return;
        }
      }
    } else {
      // -------- SEARCH (moving toward a sound / report)
      const ldx = e.lastKnown.x - e.x, ldz = e.lastKnown.z - e.z;
      const ld = Math.hypot(ldx, ldz);
      if (ld > 0.95) {
        e.repathT -= dt;
        if (!e.path || e.pathIdx >= e.path.length || e.repathT <= 0) {
          e.path = findPath(e.x, e.z, e.lastKnown.x, e.lastKnown.z);
          e.pathIdx = 0; e.repathT = 0.65;
        }
        const res = followPath(e, e.heavy ? 3.25 : 4.05, dt, 0.45);
        moveSpeed = res.speed;
        if (moveSpeed > 0.08) targetYaw = faceYaw(e.vx, e.vz);
        if (res.done) { e.searchT += 0.1; targetYaw = faceYaw(dx, dz) + Math.sin(R.elapsed * 1.3 + e.seed) * 0.6; }
      } else {
        e.searchT += dt;
        targetYaw = faceYaw(dx, dz) + Math.sin(R.elapsed * 1.3 + e.seed) * 0.7;
      }
      if (los && e.alertT > 0.25) { e.mode = 'combat'; e.state = 'combat'; e.alertT = 0; }
      else if (e.alertT > (e.heavy ? 14 : 10) + e.searchT * 0.5) {
        e.alerted = false; e.mode = 'patrol'; e.state = 'patrol';
        e.path = []; e.pathIdx = 0; e.waitT = 0.3; e.searchT = 0;
      }
    }
  }

  // rotate smoothly
  const diff = shortAngle(targetYaw - e.yaw);
  const turnRate = (e.alerted ? 8.0 : 3.2) * (e.heavy ? 0.75 : 1);
  e.yaw += clamp(diff, -turnRate * dt, turnRate * dt);
  e.group.position.set(e.x, 0, e.z);
  e.group.rotation.y = e.yaw;

  // animation weights
  const tw = moveSpeed > 3.2 ? [0, 0, 1] : moveSpeed > 0.2 ? [0, 1, 0] : [1, 0, 0];
  const k = 1 - Math.exp(-10 * dt);
  e.animW[0] += (tw[0] - e.animW[0]) * k;
  e.animW[1] += (tw[1] - e.animW[1]) * k;
  e.animW[2] += (tw[2] - e.animW[2]) * k;
  if (e.anims.Idle) e.anims.Idle.setEffectiveWeight(e.animW[0]);
  if (e.anims.Walk) e.anims.Walk.setEffectiveWeight(e.animW[1]);
  if (e.anims.Run) e.anims.Run.setEffectiveWeight(e.animW[2]);
  e.mixer.update(dt);
}

function checkQrf(dt) {
  if (!R.qrfQueue || !R.qrfQueue.length) return;
  for (let i = R.qrfQueue.length - 1; i >= 0; i--) {
    const q = R.qrfQueue[i];
    if (R.elapsed >= q.at) {
      R.qrfQueue.splice(i, 1);
      const e = spawnEnemy({ ...q, patrol: [[q.x, q.z]] });
      e.name = q.heavy ? 'QRF HEAVY' : 'QRF RIFLEMAN';
      alertEnemy(e, P.x, P.z, 'search', true);
      e.reactT = rand(0.5, 0.9);
      addKillfeed('QRF INBOUND', e.name, 'enemy');
      if (R.elapsed - (G.lastQrfToast ?? -99) > 4) {
        G.lastQrfToast = R.elapsed;
        showToast('QRF INBOUND', 'Helix quick reaction force is converging on your position.', 'red', 3000);
        Audio.alert();
      }
    }
  }
}

/* ============================================================
   14 · VISUAL EFFECTS
   ============================================================ */
const FX = {
  ctx: null, dpr: 1, sparks: null, sparkCursor: 0, sparkSlots: [],
  puffs: [], tracers: [], rings: [], flashLight: null, flashLightT: 0, flashLightMax: 0.4, flashLightBase: 0,
  grenadeGeo: null, grenadeMat: null,
};

function setupEffects() {
  FX.ctx = D.fx.getContext('2d');
  // --- sparks (pooled Points)
  const MAX_SPARKS = 220;
  const pos = new Float32Array(MAX_SPARKS * 3);
  const col = new Float32Array(MAX_SPARKS * 3);
  for (let i = 0; i < MAX_SPARKS; i++) {
    pos[i * 3 + 1] = -999;
    FX.sparkSlots.push({ active: false, life: 0, max: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, r: 1, g: 0.7, b: 0.3 });
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const mat = new THREE.PointsMaterial({ size: 0.065, vertexColors: true, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  points.renderOrder = 6;
  scene.add(points);
  FX.sparks = { points, geo, pos, col, max: MAX_SPARKS, sparkSlots: FX.sparkSlots };

  // --- impact / smoke puffs
  const puffTex = makeSmokeTexture(5);
  for (let i = 0; i < 20; i++) {
    const m = new THREE.SpriteMaterial({ map: puffTex, transparent: true, opacity: 0, depthWrite: false });
    const sp = new THREE.Sprite(m);
    sp.visible = false;
    scene.add(sp);
    FX.puffs.push({ sprite: sp, active: false, life: 0, max: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s0: 0.3, s1: 0.8 });
  }

  // --- pooled explosion light (always present so shaders stay compiled)
  const fl = new THREE.PointLight(0xffb060, 0, 18, 2);
  fl.position.set(0, -50, 0);
  scene.add(fl);
  FX.flashLight = fl;

  // --- frag visuals
  FX.grenadeGeo = new THREE.SphereGeometry(0.072, 12, 9);
  FX.grenadeMat = new THREE.MeshStandardMaterial({ color: 0x334437, roughness: 0.52, metalness: 0.35, envMapIntensity: 0.5 });
  G.grenades = [];
  D.resultModal = D.resultScreen.querySelector('.modal--result');
}

function spawnSparks(pos, count, rgb, speed = 3.5, spread = 1.0) {
  if (!FX.sparks) return;
  for (let i = 0; i < count; i++) {
    const idx = FX.sparkCursor;
    FX.sparkCursor = (FX.sparkCursor + 1) % FX.sparks.max;
    const s = FX.sparkSlots[idx];
    const a = rand(0, Math.PI * 2), z = rand(-0.45, 1.0);
    const rxy = Math.sqrt(Math.max(0, 1 - z * z));
    const sp = speed * rand(0.35, 1.15);
    s.active = true; s.life = rand(0.2, 0.44); s.max = s.life;
    s.x = pos.x + rand(-0.05, 0.05); s.y = pos.y + rand(-0.04, 0.06); s.z = pos.z + rand(-0.05, 0.05);
    s.vx = Math.cos(a) * rxy * sp * spread + rand(-0.4, 0.4);
    s.vy = Math.abs(z) * sp * 0.9 + rand(0.2, 0.9);
    s.vz = Math.sin(a) * rxy * sp * spread + rand(-0.4, 0.4);
    s.r = rgb[0]; s.g = rgb[1]; s.b = rgb[2];
  }
}

function spawnPuff(pos, color, scale = 0.4, life = 0.45, rise = 0.5, spread = 0.25) {
  let p = FX.puffs.find((x) => !x.active);
  if (!p) p = FX.puffs[0];
  p.active = true; p.life = life; p.max = life;
  p.x = pos.x; p.y = pos.y; p.z = pos.z;
  p.vx = rand(-spread, spread); p.vy = rise * rand(0.6, 1.2); p.vz = rand(-spread, spread);
  p.s0 = scale; p.s1 = scale * 2.3;
  p.sprite.visible = true;
  p.sprite.position.set(p.x, p.y, p.z);
  p.sprite.material.color.setHex(color);
  p.sprite.material.opacity = 0.55;
  p.sprite.material.rotation = rand(0, Math.PI * 2);
  p.sprite.scale.set(scale, scale, 1);
}

function spawnTracer(a, b, color = 0xffd08a, life = 0.06, opacity = 0.75) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([a.x, a.y, a.z, b.x, b.y, b.z]), 3));
  const mat = new THREE.LineBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false });
  const line = new THREE.Line(geo, mat);
  line.frustumCulled = false;
  line.renderOrder = 4;
  scene.add(line);
  FX.tracers.push({ line, life, max: life, base: opacity });
}

function addShockwave(pos, maxRadius = 8, life = 0.5, color = 0xffc07a) {
  const geo = new THREE.RingGeometry(0.86, 1.0, 48);
  const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(pos.x, 0.07, pos.z);
  mesh.scale.setScalar(0.5);
  mesh.renderOrder = 5;
  scene.add(mesh);
  FX.rings.push({ mesh, life, max: life, maxRadius });
}

function flashExplosionLight(pos, color, intensity, life) {
  FX.flashLight.color.setHex(color);
  FX.flashLight.position.set(pos.x, pos.y + 0.5, pos.z);
  FX.flashLight.intensity = intensity;
  FX.flashLightT = life; FX.flashLightMax = life; FX.flashLightBase = intensity;
}

function screenFlash() {
  D.flash.classList.add('is-on');
  setTimeout(() => D.flash.classList.remove('is-on'), 70);
}

function clearEffects() {
  if (!FX.sparks) return;
  for (const s of FX.sparkSlots) { s.active = false; s.life = 0; }
  for (const p of FX.puffs) { p.active = false; p.life = 0; p.sprite.visible = false; }
  for (const t of FX.tracers) { scene.remove(t.line); t.line.geometry.dispose(); t.line.material.dispose(); }
  FX.tracers.length = 0;
  for (const r of FX.rings) { scene.remove(r.mesh); r.mesh.geometry.dispose(); r.mesh.material.dispose(); }
  FX.rings.length = 0;
  if (FX.flashLight) { FX.flashLight.intensity = 0; FX.flashLightT = 0; }
  if (G.grenades) {
    for (const g of G.grenades) scene.remove(g.mesh);
    G.grenades.length = 0;
  }
  VM.enemyFlashT = 0;
  if (VM.enemyFlash) VM.enemyFlash.visible = false;
  if (VM.flashLight) VM.flashLight.intensity = 0;
  if (VM.flashSprite) VM.flashSprite.visible = false;
}

function updateEffects(dt) {
  // sparks
  if (FX.sparks) {
    const { pos, col, geo, sparkSlots, max } = FX.sparks;
    for (let i = 0; i < max; i++) {
      const s = sparkSlots[i];
      if (!s.active) { pos[i * 3 + 1] = -999; col[i * 3] = 0; col[i * 3 + 1] = 0; col[i * 3 + 2] = 0; continue; }
      s.life -= dt;
      if (s.life <= 0) { s.active = false; pos[i * 3 + 1] = -999; continue; }
      s.vy -= 9.2 * dt;
      s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt;
      if (s.y < 0.02) { s.y = 0.02; s.vy = Math.abs(s.vy) * 0.32; s.vx *= 0.7; s.vz *= 0.7; }
      pos[i * 3] = s.x; pos[i * 3 + 1] = s.y; pos[i * 3 + 2] = s.z;
      const k = clamp(s.life / s.max, 0, 1);
      col[i * 3] = s.r * (0.6 + 0.4 * k); col[i * 3 + 1] = s.g * k; col[i * 3 + 2] = s.b * k;
    }
    geo.attributes.position.needsUpdate = true;
    geo.attributes.color.needsUpdate = true;
  }
  // puffs
  for (const p of FX.puffs) {
    if (!p.active) continue;
    p.life -= dt;
    if (p.life <= 0) { p.active = false; p.sprite.visible = false; continue; }
    p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
    p.vy *= (1 - 0.9 * dt); p.vx *= (1 - 1.2 * dt); p.vz *= (1 - 1.2 * dt);
    const t = 1 - p.life / p.max;
    const sc = lerp(p.s0, p.s1, Math.sqrt(t));
    p.sprite.position.set(p.x, p.y, p.z);
    p.sprite.scale.set(sc, sc, 1);
    p.sprite.material.opacity = Math.sin(Math.min(1, t * 1.08) * Math.PI) * 0.62;
  }
  // tracers
  for (let i = FX.tracers.length - 1; i >= 0; i--) {
    const t = FX.tracers[i];
    t.life -= dt;
    if (t.life <= 0) {
      scene.remove(t.line); t.line.geometry.dispose(); t.line.material.dispose();
      FX.tracers.splice(i, 1);
    } else {
      t.line.material.opacity = t.base * clamp(t.life / t.max, 0, 1);
    }
  }
  // shockwaves
  for (let i = FX.rings.length - 1; i >= 0; i--) {
    const r = FX.rings[i];
    r.life -= dt;
    if (r.life <= 0) {
      scene.remove(r.mesh); r.mesh.geometry.dispose(); r.mesh.material.dispose();
      FX.rings.splice(i, 1);
    } else {
      const t = 1 - r.life / r.max;
      const sc = lerp(0.6, r.maxRadius, Math.sqrt(t));
      r.mesh.scale.set(sc, sc, sc);
      r.mesh.material.opacity = (1 - t) * 0.72;
    }
  }
  // explosion light
  if (FX.flashLightT > 0) {
    FX.flashLightT -= dt;
    const k = clamp(FX.flashLightT / FX.flashLightMax, 0, 1);
    FX.flashLight.intensity = FX.flashLightBase * k * k;
    if (FX.flashLightT <= 0) FX.flashLight.intensity = 0;
  }
  // grenades
  updateGrenades(dt);
  // recent damage marker timers
  if (R) {
    for (let i = R.recentDamage.length - 1; i >= 0; i--) {
      R.recentDamage[i].life -= dt;
      if (R.recentDamage[i].life <= 0) R.recentDamage.splice(i, 1);
    }
  }
}

function updateGrenades(dt) {
  if (!G.grenades || !G.grenades.length) return;
  const prev = new THREE.Vector3();
  for (let i = G.grenades.length - 1; i >= 0; i--) {
    const g = G.grenades[i];
    g.fuse -= dt;
    prev.copy(g.pos);
    g.vel.y -= 16 * dt;
    g.pos.addScaledVector(g.vel, dt);
    const R_G = 0.075;
    if (g.pos.y < R_G) {
      g.pos.y = R_G;
      if (g.vel.y < 0) {
        if (Math.abs(g.vel.y) > 1.3) { g.vel.y = -g.vel.y * 0.36; g.vel.x *= 0.72; g.vel.z *= 0.72; g.bounces++; }
        else g.vel.y = 0;
      }
      g.vel.x *= Math.pow(0.12, dt); g.vel.z *= Math.pow(0.12, dt);
    }
    // collide with boxes (simple axis rollback)
    for (let k = 0; k < G.colliders.length; k++) {
      const c = G.colliders[k];
      if (g.pos.x + R_G > c.minX && g.pos.x - R_G < c.maxX && g.pos.z + R_G > c.minZ && g.pos.z - R_G < c.maxZ && g.pos.y + R_G > c.minY && g.pos.y - R_G < c.maxY) {
        if (prev.x <= c.minX || prev.x >= c.maxX) { g.pos.x = prev.x; g.vel.x *= -0.42; }
        else if (prev.z <= c.minZ || prev.z >= c.maxZ) { g.pos.z = prev.z; g.vel.z *= -0.42; }
        else if (prev.y >= c.maxY) { g.pos.y = c.maxY + R_G; g.vel.y = Math.abs(g.vel.y) * 0.25; }
        else { g.pos.copy(prev); g.vel.multiplyScalar(-0.3); }
      }
    }
    g.pos.x = clamp(g.pos.x, BOUNDS.minX, BOUNDS.maxX);
    g.pos.z = clamp(g.pos.z, BOUNDS.minZ, BOUNDS.maxZ);
    g.mesh.position.copy(g.pos);
    g.mesh.rotation.x += g.spin.x * dt;
    g.mesh.rotation.y += g.spin.y * dt;
    g.mesh.rotation.z += g.spin.z * dt;
    if (g.fuse <= 0) {
      scene.remove(g.mesh);
      G.grenades.splice(i, 1);
      explodeGrenade(g.pos);
    }
  }
}

function explodeGrenade(pos) {
  Audio.explosion();
  screenFlash();
  const radius = 8.2;
  const targets = G.enemies.slice();
  for (const e of targets) {
    if (e.dead) continue;
    const d = Math.hypot(e.x - pos.x, e.z - pos.z);
    if (d > radius) continue;
    const blocked = !hasLOS(pos.x, pos.y + 0.3, pos.z, e.x, 1.35 * e.scale, e.z);
    if (blocked && d > 2.5) continue;
    const dmg = lerp(195, 26, clamp(d / radius, 0, 1));
    damageEnemy(e, dmg, false, null);
  }
  alertByNoise(pos.x, pos.z, 48, true);
  if (P) {
    const pd = Math.hypot(P.x - pos.x, P.z - pos.z);
    if (pd < 6.6) {
      const blocked = !hasLOS(pos.x, pos.y + 0.3, pos.z, P.x, camera.position.y - 0.35, P.z);
      if (!blocked || pd < 2.2) {
        damagePlayer(lerp(56, 8, clamp(pd / 6.6, 0, 1)), pos.x, pos.z);
        P.rPV += deg(rand(-2.4, 2.4)) * clamp(1 - pd / 14, 0, 1) * 18;
        P.rYV += deg(rand(-2.0, 2.0)) * clamp(1 - pd / 14, 0, 1) * 16;
      }
    }
  }
  spawnSparks({ x: pos.x, y: Math.max(0.25, pos.y), z: pos.z }, 52, [1.0, 0.62, 0.24], 10, 1.9);
  for (let i = 0; i < 10; i++) {
    spawnPuff(
      { x: pos.x + rand(-0.7, 0.7), y: Math.max(0.25, pos.y) + rand(0.1, 1.0), z: pos.z + rand(-0.7, 0.7) },
      i < 5 ? 0xff9a45 : 0x55595d, rand(0.75, 1.5), rand(0.7, 1.4), rand(0.5, 1.5), 0.6
    );
  }
  addShockwave(pos, 9.5, 0.52, 0xffc07a);
  flashExplosionLight(pos, 0xffb060, 130, 0.4);
}

/* ============================================================
   15 · PLAYER STATE / UPDATE
   ============================================================ */
function newPlayerState() {
  return {
    x: SPAWN.x, z: SPAWN.z, yaw: SPAWN.yaw, pitch: 0,
    hp: 100, armor: 75, stamina: 100, meds: 2, frags: 1,
    jumpY: 0, vy: 0, onGround: true, jumpQueued: false, landDip: 0,
    crouchToggle: false, crouching: false, eye: CFG.eye, hurtFlinch: 0,
    weapon: 'ak', fireMode: 'auto',
    weapons: {
      ak: { ammo: 30, reserve: 150, reloading: false, reloadT: 0, reloadDur: 0 },
      p9: { ammo: 8, reserve: 48, reloading: false, reloadT: 0, reloadDur: 0 },
    },
    nextShotT: 0, bloom: 0, switchT: 0, usingMed: 0, lightOn: false,
    sprinting: false, speed: 0, moving: false, movingFwd: false, strafe: 0, sprintLower: 0, stamDelay: 0, stepT: 0,
    velX: 0, velZ: 0, bobT: 0,
    rP: 0, rPV: 0, rY: 0, rYV: 0,
    triggerLatch: false, dryLatch: false, hurtT: 0,
  };
}

function newRaidState() {
  return {
    active: false, paused: false, ended: false, elapsed: 0, timeLeft: CFG.raidTime,
    kills: 0, shots: 0, hits: 0, cratesOpened: 0,
    lootValue: 0, lootItems: [],
    hasCipher: false, exfilUnlocked: false, exfilProgress: 0,
    qrfQueue: [], interactTarget: null, interactKey: '', interactProgress: 0, interactCooldown: 0,
    recentDamage: [], hurtT: 0, notice60: false, notice180: false, lowAmmoWarned: false,
    endReason: '', endNote: '', payout: 0, contractDone: false,
  };
}

function resetRaid() {
  P = newPlayerState();
  R = newRaidState();
  input = { keys: {}, firing: false, ads: false, testHoldF: false, testFiring: false, testAds: false };
  G.lastContactToast = -99; G.lastQrfToast = -99; G.suppressPause = false; G.everLocked = false;
  for (const spot of G.loot) { spot.opened = false; setBeaconState(spot); }
  spawnInitialEnemies();
  clearEffects();
  VM.pose.ads = 0; VM.pose.kickZ = 0; VM.pose.kickRot = 0; VM.pose.kickYaw = 0; VM.pose.swayX = 0; VM.pose.swayY = 0; VM.pose.bobT = 0; VM.pose.bobAmt = 0;
  VM.akReturnT = 0; VM.frozen = false;
  if (VM.ready) setWeaponVisual('ak');
  D.toasts.innerHTML = ''; D.killfeed.innerHTML = '';
  D.interact.classList.remove('is-on', 'is-locked', 'is-objective', 'is-exfil');
  D.dmgVignette.style.opacity = '0';
  D.lowHp.classList.remove('is-on');
  D.flash.classList.remove('is-on');
  D.weaponPanel.classList.remove('is-reload');
  D.reloadFill.style.width = '0%';
  D.contractStatus.textContent = 'ACTIVE';
  D.missionHint.textContent = 'Helix patrols move through the yard in pairs of lanes. Stay low, break line of sight, and check every cache before you push the east yard.';
  updateLZVisuals();
  updateMissionUI();
  updateWeaponUI();
  updateAmmoUI();
  updateVitalsUI();
  updateStashUI();
}

function updatePlayer(dt) {
  const keys = input.keys;
  const wState = P.weapons[P.weapon];
  const firingHeld = input.firing || input.testFiring;

  // ---------- stance & acceleration
  P.crouching = !!(P.crouchToggle || keys.ControlLeft || keys.ControlRight) && P.onGround && P.jumpY <= 0;
  const fwd = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0);
  const str = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0);
  const shift = !!(keys.ShiftLeft || keys.ShiftRight);
  P.moving = fwd !== 0 || str !== 0;
  P.movingFwd = fwd > 0;
  P.strafe = str;

  const canSprint = shift && fwd > 0 && !P.crouching && !input.ads && !input.testAds && !wState.reloading && P.switchT <= 0 && P.usingMed <= 0 && !firingHeld && P.stamina > 1 && P.onGround;
  P.sprinting = canSprint;
  const wantAds = (input.ads || input.testAds) && !P.sprinting && !wState.reloading && P.switchT <= 0 && P.usingMed <= 0;
  P.ads = wantAds;

  let maxSpeed = P.sprinting ? CFG.sprint : P.crouching ? CFG.crouch : CFG.walk;
  if (wantAds) maxSpeed *= CFG.adsMul;
  if (P.usingMed > 0) maxSpeed *= 0.6;
  if (fwd < 0) maxSpeed *= 0.82;

  const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw);
  const rx = Math.cos(P.yaw), rz = -Math.sin(P.yaw);
  let mx = fx * fwd + rx * str, mz = fz * fwd + rz * str;
  const ml = Math.hypot(mx, mz);
  if (ml > 0.001) { mx /= ml; mz /= ml; }
  const tvx = mx * maxSpeed, tvz = mz * maxSpeed;
  const accel = P.onGround ? 13 : 3.2;
  P.velX = damp(P.velX, tvx, accel, dt);
  P.velZ = damp(P.velZ, tvz, accel, dt);
  if (ml < 0.001) {
    P.velX = damp(P.velX, 0, 16, dt);
    P.velZ = damp(P.velZ, 0, 16, dt);
  }
  const moved = moveCircle(P, P.velX * dt, P.velZ * dt, CFG.radius);
  P.speed = moved / Math.max(dt, 1e-5);

  // ---------- vertical (jump / gravity)
  if (P.jumpQueued) {
    P.jumpQueued = false;
    if (P.onGround && !P.crouching) {
      P.vy = CFG.jumpV; P.onGround = false;
      Audio.step(0.14, false);
      alertByNoise(P.x, P.z, 5.5, true);
    }
  }
  if (!P.onGround) {
    P.vy -= CFG.gravity * dt;
    P.jumpY += P.vy * dt;
    if (P.jumpY <= 0) {
      P.jumpY = 0;
      P.landDip = Math.min(1, Math.abs(P.vy) * 0.1);
      P.vy = 0; P.onGround = true;
      Audio.step(0.22, false);
    }
  }
  P.landDip = damp(P.landDip, 0, 9, dt);
  P.eye = damp(P.eye, P.crouching ? CFG.eyeCrouch : CFG.eye, 11, dt);

  // ---------- stamina
  if (P.sprinting) {
    P.stamina = Math.max(0, P.stamina - 15.5 * dt);
    P.stamDelay = 0.7;
  } else {
    P.stamDelay -= dt;
    if (P.stamDelay <= 0) P.stamina = Math.min(100, P.stamina + 25 * dt);
  }

  // ---------- footsteps
  if (P.onGround && P.speed > 0.65) {
    P.stepT -= dt * (P.sprinting ? 1.55 : P.crouching ? 0.72 : 1.0);
    if (P.stepT <= 0) {
      P.stepT = 0.48;
      Audio.step(P.crouching ? 0.06 : P.sprinting ? 0.25 : 0.15, P.crouching);
      if (P.sprinting) alertByNoise(P.x, P.z, 6.8, true);
    }
  } else if (P.speed < 0.2) {
    P.stepT = Math.min(P.stepT, 0.12);
  }

  // ---------- timers & regenerative bits
  if (P.switchT > 0) P.switchT = Math.max(0, P.switchT - dt);
  P.bloom = Math.max(0, P.bloom - dt * 2.9);
  P.hurtT = Math.max(0, P.hurtT - dt);

  // med injector heal over time
  if (P.usingMed > 0) {
    P.usingMed -= dt;
    const heal = Math.min(60 * dt / 1.6, 100 - P.hp);
    if (heal > 0) P.hp += heal;
    if (P.usingMed <= 0) { P.usingMed = 0; P.hp = Math.min(100, P.hp); }
  }

  // recoil springs (critically damped-ish)
  if (Math.abs(P.rP) > 1e-5 || Math.abs(P.rPV) > 1e-4) {
    P.rPV += (-150 * P.rP - 24.5 * P.rPV) * dt;
    P.rP += P.rPV * dt;
    if (Math.abs(P.rP) < 4e-5 && Math.abs(P.rPV) < 5e-4) { P.rP = 0; P.rPV = 0; }
  }
  if (Math.abs(P.rY) > 1e-5 || Math.abs(P.rYV) > 1e-4) {
    P.rYV += (-110 * P.rY - 20.5 * P.rYV) * dt;
    P.rY += P.rYV * dt;
    if (Math.abs(P.rY) < 4e-5 && Math.abs(P.rYV) < 5e-4) { P.rY = 0; P.rYV = 0; }
  }
  P.bobT += dt * clamp(P.speed / CFG.sprint, 0, 1.2) * 9.0;
}

function updateCamera(dt) {
  if (!P) return;
  const bob = P.onGround ? Math.sin(P.bobT * 2.0) * 0.012 * VM.pose.bobAmt * (1 - VM.pose.ads * 0.7) : 0;
  camera.position.set(P.x, P.eye + P.jumpY + bob, P.z);
  const pitch = clamp(P.pitch + P.rP, -1.48, 1.48);
  const yaw = P.yaw + P.rY;
  const roll = clamp(-P.strafe * 0.011 * (P.sprinting ? 1.3 : 1) * (1 - VM.pose.ads * 0.5) - VM.pose.swayX * 0.55, -0.035, 0.035);
  camera.rotation.set(pitch, yaw, roll);
  const def = WEAPONS[P.weapon];
  const adsFov = P.weapon === 'ak' ? CFG.fovAdsAk : CFG.fovAdsP9;
  let targetFov = lerp(CFG.baseFov, adsFov, VM.pose.ads);
  if (P.sprinting) targetFov += 3.2;
  camera.fov = damp(camera.fov, targetFov, 13, dt || 0.016);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld(true);
}

/* ============================================================
   16 · WEAPONS
   ============================================================ */
function currentSpreadDeg() {
  if (!P) return 1;
  const def = WEAPONS[P.weapon];
  const ads = VM.pose.ads;
  let spread = lerp(def.spreadHip, def.spreadAds, ads) + clamp(P.speed / CFG.sprint, 0, 1.2) * def.spreadMove * (1 - ads * 0.7) + P.bloom * (1 - ads * 0.55);
  if (P.crouching) spread *= 0.72;
  if (!P.onGround) spread *= 1.9;
  if (P.sprinting) spread *= 1.8;
  return spread;
}

function startReload() {
  if (!P || !R || !R.active || R.ended || R.paused) return;
  const id = P.weapon, w = P.weapons[id], def = WEAPONS[id];
  if (w.reloading || P.switchT > 0 || P.usingMed > 0) return;
  if (w.ammo >= def.mag) { showToast('MAGAZINE FULL', def.short + ' · ' + w.ammo + ' / ' + def.mag, '', 1200); return; }
  if (w.reserve <= 0) { showToast('NO RESERVE AMMO', 'Search ammo caches or Helix operators.', 'red', 1800); Audio.dry(); return; }
  w.reloading = true; w.reloadDur = def.reload; w.reloadT = def.reload;
  P.sprinting = false; input.ads = false; input.testAds = false;
  D.weaponPanel.classList.add('is-reload');
  if (id === 'ak') {
    VM.actions.reload.setEffectiveTimeScale(VM.clipDur.reload / def.reload);
    akPlay('reload', 0.08, true);
    VM.akReturnT = 0;
  }
  Audio.reload(id, def.reload);
}

function finishReload() {
  if (!P) return;
  const id = P.weapon, w = P.weapons[id], def = WEAPONS[id];
  const need = def.mag - w.ammo;
  const take = Math.min(need, w.reserve);
  w.ammo += take; w.reserve -= take;
  w.reloading = false; w.reloadT = 0;
  D.weaponPanel.classList.remove('is-reload');
  D.reloadFill.style.width = '0%';
  if (id === 'ak') {
    akPlay('idle', 0.16, true);
    VM.akReturnT = 0;
  }
  updateAmmoUI();
}

function updateReloadBar() {
  if (!P) return;
  const w = P.weapons[P.weapon];
  if (w.reloading) {
    const frac = clamp(1 - w.reloadT / w.reloadDur, 0, 1);
    D.reloadFill.style.width = (frac * 100).toFixed(1) + '%';
  }
}

function switchWeapon(target) {
  if (!P || !R || !R.active || R.ended || R.paused) return;
  target = target || (P.weapon === 'ak' ? 'p9' : 'ak');
  if (target === P.weapon || P.switchT > 0 || P.usingMed > 0) return;
  if (target !== 'ak' && target !== 'p9') return;
  const old = P.weapon;
  const ow = P.weapons[old];
  if (ow.reloading) { ow.reloading = false; ow.reloadT = 0; D.weaponPanel.classList.remove('is-reload'); D.reloadFill.style.width = '0%'; }
  P.weapon = target;
  P.switchT = 0.36;
  P.triggerLatch = true;
  P.bloom = 0;
  P.nextShotT = R.elapsed + 0.38;
  input.firing = false; input.testFiring = false;
  setWeaponVisual(target);
  updateWeaponUI();
  updateAmmoUI();
  Audio.click(430, 0.06, 0.12);
}

function toggleFireMode() {
  if (!P || !R || !R.active || R.ended) return;
  if (P.weapon !== 'ak') { showToast('P9 SERVICE', 'Single-action sidearm · fire selector locked.', '', 1500); Audio.dry(); return; }
  P.fireMode = P.fireMode === 'auto' ? 'semi' : 'auto';
  updateWeaponUI();
  Audio.click(620, 0.035, 0.1);
  showToast('FIRE MODE · ' + P.fireMode.toUpperCase(), 'AK-47 Vanguard · press B to cycle', '', 1400);
}

function toggleLight() {
  if (!P || !R || !R.active || R.ended) return;
  P.lightOn = !P.lightOn;
  D.lightVal.textContent = P.lightOn ? 'ON' : 'OFF';
  Audio.click(520, 0.035, 0.08);
}

function useMed() {
  if (!P || !R || !R.active || R.ended || R.paused) return;
  if (P.usingMed > 0) return;
  if (P.switchT > 0 || P.weapons[P.weapon].reloading) return;
  if (P.meds <= 0) { showToast('NO MED INJECTORS', 'Search Helix operators or supply caches.', 'red', 1700); Audio.dry(); return; }
  if (P.hp >= 99.5) { showToast('VITALS STABLE', 'No medical treatment required.', '', 1400); return; }
  P.meds--; P.usingMed = 1.6; P.sprinting = false; input.ads = false; input.testAds = false;
  Audio.heal();
  addKillfeed('MED INJECTOR', '+60 VITALS', 'green');
  updateVitalsUI();
}

function throwFrag() {
  if (!P || !R || !R.active || R.ended || R.paused) return;
  if (P.usingMed > 0 || P.switchT > 0) return;
  if (P.frags <= 0) { showToast('NO FRAG GRENADES', 'Search military crates for ordnance.', 'red', 1600); Audio.dry(); return; }
  P.frags--;
  updateVitalsUI();
  camera.updateMatrixWorld(true);
  const dir = new THREE.Vector3();
  camera.getWorldDirection(dir);
  const pos = camera.position.clone().addScaledVector(dir, 0.5);
  pos.y -= 0.1;
  const mesh = new THREE.Mesh(FX.grenadeGeo, FX.grenadeMat);
  mesh.position.copy(pos);
  mesh.castShadow = true;
  scene.add(mesh);
  const vel = dir.clone().multiplyScalar(14.2);
  vel.y += 3.0;
  vel.x += P.velX * 0.35; vel.z += P.velZ * 0.35;
  G.grenades.push({ mesh, pos, vel, fuse: 1.9, spin: new THREE.Vector3(rand(-8, 8), rand(-5, 5), rand(-7, 7)), bounces: 0 });
  Audio.click(700, 0.05, 0.14);
  Audio.noise({ dur: 0.12, gain: 0.16, type: 'bandpass', freq: 950, q: 1.2 });
  addKillfeed('FRAG OUT', 'G-14 · 1.9S FUSE', '');
}

function tryFire() {
  if (!P || !R || !R.active || R.ended || R.paused) return;
  if (P.switchT > 0 || P.usingMed > 0) return;
  const id = P.weapon, w = P.weapons[id], def = WEAPONS[id];
  if (w.reloading) return;
  if (!def.auto && P.triggerLatch) return;
  if (R.elapsed < P.nextShotT) return;
  P.triggerLatch = true;
  if (w.ammo <= 0) {
    if (!P.dryLatch) {
      P.dryLatch = true;
      Audio.dry();
      if (w.reserve > 0) startReload();
      else showToast('OUT OF AMMO', 'Switch to your sidearm or find an ammo cache.', 'red', 1600);
    }
    return;
  }
  P.dryLatch = false;
  w.ammo--;
  R.shots++;
  P.nextShotT = R.elapsed + 60 / def.rpm;

  camera.updateMatrixWorld(true);
  const origin = camera.position.clone();
  const dir = new THREE.Vector3();
  camera.getWorldDirection(dir);
  const right = new THREE.Vector3().crossVectors(dir, UP).normalize();
  const up = new THREE.Vector3().crossVectors(right, dir).normalize();
  const spread = currentSpreadDeg();
  P.bloom = Math.min(def.bloomMax, P.bloom + def.bloomPerShot);
  const ang = rand(0, Math.PI * 2);
  const rad = Math.tan(deg(spread)) * Math.sqrt(Math.random());
  dir.addScaledVector(right, Math.cos(ang) * rad).addScaledVector(up, Math.sin(ang) * rad).normalize();

  const worldHit = rayWorld(origin.x, origin.y, origin.z, dir.x, dir.y, dir.z, 130);
  const enemyHit = raycastEnemies(origin.x, origin.y, origin.z, dir.x, dir.y, dir.z, worldHit.t - 0.05);

  // muzzle world point
  const localM = getMuzzleCameraLocal(_v3.clone());
  const muzzleWorld = camera.localToWorld(localM.clone());

  let endPoint;
  if (enemyHit) {
    endPoint = origin.clone().addScaledVector(dir, enemyHit.t);
    const hit = enemyHit;
    const e = hit.enemy;
    const falloff = clamp(1 - Math.max(0, hit.t - 26) / 60 * 0.3, 0.7, 1);
    let dmg = def.dmg * falloff * (hit.head ? def.headMul : 1);
    if (e.heavy) dmg *= 0.86;
    R.hits++;
    damageEnemy(e, dmg, hit.head, endPoint, dir);
    showHitmarker(hit.head, e.dead);
    if (!e.dead) Audio.hit(hit.head, false);
  } else {
    endPoint = _v3.set(worldHit.x, worldHit.y, worldHit.z).clone();
    spawnSparks(endPoint, 7, worldHit.tag === 'ground' ? [1.0, 0.72, 0.42] : [1.0, 0.68, 0.32], 3.6);
    spawnPuff(endPoint, worldHit.tag === 'ground' ? 0x7b7f83 : 0x87919a, 0.24, 0.32, 0.35, 0.18);
  }
  spawnTracer(muzzleWorld, endPoint, 0xffd28c, 0.06, 0.78);

  triggerMuzzleFlash();
  Audio.gunshot(id, 0);
  if (id === 'ak') {
    akPlay('fire', 0.035, true);
    VM.akReturnT = 0.17;
  }
  const adsMul = 1 - VM.pose.ads * 0.24;
  P.rPV += deg(def.recoil) * 19.0 * adsMul * (P.crouching ? 0.82 : 1);
  P.rYV += deg(rand(-def.recoilH, def.recoilH)) * 16.0 * adsMul;
  VM.pose.kickZ += def.kickZ;
  VM.pose.kickRot += deg(def.kickRot);
  VM.pose.kickYaw += deg(rand(-def.recoilH * 1.7, def.recoilH * 1.7));
  alertByNoise(P.x, P.z, def.noise, true);
  updateAmmoUI();
}

function handleWeapon(dt) {
  if (!P || !R) return;
  const w = P.weapons[P.weapon];
  if (w.reloading) {
    w.reloadT -= dt;
    updateReloadBar();
    if (w.reloadT <= 0) finishReload();
  } else {
    D.reloadFill.style.width = '0%';
  }
  const wantFire = (input.firing || input.testFiring);
  if (!wantFire) { P.triggerLatch = false; P.dryLatch = false; }
  if (wantFire && R.active && !R.paused && !R.ended) {
    tryFire();
  }
}

/* ============================================================
   17 · INTERACTION / LOOT / OBJECTIVE / EXFIL
   ============================================================ */
function getInteractTarget() {
  if (!P || !R || R.ended) return null;
  const dlz = Math.hypot(P.x - LZ.x, P.z - LZ.z);
  if (dlz < LZ.r) {
    return {
      key: 'exfil', type: 'exfil', hold: CFG.exfilHold, locked: !R.exfilUnlocked, objective: false,
      label: R.exfilUnlocked ? 'HOLD F · CALL EXFIL' : 'LZ EAGLE · LOCKED',
      sub: R.exfilUnlocked ? 'LZ EAGLE · HOLD THE ZONE · GREEN SMOKE' : 'RECOVER THE HAVOC DRIVE TO UNLOCK EXFIL',
    };
  }
  let best = null, bestD = Infinity;
  for (const spot of G.loot) {
    if (spot.opened) continue;
    const d = Math.hypot(P.x - spot.def.x, P.z - spot.def.z);
    if (d < 2.75 && d < bestD) {
      bestD = d;
      const def = spot.def;
      const isCmd = def.kind === 'command';
      best = {
        key: 'loot:' + def.id, type: 'loot', spot, hold: def.hold, locked: false, objective: isCmd,
        label: isCmd ? 'HOLD F · BREACH COMMAND CASE' : def.kind === 'ammo' ? 'HOLD F · CRACK AMMO CACHE' : 'HOLD F · SEARCH MILITARY CRATE',
        sub: def.label + (isCmd ? ' · HAVOC CIPHER DRIVE' : def.kind === 'ammo' ? ' · 7.62 + 9MM ROUNDS' : ' · VALUABLES'),
      };
    }
  }
  for (const e of G.enemies) {
    if (!e.dead || e.searched) continue;
    const d = Math.hypot(P.x - e.x, P.z - e.z);
    if (d < 2.55 && d < bestD) {
      bestD = d;
      best = {
        key: 'body:' + e.id, type: 'body', enemy: e, hold: 0.75, locked: false, objective: false,
        label: 'HOLD F · SEARCH OPERATOR', sub: e.name + ' · DOG TAGS + AMMO',
      };
    }
  }
  return best;
}

function showHitmarker(head, kill) {
  const el = D.hitmarker;
  el.classList.remove('is-on', 'is-head', 'is-kill');
  if (kill) el.classList.add('is-kill');
  else if (head) el.classList.add('is-head');
  void el.offsetWidth;
  el.classList.add('is-on');
}

function rollLootItem() {
  const item = pick(LOOT_TABLE);
  return { name: item.name, value: item.value, rarity: item.rarity };
}

function addLootItem(item) {
  R.lootItems.push(item);
  R.lootValue += item.value;
  D.haulVal.textContent = money(R.lootValue);
  return item;
}

function updateInteractions(dt) {
  if (R.interactCooldown > 0) R.interactCooldown -= dt;
  const target = getInteractTarget();
  const fDown = !!(input.keys.KeyF || input.testHoldF);
  if (!target) {
    R.interactTarget = null; R.interactKey = ''; R.interactProgress = 0;
    D.interact.classList.remove('is-on', 'is-locked', 'is-objective', 'is-exfil');
    return;
  }
  if (target.key !== R.interactKey) { R.interactKey = target.key; R.interactProgress = 0; }
  if (!target.locked && fDown && R.interactCooldown <= 0) R.interactProgress += dt;
  else R.interactProgress = Math.max(0, R.interactProgress - dt * 2.6);

  D.interact.classList.add('is-on');
  D.interact.classList.toggle('is-locked', !!target.locked);
  D.interact.classList.toggle('is-objective', !!target.objective);
  D.interact.classList.toggle('is-exfil', target.type === 'exfil' && !target.locked);
  D.interactLabel.textContent = target.label;
  D.interactSub.textContent = target.sub;
  const frac = clamp(R.interactProgress / target.hold, 0, 1);
  D.interactFill.style.width = (frac * 100).toFixed(1) + '%';
  D.interactPct.textContent = target.locked ? 'LOCKED' : Math.round(frac * 100) + '%';

  if (!target.locked && R.interactProgress >= target.hold) {
    R.interactProgress = 0;
    R.interactCooldown = 0.4;
    completeInteraction(target);
  }
}

function completeInteraction(target) {
  if (!R || R.ended) return;
  if (target.type === 'exfil') {
    if (R.exfilUnlocked) endRaid('exfil');
    return;
  }
  if (target.type === 'body') {
    const e = target.enemy;
    if (e.searched) return;
    e.searched = true;
    const val = e.heavy ? 850 : 420;
    addLootItem({ name: e.heavy ? 'Heavy Operator Dog Tags' : 'Helix Dog Tags', value: val, rarity: e.heavy ? 'epic' : 'uncommon' });
    const ammoAdd = e.heavy ? 24 : 14;
    P.weapons[P.weapon].reserve += ammoAdd;
    showToast('OPERATOR SEARCHED', `${e.name} · tags +${money(val)} · +${ammoAdd} rounds`, 'gold', 2400);
    addKillfeed('SEARCHED', e.name + ' · ' + money(val), '');
    Audio.loot();
    updateAmmoUI();
    return;
  }
  if (target.type === 'loot') {
    const spot = target.spot, def = spot.def;
    if (spot.opened) return;
    spot.opened = true;
    setBeaconState(spot);
    if (def.kind === 'command') {
      R.hasCipher = true; R.exfilUnlocked = true; R.contractDone = true;
      addLootItem({ name: 'HAVOC CIPHER DRIVE', value: CFG.driveValue, rarity: 'legendary' });
      updateLZVisuals();
      updateMissionUI();
      D.contractStatus.textContent = 'EXFIL OPEN';
      D.missionHint.textContent = 'QRF is inbound. Break contact and move to LZ EAGLE in the south-east yard, then hold F inside the green smoke.';
      Audio.objective();
      showToast('HAVOC DRIVE SECURED', 'LZ EAGLE is live in the south-east yard · QRF inbound', 'cyan', 4200);
      addKillfeed('OBJECTIVE COMPLETE', 'HAVOC DRIVE +' + money(CFG.driveValue), 'green');
      R.qrfQueue = QRF_DEFS.map((q) => ({ ...q, patrol: [[q.x, q.z]], at: R.elapsed + q.delay }));
      alertByNoise(P.x, P.z, 23, true);
      return;
    }
    if (def.kind === 'ammo') {
      const add = def.ammo || 30;
      P.weapons.ak.reserve += add;
      P.weapons.p9.reserve += Math.round(add * 0.4);
      R.cratesOpened++;
      updateAmmoUI();
      Audio.loot();
      showToast('AMMO CACHE CRACKED', `+${add} × 7.62 ROUNDS · +${Math.round(add * 0.4)} × 9MM ROUNDS`, 'gold', 2400);
      addKillfeed('RESUPPLIED', 'AMMO CACHE · +' + add + ' RDS', 'green');
      return;
    }
    // military crate
    const n = def.items || 2;
    let sum = 0; const names = [];
    for (let i = 0; i < n; i++) {
      const it = rollLootItem();
      addLootItem(it); sum += it.value; names.push(it.name);
    }
    R.cratesOpened++;
    Audio.loot();
    showToast('CACHE CRACKED', `${names.join(' · ')} · +${money(sum)}`, 'gold', 2600);
    addKillfeed('LOOTED', def.label + ' · ' + money(sum), 'green');
  }
}

function updateMissionUI() {
  if (!R) return;
  const has = R.hasCipher;
  D.objDrive.classList.toggle('is-done', has);
  D.objDrive.classList.toggle('is-active', !has);
  D.objDriveState.textContent = has ? 'SECURED' : 'OPEN';
  D.objDriveSub.textContent = has ? 'Havoc drive secured · $5,000 manifest' : 'Command case · East yard';
  D.objExfil.classList.toggle('is-next', has);
  D.objExfil.classList.toggle('is-done', false);
  D.objExfilState.textContent = has ? 'OPEN' : 'LOCKED';
  D.objExfilSub.textContent = has ? 'LZ EAGLE · South-east yard · hold F' : 'Locked · recover the drive first';
  D.contractStatus.textContent = has ? 'EXFIL OPEN' : 'ACTIVE';
}

/* ============================================================
   18 · DAMAGE / DEATH / EXFIL
   ============================================================ */
function damagePlayer(amount, fromX, fromZ) {
  if (!P || !R || !R.active || R.ended) return;
  let dmg = amount;
  if (P.armor > 0) {
    const absorbed = Math.min(P.armor, dmg * 0.65);
    P.armor -= absorbed; dmg -= absorbed;
  }
  P.hp = Math.max(0, P.hp - dmg);
  R.hurtT = 0.5;
  D.dmgVignette.style.opacity = String(Math.min(0.95, 0.34 + amount / 34));
  R.recentDamage.push({ dx: fromX - P.x, dz: fromZ - P.z, life: 1.3, max: 1.3 });
  if (R.recentDamage.length > 6) R.recentDamage.shift();
  P.rPV += rand(-1, 1) * deg(1.1) * 18;
  P.rYV += rand(-1, 1) * deg(0.95) * 15;
  Audio.hurt();
  updateVitalsUI();
  if (P.hp <= 0) {
    Audio.death();
    endRaid('killed');
  }
}

function endRaid(reason, note = '') {
  if (!R || R.ended) return;
  if (!R.active && reason !== 'mia') return;
  R.active = false; R.ended = true; R.paused = false;
  R.endReason = reason; R.endNote = note;
  const win = reason === 'exfil';
  R.payout = win ? R.lootValue + CFG.contractBonus : 0;

  // update persistent profile
  G.profile.raids += 1;
  G.profile.kills += R.kills;
  if (win) {
    G.profile.credits += R.payout;
    G.profile.extracts += 1;
    G.profile.bestHaul = Math.max(G.profile.bestHaul, R.payout);
    if (P) P.hp = Math.max(1, P.hp);
  }
  saveProfile();
  updateStashUI();

  // rating
  let rating = 'C';
  if (win) {
    if (R.payout >= 18500 && R.timeLeft > 140) rating = 'S';
    else if (R.payout >= 14000) rating = 'A';
    else if (R.payout >= 10000) rating = 'B';
  }

  // modal copy
  const modal = D.resultModal;
  modal.classList.remove('is-win', 'is-fail');
  modal.classList.add(win ? 'is-win' : 'is-fail');
  D.resultKicker.textContent = 'AFTER ACTION REPORT';
  if (win) {
    D.resultTag.textContent = 'EXFIL';
    D.resultTitle.textContent = 'EXFIL COMPLETE';
    D.resultDesc.textContent = 'You crossed the wire with the Havoc drive. Helix is still sweeping Berth 09 — the haul is yours to keep.';
  } else if (reason === 'killed') {
    D.resultTag.textContent = 'KIA';
    D.resultTitle.textContent = 'OPERATOR DOWN';
    D.resultDesc.textContent = 'Helix security neutralised you inside Berth 09. Your gear and everything you carried are lost in the yard.';
  } else {
    D.resultTag.textContent = 'MIA';
    D.resultTitle.textContent = note === 'RAID ABANDONED' ? 'RAID ABANDONED' : 'OPERATOR MIA';
    D.resultDesc.textContent = note === 'RAID ABANDONED'
      ? 'You pulled out before the contract was done. No exfil, no payout — the raid is logged as missing in action.'
      : 'The raid window closed before you reached LZ EAGLE. Helix sealed Berth 09 and everything you carried is gone.';
  }
  D.resultRating.textContent = win ? rating : '—';
  D.statTime.textContent = fmtTime(R.elapsed);
  D.statKills.textContent = String(R.kills);
  D.statAccuracy.textContent = (R.shots > 0 ? Math.round(R.hits / R.shots * 100) : 0) + '%';
  D.statCaches.textContent = `${R.cratesOpened} / ${LZ_TOTAL}`;
  D.statLoot.textContent = money(R.lootValue);
  D.statPayout.textContent = money(R.payout);

  // manifest
  D.manifestTitle.textContent = win ? 'RECOVERED MANIFEST' : 'LOST MANIFEST';
  D.manifestTotal.textContent = win ? money(R.payout) : '$0';
  D.manifestList.innerHTML = '';
  if (!R.lootItems.length) {
    const empty = document.createElement('div');
    empty.className = 'manifest-empty';
    empty.textContent = win ? 'Exfil clean — no secondary loot recovered.' : 'No valuables recovered on this raid.';
    D.manifestList.appendChild(empty);
  } else {
    for (const it of R.lootItems) {
      const row = document.createElement('div');
      row.className = 'manifest-row' + (win ? '' : ' is-lost');
      const left = document.createElement('span');
      const dot = document.createElement('i');
      dot.style.background = win ? (RARITY[it.rarity] || RARITY.common) : '#6f7c87';
      const nm = document.createTextNode(it.name);
      left.appendChild(dot); left.appendChild(nm);
      const val = document.createElement('b');
      val.textContent = money(it.value);
      row.appendChild(left); row.appendChild(val);
      D.manifestList.appendChild(row);
    }
    if (win) {
      const row = document.createElement('div');
      row.className = 'manifest-row is-bonus';
      const left = document.createElement('span');
      const dot = document.createElement('i');
      left.appendChild(dot); left.appendChild(document.createTextNode('Contract payout · Operation Deadlight'));
      const val = document.createElement('b'); val.textContent = '+' + money(CFG.contractBonus);
      row.appendChild(left); row.appendChild(val);
      D.manifestList.appendChild(row);
    }
  }

  // UI teardown
  D.hud.classList.add('is-hidden');
  D.pauseScreen.classList.add('is-hidden');
  D.resultScreen.classList.remove('is-hidden');
  D.toasts.innerHTML = '';
  clearFxCanvas();
  showViewmodel(false);
  Audio.stopAmbience();
  Audio.stinger(win);
  G.mode = 'result';
  input.firing = false; input.ads = false; input.testFiring = false; input.testAds = false; input.testHoldF = false;
  G.suppressPause = true;
  if (document.pointerLockElement === D.canvas) { try { document.exitPointerLock(); } catch (err) { /* ignore */ } }
  setTimeout(() => { G.suppressPause = false; }, 260);
}

/* ============================================================
   19 · HUD UPDATES & FEEDBACK
   ============================================================ */
function showToast(title, sub = '', tone = '', ms = 2400) {
  if (!D.toasts) return;
  const el = document.createElement('div');
  el.className = 'toast' + (tone ? ' toast--' + tone : '');
  const bar = document.createElement('span'); bar.className = 'toast-bar';
  const body = document.createElement('div'); body.className = 'toast-body';
  const b = document.createElement('b'); b.textContent = title;
  const s = document.createElement('small'); s.textContent = sub;
  body.appendChild(b); body.appendChild(s);
  el.appendChild(bar); el.appendChild(body);
  D.toasts.appendChild(el);
  while (D.toasts.children.length > 4) D.toasts.removeChild(D.toasts.firstChild);
  setTimeout(() => {
    el.classList.add('is-out');
    setTimeout(() => { if (el.parentNode) el.parentNode.removeChild(el); }, 320);
  }, ms);
}

function addKillfeed(left, right, tone = '') {
  if (!D.killfeed) return;
  const el = document.createElement('div');
  el.className = 'kf' + (tone ? ' kf--' + tone : '');
  const l = document.createElement('span'); l.textContent = left;
  const b = document.createElement('b'); b.textContent = right;
  el.appendChild(l); el.appendChild(b);
  D.killfeed.appendChild(el);
  while (D.killfeed.children.length > 5) D.killfeed.removeChild(D.killfeed.firstChild);
  setTimeout(() => {
    el.classList.add('is-out');
    setTimeout(() => { if (el.parentNode) el.parentNode.removeChild(el); }, 430);
  }, 3900);
}

function updateStashUI() {
  D.stashCredits.textContent = money(G.profile.credits);
  D.stashExtracts.textContent = String(G.profile.extracts);
  D.stashRaids.textContent = String(G.profile.raids);
  D.stashBest.textContent = money(G.profile.bestHaul);
}

function buildAmmoPips(def) {
  D.ammoPips.innerHTML = '';
  for (let i = 0; i < def.mag; i++) {
    const pip = document.createElement('i');
    D.ammoPips.appendChild(pip);
  }
}

function updateWeaponUI() {
  if (!P) return;
  const def = WEAPONS[P.weapon];
  D.weaponPanel.dataset.weapon = P.weapon;
  D.weaponClass.textContent = def.cls;
  D.weaponName.textContent = def.name;
  D.weaponRole.textContent = def.role;
  D.swapHint.textContent = P.weapon === 'ak' ? 'P9 SERVICE' : 'AK-47 VANGUARD';
  D.fireMode.textContent = (P.weapon === 'ak' && P.fireMode === 'auto') ? 'AUTO' : 'SEMI';
  buildAmmoPips(def);
  updateAmmoUI();
}

function updateAmmoUI() {
  if (!P) return;
  const def = WEAPONS[P.weapon];
  const w = P.weapons[P.weapon];
  D.ammoVal.textContent = String(w.ammo).padStart(2, '0');
  D.reserveVal.textContent = '/ ' + w.reserve;
  D.ammoVal.classList.toggle('is-low', w.ammo <= Math.max(1, Math.ceil(def.mag * 0.25)));
  const pips = D.ammoPips.children;
  for (let i = 0; i < pips.length; i++) {
    pips[i].classList.toggle('is-spent', i >= w.ammo);
  }
}

function updateVitalsUI() {
  if (!P) return;
  D.hpFill.style.width = clamp(P.hp, 0, 100) + '%';
  D.hpVal.textContent = String(Math.round(P.hp));
  D.armorFill.style.width = clamp(P.armor / 75 * 100, 0, 100) + '%';
  D.armorVal.textContent = String(Math.round(P.armor));
  D.medVal.textContent = '×' + P.meds;
  D.fragVal.textContent = '×' + P.frags;
  D.lowHp.classList.toggle('is-on', P.hp <= 32 && P.hp > 0);
}

function updateHud(dt) {
  if (!P || !R) return;
  D.hpFill.style.width = clamp(P.hp, 0, 100) + '%';
  D.hpVal.textContent = String(Math.round(P.hp));
  D.armorFill.style.width = clamp(P.armor / 75 * 100, 0, 100) + '%';
  D.armorVal.textContent = String(Math.round(P.armor));
  D.stamFill.style.width = clamp(P.stamina, 0, 100) + '%';
  D.stamVal.textContent = String(Math.round(P.stamina));
  D.lowHp.classList.toggle('is-on', P.hp <= 32 && P.hp > 0);

  D.timerVal.textContent = fmtTime(R.timeLeft);
  D.timerVal.parentElement.classList.toggle('is-low', R.timeLeft <= 60);
  D.haulVal.textContent = money(R.lootValue);
  D.killsVal.textContent = String(R.kills);

  const stance = P.crouching ? 'CROUCHED' : !P.onGround ? 'AIRBORNE' : P.sprinting ? 'SPRINTING' : 'STANDING';
  if (D.stanceVal.textContent !== stance) D.stanceVal.textContent = stance;
  D.stanceVal.classList.toggle('is-crouch', P.crouching || !P.onGround);
  D.medVal.textContent = '×' + P.meds;
  D.fragVal.textContent = '×' + P.frags;
  D.lightVal.textContent = P.lightOn ? 'ON' : 'OFF';

  const spread = currentSpreadDeg();
  const gap = clamp(5 + spread * 5.0, 5, 30);
  D.crosshair.style.setProperty('--gap', gap.toFixed(1) + 'px');
  D.crosshair.classList.toggle('is-quiet', P.sprinting || P.usingMed > 0 || (P.switchT > 0.24));
  D.crosshair.classList.toggle('is-ads', VM.pose.ads > 0.55);

  if (R.hurtT > 0) {
    R.hurtT -= dt;
    if (R.hurtT <= 0) D.dmgVignette.style.opacity = '0';
  }

  if (!R.notice180 && R.timeLeft <= 180) {
    R.notice180 = true;
    showToast('3:00 REMAINING', 'The raid window closes in three minutes. Plan your exfil.', 'gold', 2800);
    Audio.ui(false);
  }
  if (!R.notice60 && R.timeLeft <= 60) {
    R.notice60 = true;
    showToast('ONE MINUTE TO EXFIL', 'LZ EAGLE is about to be sealed. Move now.', 'red', 3400);
    Audio.alert();
  }
  if (!R.lowAmmoWarned) {
    const w = P.weapons[P.weapon], def = WEAPONS[P.weapon];
    if (w.ammo <= Math.ceil(def.mag * 0.25) && !w.reloading) {
      R.lowAmmoWarned = true;
    }
  }
}

/* ============================================================
   20 · TACTICAL COMPASS (canvas)
   ============================================================ */
function drawCompass() {
  if (!P || !R || !D.compass) return;
  const c = D.compass, ctx = c.getContext('2d'), W = c.width, H = c.height;
  ctx.clearRect(0, 0, W, H);
  const bearing = ((-P.yaw * 180 / Math.PI) % 360 + 360) % 360;
  D.bearingVal.textContent = String(Math.round(bearing) % 360).padStart(3, '0') + '°';
  const ppd = 5.9, cx = W / 2, half = W / 2 / ppd;
  const bg = ctx.createLinearGradient(0, 0, W, 0);
  bg.addColorStop(0, 'rgba(6,11,16,0)');
  bg.addColorStop(0.16, 'rgba(6,11,16,0.62)');
  bg.addColorStop(0.84, 'rgba(6,11,16,0.62)');
  bg.addColorStop(1, 'rgba(6,11,16,0)');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, 42);
  ctx.strokeStyle = 'rgba(166,196,214,0.26)';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(38, 40.5); ctx.lineTo(W - 38, 40.5); ctx.stroke();

  const start = Math.floor((bearing - half) / 5) * 5;
  for (let d = start; d <= bearing + half + 5; d += 5) {
    const rel = d - bearing;
    const x = cx + rel * ppd;
    if (x < 24 || x > W - 24) continue;
    const nd = ((d % 360) + 360) % 360;
    const major = nd % 90 === 0, mid = nd % 45 === 0, small = nd % 15 === 0;
    const fade = clamp(1 - Math.pow(Math.abs(rel) / half, 2.4), 0, 1);
    if (fade <= 0.02) continue;
    ctx.strokeStyle = major ? `rgba(243,248,250,${fade})` : `rgba(170,194,210,${fade * 0.74})`;
    ctx.lineWidth = major ? 2.2 : small ? 1.5 : 1;
    const top = major ? 16 : mid ? 22 : 28;
    ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x, 39); ctx.stroke();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (major) {
      const label = nd === 0 ? 'N' : nd === 90 ? 'E' : nd === 180 ? 'S' : 'W';
      ctx.fillStyle = nd === 0 ? `rgba(255,176,102,${fade})` : `rgba(238,245,248,${fade})`;
      ctx.font = '700 16px "Bebas Neue", sans-serif';
      ctx.fillText(label, x, 9);
    } else if (mid) {
      ctx.fillStyle = `rgba(170,194,210,${fade * 0.8})`;
      ctx.font = '700 8px Barlow, sans-serif';
      ctx.fillText(String(nd).padStart(3, '0'), x, 12);
    }
  }

  const mark = (tx, tz, color, filled) => {
    const dx = tx - P.x, dz = tz - P.z;
    const b = ((Math.atan2(dx, -dz) * 180 / Math.PI) % 360 + 360) % 360;
    let rel = ((b - bearing + 540) % 360) - 180;
    rel = clamp(rel, -half + 1.5, half - 1.5);
    const x = cx + rel * ppd;
    ctx.save();
    ctx.translate(x, 45);
    ctx.fillStyle = color; ctx.strokeStyle = color; ctx.lineWidth = 2;
    ctx.beginPath();
    if (filled) { ctx.moveTo(0, -6); ctx.lineTo(5, 1); ctx.lineTo(-5, 1); ctx.closePath(); ctx.fill(); }
    else { ctx.moveTo(0, -6); ctx.lineTo(5, 0); ctx.lineTo(0, 6); ctx.lineTo(-5, 0); ctx.closePath(); ctx.stroke(); }
    ctx.restore();
  };
  if (!R.hasCipher && !R.ended) mark(27.6, 18.4, '#7bdcff', false);
  if (!R.ended) mark(LZ.x, LZ.z, R.exfilUnlocked ? '#69f0a5' : '#ffb066', true);

  // center ticks + baseline caret
  ctx.fillStyle = '#ff8a3c';
  ctx.beginPath(); ctx.moveTo(cx, 40); ctx.lineTo(cx - 5, 47); ctx.lineTo(cx + 5, 47); ctx.closePath(); ctx.fill();
}

/* ============================================================
   21 · TACMAP (canvas)
   ============================================================ */
const MAP_VIEW = { minX: -8.5, maxX: 45.5, minZ: -9.5, maxZ: 44.5 };

function drawMinimap() {
  if (!P || !R || !D.minimap) return;
  const c = D.minimap, ctx = c.getContext('2d'), W = c.width, H = c.height;
  const spanX = MAP_VIEW.maxX - MAP_VIEW.minX, spanZ = MAP_VIEW.maxZ - MAP_VIEW.minZ;
  const sx = (x) => (x - MAP_VIEW.minX) / spanX * W;
  const sz = (z) => (z - MAP_VIEW.minZ) / spanZ * H;
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#071019'; ctx.fillRect(0, 0, W, H);

  // grid
  ctx.strokeStyle = 'rgba(110,150,180,0.09)'; ctx.lineWidth = 1;
  for (let gx = -5; gx <= 45; gx += 10) { const x = sx(gx); ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
  for (let gz = -5; gz <= 45; gz += 10) { const y = sz(gz); ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

  // containers
  ctx.fillStyle = 'rgba(58,92,118,0.52)';
  ctx.strokeStyle = 'rgba(150,195,225,0.27)';
  ctx.lineWidth = 1;
  if (G.containerBoxes) {
    for (const b of G.containerBoxes) {
      const x = sx(b.minX), y = sz(b.minZ), w = sx(b.maxX) - x, h = sz(b.maxZ) - y;
      ctx.fillRect(x, y, w, h);
      ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    }
  }
  // props
  ctx.fillStyle = 'rgba(126,145,160,0.42)';
  for (const b of G.colliders) {
    if (b.tag !== 'prop') continue;
    ctx.fillRect(sx(b.minX), sz(b.minZ), Math.max(1.5, sx(b.maxX) - sx(b.minX)), Math.max(1.5, sz(b.maxZ) - sz(b.minZ)));
  }

  // LZ
  const t = G.worldTime || 0;
  const lx = sx(LZ.x), ly = sz(LZ.z), lr = LZ.r / spanX * W;
  ctx.save();
  const lzCol = R.exfilUnlocked ? '#69f0a5' : '#ffb066';
  ctx.strokeStyle = lzCol; ctx.lineWidth = 2;
  ctx.shadowColor = lzCol; ctx.shadowBlur = 9;
  ctx.beginPath(); ctx.arc(lx, ly, lr, 0, Math.PI * 2); ctx.stroke();
  ctx.globalAlpha = 0.14 + 0.08 * Math.sin(t * 3.2);
  ctx.fillStyle = lzCol; ctx.fill();
  ctx.restore();
  ctx.fillStyle = R.exfilUnlocked ? '#69f0a5' : '#b7c3cd';
  ctx.font = '700 8px Barlow, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('LZ', lx, ly + lr + 8);

  // loot spots
  for (const s of G.loot) {
    if (s.opened) continue;
    const x = sx(s.def.x), y = sz(s.def.z);
    const isCmd = s.def.kind === 'command';
    const size = isCmd ? 6 : 4;
    ctx.save();
    ctx.translate(x, y); ctx.rotate(Math.PI / 4);
    ctx.fillStyle = isCmd ? '#7bdcff' : (s.def.kind === 'ammo' ? '#a9e8ff' : '#ffc24b');
    ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 7;
    ctx.fillRect(-size / 2, -size / 2, size, size);
    ctx.restore();
  }

  // bodies & enemies
  for (const e of G.enemies) {
    const x = sx(e.x), y = sz(e.z);
    if (e.dead) {
      if (!e.searched) {
        ctx.strokeStyle = 'rgba(196,206,215,0.62)'; ctx.lineWidth = 1.3;
        ctx.beginPath(); ctx.moveTo(x - 3, y - 3); ctx.lineTo(x + 3, y + 3); ctx.moveTo(x + 3, y - 3); ctx.lineTo(x - 3, y + 3); ctx.stroke();
      }
      continue;
    }
    const d = Math.hypot(e.x - P.x, e.z - P.z);
    if (!(e.alerted || e.canSee || d < 8)) continue;
    ctx.save();
    ctx.fillStyle = '#ff5348'; ctx.shadowColor = '#ff5348'; ctx.shadowBlur = 8;
    ctx.beginPath(); ctx.arc(x, y, e.heavy ? 4.4 : 3.2, 0, Math.PI * 2); ctx.fill();
    if (e.heavy) {
      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(255,160,140,0.85)'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(x, y, 6.6, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  }

  // player cone + arrow
  const px = sx(clamp(P.x, MAP_VIEW.minX, MAP_VIEW.maxX));
  const py = sz(clamp(P.z, MAP_VIEW.minZ, MAP_VIEW.maxZ));
  ctx.save();
  ctx.translate(px, py); ctx.rotate(-P.yaw);
  const coneR = 36;
  const g = ctx.createRadialGradient(0, 0, 2, 0, 0, coneR);
  g.addColorStop(0, 'rgba(255,160,90,0.32)');
  g.addColorStop(1, 'rgba(255,160,90,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, coneR, -Math.PI / 2 - 0.55, -Math.PI / 2 + 0.55); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ff8a3c'; ctx.strokeStyle = '#fff4e8'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(0, -8.5); ctx.lineTo(5.8, 6); ctx.lineTo(0, 3); ctx.lineTo(-5.8, 6); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();

  // compass north indicator
  ctx.fillStyle = 'rgba(255,176,102,0.85)';
  ctx.font = '700 9px Barlow, sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
  ctx.fillText('N', 7, 6);
  ctx.strokeStyle = 'rgba(255,176,102,0.6)'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(12, 18); ctx.lineTo(12, 8); ctx.moveTo(12, 8); ctx.lineTo(9.5, 11); ctx.moveTo(12, 8); ctx.lineTo(14.5, 11); ctx.stroke();
}

/* ============================================================
   22 · WORLD-SPACE FX CANVAS (markers / health bars / hit dirs)
   ============================================================ */
function clearFxCanvas() {
  if (!FX.ctx) return;
  const c = D.fx;
  FX.ctx.setTransform(1, 0, 0, 1, 0, 0);
  FX.ctx.clearRect(0, 0, c.width, c.height);
}

const _proj = new THREE.Vector3();
const _camSpace = new THREE.Vector3();

function projectPoint(x, y, z) {
  _proj.set(x, y, z);
  _camSpace.copy(_proj).applyMatrix4(camera.matrixWorldInverse);
  const cx = _camSpace.x, cy = _camSpace.y, cz = _camSpace.z;
  const dist = Math.hypot(x - camera.position.x, y - camera.position.y, z - camera.position.z);
  const front = cz < -0.06;
  let sx = 0, sy = 0, on = false;
  if (front) {
    _camSpace.copy(_proj).project(camera);
    sx = (_camSpace.x * 0.5 + 0.5) * window.innerWidth;
    sy = (-_camSpace.y * 0.5 + 0.5) * window.innerHeight;
    on = sx > 30 && sx < window.innerWidth - 30 && sy > 24 && sy < window.innerHeight - 24;
  } else {
    _camSpace.copy(_proj).applyMatrix4(camera.matrixWorldInverse);
    let dx = _camSpace.x, dy = -_camSpace.y;
    if (Math.hypot(dx, dy) < 1e-4) { dx = 0; dy = 1; }
    const len = Math.hypot(dx, dy);
    dx /= len; dy /= len;
    sx = window.innerWidth / 2 + dx * window.innerWidth;
    sy = window.innerHeight / 2 + dy * window.innerHeight;
  }
  return { x: sx, y: sy, front, on, dist };
}

function edgePoint(pr, margin = 58) {
  if (pr.on) return { x: pr.x, y: pr.y, clamped: false, behind: false };
  const W = window.innerWidth, H = window.innerHeight;
  let dx = pr.x - W / 2, dy = pr.y - H / 2;
  const len = Math.hypot(dx, dy) || 1;
  dx /= len; dy /= len;
  const hw = W / 2 - margin, hh = H / 2 - margin;
  const t = Math.min(hw / Math.max(1e-4, Math.abs(dx)), hh / Math.max(1e-4, Math.abs(dy)));
  return { x: W / 2 + dx * t, y: H / 2 + dy * t, clamped: true, behind: !pr.front };
}

function drawWorldMarker(ctx, x, y, color, shape, label, sub, clamped, alpha = 1, size = 9) {
  const W = window.innerWidth;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.shadowColor = color; ctx.shadowBlur = 10;
  ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 2;
  if (shape === 'diamond') {
    ctx.save(); ctx.rotate(Math.PI / 4);
    ctx.strokeRect(-size * 0.72, -size * 0.72, size * 1.44, size * 1.44);
    ctx.fillRect(-size * 0.24, -size * 0.24, size * 0.48, size * 0.48);
    ctx.restore();
  } else if (shape === 'circle') {
    ctx.beginPath(); ctx.arc(0, 0, size * 0.8, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, size * 0.26, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.beginPath(); ctx.moveTo(0, -size); ctx.lineTo(size * 0.8, 0); ctx.lineTo(0, size); ctx.lineTo(-size * 0.8, 0); ctx.closePath(); ctx.stroke();
  }
  ctx.shadowBlur = 0;
  if (label) {
    ctx.font = '700 10.5px Barlow, sans-serif';
    ctx.textBaseline = 'middle';
    const lw = ctx.measureText(label).width;
    let alignRight = false;
    if (x + size + 14 + lw > W - 12) alignRight = true;
    ctx.textAlign = alignRight ? 'right' : 'left';
    const tx = alignRight ? -(size + 10) : (size + 10);
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(3,7,11,0.9)'; ctx.lineWidth = 3.5;
    ctx.strokeText(label, tx, sub ? -5 : 0);
    ctx.fillStyle = color; ctx.fillText(label, tx, sub ? -5 : 0);
    if (sub) {
      ctx.font = '600 9.5px Barlow, sans-serif';
      ctx.strokeStyle = 'rgba(3,7,11,0.9)'; ctx.lineWidth = 3;
      ctx.strokeText(sub, tx, 9);
      ctx.fillStyle = 'rgba(230,240,247,0.88)'; ctx.fillText(sub, tx, 9);
    }
  }
  ctx.restore();
}

function drawFxCanvas() {
  if (!P || !R || !FX.ctx) return;
  const ctx = FX.ctx;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const W = window.innerWidth, H = window.innerHeight;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, W, H);
  camera.updateMatrixWorld(true);

  // ---- Loot & body markers (small, on-screen only)
  for (const s of G.loot) {
    if (s.opened || s.def.kind === 'command') continue;
    const d = Math.hypot(P.x - s.def.x, P.z - s.def.z);
    if (d > 25) continue;
    const pr = projectPoint(s.def.x, s.def.kind === 'ammo' ? 0.6 : 0.98, s.def.z);
    if (!pr.front || !pr.on) continue;
    const col = s.def.kind === 'ammo' ? '#9fe8ff' : '#ffc24b';
    const a = clamp(1 - d / 32, 0.28, 0.88);
    drawWorldMarker(ctx, pr.x, pr.y, col, 'diamond', '', d < 13 ? Math.round(d) + 'M' : '', false, a, 6);
  }
  for (const e of G.enemies) {
    if (!e.dead || e.searched) continue;
    const d = Math.hypot(P.x - e.x, P.z - e.z);
    if (d > 11) continue;
    const pr = projectPoint(e.x, 0.38, e.z);
    if (!pr.front || !pr.on) continue;
    drawWorldMarker(ctx, pr.x, pr.y, '#ffcf7a', 'circle', 'SEARCH', Math.round(d) + 'M', false, 0.86, 7);
  }

  // ---- Enemy health bars
  for (const e of G.enemies) {
    if (e.dead) continue;
    if (!(e.alerted || e.hitFlashT > 0.06)) continue;
    const d = Math.hypot(P.x - e.x, P.z - e.z);
    if (d > 46) continue;
    const hy = 1.98 * e.scale + 0.12;
    const pr = projectPoint(e.x, hy, e.z);
    if (!pr.front || !pr.on) continue;
    if (!hasLOS(camera.position.x, camera.position.y, camera.position.z, e.x, 1.55 * e.scale, e.z)) continue;
    const bw = e.heavy ? 56 : 46, bh = 4;
    const bx = pr.x - bw / 2, by = pr.y - 7;
    ctx.save();
    ctx.fillStyle = 'rgba(4,8,12,0.78)';
    ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
    ctx.fillStyle = e.heavy ? '#ff9a45' : '#ff5348';
    ctx.fillRect(bx, by, bw * clamp(e.hp / e.maxHp, 0, 1), bh);
    ctx.fillStyle = 'rgba(255,225,215,0.9)';
    ctx.font = '700 8.5px Barlow, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
    ctx.strokeStyle = 'rgba(3,7,11,0.86)'; ctx.lineWidth = 3;
    ctx.strokeText(e.name, pr.x, by - 3);
    ctx.fillText(e.name, pr.x, by - 3);
    ctx.restore();
  }

  // ---- Objective marker
  if (!R.hasCipher) {
    const pr = projectPoint(27.6, 2.05, 18.4);
    const ep = edgePoint(pr, 62);
    drawWorldMarker(ctx, ep.x, ep.y, '#7bdcff', 'diamond', 'HAVOC DRIVE', `${Math.round(pr.dist)}M · COMMAND CASE`, ep.clamped, 1, 10);
  }
  // ---- Exfil marker
  {
    const dlz = Math.hypot(P.x - LZ.x, P.z - LZ.z);
    if (dlz > LZ.r + 1.4) {
      const pr = projectPoint(LZ.x, 1.25, LZ.z);
      const ep = edgePoint(pr, 62);
      const col = R.exfilUnlocked ? '#69f0a5' : '#ffb066';
      if (R.exfilUnlocked) {
        drawWorldMarker(ctx, ep.x, ep.y - (pr.on ? 10 : 0), col, 'diamond', 'LZ EAGLE', `${Math.round(pr.dist)}M · EXFIL OPEN`, ep.clamped, 1, 10);
      } else {
        // locked exfil: keep it compact so it never collides with the primary objective marker
        drawWorldMarker(ctx, ep.x, ep.y, col, 'diamond', '', `${Math.round(pr.dist)}M`, ep.clamped, 0.6, 6.5);
      }
    }
  }

  // ---- Damage direction arcs
  if (R.recentDamage.length) {
    const fwdX = -Math.sin(P.yaw), fwdZ = -Math.cos(P.yaw);
    const rightX = Math.cos(P.yaw), rightZ = -Math.sin(P.yaw);
    for (const d of R.recentDamage) {
      const len = Math.hypot(d.dx, d.dz) || 1;
      const ux = d.dx / len, uz = d.dz / len;
      const fdot = ux * fwdX + uz * fwdZ;
      const rdot = ux * rightX + uz * rightZ;
      const rel = Math.atan2(rdot, fdot);
      const ang = -Math.PI / 2 + rel;
      const alpha = clamp(d.life / d.max, 0, 1);
      const radius = Math.min(W, H) * 0.205;
      ctx.save();
      ctx.translate(W / 2, H / 2);
      ctx.strokeStyle = `rgba(255,72,58,${alpha * 0.9})`;
      ctx.shadowColor = 'rgba(255,60,40,0.8)'; ctx.shadowBlur = 14;
      ctx.lineWidth = 7; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(0, 0, radius, ang - 0.3, ang + 0.3); ctx.stroke();
      // arrow wedge
      ctx.fillStyle = `rgba(255,96,78,${alpha * 0.92})`;
      const ax = Math.cos(ang) * (radius - 6), ay = Math.sin(ang) * (radius - 6);
      ctx.beginPath();
      ctx.moveTo(ax + Math.cos(ang) * 11, ay + Math.sin(ang) * 11);
      ctx.lineTo(ax - Math.sin(ang) * 8, ay + Math.cos(ang) * 8);
      ctx.lineTo(ax + Math.sin(ang) * 8, ay - Math.cos(ang) * 8);
      ctx.closePath(); ctx.fill();
      ctx.restore();
    }
  }
}

/* ============================================================
   23 · MENU CAMERA / RAID FLOW CONTROLS
   ============================================================ */
const MENU_CAM = { x: 7.25, y: 2.15, z: 23.6, yaw: -0.72, pitch: -0.035, fov: 58 };

function updateMenuCamera(t) {
  if (!camera) return;
  if (camera.fov !== MENU_CAM.fov) { camera.fov = MENU_CAM.fov; camera.updateProjectionMatrix(); }
  camera.position.set(
    MENU_CAM.x + Math.sin(t * 0.08) * 0.85,
    MENU_CAM.y + Math.sin(t * 0.5) * 0.035,
    MENU_CAM.z + Math.cos(t * 0.07) * 0.55
  );
  camera.rotation.set(MENU_CAM.pitch + Math.sin(t * 0.21) * 0.012, MENU_CAM.yaw + Math.sin(t * 0.09) * 0.055, 0);
  camera.updateMatrixWorld(true);
}

function requestPointerLock() {
  if (!D.canvas || !D.canvas.requestPointerLock) return;
  try {
    const p = D.canvas.requestPointerLock();
    if (p && p.catch) p.catch(() => {});
  } catch (err) { /* pointer lock may be unavailable (e.g. headless); controls still work */ }
}

function startRaid() {
  if (!G.ready) return;
  resetRaid();
  G.mode = 'raid';
  R.active = true; R.paused = false;
  G.everLocked = false; G.suppressPause = false;
  D.startScreen.classList.add('is-hidden');
  D.resultScreen.classList.add('is-hidden');
  D.pauseScreen.classList.add('is-hidden');
  D.hud.classList.remove('is-hidden');
  showViewmodel(true);
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  clearFxCanvas();
  Audio.init(); Audio.startAmbience(); Audio.setAmbience(0.085);
  updateCamera(0.016);
  drawCompass(); drawMinimap(); drawFxCanvas();
  showToast('INSERTION COMPLETE', 'Berth 09 · Helix patrols active · 12:00 on the clock', 'cyan', 3200);
  setTimeout(() => {
    if (G.mode === 'raid' && R && R.active && !R.ended) {
      showToast('CONTRACT ACTIVE', 'Recover the Havoc drive from the command case in the east yard.', 'gold', 3200);
    }
  }, 1300);
  requestPointerLock();
}

function pauseRaid() {
  if (!R || !R.active || R.ended || R.paused) return;
  R.paused = true;
  input.firing = false; input.testFiring = false; input.ads = false; input.testAds = false; input.testHoldF = false;
  for (const k in input.keys) input.keys[k] = false;
  D.pauseScreen.classList.remove('is-hidden');
  Audio.setAmbience(0.018);
  if (document.pointerLockElement === D.canvas) {
    G.suppressPause = true;
    try { document.exitPointerLock(); } catch (err) { /* ignore */ }
    setTimeout(() => { G.suppressPause = false; }, 220);
  }
}

function resumeRaid(relock = true) {
  if (!R || !R.active || R.ended) return;
  R.paused = false;
  D.pauseScreen.classList.add('is-hidden');
  Audio.setAmbience(0.085);
  if (clock) clock.getDelta();
  if (relock) requestPointerLock();
}

function abandonRaid() {
  if (!R || R.ended) return;
  if (R.paused) {
    R.paused = false;
    D.pauseScreen.classList.add('is-hidden');
  }
  endRaid('mia', 'RAID ABANDONED');
}

function returnToMenu() {
  D.resultScreen.classList.add('is-hidden');
  D.pauseScreen.classList.add('is-hidden');
  D.hud.classList.add('is-hidden');
  G.mode = 'menu';
  resetRaid();
  showViewmodel(false);
  D.startScreen.classList.remove('is-hidden');
  updateStashUI();
  Audio.stopAmbience();
  clearFxCanvas();
  G.worldTime = G.worldTime || 0;
  updateMenuCamera(G.worldTime);
}

function toggleMute() {
  Audio.init();
  Audio.setMuted(!Audio.muted);
  D.muteBtn.classList.toggle('is-muted', Audio.muted);
}

/* ============================================================
   24 · INPUT BINDINGS
   ============================================================ */
function onPointerLockChange() {
  const locked = document.pointerLockElement === D.canvas;
  if (locked) {
    G.everLocked = true;
    if (R && R.paused) resumeRaid(false);
  } else if (G.mode === 'raid' && R && R.active && !R.ended && !R.paused && G.everLocked && !G.suppressPause) {
    pauseRaid();
  }
}

function onKeyDown(e) {
  const code = e.code;
  if (code === 'KeyM' && !e.repeat) toggleMute();

  if (G.mode === 'menu') {
    if ((code === 'Enter' || code === 'NumpadEnter') && G.ready && !D.deployBtn.disabled) {
      e.preventDefault();
      Audio.init();
      startRaid();
    }
    return;
  }
  if (G.mode === 'result') {
    if (code === 'Enter' && !e.repeat) { e.preventDefault(); Audio.init(); D.resultScreen.classList.add('is-hidden'); G.mode = 'raid'; startRaid(); }
    return;
  }
  if (G.mode !== 'raid' || !R || !P) return;

  if (code === 'Escape') {
    e.preventDefault();
    if (R.paused) resumeRaid(true);
    else pauseRaid();
    return;
  }
  if (R.paused) {
    if (code === 'Enter' || code === 'Space') { e.preventDefault(); resumeRaid(true); }
    return;
  }

  input.keys[code] = true;
  const block = ['Space', 'Tab', 'KeyF', 'KeyG', 'KeyH', 'KeyR', 'KeyQ', 'KeyC', 'KeyB', 'KeyT', 'Digit1', 'Digit2', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ControlLeft', 'ControlRight'];
  if (block.includes(code)) e.preventDefault();
  if (e.repeat) return;

  switch (code) {
    case 'Space':
      if (P.onGround && !P.crouching && !P.crouchToggle && !input.keys.ControlLeft && !input.keys.ControlRight) P.jumpQueued = true;
      break;
    case 'KeyC':
      P.crouchToggle = !P.crouchToggle;
      break;
    case 'KeyR':
      startReload();
      break;
    case 'KeyQ':
      switchWeapon();
      break;
    case 'Digit1':
      switchWeapon('ak');
      break;
    case 'Digit2':
      switchWeapon('p9');
      break;
    case 'KeyG':
      throwFrag();
      break;
    case 'KeyH':
      useMed();
      break;
    case 'KeyB':
      toggleFireMode();
      break;
    case 'KeyT':
      toggleLight();
      break;
    default:
      break;
  }
}

function onKeyUp(e) {
  if (input) input.keys[e.code] = false;
}

function onMouseDown(e) {
  if (G.mode !== 'raid' || !R || R.paused || R.ended) return;
  if (e.target && e.target.closest && e.target.closest('button')) return;
  if (e.button === 0) {
    input.firing = true;
    if (document.pointerLockElement !== D.canvas) requestPointerLock();
  } else if (e.button === 2) {
    input.ads = true;
  }
}

function onMouseUp(e) {
  if (!input) return;
  if (G.mode !== 'raid') return;
  if (e.button === 0) input.firing = false;
  else if (e.button === 2) input.ads = false;
}

function onMouseMove(e) {
  if (G.mode !== 'raid' || !R || !P || R.paused || R.ended) return;
  if (document.pointerLockElement !== D.canvas) return;
  const dx = e.movementX || 0, dy = e.movementY || 0;
  if (!dx && !dy) return;
  const sens = SENS * (1 - VM.pose.ads * 0.3);
  P.yaw -= dx * sens;
  P.pitch -= dy * sens;
  P.pitch = clamp(P.pitch, -1.45, 1.45);
  VM.pose.swayX = clamp(VM.pose.swayX - dx * 0.00042, -0.034, 0.034);
  VM.pose.swayY = clamp(VM.pose.swayY + dy * 0.00036, -0.024, 0.024);
}

function clearInputs() {
  if (input) {
    for (const k in input.keys) input.keys[k] = false;
    input.firing = false; input.ads = false; input.testFiring = false; input.testAds = false; input.testHoldF = false;
  }
}

function bindUI() {
  D.deployBtn.addEventListener('click', () => {
    if (!G.ready || D.deployBtn.disabled) return;
    Audio.init();
    startRaid();
  });
  D.resumeBtn.addEventListener('click', () => { Audio.init(); resumeRaid(true); });
  D.abandonBtn.addEventListener('click', () => { abandonRaid(); });
  D.redeployBtn.addEventListener('click', () => {
    if (G.mode !== 'result') return;
    Audio.init();
    D.resultScreen.classList.add('is-hidden');
    G.mode = 'raid';
    startRaid();
  });
  D.menuBtn.addEventListener('click', () => {
    if (G.mode !== 'result') return;
    returnToMenu();
  });
  D.muteBtn.addEventListener('click', () => { toggleMute(); });

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', clearInputs);
  document.addEventListener('mousemove', onMouseMove);
  document.addEventListener('mousedown', onMouseDown);
  document.addEventListener('mouseup', onMouseUp);
  document.addEventListener('pointerlockchange', onPointerLockChange);
  D.canvas.addEventListener('contextmenu', (e) => { if (G.mode === 'raid') e.preventDefault(); });
  D.canvas.addEventListener('click', () => {
    if (G.mode === 'raid' && R && R.active && !R.paused && !R.ended && document.pointerLockElement !== D.canvas) requestPointerLock();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && G.mode === 'raid' && R && R.active && !R.paused && !R.ended) pauseRaid();
  });
}

/* ============================================================
   25 · MAIN LOOP
   ============================================================ */
function setupWorld() {
  S.glowTex = makeGlowTexture();
  setupSky();
  setupLights();
  setupTowers();
  setupRain();
  setupLevel();
  setupProps();
  setupLZ();
  prepareSoldierTemplate();
  S.faceOffset = S.soldierFrontZ > 0 ? Math.PI : 0;
  setupEffects();
  setupViewmodel();
  buildNavGrid();
}

function tick() {
  requestAnimationFrame(tick);
  const dt = Math.min(clock.getDelta(), G.lowPower ? 0.075 : 0.05);
  G.worldTime = (G.worldTime || 0) + dt;
  updateRain(dt);
  updateAmbientFx(dt, G.worldTime);

  if (G.mode === 'menu') {
    updateMenuCamera(G.worldTime);
    renderer.render(scene, camera);
    return;
  }

  if (G.mode === 'raid' && R && P && !R.paused && !R.ended) {
    R.elapsed += dt;
    R.timeLeft -= dt;
    if (R.timeLeft <= 0) { R.timeLeft = 0; endRaid('mia'); }
    if (!R.ended) {
      updatePlayer(dt);
      updateCamera(dt);
      updateViewModel(dt);
      handleWeapon(dt);
      if (!R.ended) updateInteractions(dt);
      if (!R.ended) {
        for (let i = 0; i < G.enemies.length; i++) {
          updateEnemy(G.enemies[i], dt);
          if (R.ended) break;
        }
      }
      if (!R.ended) checkQrf(dt);
      if (!R.ended) {
        updateEffects(dt);
        updateHud(dt);
        drawFxCanvas();
        drawMinimap();
        drawCompass();
      }
    }
  }
  renderer.render(scene, camera);
}

/* ============================================================
   26 · BOOT
   ============================================================ */
async function init() {
  try {
    setupRenderer();
    await loadAllAssets();
    setupWorld();
    resetRaid();
    updateMenuCamera(0);
    G.ready = true;
    D.deployBtn.disabled = false;
    bindUI();
    D.loaderText.textContent = 'INSERTION READY';
    D.loaderFill.style.width = '100%';
    D.loaderPct.textContent = '100%';
    await new Promise((res) => setTimeout(res, 160));
    D.loader.classList.add('is-done');
    D.app.classList.remove('is-loading');
    setTimeout(() => { if (D.loader && D.loader.parentNode) D.loader.parentNode.removeChild(D.loader); }, 520);
    G.mode = 'menu';
    showViewmodel(false);
    updateMenuCamera(0);
    clock.getDelta();
    requestAnimationFrame(tick);
  } catch (err) {
    console.error('DELTA PROTOCOL boot error:', err);
    D.loader.classList.add('is-error');
    D.loaderText.textContent = 'BOOT FAILED — ' + (err && err.message ? err.message : String(err)) + ' · Serve this folder over http:// (do not open via file://).';
    D.deployBtn.disabled = true;
  }
}

/* ============================================================
   27 · DEBUG / AUTOMATION API
   ============================================================ */
window.__DP__ = {
  get state() {
    const st = {
      ready: G.ready, mode: G.mode, lowPower: !!G.lowPower, gpu: G.gpuName || '',
      pointerLocked: document.pointerLockElement === D.canvas,
      pointerEverLocked: G.everLocked,
      paused: R ? R.paused : false, active: R ? R.active : false, ended: R ? R.ended : false,
      hasCipher: R ? R.hasCipher : false, exfilUnlocked: R ? R.exfilUnlocked : false,
      exfilProgress: R ? +R.exfilProgress.toFixed(2) : 0,
      timeLeft: R ? +R.timeLeft.toFixed(1) : 0, elapsed: R ? +R.elapsed.toFixed(1) : 0,
      lootValue: R ? R.lootValue : 0, lootCount: R ? R.lootItems.length : 0,
      lootItems: R ? R.lootItems.map((i) => i.name) : [],
      kills: R ? R.kills : 0, shots: R ? R.shots : 0, hits: R ? R.hits : 0,
      cratesOpened: R ? R.cratesOpened : 0,
      interactKey: R ? R.interactKey : '', interactProgress: R ? +R.interactProgress.toFixed(2) : 0,
      player: P ? {
        x: +P.x.toFixed(2), z: +P.z.toFixed(2), yaw: +P.yaw.toFixed(3), pitch: +P.pitch.toFixed(3),
        hp: +P.hp.toFixed(1), armor: +P.armor.toFixed(1), stamina: +P.stamina.toFixed(1),
        weapon: P.weapon, mag: P.weapons[P.weapon].ammo, reserve: P.weapons[P.weapon].reserve,
        reloading: P.weapons[P.weapon].reloading, ads: +VM.pose.ads.toFixed(2),
        meds: P.meds, frags: P.frags, light: P.lightOn, crouched: P.crouching, sprinting: P.sprinting, speed: +P.speed.toFixed(2),
        onGround: P.onGround,
      } : null,
      enemies: G.enemies.map((e) => ({ id: e.id, name: e.name, x: +e.x.toFixed(2), z: +e.z.toFixed(2), hp: Math.round(e.hp), dead: e.dead, alerted: e.alerted, mode: e.mode, canSee: e.canSee, heavy: e.heavy })),
      loot: G.loot.map((s) => ({ id: s.def.id, x: s.def.x, z: s.def.z, opened: s.opened, kind: s.def.kind })),
      profile: { ...G.profile },
      resultVisible: !D.resultScreen.classList.contains('is-hidden'),
      pauseVisible: !D.pauseScreen.classList.contains('is-hidden'),
      startVisible: !D.startScreen.classList.contains('is-hidden'),
    };
    return st;
  },
  start() {
    if (G.mode === 'menu') { Audio.init(); startRaid(); }
    else if (G.mode === 'result') { Audio.init(); D.resultScreen.classList.add('is-hidden'); G.mode = 'raid'; startRaid(); }
  },
  teleport(x, z, yaw = 0, pitch = 0) {
    if (!P) return;
    P.x = clamp(x, BOUNDS.minX, BOUNDS.maxX); P.z = clamp(z, BOUNDS.minZ, BOUNDS.maxZ);
    P.yaw = yaw; P.pitch = pitch; P.rP = 0; P.rPV = 0; P.rY = 0; P.rYV = 0;
    P.velX = 0; P.velZ = 0; P.jumpY = 0; P.vy = 0; P.onGround = true; P.landDip = 0;
    updateCamera(0.016);
  },
  aimAt(x, y, z) {
    if (!P) return;
    updateCamera(0.016);
    const dx = x - camera.position.x, dy = y - camera.position.y, dz = z - camera.position.z;
    P.yaw = Math.atan2(-dx, -dz);
    P.pitch = clamp(Math.atan2(dy, Math.hypot(dx, dz)), -1.45, 1.45);
    P.rP = 0; P.rPV = 0; P.rY = 0; P.rYV = 0;
    updateCamera(0.016);
  },
  look(dx, dy) {
    if (!P) return;
    P.yaw -= dx * SENS; P.pitch = clamp(P.pitch - dy * SENS, -1.45, 1.45);
    updateCamera(0.016);
  },
  setAds(v) { if (input) input.testAds = !!v; },
  setFiring(v) { if (input) input.testFiring = !!v; },
  setF(v) { if (input) input.testHoldF = !!v; },
  setKey(code, down) { if (input) input.keys[code] = !!down; },
  setWeapon(id) {
    if (!P || !WEAPONS[id]) return;
    const old = P.weapon;
    if (P.weapons[old].reloading) { P.weapons[old].reloading = false; P.weapons[old].reloadT = 0; }
    P.weapon = id; P.switchT = 0; P.nextShotT = 0; P.triggerLatch = false; P.bloom = 0;
    setWeaponVisual(id); updateWeaponUI(); updateAmmoUI();
  },
  fireOnce() {
    if (!P || !R || !R.active || R.paused || R.ended) return false;
    P.triggerLatch = false; P.nextShotT = 0;
    input.testFiring = true;
    tryFire();
    input.testFiring = false;
    return true;
  },
  reload() { startReload(); },
  med() { useMed(); },
  frag() { throwFrag(); },
  damage(n, fx, fz) { if (P) damagePlayer(n, fx ?? P.x + 2, fz ?? P.z); },
  heal(n = 100) { if (P) { P.hp = clamp(n, 0, 100); P.armor = 75; updateVitalsUI(); } },
  killAll() { for (const e of G.enemies.slice()) if (!e.dead) killEnemy(e, false); },
  interactNow() {
    const t = getInteractTarget();
    if (!t || t.locked) return false;
    completeInteraction(t);
    if (R) { R.interactProgress = 0; R.interactCooldown = 0.4; R.interactKey = ''; }
    return true;
  },
  advance(sec) {
    if (!R) return;
    R.elapsed += sec; R.timeLeft -= sec;
    if (R.timeLeft <= 0) { R.timeLeft = 0; endRaid('mia'); }
  },
  pause() { pauseRaid(); },
  resume() { resumeRaid(false); },
  menu() { if (R && R.ended) returnToMenu(); },
  toggleMute() { toggleMute(); },
};

init();

