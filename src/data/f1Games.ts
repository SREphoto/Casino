import { assetUrl } from '../utils/assetUrl';

export type F1GameId =
  | 'pitlane-slots'
  | 'carebears'
  | 'ghostbusters'
  | 'christmas'
  | 'sleeptoken'
  | 'smurfs'
  | 'blackjack'
  | 'grid-dice'
  | 'ritual-dice';

export type GameCategory = 'slot' | 'table';

export interface F1GameDefinition {
  id: F1GameId;
  title: string;
  shortTitle: string;
  subtitle: string;
  category: GameCategory;
  tableStyle?: 'blackjack' | 'grid-dice' | 'ritual-dice';
  /** Exact intact entry URL under public/games/ */
  url: string;
  /** Exact preview image under public/games/ */
  previewImage: string;
  accentHex: string;
  secondaryHex: string;
  cabinetBodyHex: string;
  jackpotSeed: number;
  slotIndex: number; // 0..5 for slot texture atlas
}

export interface VenueGamePlacement {
  id: string;
  venue: 'gas-station' | 'game-room';
  gameId: F1GameId;
  label: string;
  position: [number, number, number];
  rotationY: number;
  isVip?: boolean;
}

export const F1_GAMES: Record<F1GameId, F1GameDefinition> = {
  'pitlane-slots': {
    id: 'pitlane-slots',
    title: 'Pit Lane Slots',
    shortTitle: 'PIT LANE',
    subtitle: 'F1 Las Vegas 5×3 • Pit Stop & Fuel Tank Bonus',
    category: 'slot',
    url: assetUrl('games/index.html#slots'),
    previewImage: assetUrl('games/assets/lobby/preview-f1.jpg'),
    accentHex: '#ef4444',
    secondaryHex: '#f59e0b',
    cabinetBodyHex: '#1b1116',
    jackpotSeed: 2210500,
    slotIndex: 0,
  },
  carebears: {
    id: 'carebears',
    title: 'Care-a-Lot Slots',
    shortTitle: 'CARE-A-LOT',
    subtitle: 'Dual-Screen Video • Expanding Rainbow Wilds & 4 Bonuses',
    category: 'slot',
    url: assetUrl('games/carebears/index.html'),
    previewImage: assetUrl('games/assets/carebears/stage-loop-1.webp'),
    accentHex: '#f472b6',
    secondaryHex: '#38bdf8',
    cabinetBodyHex: '#19132e',
    jackpotSeed: 2418800,
    slotIndex: 1,
  },
  ghostbusters: {
    id: 'ghostbusters',
    title: 'Ghostbusters Slots',
    shortTitle: 'GHOSTBUSTERS',
    subtitle: 'Hook & Ladder 8 • Stay Puft Boss & Ghost Trap Hold',
    category: 'slot',
    url: assetUrl('games/ghostbusters/index.html'),
    previewImage: assetUrl('games/assets/ghostbusters/stage-firehouse.webp'),
    accentHex: '#22c55e',
    secondaryHex: '#ef4444',
    cabinetBodyHex: '#0d1b16',
    jackpotSeed: 1865400,
    slotIndex: 2,
  },
  christmas: {
    id: 'christmas',
    title: 'Christmas Extravaganza',
    shortTitle: 'CHRISTMAS',
    subtitle: '6×6 Cluster Fireplace Cabinet • 10 In-Cabinet Bonuses',
    category: 'slot',
    url: assetUrl('games/christmas/index.html'),
    previewImage: assetUrl('games/assets/christmas/stage-loop-1.webp'),
    accentHex: '#f59e0b',
    secondaryHex: '#ef4444',
    cabinetBodyHex: '#23100d',
    jackpotSeed: 2648800,
    slotIndex: 3,
  },
  sleeptoken: {
    id: 'sleeptoken',
    title: 'Sleep Token Slots',
    shortTitle: 'SLEEP TOKEN',
    subtitle: 'Take Me Back to Eden • Blood Eclipse & Curtain Bonus',
    category: 'slot',
    url: assetUrl('games/sleeptoken/index.html'),
    previewImage: assetUrl('games/sleeptoken/media/idle_poster.jpg'),
    accentHex: '#a855f7',
    secondaryHex: '#f43f5e',
    cabinetBodyHex: '#140c1f',
    jackpotSeed: 3754321,
    slotIndex: 4,
  },
  smurfs: {
    id: 'smurfs',
    title: 'Mushroom Hollow',
    shortTitle: 'MUSHROOM',
    subtitle: 'Dual-Screen Village • Potion Lab & Berry Harvest',
    category: 'slot',
    url: assetUrl('games/smurfs/index.html'),
    previewImage: assetUrl('games/assets/smurfs/stage-loop-1.webp'),
    accentHex: '#38bdf8',
    secondaryHex: '#facc15',
    cabinetBodyHex: '#0c1a2e',
    jackpotSeed: 1987600,
    slotIndex: 5,
  },
  blackjack: {
    id: 'blackjack',
    title: 'Blackjack Legends',
    shortTitle: 'BLACKJACK',
    subtitle: '3-Seat Paddock Table • Split, Double & Side Bets',
    category: 'table',
    tableStyle: 'blackjack',
    url: assetUrl('games/index.html#blackjack'),
    previewImage: assetUrl('games/assets/lobby/preview-blackjack.jpg'),
    accentHex: '#10b981',
    secondaryHex: '#fbbf24',
    cabinetBodyHex: '#0a1f18',
    jackpotSeed: 1543200,
    slotIndex: 0,
  },
  'grid-dice': {
    id: 'grid-dice',
    title: 'Grid Dice',
    shortTitle: 'GRID DICE',
    subtitle: '3D F1 Paddock Dice Table • High-Speed Combos',
    category: 'table',
    tableStyle: 'grid-dice',
    url: assetUrl('games/index.html#dice'),
    previewImage: assetUrl('games/assets/lobby/preview-dice.jpg'),
    accentHex: '#3b82f6',
    secondaryHex: '#f59e0b',
    cabinetBodyHex: '#0c1730',
    jackpotSeed: 912000,
    slotIndex: 0,
  },
  'ritual-dice': {
    id: 'ritual-dice',
    title: 'Ritual Dice',
    shortTitle: 'RITUAL DICE',
    subtitle: '3D Gothic Relic Dice • The Offering Bonus Round',
    category: 'table',
    tableStyle: 'ritual-dice',
    url: assetUrl('games/sleeptoken-dice/index.html'),
    previewImage: assetUrl('games/assets/sleeptoken/stage-reaper.webp'),
    accentHex: '#dc2626',
    secondaryHex: '#d4af37',
    cabinetBodyHex: '#1a0a12',
    jackpotSeed: 876400,
    slotIndex: 0,
  },
};

export const F1_GAME_LIST: F1GameDefinition[] = Object.values(F1_GAMES);
export const F1_SLOT_GAMES: F1GameDefinition[] = F1_GAME_LIST.filter((g) => g.category === 'slot');
export const F1_TABLE_GAMES: F1GameDefinition[] = F1_GAME_LIST.filter((g) => g.category === 'table');

/**
 * Interior Ceramic Floor elevation inside tobitoxgs-v2.glb = Y: 0.24m
 * All 9 F1 Pop-Up Casino games placed cleanly inside the gas station interior:
 * - 4 Slot Cabinets along the North Back Partition Wall (Z = -7.52, facing South +Z)
 * - 2 Slot Cabinets in the East Window Gaming Alcove (X = +8.68, facing West -X)
 * - 1 Blackjack Legends Table in the Center-East Gaming Floor (X = +4.4, Z = -5.35)
 * - 2 3D Dice Tables in the Front-West Storefront Lounge (Grid Dice & Ritual Dice)
 */
export const GAS_STATION_FLOOR_Y = 0.24;

export const GAS_STATION_PLACEMENTS: VenueGamePlacement[] = [
  // Back Partition Slot Bank (4 upright cabinets facing South +Z, leaving X=[5.4, 7.1] open for Back-Room VIP Door)
  {
    id: 'gs-slot-pitlane',
    venue: 'gas-station',
    gameId: 'pitlane-slots',
    label: 'Pit Lane Slots',
    position: [1.55, GAS_STATION_FLOOR_Y, -7.54],
    rotationY: 0,
  },
  {
    id: 'gs-slot-carebears',
    venue: 'gas-station',
    gameId: 'carebears',
    label: 'Care-a-Lot Slots',
    position: [2.58, GAS_STATION_FLOOR_Y, -7.54],
    rotationY: 0,
  },
  {
    id: 'gs-slot-ghostbusters',
    venue: 'gas-station',
    gameId: 'ghostbusters',
    label: 'Ghostbusters Slots',
    position: [3.61, GAS_STATION_FLOOR_Y, -7.54],
    rotationY: 0,
  },
  {
    id: 'gs-slot-christmas',
    venue: 'gas-station',
    gameId: 'christmas',
    label: 'Christmas Extravaganza',
    position: [4.64, GAS_STATION_FLOOR_Y, -7.54],
    rotationY: 0,
  },

  // East Window Neon Alcove (2 upright cabinets facing West -X)
  {
    id: 'gs-slot-sleeptoken',
    venue: 'gas-station',
    gameId: 'sleeptoken',
    label: 'Sleep Token Slots',
    position: [8.68, GAS_STATION_FLOOR_Y, -4.08],
    rotationY: -Math.PI / 2,
    isVip: true,
  },
  {
    id: 'gs-slot-smurfs',
    venue: 'gas-station',
    gameId: 'smurfs',
    label: 'Mushroom Hollow',
    position: [8.68, GAS_STATION_FLOOR_Y, -2.85],
    rotationY: -Math.PI / 2,
  },

  // Center-East Table Pit: Blackjack Legends
  {
    id: 'gs-table-blackjack',
    venue: 'gas-station',
    gameId: 'blackjack',
    label: 'Blackjack Legends Table',
    position: [4.4, GAS_STATION_FLOOR_Y, -5.35],
    rotationY: 0,
  },

  // Front-West Storefront Window Lounge: Grid Dice & Ritual Dice
  {
    id: 'gs-table-griddice',
    venue: 'gas-station',
    gameId: 'grid-dice',
    label: 'Grid Dice Table',
    position: [-1.55, GAS_STATION_FLOOR_Y, -3.15],
    rotationY: 0,
  },
  {
    id: 'gs-table-ritualdice',
    venue: 'gas-station',
    gameId: 'ritual-dice',
    label: 'Ritual Dice Altar',
    position: [-4.45, GAS_STATION_FLOOR_Y, -3.15],
    rotationY: 0,
    isVip: true,
  },
];

/**
 * Tier 2 Game Room Parlor:
 * - 24 Instanced Video Slot Cabinets cycling all 6 intact F1 Pop-Up Casino slot titles
 * - 3 Dedicated 3D Table Games Pit (Blackjack Legends, Grid Dice, Ritual Dice)
 * Total: 27 interactive stations covering all 9 whole F1 games!
 */
const SLOT_ROTATION_ORDER: F1GameId[] = [
  'pitlane-slots',
  'carebears',
  'ghostbusters',
  'christmas',
  'sleeptoken',
  'smurfs',
];

function buildGameRoomPlacements(): VenueGamePlacement[] {
  const list: VenueGamePlacement[] = [];
  let slotIdx = 0;

  const pushSlot = (
    gameId: F1GameId,
    position: [number, number, number],
    rotationY: number,
    isVip = false
  ) => {
    slotIdx++;
    const def = F1_GAMES[gameId];
    list.push({
      id: `gr-slot-${slotIdx}`,
      venue: 'game-room',
      gameId,
      label: `${def.title} #${slotIdx}`,
      position,
      rotationY,
      isVip,
    });
  };

  // 1. 6 West Perimeter Bank machines (all 6 distinct F1 slot games in a row!)
  [-4.8, -3.4, -2.0, -0.6, 0.8, 2.2].forEach((z, idx) => {
    pushSlot(SLOT_ROTATION_ORDER[idx % SLOT_ROTATION_ORDER.length], [-8.35, 0, z], Math.PI / 2);
  });

  // 2. 8 Island Pod A (North, X = -3.8..+0.4): 4 facing North (-Z), 4 facing South (+Z)
  [-3.6, -2.5, -1.4, -0.3].forEach((x, idx) => {
    pushSlot(SLOT_ROTATION_ORDER[(idx + 1) % 6], [x, 0, -4.35], Math.PI);
  });
  [-3.6, -2.5, -1.4, -0.3].forEach((x, idx) => {
    pushSlot(SLOT_ROTATION_ORDER[(idx + 3) % 6], [x, 0, -3.45], 0);
  });

  // 3. 4 Feature Jackpot Carousel machines centered at (X = -1.6, Z = +4.8), facing outward
  const cx = -1.6;
  const cz = 4.8;
  const r = 0.88;
  const carouselGames: F1GameId[] = ['pitlane-slots', 'carebears', 'ghostbusters', 'sleeptoken'];
  [Math.PI * 0.25, Math.PI * 0.75, Math.PI * 1.25, Math.PI * 1.75].forEach((ang, idx) => {
    pushSlot(carouselGames[idx], [cx + Math.sin(ang) * r, 0, cz + Math.cos(ang) * r], ang);
  });

  // 4. 4 North-Center Showcase Bank (facing South +Z along North wall, X = -5.6..-1.4)
  [-5.5, -4.3, -3.1, -1.9].forEach((x, idx) => {
    pushSlot(SLOT_ROTATION_ORDER[(idx + 2) % 6], [x, 0, -7.35], 0);
  });

  // 5. 2 VIP High-Limit Nook machines (South-West corner, Z = +6.9, facing North)
  pushSlot('sleeptoken', [-7.55, 0, 6.9], Math.PI, true);
  pushSlot('christmas', [-6.15, 0, 6.9], Math.PI, true);

  // 6. Central Table Games Pit (open spacious zone X = [-4.6, +3.0], Z = [-0.8, +2.4])
  list.push({
    id: 'gr-table-blackjack',
    venue: 'game-room',
    gameId: 'blackjack',
    label: 'Blackjack Legends Table',
    position: [-1.8, 0, 0.85],
    rotationY: 0,
  });
  list.push({
    id: 'gr-table-griddice',
    venue: 'game-room',
    gameId: 'grid-dice',
    label: 'Grid Dice Paddock Table',
    position: [1.65, 0, 0.85],
    rotationY: -0.22,
  });
  list.push({
    id: 'gr-table-ritualdice',
    venue: 'game-room',
    gameId: 'ritual-dice',
    label: 'Sleep Token Ritual Dice',
    position: [1.65, 0, -2.5],
    rotationY: -0.35,
    isVip: true,
  });

  return list;
}

export const GAME_ROOM_PLACEMENTS: VenueGamePlacement[] = buildGameRoomPlacements();
export const ALL_PLACEMENTS: VenueGamePlacement[] = [
  ...GAS_STATION_PLACEMENTS,
  ...GAME_ROOM_PLACEMENTS,
];
