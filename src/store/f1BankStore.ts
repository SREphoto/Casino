import { create } from 'zustand';

/**
 * Unified F1 Pop-Up Casino Bank & Vault Store.
 * Uses the EXACT localStorage keys and math rules from public/games/js/bank.mjs
 * so every intact F1 game, the 3D world HUD, and the Cashier/Vault Counter share
 * one live balance, vault, piggy bank, daily streak, hourly chest, VIP level & jackpot.
 */
export const POCKET_KEY = 'f1casino.credits.v1';
export const VAULT_KEY = 'f1casino.vault.v1';
export const PIGGY_KEY = 'f1casino.piggy.v1';
export const META_KEY = 'f1casino.vaultMeta.v1';
export const JACKPOT_KEY = 'f1casino.jackpot.v1';
export const MUTED_KEY = 'f1casino.muted';

export const START_CREDITS = 5000;
export const HOUR_MS = 60 * 60 * 1000;
export const MERCY_MS = 4 * 60 * 60 * 1000;
export const JACKPOT_START = 8754321;

export interface VaultLevel {
  name: string;
  cap: number;
  daily: number;
  hourly: number;
  xp: number;
}

export const VAULT_LEVELS: VaultLevel[] = [
  { name: 'Iron', cap: 500, daily: 400, hourly: 120, xp: 0 },
  { name: 'Steel', cap: 1000, daily: 600, hourly: 180, xp: 2000 },
  { name: 'Bronze', cap: 2500, daily: 900, hourly: 260, xp: 8000 },
  { name: 'Silver', cap: 5000, daily: 1400, hourly: 400, xp: 20000 },
  { name: 'Gold', cap: 10000, daily: 2200, hourly: 600, xp: 50000 },
  { name: 'Crown', cap: 25000, daily: 3500, hourly: 900, xp: 100000 },
];

interface VaultMeta {
  streak: number;
  lastDaily: string;
  lastHourly: number;
  levelXp: number;
  lastMercy: number;
}

function todayStamp(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function yesterdayStamp(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function readNum(key: string, fallback: number): number {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (raw == null || raw === '') return fallback;
    const v = Number(raw);
    return Number.isFinite(v) ? Math.max(0, Math.floor(v)) : fallback;
  } catch {
    return fallback;
  }
}

function writeNum(key: string, v: number): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, String(Math.max(0, Math.floor(v))));
  } catch {
    // Ignore storage failures
  }
}

function defaultMeta(): VaultMeta {
  return { streak: 0, lastDaily: '', lastHourly: 0, levelXp: 0, lastMercy: 0 };
}

function readMeta(): VaultMeta {
  if (typeof window === 'undefined') return defaultMeta();
  try {
    const raw = window.localStorage.getItem(META_KEY);
    if (!raw) return defaultMeta();
    return { ...defaultMeta(), ...JSON.parse(raw) };
  } catch {
    return defaultMeta();
  }
}

function writeMeta(meta: VaultMeta): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(META_KEY, JSON.stringify(meta));
  } catch {
    // Ignore storage failures
  }
}

function readMuted(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(MUTED_KEY) === '1';
  } catch {
    return false;
  }
}

function computeDerived(pocket: number, vault: number, piggy: number, meta: VaultMeta, jackpot: number, muted: boolean) {
  let levelIdx = 0;
  for (let i = 0; i < VAULT_LEVELS.length; i++) {
    if (meta.levelXp >= VAULT_LEVELS[i].xp) levelIdx = i;
  }
  const level = VAULT_LEVELS[levelIdx];
  const nextLevel = VAULT_LEVELS[levelIdx + 1] ?? null;

  const canDaily = meta.lastDaily !== todayStamp();
  const nextStreak =
    meta.lastDaily === todayStamp()
      ? meta.streak || 1
      : meta.lastDaily === yesterdayStamp()
        ? Math.min(7, (meta.streak || 0) + 1)
        : 1;
  const streakDay = Math.min(7, Math.max(1, nextStreak));
  const dailyAmount = Math.round(level.daily * (1 + (streakDay - 1) / 6));

  const hourlyRemainingMs = meta.lastHourly ? Math.max(0, meta.lastHourly + HOUR_MS - Date.now()) : 0;
  const canHourly = hourlyRemainingMs === 0;
  const piggyFull = piggy > 0 && piggy >= level.cap;
  const canMercy = pocket === 0 && (!meta.lastMercy || Date.now() >= meta.lastMercy + MERCY_MS);

  return {
    pocket,
    vault,
    piggy,
    piggyCap: level.cap,
    piggyFull,
    streak: meta.streak || 0,
    nextStreak,
    canDaily,
    dailyAmount,
    canHourly,
    hourlyAmount: level.hourly,
    hourlyRemainingMs,
    level,
    levelIndex: levelIdx,
    levelXp: meta.levelXp,
    nextLevel,
    canMercy,
    ready: canDaily || canHourly || piggyFull,
    jackpot,
    muted,
    meta,
  };
}

function loadSnapshot() {
  const pocket = readNum(POCKET_KEY, START_CREDITS);
  const vault = readNum(VAULT_KEY, 0);
  const piggy = readNum(PIGGY_KEY, 0);
  const meta = readMeta();
  const jackpot = readNum(JACKPOT_KEY, JACKPOT_START);
  const muted = readMuted();
  return computeDerived(pocket, vault, piggy, meta, jackpot, muted);
}

export interface F1BankState {
  pocket: number;
  vault: number;
  piggy: number;
  piggyCap: number;
  piggyFull: boolean;
  streak: number;
  nextStreak: number;
  canDaily: boolean;
  dailyAmount: number;
  canHourly: boolean;
  hourlyAmount: number;
  hourlyRemainingMs: number;
  level: VaultLevel;
  levelIndex: number;
  levelXp: number;
  nextLevel: VaultLevel | null;
  canMercy: boolean;
  ready: boolean;
  jackpot: number;
  muted: boolean;
  meta: VaultMeta;
  lastNotice: string | null;

  syncFromStorage: () => void;
  depositToVault: (amount: number) => { ok: boolean; message: string };
  withdrawFromVault: (amount: number) => { ok: boolean; message: string };
  breakPiggy: () => { ok: boolean; amount: number; message: string };
  collectDaily: () => { ok: boolean; amount: number; message: string };
  collectHourly: () => { ok: boolean; amount: number; message: string };
  mercyRefill: () => { ok: boolean; amount: number; message: string };
  toggleMute: () => void;
  tickJackpot: () => void;
  setNotice: (msg: string | null) => void;
}

export const useF1BankStore = create<F1BankState>((set, get) => ({
  ...loadSnapshot(),
  lastNotice: null,

  syncFromStorage: () => {
    const snap = loadSnapshot();
    const cur = get();
    if (
      cur.pocket !== snap.pocket ||
      cur.vault !== snap.vault ||
      cur.piggy !== snap.piggy ||
      cur.jackpot !== snap.jackpot ||
      cur.muted !== snap.muted ||
      cur.levelXp !== snap.levelXp ||
      cur.canDaily !== snap.canDaily ||
      cur.canHourly !== snap.canHourly
    ) {
      set(snap);
    }
  },

  depositToVault: (amount) => {
    const snap = loadSnapshot();
    const amt = Math.max(0, Math.floor(amount));
    if (amt <= 0 || amt > snap.pocket) {
      return { ok: false, message: 'Not enough pocket credits to deposit that amount.' };
    }
    writeNum(POCKET_KEY, snap.pocket - amt);
    writeNum(VAULT_KEY, snap.vault + amt);
    const next = loadSnapshot();
    set({ ...next, lastNotice: `Deposited ${amt.toLocaleString()} credits into Your Vault.` });
    return { ok: true, message: `Deposited ${amt.toLocaleString()} credits to Your Vault.` };
  },

  withdrawFromVault: (amount) => {
    const snap = loadSnapshot();
    const amt = Math.max(0, Math.floor(amount));
    if (amt <= 0 || amt > snap.vault) {
      return { ok: false, message: 'Not enough credits in Your Vault.' };
    }
    writeNum(VAULT_KEY, snap.vault - amt);
    writeNum(POCKET_KEY, snap.pocket + amt);
    const next = loadSnapshot();
    set({ ...next, lastNotice: `Withdrew ${amt.toLocaleString()} credits to pocket.` });
    return { ok: true, message: `Withdrew ${amt.toLocaleString()} credits to pocket.` };
  },

  breakPiggy: () => {
    const snap = loadSnapshot();
    if (snap.piggy <= 0) {
      return { ok: false, amount: 0, message: 'Piggy bank is empty — spin any game to fill it!' };
    }
    const amt = snap.piggy;
    writeNum(PIGGY_KEY, 0);
    writeNum(POCKET_KEY, snap.pocket + amt);
    const nextMeta = { ...snap.meta, levelXp: snap.meta.levelXp + amt };
    writeMeta(nextMeta);
    const next = loadSnapshot();
    set({ ...next, lastNotice: `Piggy bank cracked open for +${amt.toLocaleString()} credits!` });
    return { ok: true, amount: amt, message: `Broke open Piggy Bank for +${amt.toLocaleString()} credits!` };
  },

  collectDaily: () => {
    const snap = loadSnapshot();
    if (!snap.canDaily) {
      return { ok: false, amount: 0, message: 'Daily streak gift already collected today.' };
    }
    const amt = snap.dailyAmount;
    const nextMeta: VaultMeta = {
      ...snap.meta,
      streak: snap.nextStreak,
      lastDaily: todayStamp(),
      levelXp: snap.meta.levelXp + amt,
    };
    writeMeta(nextMeta);
    writeNum(POCKET_KEY, snap.pocket + amt);
    const next = loadSnapshot();
    set({
      ...next,
      lastNotice: `Day ${snap.nextStreak} streak gift: +${amt.toLocaleString()} credits!`,
    });
    return { ok: true, amount: amt, message: `Day ${snap.nextStreak} Daily Gift: +${amt.toLocaleString()} credits!` };
  },

  collectHourly: () => {
    const snap = loadSnapshot();
    if (!snap.canHourly) {
      return { ok: false, amount: 0, message: 'Hourly chest is still recharging.' };
    }
    const amt = snap.hourlyAmount;
    const nextMeta: VaultMeta = {
      ...snap.meta,
      lastHourly: Date.now(),
      levelXp: snap.meta.levelXp + amt,
    };
    writeMeta(nextMeta);
    writeNum(POCKET_KEY, snap.pocket + amt);
    const next = loadSnapshot();
    set({ ...next, lastNotice: `Hourly chest opened: +${amt.toLocaleString()} credits!` });
    return { ok: true, amount: amt, message: `Hourly Chest: +${amt.toLocaleString()} credits!` };
  },

  mercyRefill: () => {
    const snap = loadSnapshot();
    if (!snap.canMercy) {
      return {
        ok: false,
        amount: 0,
        message: 'Refill activates when pocket reaches 0 credits (4-hour cooldown).',
      };
    }
    writeNum(POCKET_KEY, START_CREDITS);
    const nextMeta: VaultMeta = { ...snap.meta, lastMercy: Date.now() };
    writeMeta(nextMeta);
    const next = loadSnapshot();
    set({ ...next, lastNotice: `Pocket refilled to ${START_CREDITS.toLocaleString()} play credits!` });
    return { ok: true, amount: START_CREDITS, message: `Pocket refilled to ${START_CREDITS.toLocaleString()} credits!` };
  },

  toggleMute: () => {
    const nextMuted = !get().muted;
    try {
      window.localStorage.setItem(MUTED_KEY, nextMuted ? '1' : '0');
    } catch {
      // Ignore storage failures
    }
    set({ muted: nextMuted });
  },

  tickJackpot: () => {
    const cur = readNum(JACKPOT_KEY, JACKPOT_START);
    const bumped = cur + 1 + Math.floor(Math.random() * 14);
    writeNum(JACKPOT_KEY, bumped);
    set({ jackpot: bumped });
  },

  setNotice: (msg) => set({ lastNotice: msg }),
}));

if (typeof window !== 'undefined') {
  window.addEventListener('storage', () => {
    useF1BankStore.getState().syncFromStorage();
  });
}
