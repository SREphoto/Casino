export type AvatarAnimState = 'idle' | 'walk' | 'run' | 'sit' | 'cheer';

export interface RemoteAvatarState {
  id: string;
  name: string;
  role: string;
  variant?: 'xbot' | 'michelle';
  x: number;
  y: number;
  z: number;
  yaw: number;
  animState: AvatarAnimState;
  jacketColor: string;
}

export interface PresenceAdapter {
  subscribe: (cb: (avatars: RemoteAvatarState[]) => void) => () => void;
  dispose: () => void;
}

const FLOOR_Y = 0.24;

/**
 * Local NPC Presence for Tier 1 Gas Station (`tobitoxgs-v2.glb` floor datum Y = 0.24):
 * - Clerk "Ray" behind the Checkout Counter & Vault Register
 * - Patron "Maya" seated at Care-a-Lot Slots along the North Back Bank
 * - Patron "Devon" strolling between the front window dice tables, aisles, and Blackjack pit
 */
export class GasStationNpcAdapter implements PresenceAdapter {
  private listeners = new Set<(avatars: RemoteAvatarState[]) => void>();
  private timer: number | null = null;
  private startTime = performance.now();

  private waypoints: [number, number][] = [
    [1.6, -2.9],   // Just inside entrance
    [2.1, -4.3],   // Approaching East Gaming Floor
    [2.3, -6.1],   // Passing slot bank aisle
    [6.1, -6.4],   // Near Back-Room VIP Parlor door
    [6.4, -4.6],   // Near East alcove & Blackjack
    [2.1, -4.3],   // Return to center aisle
    [-0.2, -3.9],  // Near Grid Dice table
    [-0.2, -2.3],  // Front window promenade
  ];

  constructor() {
    if (typeof window !== 'undefined') {
      this.timer = window.setInterval(() => this.tick(), 66);
    }
  }

  private computeNpcs(): RemoteAvatarState[] {
    const t = (performance.now() - this.startTime) * 0.001;

    // 1. Clerk "Ray" behind checkout counter (X: 3.5..6.6, Z: -3.53..-2.75) facing interior (-Z)
    const ray: RemoteAvatarState = {
      id: 'gs-npc-ray',
      name: 'Ray',
      role: 'Cashier & Vault',
      variant: 'xbot',
      x: 5.05,
      y: FLOOR_Y,
      z: -2.25,
      yaw: Math.PI,
      animState: Math.sin(t * 0.75) > 0.86 ? 'cheer' : 'idle',
      jacketColor: '#10b981',
    };

    // 2. Patron "Maya" seated on stool at Care-a-Lot Slots (X = 2.58, Z = -7.54, facing -Z)
    const maya: RemoteAvatarState = {
      id: 'gs-npc-maya',
      name: 'Maya',
      role: 'Care-a-Lot Player',
      variant: 'xbot',
      x: 2.58,
      y: FLOOR_Y,
      z: -6.62,
      yaw: 0,
      animState: 'sit',
      jacketColor: '#ec4899',
    };

    // 3. Patron "Devon" strolling open interior aisles
    const segDur = 4.6;
    const cycle = (t / segDur) % this.waypoints.length;
    const i0 = Math.floor(cycle);
    const i1 = (i0 + 1) % this.waypoints.length;
    const frac = cycle - i0;
    const p0 = this.waypoints[i0];
    const p1 = this.waypoints[i1];
    const dx = p1[0] - p0[0];
    const dz = p1[1] - p0[1];
    const paused = Math.hypot(dx, dz) < 0.05;

    const devon: RemoteAvatarState = {
      id: 'gs-npc-devon',
      name: 'Devon',
      role: 'Patron',
      variant: 'xbot',
      x: p0[0] + dx * frac,
      y: FLOOR_Y,
      z: p0[1] + dz * frac,
      yaw: paused ? 0 : Math.atan2(-dx, -dz),
      animState: paused ? 'idle' : 'walk',
      jacketColor: '#3b82f6',
    };

    return [ray, maya, devon];
  }

  private tick() {
    const state = this.computeNpcs();
    for (const cb of this.listeners) cb(state);
  }

  subscribe(cb: (avatars: RemoteAvatarState[]) => void) {
    this.listeners.add(cb);
    cb(this.computeNpcs());
    return () => {
      this.listeners.delete(cb);
    };
  }

  dispose() {
    if (this.timer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.timer);
      this.timer = null;
    }
    this.listeners.clear();
  }
}
