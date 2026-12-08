import type { ColliderBox } from '../../../engine/physics/bvhCollider';

/**
 * Simplified AABB colliders for Tier 2: Full 27-Station F1 Pop-Up Casino Parlor.
 * Envelope: 18m x 16m (X in [-9, +9], Z in [-8, +8], Ceiling = 4.2m).
 * Includes 24 F1 slot cabinets + 3 central 3D table games (Blackjack, Grid Dice, Ritual Dice).
 */
export const GAME_ROOM_COLLIDERS: ColliderBox[] = [
  // Perimeter Walls (3.0m glass entry door opening at Z = +8, X in [-1.5, +1.5])
  { id: 'gr-wall-north',      minX: -9.2, maxX: 9.2,  minY: 0, maxY: 4.2, minZ: -8.2, maxZ: -7.8 },
  { id: 'gr-wall-west',       minX: -9.2, maxX: -8.8, minY: 0, maxY: 4.2, minZ: -8.2, maxZ: 8.2 },
  { id: 'gr-wall-east',       minX: 8.8,  maxX: 9.2,  minY: 0, maxY: 4.2, minZ: -8.2, maxZ: 8.2 },
  { id: 'gr-wall-front-l',    minX: -9.2, maxX: -1.5, minY: 0, maxY: 4.2, minZ: 7.8, maxZ: 8.2 },
  { id: 'gr-wall-front-r',    minX: 1.5,  maxX: 9.2,  minY: 0, maxY: 4.2, minZ: 7.8, maxZ: 8.2 },
  { id: 'gr-entry-stop',      minX: -2.0, maxX: 2.0,  minY: 0, maxY: 4.2, minZ: 8.3, maxZ: 8.7 },

  // West Perimeter Bank (6 slots, X=-8.35, Z=-4.8..+2.2)
  { id: 'gr-west-bank',       minX: -8.85, maxX: -7.85, minY: 0, maxY: 2.2, minZ: -5.35, maxZ: 2.75 },

  // North Showcase Bank (4 slots along North wall, X=-5.5..-1.9, Z=-7.35)
  { id: 'gr-north-bank',      minX: -6.0, maxX: -1.4, minY: 0, maxY: 2.2, minZ: -7.8, maxZ: -6.9 },

  // Center Island Pod A (North, 8 slots back-to-back, X=-3.6..-0.3, Z=-4.35/-3.45)
  { id: 'gr-pod-a',           minX: -4.05, maxX: 0.15, minY: 0, maxY: 2.2, minZ: -4.8, maxZ: -3.0 },

  // Central Table Games Pit: Blackjack, Grid Dice, Ritual Dice
  { id: 'gr-table-blackjack', minX: -2.76, maxX: -0.84, minY: 0, maxY: 1.25, minZ: 0.24, maxZ: 1.46 },
  { id: 'gr-table-griddice',  minX: 0.72,  maxX: 2.58,  minY: 0, maxY: 1.25, minZ: 0.24, maxZ: 1.46 },
  { id: 'gr-table-ritual',    minX: 0.72,  maxX: 2.58,  minY: 0, maxY: 1.25, minZ: -3.12, maxZ: -1.88 },

  // Front Feature Jackpot Carousel (4 angled slots centered at [-1.6, +4.8])
  { id: 'gr-carousel',        minX: -2.65, maxX: -0.55, minY: 0, maxY: 2.8, minZ: 3.75, maxZ: 5.85 },

  // VIP High-Limit Nook (2 VIP slots + South-West divider stanchion)
  { id: 'gr-vip-slots',       minX: -8.1,  maxX: -5.6, minY: 0, maxY: 2.2, minZ: 6.35, maxZ: 7.55 },
  { id: 'gr-vip-stanchion',   minX: -4.65, maxX: -4.35, minY: 0, maxY: 1.1, minZ: 5.2, maxZ: 7.8 },

  // East Cashier & Vault Cage
  { id: 'gr-cashier-counter', minX: 5.2,   maxX: 6.0,  minY: 0, maxY: 1.5, minZ: -1.3, maxZ: 2.5 },
  { id: 'gr-cashier-back',    minX: 7.7,   maxX: 8.8,  minY: 0, maxY: 2.4, minZ: -1.3, maxZ: 2.5 },

  // North-East Refreshment & Lounge Corner
  { id: 'gr-coffee-cart',     minX: 6.1,   maxX: 7.7,  minY: 0, maxY: 1.8, minZ: -6.9, maxZ: -5.5 },
  { id: 'gr-sofa',            minX: 3.1,   maxX: 5.3,  minY: 0, maxY: 1.0, minZ: -7.4, maxZ: -6.2 },
  { id: 'gr-armchair',        minX: 1.7,   maxX: 2.8,  minY: 0, maxY: 1.0, minZ: -7.0, maxZ: -5.9 },
];

export function classifyGameRoomZone(x: number, z: number): string {
  if (x < -4.4 && z > 3.6) return 'VIP High-Limit Salon';
  if (x > 3.8 && z > -2.0 && z < 3.4) return 'Vault & Cashier Cage';
  if (x > 1.5 && z < -4.4) return 'Refreshment Lounge';
  if (x > -3.4 && x < 3.4 && z > -3.4 && z < 2.4) return 'Table Games Pit';
  if (x > -3.4 && x < 0.8 && z > 3.2) return 'Jackpot Carousel';
  if (x < -5.2 && z < 3.6) return 'West Slot Bank';
  if (z > 6.2) return 'Entry Vestibule';
  return 'Main Slot Floor';
}
