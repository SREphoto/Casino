import type { ColliderBox } from '../../../engine/physics/bvhCollider';

/**
 * Millimeter-accurate AABB colliders derived directly from tobitoxgs-v2.glb's world-space geometry:
 * - Forecourt asphalt apron: X in [-13.5, +13.5], Z in [-9.67, +11.67], Y = 0.03
 * - Store raised sidewalk:   X in [-7.5, +10.5], Z in [-3.0, -1.0], Y = 0.18
 * - Store interior floor:    X in [-6.32, +9.32], Z in [-9.34, -1.67], Y = 0.24
 * - Glass Entrance Opening:  X in [+0.82, +2.38] at Z = -1.46 (1.56m clear walk-through!)
 */
export const GAS_STATION_COLLIDERS: ColliderBox[] = [
  // Exterior Lot Perimeter Bounds
  { id: 'lot-north', minX: -14.5, maxX: 14.5, minY: 0, maxY: 4.5, minZ: -10.5, maxZ: -9.75 },
  { id: 'lot-south', minX: -14.5, maxX: 14.5, minY: 0, maxY: 4.5, minZ: 11.4, maxZ: 12.2 },
  { id: 'lot-west',  minX: -14.2, maxX: -13.3, minY: 0, maxY: 4.5, minZ: -10.5, maxZ: 12.2 },
  { id: 'lot-east',  minX: 13.3, maxX: 14.2, minY: 0, maxY: 4.5, minZ: -10.5, maxZ: 12.2 },

  // Store Exterior / Interior Perimeter Walls
  { id: 'wall-west',       minX: -6.65, maxX: -6.22, minY: 0, maxY: 4.2, minZ: -9.55, maxZ: -1.4 },
  { id: 'wall-east',       minX: 9.22,  maxX: 9.6,   minY: 0, maxY: 4.2, minZ: -9.55, maxZ: -1.4 },
  { id: 'wall-north',      minX: -6.65, maxX: 9.6,   minY: 0, maxY: 4.2, minZ: -9.6,  maxZ: -9.2 },
  // Storefront Glazing Walls split cleanly around the 1.56m Auto-Opening Entrance (X in [0.82, 2.38])
  { id: 'wall-front-left',  minX: -6.65, maxX: 0.78, minY: 0, maxY: 4.2, minZ: -1.68, maxZ: -1.35 },
  { id: 'wall-front-right', minX: 2.42,  maxX: 9.6,  minY: 0, maxY: 4.2, minZ: -1.68, maxZ: -1.35 },

  // Storage Back-Room Partition Wall (Z = -8.1) — solid so player walks up to the glowing Back-Room VIP Door at X=6.25
  { id: 'storage-partition', minX: 0.65, maxX: 9.3, minY: 0, maxY: 3.4, minZ: -8.25, maxZ: -7.95 },

  // Walk-In Coolers along North-West Wall
  { id: 'coolers-nw', minX: -5.6, maxX: -0.65, minY: 0, maxY: 2.6, minZ: -9.3, maxZ: -8.25 },

  // Interior Retail Gondolas (4 shelving islands in West half)
  { id: 'gondola-00', minX: -5.3, maxX: -2.22, minY: 0, maxY: 1.85, minZ: -5.48, maxZ: -4.72 },
  { id: 'gondola-01', minX: -1.62, maxX: 1.42, minY: 0, maxY: 1.85, minZ: -5.48, maxZ: -4.72 },
  { id: 'gondola-02', minX: -5.3, maxX: -2.22, minY: 0, maxY: 1.85, minZ: -7.72, maxZ: -6.98 },
  { id: 'gondola-03', minX: -1.62, maxX: 1.42, minY: 0, maxY: 1.85, minZ: -7.72, maxZ: -6.98 },

  // Checkout Counter & Coffee Counter (East half)
  { id: 'checkout-counter', minX: 3.42, maxX: 6.68, minY: 0, maxY: 1.5, minZ: -3.58, maxZ: -2.68 },
  { id: 'coffee-counter',   minX: 7.75, maxX: 9.15, minY: 0, maxY: 1.4, minZ: -7.45, maxZ: -4.95 },

  // Exterior Out-of-order Vending Machine on front-east sidewalk
  { id: 'ext-vending', minX: 7.38, maxX: 8.32, minY: 0, maxY: 2.3, minZ: -1.38, maxZ: -0.62 },

  // === ALL 9 F1 POP-UP CASINO STATIONS INSIDE GAS STATION ===
  // 4 North Partition Slot Cabinets (X = 1.55..4.64, Z = -7.54)
  { id: 'slot-bank-north', minX: 1.12, maxX: 5.08, minY: 0, maxY: 2.2, minZ: -7.95, maxZ: -7.12 },
  // 2 East Window Slot Cabinets (X = 8.68, Z = -4.08 & -2.85)
  { id: 'slot-bank-east',  minX: 8.22, maxX: 9.16, minY: 0, maxY: 2.2, minZ: -4.55, maxZ: -2.38 },
  // Center-East Blackjack Legends Table (X = 4.4, Z = -5.35)
  { id: 'table-blackjack', minX: 3.44, maxX: 5.36, minY: 0, maxY: 1.25, minZ: -5.96, maxZ: -4.74 },
  // Front-West Grid Dice Table (X = -1.55, Z = -3.15)
  { id: 'table-griddice',  minX: -2.46, maxX: -0.64, minY: 0, maxY: 1.25, minZ: -3.72, maxZ: -2.58 },
  // Front-West Ritual Dice Table (X = -4.45, Z = -3.15)
  { id: 'table-ritualdice', minX: -5.36, maxX: -3.54, minY: 0, maxY: 1.25, minZ: -3.72, maxZ: -2.58 },

  // Exterior Fuel Pump Islands (4 islands under canopy)
  { id: 'pump-island-1', minX: -5.85, maxX: -3.35, minY: 0, maxY: 2.3, minZ: 4.5, maxZ: 6.2 },
  { id: 'pump-island-2', minX: -5.85, maxX: -3.35, minY: 0, maxY: 2.3, minZ: 1.5, maxZ: 3.2 },
  { id: 'pump-island-3', minX: 0.35,  maxX: 2.85,  minY: 0, maxY: 2.3, minZ: 4.5, maxZ: 6.2 },
  { id: 'pump-island-4', minX: 0.35,  maxX: 2.85,  minY: 0, maxY: 2.3, minZ: 1.5, maxZ: 3.2 },

  // 4 Steel Canopy Support Columns
  { id: 'canopy-col-nw', minX: -6.2, maxX: -5.8, minY: 0, maxY: 4.8, minZ: 1.8, maxZ: 2.2 },
  { id: 'canopy-col-sw', minX: -6.2, maxX: -5.8, minY: 0, maxY: 4.8, minZ: 5.6, maxZ: 6.0 },
  { id: 'canopy-col-ne', minX: 3.6,  maxX: 4.0,  minY: 0, maxY: 4.8, minZ: 1.8, maxZ: 2.2 },
  { id: 'canopy-col-se', minX: 3.6,  maxX: 4.0,  minY: 0, maxY: 4.8, minZ: 5.6, maxZ: 6.0 },

  // Roadside Tall Price Sign Posts
  { id: 'roadside-sign', minX: -11.3, maxX: -9.6, minY: 0, maxY: 8.1, minZ: 6.3, maxZ: 6.9 },

  // Parked Hero Muscle Car on East Forecourt
  { id: 'forecourt-car', minX: 7.4, maxX: 9.8, minY: 0, maxY: 1.6, minZ: 2.0, maxZ: 6.6 },
];

/**
 * Smooth ground elevation matching tobitoxgs-v2.glb's exterior apron (0.03),
 * raised front sidewalk (0.18), and interior ceramic tile slab (0.24).
 */
export function getGasStationGroundY(x: number, z: number): number {
  const insideX = x >= -6.45 && x <= 9.45;
  if (insideX && z <= -1.55) {
    return 0.24;
  }
  if (x >= -7.5 && x <= 10.5 && z <= -0.95 && z > -1.55) {
    const t = Math.max(0, Math.min(1, (-0.95 - z) / 0.6));
    return 0.14 + t * 0.1;
  }
  if (x >= -7.6 && x <= 10.6 && z <= -0.5 && z > -0.95) {
    const t = Math.max(0, Math.min(1, (-0.5 - z) / 0.45));
    return 0.03 + t * 0.11;
  }
  return 0.03;
}

export function classifyGasStationZone(x: number, z: number): string {
  if (z > -1.45) {
    if (x >= -7.8 && x <= 5.8 && z >= 0.8 && z <= 7.2) return 'Fuel Pump Canopy';
    return 'Gas Station Forecourt';
  }
  if (x >= 5.3 && x <= 7.2 && z <= -6.8) return 'Back-Room VIP Door';
  if (x >= 1.0 && x <= 5.5 && z <= -6.1) return 'North Slot Bank';
  if (x >= 6.8 && z >= -4.8) return 'East Neon Slot Alcove';
  if (x >= 2.6 && x <= 6.8 && z >= -4.4 && z <= -1.6) return 'Cashier & Vault Counter';
  if (x >= 2.4 && x <= 6.8 && z < -4.4 && z > -6.4) return 'Blackjack Pit';
  if (x <= 0.6 && z >= -4.5) return 'Storefront 3D Dice Lounge';
  return 'C-Store Casino Floor';
}
