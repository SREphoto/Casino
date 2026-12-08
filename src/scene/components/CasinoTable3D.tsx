import { useMemo, useRef, useState } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { F1_GAMES, type VenueGamePlacement } from '../../data/f1Games';
import { getTableFeltTexture } from '../materials/casinoTextures';
import { useWorldStore } from '../../store/worldStore';
import { worldAudio } from '../../engine/audio/worldAudio';

function makeTableSignTexture(title: string, subtitle: string, accent: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#070b16';
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 496, 112);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 38px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title.toUpperCase(), 256, 62);
  ctx.fillStyle = accent;
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText(subtitle, 256, 102);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

interface CasinoTable3DProps {
  placement: VenueGamePlacement;
}

/**
 * Custom-sculpted 3D casino table for Blackjack Legends, Grid Dice, and Ritual Dice.
 * Grounded cleanly at local Y = 0 so it seats flush on any floor elevation.
 */
export function CasinoTable3D({ placement }: CasinoTable3DProps) {
  const def = F1_GAMES[placement.gameId];
  const style = def.tableStyle ?? 'blackjack';

  const setActiveInteraction = useWorldStore((s) => s.setActiveInteraction);
  const hoveredTarget = useWorldStore((s) => s.hoveredTarget);
  const [pointerHover, setPointerHover] = useState(false);

  const isHighlighted = pointerHover || hoveredTarget?.id === placement.id;
  const feltTex = useMemo(() => getTableFeltTexture(style), [style]);
  const signTex = useMemo(
    () =>
      makeTableSignTexture(
        def.shortTitle,
        style === 'blackjack' ? 'CLICK / [E] • DEAL' : 'CLICK / [E] • ROLL 3D DICE',
        def.accentHex
      ),
    [def.shortTitle, def.accentHex, style]
  );

  const diceGroupRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (!diceGroupRef.current) return;
    const t = clock.elapsedTime;
    diceGroupRef.current.children.forEach((child, idx) => {
      if (style === 'ritual-dice') {
        child.position.y = 0.99 + Math.sin(t * 2.1 + idx * 2.1) * 0.045;
        child.rotation.x = t * 0.7 + idx;
        child.rotation.y = t * 0.95 + idx * 1.4;
      } else {
        child.rotation.y = Math.sin(t * 0.8 + idx) * 0.35 + idx * 0.7;
      }
    });
  });

  const handleOpen = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    worldAudio.play('openGame');
    setActiveInteraction({
      type: 'game',
      placementId: placement.id,
      gameId: placement.gameId,
    });
  };

  const tableW = style === 'blackjack' ? 1.88 : 1.78;
  const tableD = style === 'blackjack' ? 1.18 : 1.12;
  const topY = 0.86;

  return (
    <group
      position={placement.position}
      rotation={[0, placement.rotationY, 0]}
      onClick={handleOpen}
      onPointerOver={(e) => {
        e.stopPropagation();
        setPointerHover(true);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        setPointerHover(false);
        document.body.style.cursor = 'auto';
      }}
    >
      {/* Heavy Pedestal Legs + Brass Foot Rail */}
      <mesh position={[-0.52, 0.42, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.14, 0.22, 0.84, 20]} />
        <meshStandardMaterial color="#181210" roughness={0.35} metalness={0.4} />
      </mesh>
      <mesh position={[0.52, 0.42, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.14, 0.22, 0.84, 20]} />
        <meshStandardMaterial color="#181210" roughness={0.35} metalness={0.4} />
      </mesh>
      <mesh position={[0, 0.16, 0.36]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.025, 0.025, 1.38, 14]} />
        <meshStandardMaterial color="#fbbf24" metalness={0.92} roughness={0.18} />
      </mesh>

      {/* Main Sculpted Table Apron & Padded Leather Rail */}
      <mesh position={[0, topY - 0.06, 0]} castShadow receiveShadow>
        <boxGeometry args={[tableW, 0.14, tableD]} />
        <meshStandardMaterial color={def.cabinetBodyHex} roughness={0.4} metalness={0.35} />
      </mesh>

      {/* Neon Under-Glow LED Trim around table rim */}
      <mesh position={[0, topY - 0.11, 0]}>
        <boxGeometry args={[tableW + 0.03, 0.035, tableD + 0.03]} />
        <meshStandardMaterial
          color={def.accentHex}
          emissive={def.accentHex}
          emissiveIntensity={isHighlighted ? 2.6 : 1.45}
        />
      </mesh>

      {/* Raised Padded Bumper Walls (higher tub walls for Dice tables) */}
      {[
        { pos: [0, topY + 0.04, -tableD / 2 + 0.05] as [number, number, number], size: [tableW, 0.11, 0.1] as [number, number, number] },
        { pos: [0, topY + 0.04, tableD / 2 - 0.05] as [number, number, number], size: [tableW, 0.11, 0.1] as [number, number, number] },
        { pos: [-tableW / 2 + 0.05, topY + 0.04, 0] as [number, number, number], size: [0.1, 0.11, tableD - 0.12] as [number, number, number] },
        { pos: [tableW / 2 - 0.05, topY + 0.04, 0] as [number, number, number], size: [0.1, 0.11, tableD - 0.12] as [number, number, number] },
      ].map((wall, i) => (
        <mesh key={i} position={wall.pos} castShadow>
          <boxGeometry args={wall.size} />
          <meshStandardMaterial color="#1a1216" roughness={0.52} metalness={0.15} />
        </mesh>
      ))}

      {/* Custom Illuminated Casino Felt Playing Surface */}
      <mesh position={[0, topY + 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[tableW - 0.22, tableD - 0.22]} />
        <meshStandardMaterial
          map={feltTex}
          emissive="#ffffff"
          emissiveMap={feltTex}
          emissiveIntensity={isHighlighted ? 0.42 : 0.22}
          roughness={0.85}
        />
      </mesh>

      {/* Tabletop Hero Props */}
      {style === 'blackjack' ? (
        <group>
          {/* Dealer Chip Rack */}
          <mesh position={[0, topY + 0.045, -0.34]} castShadow>
            <boxGeometry args={[0.56, 0.05, 0.16]} />
            <meshStandardMaterial color="#0f172a" roughness={0.3} metalness={0.6} />
          </mesh>
          {[-0.2, -0.1, 0, 0.1, 0.2].map((cx, i) => (
            <mesh key={i} position={[cx, topY + 0.075, -0.34]}>
              <cylinderGeometry args={[0.028, 0.028, 0.04, 16]} />
              <meshStandardMaterial
                color={['#ef4444', '#22c55e', '#3b82f6', '#fbbf24', '#a855f7'][i]}
                roughness={0.28}
              />
            </mesh>
          ))}
          {/* Dealt Cards on Felt */}
          {[-0.36, 0, 0.36].map((sx, idx) => (
            <group key={idx} position={[sx, topY + 0.022, 0.24]}>
              <mesh position={[-0.03, 0, 0]} rotation={[-Math.PI / 2, 0, 0.18]}>
                <planeGeometry args={[0.085, 0.12]} />
                <meshStandardMaterial color="#f8fafc" roughness={0.3} />
              </mesh>
              <mesh position={[0.035, 0.004, -0.01]} rotation={[-Math.PI / 2, 0, -0.12]}>
                <planeGeometry args={[0.085, 0.12]} />
                <meshStandardMaterial color="#fef2f2" roughness={0.3} />
              </mesh>
            </group>
          ))}
        </group>
      ) : (
        <group ref={diceGroupRef}>
          {/* 3 Oversized Glossy 3D Dice Showcase */}
          {(style === 'grid-dice'
            ? [
                { pos: [-0.24, topY + 0.07, 0.04], col: '#ef4444' },
                { pos: [0.02, topY + 0.07, -0.06], col: '#2563eb' },
                { pos: [0.24, topY + 0.07, 0.08], col: '#f59e0b' },
              ]
            : [
                { pos: [-0.24, topY + 0.14, 0.02], col: '#181024' },
                { pos: [0, topY + 0.18, -0.04], col: '#991b1b' },
                { pos: [0.24, topY + 0.14, 0.04], col: '#b58624' },
              ]
          ).map((die, idx) => (
            <mesh key={idx} position={die.pos as [number, number, number]} castShadow>
              <boxGeometry args={[0.11, 0.11, 0.11]} />
              <meshStandardMaterial
                color={die.col}
                emissive={def.accentHex}
                emissiveIntensity={style === 'ritual-dice' ? 0.55 : 0.25}
                roughness={0.18}
                metalness={0.45}
              />
            </mesh>
          ))}
        </group>
      )}

      {/* Standing Brass Table Limit & Title Plaque */}
      <group position={[0, topY + 0.34, -tableD / 2 + 0.04]}>
        <mesh position={[0, -0.15, 0]}>
          <cylinderGeometry args={[0.022, 0.028, 0.3, 12]} />
          <meshStandardMaterial color="#fbbf24" metalness={0.9} roughness={0.2} />
        </mesh>
        <mesh>
          <boxGeometry args={[0.88, 0.24, 0.045]} />
          <meshStandardMaterial color="#0b1020" metalness={0.6} roughness={0.3} />
        </mesh>
        <mesh position={[0, 0, 0.026]}>
          <planeGeometry args={[0.84, 0.21]} />
          <meshStandardMaterial
            map={signTex}
            emissive="#ffffff"
            emissiveMap={signTex}
            emissiveIntensity={isHighlighted ? 1.4 : 0.95}
          />
        </mesh>
        <mesh position={[0, 0, -0.026]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[0.84, 0.21]} />
          <meshStandardMaterial
            map={signTex}
            emissive="#ffffff"
            emissiveMap={signTex}
            emissiveIntensity={0.85}
          />
        </mesh>
      </group>

      {/* Floor Hover / Proximity Highlight Ring */}
      {isHighlighted && (
        <mesh position={[0, 0.014, 0.18]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[1.05, 1.18, 36]} />
          <meshBasicMaterial color={def.accentHex} />
        </mesh>
      )}
    </group>
  );
}
