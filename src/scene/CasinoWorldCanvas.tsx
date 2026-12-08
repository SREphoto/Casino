import { Component, Suspense, useEffect, useState, type ReactNode } from 'react';
import { Canvas } from '@react-three/fiber';
import { Environment, Lightformer, Stars } from '@react-three/drei';
import { EffectComposer, Bloom } from '@react-three/postprocessing';
import * as THREE from 'three';
import { GasStationScene } from './venues/gasStation/GasStationScene';
import { GameRoomScene } from './venues/gameRoom/GameRoomScene';
import { preloadCoreModels } from './components/ModelAsset';
import { useWorldStore } from '../store/worldStore';

preloadCoreModels();

interface ErrorBoundaryState {
  hasError: boolean;
  errorMsg: string;
}

class CanvasErrorBoundary extends Component<
  { children: ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false, errorMsg: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, errorMsg: error.message };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            display: 'grid',
            placeItems: 'center',
            blockSize: '100%',
            padding: '2rem',
            textAlign: 'center',
            background: '#070a12',
          }}
        >
          <div className="hud-pill" style={{ padding: '1.5rem 2rem', maxWidth: 460 }}>
            <h2 style={{ marginTop: 0, color: '#fb7185' }}>3D Viewport Fallback</h2>
            <p style={{ color: '#cbd5e1', fontSize: '0.95rem' }}>
              WebGL rendering encountered an issue ({this.state.errorMsg || 'unsupported context'}).
            </p>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function detectWebGLSupport(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const canvas = document.createElement('canvas');
    return !!(
      window.WebGLRenderingContext &&
      (canvas.getContext('webgl2') || canvas.getContext('webgl'))
    );
  } catch {
    return false;
  }
}

export function CasinoWorldCanvas() {
  const [webglOk, setWebglOk] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const activeVenue = useWorldStore((s) => s.activeVenue);

  useEffect(() => {
    setWebglOk(detectWebGLSupport());
    setIsMobile(/iPhone|iPad|Android/i.test(navigator.userAgent));
  }, []);

  if (!webglOk) {
    return (
      <div
        style={{
          display: 'grid',
          placeItems: 'center',
          inlineSize: '100%',
          blockSize: '100%',
          background: 'radial-gradient(circle at top, #132245, #070a12)',
          padding: '2rem',
          textAlign: 'center',
        }}
      >
        <div className="hud-pill" style={{ padding: '2rem', maxWidth: 480 }}>
          <h1>WebGL Required</h1>
          <p>
            Pit Lane Gas &amp; Pop-Up Casino 3D requires WebGL to render the 3D world. Please enable
            hardware acceleration in your browser settings.
          </p>
        </div>
      </div>
    );
  }

  return (
    <CanvasErrorBoundary>
      <div style={{ position: 'relative', inlineSize: '100%', blockSize: '100%' }}>
        <Suspense
          fallback={
            <div
              style={{
                position: 'absolute',
                inset: 0,
                display: 'grid',
                placeItems: 'center',
                background: 'radial-gradient(circle at center, #111830 0%, #070a12 100%)',
                color: '#22d3ee',
                fontWeight: 700,
                fontSize: '1.05rem',
                letterSpacing: '0.04em',
              }}
            >
              Loading 3D Gas Station &amp; F1 Pop-Up Casino…
            </div>
          }
        >
          <Canvas
            shadows="percentage"
            dpr={isMobile ? 1 : [1, 1.75]}
            camera={{ position: [1.6, 1.85, 6.8], fov: 56, near: 0.1, far: 160 }}
            gl={{
              antialias: true,
              powerPreference: 'high-performance',
              toneMapping: THREE.ACESFilmicToneMapping,
              toneMappingExposure: 1.08,
            }}
          >
            <color attach="background" args={['#080c1a']} />
            <fog attach="fog" args={['#080c1a', 26, 95]} />

            {/* Self-contained PMREM Environment via Lightformers */}
            <Environment resolution={256} frames={1}>
              <Lightformer
                form="rect"
                intensity={2.6}
                color="#bae6fd"
                scale={[22, 10, 1]}
                position={[0, 12, 8]}
                rotation={[Math.PI / 2, 0, 0]}
              />
              <Lightformer
                form="rect"
                intensity={1.7}
                color="#f59e0b"
                scale={[12, 5, 1]}
                position={[-14, 5, 4]}
                rotation={[0, Math.PI / 2, 0]}
              />
              <Lightformer
                form="rect"
                intensity={1.7}
                color="#22d3ee"
                scale={[12, 5, 1]}
                position={[14, 5, 4]}
                rotation={[0, -Math.PI / 2, 0]}
              />
            </Environment>

            <Stars radius={55} depth={35} count={1400} factor={2.8} saturation={0.35} fade speed={0.35} />

            {/* Ambient Hemisphere + Key Directional Shadow Light */}
            <hemisphereLight args={['#60a5fa', '#1e1b4b', 0.62]} />
            <directionalLight
              position={[16, 26, 20]}
              intensity={1.2}
              color="#fff7ed"
              castShadow
              shadow-mapSize-width={2048}
              shadow-mapSize-height={2048}
              shadow-camera-near={2}
              shadow-camera-far={75}
              shadow-camera-left={-22}
              shadow-camera-right={22}
              shadow-camera-top={26}
              shadow-camera-bottom={-14}
              shadow-bias={-0.0005}
            />

            {activeVenue === 'game-room' ? <GameRoomScene /> : <GasStationScene />}

            {/* Selective Bloom targeting HDR emissive neon trim & glowing screens */}
            <EffectComposer multisampling={0}>
              <Bloom mipmapBlur luminanceThreshold={1.08} intensity={0.58} radius={0.58} />
            </EffectComposer>
          </Canvas>
        </Suspense>
      </div>
    </CanvasErrorBoundary>
  );
}
