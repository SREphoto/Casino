import * as THREE from 'three';
import { F1_SLOT_GAMES } from '../../data/f1Games';
import { assetUrl } from '../../utils/assetUrl';

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function makeTexture(
  canvas: HTMLCanvasElement,
  { repeatX = 1, repeatY = 1, srgb = true }: { repeatX?: number; repeatY?: number; srgb?: boolean } = {}
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = repeatX > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.wrapT = repeatY > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

export interface PBRTextureSet {
  map: THREE.Texture;
  normalMap: THREE.Texture;
  roughnessMap: THREE.Texture;
}

let cachedPolyHavenPBR: {
  asphalt: PBRTextureSet;
  brick: PBRTextureSet;
  tile: PBRTextureSet;
  marble: PBRTextureSet;
  wood: PBRTextureSet;
} | null = null;

export function getPolyHavenPBRMaps() {
  if (cachedPolyHavenPBR) return cachedPolyHavenPBR;

  const loader = new THREE.TextureLoader();

  const loadSet = (prefix: string, rx: number, ry: number): PBRTextureSet => {
    const configure = (tex: THREE.Texture, srgb: boolean) => {
      tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(rx, ry);
      tex.anisotropy = 8;
      return tex;
    };
    return {
      map: configure(loader.load(assetUrl(`textures/polyhaven/${prefix}_diff.jpg`)), true),
      normalMap: configure(loader.load(assetUrl(`textures/polyhaven/${prefix}_nor.jpg`)), false),
      roughnessMap: configure(loader.load(assetUrl(`textures/polyhaven/${prefix}_rough.jpg`)), false),
    };
  };

  cachedPolyHavenPBR = {
    asphalt: loadSet('asphalt', 16, 16),
    brick: loadSet('brick', 3.5, 1.0),
    tile: loadSet('tile', 7, 8),
    marble: loadSet('marble', 3, 3),
    wood: loadSet('wood', 4, 1),
  };
  return cachedPolyHavenPBR;
}

/**
 * Shared 6-column (3072x1024) Live F1 Pop-Up Casino Slot Screen Atlas.
 * Loads the REAL artwork posters from each of the 6 intact F1 slot games
 * and composites live animated jackpots, neon frames, and shimmering reel previews!
 */
export function createF1SlotScreenAtlas() {
  const numCols = F1_SLOT_GAMES.length; // 6
  const colW = 512;
  const width = numCols * colW; // 3072
  const height = 1024;
  const [canvas, ctx] = makeCanvas(width, height);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;

  const loadedImages: (HTMLImageElement | null)[] = Array(numCols).fill(null);
  F1_SLOT_GAMES.forEach((game, idx) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      loadedImages[idx] = img;
      draw(0);
    };
    img.src = game.previewImage;
  });

  const symbolBadges: Record<string, { label: string; bg: string; fg: string }[]> = {
    'pitlane-slots': [
      { label: '777', bg: '#7f1d1d', fg: '#fde047' },
      { label: 'WILD', bg: '#78350f', fg: '#fbbf24' },
      { label: 'DRS', bg: '#1e3a8a', fg: '#38bdf8' },
      { label: 'POLE', bg: '#450a0a', fg: '#f87171' },
      { label: 'SOFT', bg: '#991b1b', fg: '#ffffff' },
    ],
    carebears: [
      { label: 'CARE', bg: '#831843', fg: '#f9a8d4' },
      { label: 'STAR', bg: '#1e3a8a', fg: '#fde047' },
      { label: 'LOVE', bg: '#701a75', fg: '#f472b6' },
      { label: 'SUN', bg: '#713f12', fg: '#facc15' },
      { label: 'WISH', bg: '#0e7490', fg: '#67e8f9' },
    ],
    ghostbusters: [
      { label: 'ECTO', bg: '#14532d', fg: '#4ade80' },
      { label: 'TRAP', bg: '#7f1d1d', fg: '#fbbf24' },
      { label: 'PUFT', bg: '#1e293b', fg: '#f8fafc' },
      { label: 'SLIME', bg: '#064e3b', fg: '#86efac' },
      { label: 'WILD', bg: '#450a0a', fg: '#ef4444' },
    ],
    christmas: [
      { label: 'SANTA', bg: '#7f1d1d', fg: '#fde047' },
      { label: 'GIFT', bg: '#14532d', fg: '#86efac' },
      { label: 'TREE', bg: '#064e3b', fg: '#34d399' },
      { label: 'BELL', bg: '#78350f', fg: '#fbbf24' },
      { label: 'STAR', bg: '#451a03', fg: '#fef08a' },
    ],
    sleeptoken: [
      { label: 'EDEN', bg: '#3b0764', fg: '#d8b4fe' },
      { label: 'MOTH', bg: '#1f102e', fg: '#f43f5e' },
      { label: 'RUNE', bg: '#4c0519', fg: '#fbbf24' },
      { label: 'MOON', bg: '#1e1b4b', fg: '#c4b5fd' },
      { label: 'WILD', bg: '#2e1065', fg: '#f472b6' },
    ],
    smurfs: [
      { label: 'BERRY', bg: '#1e3a8a', fg: '#7dd3fc' },
      { label: 'ELIXIR', bg: '#0e7490', fg: '#67e8f9' },
      { label: 'GOLD', bg: '#713f12', fg: '#fde047' },
      { label: 'STAR', bg: '#1d4ed8', fg: '#ffffff' },
      { label: 'WILD', bg: '#312e81', fg: '#38bdf8' },
    ],
  };

  function drawCover(
    img: HTMLImageElement,
    dx: number,
    dy: number,
    dw: number,
    dh: number
  ) {
    const imgRatio = img.width / Math.max(1, img.height);
    const boxRatio = dw / dh;
    let sx = 0;
    let sy = 0;
    let sw = img.width;
    let sh = img.height;
    if (imgRatio > boxRatio) {
      sw = img.height * boxRatio;
      sx = (img.width - sw) * 0.5;
    } else {
      sh = img.width / boxRatio;
      sy = (img.height - sh) * 0.5;
    }
    ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
  }

  function draw(elapsedSec: number) {
    ctx.fillStyle = '#060914';
    ctx.fillRect(0, 0, width, height);

    F1_SLOT_GAMES.forEach((game, idx) => {
      const x0 = idx * colW;
      const img = loadedImages[idx];

      // === UPPER VIDEO TOP-BOX (y: 0..424) ===
      ctx.save();
      ctx.beginPath();
      ctx.rect(x0 + 8, 8, colW - 16, 408);
      ctx.clip();

      if (img) {
        drawCover(img, x0 + 8, 8, colW - 16, 408);
        // Subtle dark gradient scrim for readable title & jackpot
        const scrim = ctx.createLinearGradient(x0, 8, x0, 416);
        scrim.addColorStop(0, 'rgba(6, 9, 20, 0.78)');
        scrim.addColorStop(0.45, 'rgba(6, 9, 20, 0.18)');
        scrim.addColorStop(1, 'rgba(6, 9, 20, 0.88)');
        ctx.fillStyle = scrim;
        ctx.fillRect(x0 + 8, 8, colW - 16, 408);
      } else {
        const g = ctx.createLinearGradient(x0, 0, x0, 420);
        g.addColorStop(0, '#0f172a');
        g.addColorStop(1, game.cabinetBodyHex);
        ctx.fillStyle = g;
        ctx.fillRect(x0 + 8, 8, colW - 16, 408);
      }
      ctx.restore();

      // Glowing Neon Bezel
      ctx.strokeStyle = game.accentHex;
      ctx.lineWidth = 8;
      ctx.strokeRect(x0 + 12, 12, colW - 24, 400);

      // Game Title Banner
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 38px sans-serif';
      ctx.textAlign = 'center';
      ctx.shadowColor = game.accentHex;
      ctx.shadowBlur = 14;
      ctx.fillText(game.shortTitle, x0 + colW / 2, 68);
      ctx.shadowBlur = 0;

      // Live Ticking Jackpot Strip
      const jp = game.jackpotSeed + Math.floor((elapsedSec * 23 + idx * 1311) % 2500);
      ctx.fillStyle = 'rgba(5, 8, 18, 0.82)';
      ctx.fillRect(x0 + 36, 308, colW - 72, 66);
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 3;
      ctx.strokeRect(x0 + 36, 308, colW - 72, 66);

      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 40px monospace';
      ctx.fillText(jp.toLocaleString(), x0 + colW / 2, 355);

      ctx.fillStyle = game.secondaryHex;
      ctx.font = 'bold 20px sans-serif';
      ctx.fillText('CLICK OR PRESS [E] TO PLAY', x0 + colW / 2, 398);

      // === LOWER REEL MATRIX WINDOW (y: 432..1016) ===
      ctx.fillStyle = '#050814';
      ctx.fillRect(x0 + 10, 434, colW - 20, 580);
      ctx.strokeStyle = game.secondaryHex;
      ctx.lineWidth = 5;
      ctx.strokeRect(x0 + 12, 436, colW - 24, 576);

      // Subtle poster tint behind lower reels
      if (img) {
        ctx.save();
        ctx.globalAlpha = 0.22;
        ctx.beginPath();
        ctx.rect(x0 + 14, 438, colW - 28, 572);
        ctx.clip();
        drawCover(img, x0 + 14, 438, colW - 28, 572);
        ctx.restore();
      }

      const palette = symbolBadges[game.id] ?? symbolBadges['pitlane-slots'];
      const padX = 24;
      const cellW = (colW - padX * 2) / 5;
      const cellH = 154;
      const pulse = 0.5 + 0.5 * Math.sin(elapsedSec * 4 + idx);

      for (let reel = 0; reel < 5; reel++) {
        const shift = Math.floor(elapsedSec * (1.8 + idx * 0.25) + reel * 1.4);
        for (let row = 0; row < 3; row++) {
          const sym = palette[(shift + row + reel * 2) % palette.length];
          const cx = x0 + padX + reel * cellW;
          const cy = 468 + row * (cellH + 16);

          ctx.fillStyle = sym.bg;
          ctx.fillRect(cx + 4, cy, cellW - 8, cellH);

          ctx.strokeStyle = row === 1 ? game.accentHex : 'rgba(255,255,255,0.18)';
          ctx.lineWidth = row === 1 ? 3 : 2;
          ctx.strokeRect(cx + 4, cy, cellW - 8, cellH);

          ctx.fillStyle = sym.fg;
          ctx.font = 'bold 21px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(sym.label, cx + cellW / 2, cy + cellH / 2 + 8);
        }
      }

      // Highlighted Center Payline Glow
      ctx.fillStyle = game.accentHex;
      ctx.globalAlpha = 0.14 + pulse * 0.14;
      ctx.fillRect(x0 + 18, 468 + cellH + 16, colW - 36, cellH);
      ctx.globalAlpha = 1;
    });

    tex.needsUpdate = true;
  }

  draw(0);
  return { texture: tex, draw, numCols };
}

/**
 * Generates high-contrast custom casino felt textures for Blackjack Legends, Grid Dice & Ritual Dice.
 */
const feltCache = new Map<string, THREE.CanvasTexture>();

export function getTableFeltTexture(style: 'blackjack' | 'grid-dice' | 'ritual-dice'): THREE.CanvasTexture {
  const existing = feltCache.get(style);
  if (existing) return existing;

  const [canvas, ctx] = makeCanvas(1024, 640);

  if (style === 'blackjack') {
    const g = ctx.createRadialGradient(512, 120, 60, 512, 320, 620);
    g.addColorStop(0, '#0f5c41');
    g.addColorStop(0.65, '#083b2a');
    g.addColorStop(1, '#042218');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1024, 640);

    // Golden semicircular dealer arc
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(512, 60, 410, 0.12 * Math.PI, 0.88 * Math.PI);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(251, 191, 36, 0.45)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(512, 60, 345, 0.12 * Math.PI, 0.88 * Math.PI);
    ctx.stroke();

    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 54px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('BLACKJACK LEGENDS', 512, 235);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.82)';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('BLACKJACK PAYS 3 TO 2  •  DEALER STANDS ON ALL 17s', 512, 295);

    // 3 Player Betting Circles
    [256, 512, 768].forEach((bx, i) => {
      const by = i === 1 ? 470 : 428;
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(bx, by, 54, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(251, 191, 36, 0.12)';
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.font = 'bold 22px sans-serif';
      ctx.fillText(`SEAT ${i + 1}`, bx, by + 8);
    });
  } else if (style === 'grid-dice') {
    const g = ctx.createRadialGradient(512, 320, 40, 512, 320, 580);
    g.addColorStop(0, '#102a5c');
    g.addColorStop(0.7, '#091738');
    g.addColorStop(1, '#040b1d');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1024, 640);

    // F1 Red/White Apex Curbs along top & bottom
    for (let x = 24; x < 1000; x += 64) {
      ctx.fillStyle = (x / 64) % 2 === 0 ? '#ef4444' : '#f8fafc';
      ctx.fillRect(x, 22, 54, 18);
      ctx.fillRect(x, 600, 54, 18);
    }

    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 6;
    ctx.strokeRect(42, 62, 940, 516);

    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 64px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('F1 GRID DICE', 512, 168);

    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 28px monospace';
    ctx.fillText('3D PADDOCK DICE • PIT LANE MULTIPLIERS', 512, 220);

    // Betting Grid Boxes
    const labels = ['SOFT', 'MEDIUM', 'HARD', 'POLE 3×', 'DRS', 'TROPHY'];
    labels.forEach((lbl, idx) => {
      const col = idx % 3;
      const row = Math.floor(idx / 3);
      const rx = 92 + col * 290;
      const ry = 268 + row * 140;
      ctx.fillStyle = 'rgba(56, 189, 248, 0.12)';
      ctx.fillRect(rx, ry, 260, 114);
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 4;
      ctx.strokeRect(rx, ry, 260, 114);
      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 34px sans-serif';
      ctx.fillText(lbl, rx + 130, ry + 70);
    });
  } else {
    // Ritual Dice (Sleep Token Gothic Obsidian & Gold)
    const g = ctx.createRadialGradient(512, 320, 40, 512, 320, 560);
    g.addColorStop(0, '#2a0918');
    g.addColorStop(0.65, '#12050d');
    g.addColorStop(1, '#060308');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1024, 640);

    // Concentric Ritual Gold Circles
    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(512, 320, 250, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(220, 38, 38, 0.72)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(512, 320, 185, 0, Math.PI * 2);
    ctx.stroke();

    // Diamond sigil
    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(512, 70);
    ctx.lineTo(762, 320);
    ctx.lineTo(512, 570);
    ctx.lineTo(262, 320);
    ctx.closePath();
    ctx.stroke();

    ctx.fillStyle = '#f8e6b8';
    ctx.font = 'bold 62px serif';
    ctx.textAlign = 'center';
    ctx.fillText('RITUAL DICE', 512, 295);

    ctx.fillStyle = '#f43f5e';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText('THE OFFERING • 3D RELIC ALTAR', 512, 355);
  }

  const tex = makeTexture(canvas);
  feltCache.set(style, tex);
  return tex;
}

/**
 * Generates crisp neon signs and carpets for both Tier 1 Gas Station & Tier 2 Parlor.
 */
let cachedSignage: {
  casinoCarpet: THREE.CanvasTexture;
  parlorCarpet: THREE.CanvasTexture;
  gasCasinoBanner: THREE.CanvasTexture;
  vipPortalSign: THREE.CanvasTexture;
  cashierVaultSign: THREE.CanvasTexture;
  parlorMarquee: THREE.CanvasTexture;
  parlorCashierBanner: THREE.CanvasTexture;
  parlorVipSign: THREE.CanvasTexture;
  carouselSign: THREE.CanvasTexture;
  exitToGasSign: THREE.CanvasTexture;
  tablePitSign: THREE.CanvasTexture;
} | null = null;

function makeNeonSign(
  title: string,
  subtitle: string,
  borderHex: string,
  titleHex: string,
  subHex: string,
  bgHex = '#090d1b'
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(1024, 256);
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 1024, 256);
  ctx.strokeStyle = borderHex;
  ctx.lineWidth = 12;
  ctx.strokeRect(12, 12, 1000, 232);

  ctx.fillStyle = titleHex;
  ctx.font = 'bold 74px sans-serif';
  ctx.textAlign = 'center';
  ctx.shadowColor = borderHex;
  ctx.shadowBlur = 16;
  ctx.fillText(title, 512, 124);
  ctx.shadowBlur = 0;

  ctx.fillStyle = subHex;
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText(subtitle, 512, 192);
  return makeTexture(c);
}

export function getCasinoSignageTextures() {
  if (cachedSignage) return cachedSignage;

  // Gas Station Gaming Runner Carpet
  const [carpC, carpCtx] = makeCanvas(512, 512);
  carpCtx.fillStyle = '#0a0f22';
  carpCtx.fillRect(0, 0, 512, 512);
  carpCtx.strokeStyle = 'rgba(245, 158, 11, 0.36)';
  carpCtx.lineWidth = 4;
  for (let y = 0; y <= 512; y += 64) {
    for (let x = 0; x <= 512; x += 64) {
      carpCtx.beginPath();
      carpCtx.moveTo(x + 32, y + 6);
      carpCtx.lineTo(x + 58, y + 32);
      carpCtx.lineTo(x + 32, y + 58);
      carpCtx.lineTo(x + 6, y + 32);
      carpCtx.closePath();
      carpCtx.stroke();
      carpCtx.fillStyle = (x + y) % 128 === 0 ? 'rgba(239, 68, 68, 0.24)' : 'rgba(34, 211, 238, 0.24)';
      carpCtx.beginPath();
      carpCtx.arc(x + 32, y + 32, 6, 0, Math.PI * 2);
      carpCtx.fill();
    }
  }
  const casinoCarpet = makeTexture(carpC, { repeatX: 4, repeatY: 3 });

  // Parlor Royal Carpet
  const [pCarpC, pCarpCtx] = makeCanvas(512, 512);
  pCarpCtx.fillStyle = '#090c1e';
  pCarpCtx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 64) {
    for (let x = 0; x < 512; x += 64) {
      pCarpCtx.strokeStyle = 'rgba(245, 158, 11, 0.34)';
      pCarpCtx.lineWidth = 3;
      pCarpCtx.beginPath();
      pCarpCtx.moveTo(x + 32, y + 4);
      pCarpCtx.lineTo(x + 60, y + 32);
      pCarpCtx.lineTo(x + 32, y + 60);
      pCarpCtx.lineTo(x + 4, y + 32);
      pCarpCtx.closePath();
      pCarpCtx.stroke();
      pCarpCtx.fillStyle = (x + y) % 128 === 0 ? 'rgba(244, 63, 94, 0.24)' : 'rgba(34, 211, 238, 0.20)';
      pCarpCtx.beginPath();
      pCarpCtx.arc(x + 32, y + 32, 8, 0, Math.PI * 2);
      pCarpCtx.fill();
    }
  }
  const parlorCarpet = makeTexture(pCarpC, { repeatX: 9, repeatY: 8 });

  cachedSignage = {
    casinoCarpet,
    parlorCarpet,
    gasCasinoBanner: makeNeonSign(
      'PIT LANE POP-UP CASINO',
      '6 VIDEO SLOTS • BLACKJACK • 3D DICE • OPEN 24/7',
      '#ef4444',
      '#fde047',
      '#22d3ee'
    ),
    vipPortalSign: makeNeonSign(
      'VIP GAME ROOM PARLOR →',
      'PRESS [E] OR CLICK DOOR • 27 TABLES & SLOTS',
      '#a855f7',
      '#f0abfc',
      '#fde047',
      '#140924'
    ),
    cashierVaultSign: makeNeonSign(
      'CASHIER & YOUR VAULT',
      'PIGGY BANK • DAILY STREAK • HOURLY CHEST',
      '#34d399',
      '#34d399',
      '#fde047',
      '#061614'
    ),
    parlorMarquee: makeNeonSign(
      'F1 POP-UP CASINO PARLOR',
      'ALL 9 WHOLE GAMES • 24 SLOTS & 3 TABLE GAMES',
      '#fbbf24',
      '#fde047',
      '#22d3ee',
      '#150b26'
    ),
    parlorCashierBanner: makeNeonSign(
      'VAULT & CASHIER CAGE',
      'DEPOSIT • WITHDRAW • PIGGY BANK • VIP MEDALS',
      '#34d399',
      '#34d399',
      '#e2e8f0',
      '#071419'
    ),
    parlorVipSign: makeNeonSign(
      'VIP HIGH-LIMIT SALON',
      'SLEEP TOKEN • CHRISTMAS EXTRAVAGANZA',
      '#fbbf24',
      '#fbbf24',
      '#c084fc',
      '#120c24'
    ),
    carouselSign: makeNeonSign(
      '★ GRAND JACKPOT CAROUSEL ★',
      'CARE-A-LOT • GHOSTBUSTERS • PIT LANE • EDEN',
      '#fbbf24',
      '#fde047',
      '#22d3ee',
      '#0b0e1e'
    ),
    exitToGasSign: makeNeonSign(
      '← BACK TO GAS STATION',
      'PRESS [E] OR CLICK TO RETURN TO FORECOURT',
      '#22d3ee',
      '#67e8f9',
      '#fde047',
      '#071324'
    ),
    tablePitSign: makeNeonSign(
      'LIVE TABLE GAMES PIT',
      'BLACKJACK LEGENDS • GRID DICE • RITUAL DICE',
      '#10b981',
      '#6ee7b7',
      '#fde047',
      '#061714'
    ),
  };

  return cachedSignage;
}
