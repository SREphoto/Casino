import { create } from 'zustand';
import type { F1GameId } from '../data/f1Games';

export type VenueId = 'gas-station' | 'game-room';
export type CameraMode = 'third-person' | 'first-person';

export type ActiveInteraction =
  | null
  | { type: 'game'; placementId: string; gameId: F1GameId }
  | { type: 'vault' }
  | { type: 'directory' };

export interface HoveredTarget {
  id: string;
  label: string;
  sublabel?: string;
  type: 'slot' | 'table' | 'vault' | 'portal';
  gameId?: F1GameId;
  targetVenue?: VenueId;
}

export interface PlayerTransform {
  x: number;
  y: number;
  z: number;
  yaw: number;
  speed: number;
  isRunning: boolean;
  zoneName: string;
}

export interface QuickTeleportTarget {
  x: number;
  z: number;
  yaw: number;
  nonce: number;
}

interface WorldState {
  activeVenue: VenueId;
  cameraMode: CameraMode;
  activeInteraction: ActiveInteraction;
  hoveredTarget: HoveredTarget | null;
  pointerLocked: boolean;
  playerTransform: PlayerTransform;
  joystickInput: { x: number; y: number };
  teleportRequest: QuickTeleportTarget | null;
  doorOpenRatio: number;

  setActiveVenue: (venue: VenueId, customSpawn?: { x: number; z: number; yaw: number; zoneName: string }) => void;
  setCameraMode: (mode: CameraMode) => void;
  toggleCameraMode: () => void;
  setActiveInteraction: (interaction: ActiveInteraction) => void;
  setHoveredTarget: (target: HoveredTarget | null) => void;
  setPointerLocked: (locked: boolean) => void;
  setPlayerTransform: (t: PlayerTransform) => void;
  setJoystickInput: (x: number, y: number) => void;
  requestTeleport: (x: number, z: number, yaw: number) => void;
  setDoorOpenRatio: (ratio: number) => void;
}

// Gas Station spawn on the forecourt facing the illuminated glass entrance door (X=1.6, Z=-1.46)
const GAS_STATION_DEFAULT_SPAWN = {
  x: 1.6,
  y: 0.03,
  z: 3.6,
  yaw: 0,
  zoneName: 'Fuel Canopy Forecourt',
};

const GAME_ROOM_DEFAULT_SPAWN = {
  x: 0,
  y: 0,
  z: 6.4,
  yaw: 0,
  zoneName: 'Parlor Entry Vestibule',
};

export const useWorldStore = create<WorldState>((set) => ({
  activeVenue: 'gas-station',
  cameraMode: 'third-person',
  activeInteraction: null,
  hoveredTarget: null,
  pointerLocked: false,
  playerTransform: {
    ...GAS_STATION_DEFAULT_SPAWN,
    speed: 0,
    isRunning: false,
  },
  joystickInput: { x: 0, y: 0 },
  teleportRequest: null,
  doorOpenRatio: 0,

  setActiveVenue: (activeVenue, customSpawn) =>
    set((s) => {
      const base = activeVenue === 'game-room' ? GAME_ROOM_DEFAULT_SPAWN : GAS_STATION_DEFAULT_SPAWN;
      const spawn = customSpawn
        ? { ...customSpawn, y: activeVenue === 'gas-station' ? 0.24 : 0 }
        : base;
      return {
        activeVenue,
        activeInteraction: null,
        hoveredTarget: null,
        playerTransform: {
          x: spawn.x,
          y: spawn.y,
          z: spawn.z,
          yaw: spawn.yaw,
          speed: 0,
          isRunning: false,
          zoneName: spawn.zoneName,
        },
        teleportRequest: {
          x: spawn.x,
          z: spawn.z,
          yaw: spawn.yaw,
          nonce: (s.teleportRequest?.nonce ?? 0) + 1,
        },
      };
    }),
  setCameraMode: (cameraMode) => set({ cameraMode }),
  toggleCameraMode: () =>
    set((s) => ({
      cameraMode: s.cameraMode === 'third-person' ? 'first-person' : 'third-person',
    })),
  setActiveInteraction: (activeInteraction) => set({ activeInteraction }),
  setHoveredTarget: (hoveredTarget) => set({ hoveredTarget }),
  setPointerLocked: (pointerLocked) => set({ pointerLocked }),
  setPlayerTransform: (playerTransform) => set({ playerTransform }),
  setJoystickInput: (x, y) => set({ joystickInput: { x, y } }),
  requestTeleport: (x, z, yaw) =>
    set((s) => ({
      teleportRequest: { x, z, yaw, nonce: (s.teleportRequest?.nonce ?? 0) + 1 },
      activeInteraction: null,
    })),
  setDoorOpenRatio: (doorOpenRatio) => set({ doorOpenRatio }),
}));
