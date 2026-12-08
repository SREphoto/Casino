import type { PresenceAdapter, RemoteAvatarState } from '../../../engine/multiplayer/presenceAdapter';

/**
 * 6 skeletal-rigged NPCs populating the Tier 2 Game Room Parlor:
 * - Clerk "Elena" behind the Vault & Cashier Cage
 * - Celebratory winner "Chloe" (Michelle rig) near the Mega Jackpot Carousel
 * - VIP High Roller "Victor" seated at Sleep Token VIP slot
 * - Player "Sora" seated at Island Pod A
 * - 2 strolling patrons touring the Table Games Pit, Slot Banks & Refreshment Lounge
 */
export class GameRoomNpcAdapter implements PresenceAdapter {
  private listeners = new Set<(avatars: RemoteAvatarState[]) => void>();
  private timer: number | null = null;
  private startTime = performance.now();

  private loopA: [number, number][] = [
    [3.8, 4.8],
    [3.8, 0.2],
    [3.8, -4.4],
    [-5.4, -5.6],
    [-5.4, 0.2],
    [-5.4, 3.6],
    [0.6, 3.2],
  ];

  private loopB: [number, number][] = [
    [4.4, -4.6],
    [4.4, 3.4],
    [1.8, 5.8],
    [3.8, 2.8],
    [3.8, -1.0],
  ];

  constructor() {
    if (typeof window !== 'undefined') {
      this.timer = window.setInterval(() => this.tick(), 66);
    }
  }

  private sampleWalk(
    waypoints: [number, number][],
    t: number,
    segDur: number,
    phaseOffset: number
  ) {
    const cycle = ((t + phaseOffset) / segDur) % waypoints.length;
    const i0 = Math.floor(cycle);
    const i1 = (i0 + 1) % waypoints.length;
    const f = cycle - i0;
    const p0 = waypoints[i0];
    const p1 = waypoints[i1];
    const dx = p1[0] - p0[0];
    const dz = p1[1] - p0[1];
    return {
      x: p0[0] + dx * f,
      z: p0[1] + dz * f,
      yaw: Math.atan2(-dx, -dz),
    };
  }

  private computeNpcs(): RemoteAvatarState[] {
    const t = (performance.now() - this.startTime) * 0.001;
    const walkA = this.sampleWalk(this.loopA, t, 4.6, 0);
    const walkB = this.sampleWalk(this.loopB, t, 5.2, 7.5);

    return [
      {
        id: 'gr-npc-elena',
        name: 'Elena',
        role: 'Vault Cashier',
        variant: 'xbot',
        x: 6.75,
        y: 0,
        z: 0.6,
        yaw: Math.PI / 2,
        animState: Math.sin(t * 0.7) > 0.85 ? 'cheer' : 'idle',
        jacketColor: '#10b981',
      },
      {
        id: 'gr-npc-chloe',
        name: 'Chloe',
        role: 'Jackpot Winner',
        variant: 'michelle',
        x: 1.35,
        y: 0,
        z: 5.85,
        yaw: -0.9,
        animState: 'cheer',
        jacketColor: '#ec4899',
      },
      {
        id: 'gr-npc-victor',
        name: 'Victor',
        role: 'VIP High Roller',
        variant: 'xbot',
        x: -7.55,
        y: 0,
        z: 5.96,
        yaw: Math.PI,
        animState: 'sit',
        jacketColor: '#a855f7',
      },
      {
        id: 'gr-npc-sora',
        name: 'Sora',
        role: 'Slot Player',
        variant: 'xbot',
        x: -2.5,
        y: 0,
        z: -5.28,
        yaw: Math.PI,
        animState: 'sit',
        jacketColor: '#f59e0b',
      },
      {
        id: 'gr-npc-marcus',
        name: 'Marcus',
        role: 'Patron',
        variant: 'xbot',
        x: walkA.x,
        y: 0,
        z: walkA.z,
        yaw: walkA.yaw,
        animState: 'walk',
        jacketColor: '#ef4444',
      },
      {
        id: 'gr-npc-nadia',
        name: 'Nadia',
        role: 'VIP Guest',
        variant: 'xbot',
        x: walkB.x,
        y: 0,
        z: walkB.z,
        yaw: walkB.yaw,
        animState: 'walk',
        jacketColor: '#06b6d4',
      },
    ];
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
