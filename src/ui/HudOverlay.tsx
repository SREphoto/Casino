import { useEffect, useRef, useState } from 'react';
import {
  Building2,
  Coins,
  Compass,
  DoorOpen,
  Eye,
  Fuel,
  Gamepad2,
  Sparkles,
  Vault,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useF1BankStore } from '../store/f1BankStore';
import { useWorldStore } from '../store/worldStore';
import { F1_GAMES, GAME_ROOM_PLACEMENTS, GAS_STATION_PLACEMENTS } from '../data/f1Games';
import { worldAudio } from '../engine/audio/worldAudio';

export function HudOverlay() {
  const pocket = useF1BankStore((s) => s.pocket);
  const jackpot = useF1BankStore((s) => s.jackpot);
  const vaultReady = useF1BankStore((s) => s.ready);
  const muted = useF1BankStore((s) => s.muted);
  const toggleMute = useF1BankStore((s) => s.toggleMute);
  const tickJackpot = useF1BankStore((s) => s.tickJackpot);
  const lastNotice = useF1BankStore((s) => s.lastNotice);
  const setNotice = useF1BankStore((s) => s.setNotice);

  const activeVenue = useWorldStore((s) => s.activeVenue);
  const setActiveVenue = useWorldStore((s) => s.setActiveVenue);
  const cameraMode = useWorldStore((s) => s.cameraMode);
  const toggleCameraMode = useWorldStore((s) => s.toggleCameraMode);
  const activeInteraction = useWorldStore((s) => s.activeInteraction);
  const setActiveInteraction = useWorldStore((s) => s.setActiveInteraction);
  const hoveredTarget = useWorldStore((s) => s.hoveredTarget);
  const playerTransform = useWorldStore((s) => s.playerTransform);
  const requestTeleport = useWorldStore((s) => s.requestTeleport);
  const setJoystickInput = useWorldStore((s) => s.setJoystickInput);

  const [isCoarsePointer, setIsCoarsePointer] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(pointer: coarse)');
    const sync = () => setIsCoarsePointer(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (!useWorldStore.getState().activeInteraction) {
        tickJackpot();
      }
    }, 1200);
    return () => window.clearInterval(timer);
  }, [tickJackpot]);

  useEffect(() => {
    if (!lastNotice) return;
    const t = window.setTimeout(() => setNotice(null), 3600);
    return () => window.clearTimeout(t);
  }, [lastNotice, setNotice]);

  // Mobile virtual joystick touch handling
  const joyRef = useRef<HTMLDivElement>(null);
  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });

  const handleJoystickMove = (clientX: number, clientY: number) => {
    const el = joyRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.36;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    setKnobOffset({ x: dx, y: dy });
    setJoystickInput(dx / maxR, -dy / maxR);
  };

  const resetJoystick = () => {
    setKnobOffset({ x: 0, y: 0 });
    setJoystickInput(0, 0);
  };

  const isGameRoom = activeVenue === 'game-room';

  // Map world coordinates to 150x170 Mini-Radar SVG per venue
  const toRadar = (wx: number, wz: number) => {
    if (isGameRoom) {
      return {
        rx: ((wx + 10) / 20) * 140 + 5,
        ry: ((wz + 9) / 18) * 160 + 5,
      };
    }
    // Gas Station tobitoxgs-v2.glb spans X in [-13.5, +13.5], Z in [-10.0, +11.6]
    return {
      rx: ((wx + 14) / 28) * 140 + 5,
      ry: ((wz + 10.5) / 22.5) * 160 + 5,
    };
  };

  const pDot = toRadar(playerTransform.x, playerTransform.z);
  const coneDx = -Math.sin(playerTransform.yaw) * 16;
  const coneDy = -Math.cos(playerTransform.yaw) * 16;

  const handleTriggerHovered = () => {
    if (!hoveredTarget) return;
    if ((hoveredTarget.type === 'slot' || hoveredTarget.type === 'table') && hoveredTarget.gameId) {
      worldAudio.play('openGame');
      setActiveInteraction({
        type: 'game',
        placementId: hoveredTarget.id,
        gameId: hoveredTarget.gameId,
      });
    } else if (hoveredTarget.type === 'vault') {
      worldAudio.play('vault');
      setActiveInteraction({ type: 'vault' });
    } else if (hoveredTarget.type === 'portal' && hoveredTarget.targetVenue) {
      worldAudio.play('portal');
      setActiveVenue(
        hoveredTarget.targetVenue,
        hoveredTarget.targetVenue === 'gas-station'
          ? { x: 6.25, z: -6.75, yaw: Math.PI, zoneName: 'Back-Room VIP Door' }
          : undefined
      );
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        pointerEvents: 'none',
        zIndex: 20,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding:
          'max(10px, env(safe-area-inset-top)) max(12px, env(safe-area-inset-right)) max(12px, env(safe-area-inset-bottom)) max(12px, env(safe-area-inset-left))',
      }}
    >
      {/* Top Bar */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
          pointerEvents: 'auto',
        }}
      >
        {/* Venue Title + Tier Switcher */}
        <div
          className="hud-pill"
          style={{
            padding: '6px 10px',
            display: 'flex',
            alignItems: 'center',
            gap: 10,
          }}
        >
          {isGameRoom ? (
            <Building2 size={18} color="#f59e0b" />
          ) : (
            <Fuel size={18} color="#22d3ee" />
          )}
          <div>
            <div
              style={{
                fontFamily: 'var(--font-display)',
                fontWeight: 800,
                fontSize: '0.98rem',
                letterSpacing: '0.05em',
                color: '#f8fafc',
                lineHeight: 1.1,
              }}
            >
              {isGameRoom ? 'F1 POP-UP PARLOR' : 'PIT LANE GAS & CASINO'}
            </div>
            <div
              style={{
                fontSize: '0.72rem',
                color: isGameRoom ? '#fbbf24' : '#22d3ee',
                fontWeight: 600,
              }}
            >
              {isGameRoom ? 'Tier 2 • ' : 'Tier 1 • '}
              {playerTransform.zoneName}
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              gap: 4,
              marginLeft: 6,
              background: 'rgba(2, 6, 23, 0.72)',
              padding: 3,
              borderRadius: 8,
              border: '1px solid rgba(148, 163, 184, 0.25)',
            }}
          >
            <button
              type="button"
              onClick={() => {
                worldAudio.play('portal');
                setActiveVenue('gas-station');
              }}
              style={{
                border: 'none',
                borderRadius: 6,
                padding: '4px 8px',
                fontSize: '0.72rem',
                fontWeight: 800,
                background: !isGameRoom ? '#22d3ee' : 'transparent',
                color: !isGameRoom ? '#090d16' : '#cbd5e1',
              }}
            >
              T1 Gas (9)
            </button>
            <button
              type="button"
              onClick={() => {
                worldAudio.play('portal');
                setActiveVenue('game-room');
              }}
              style={{
                border: 'none',
                borderRadius: 6,
                padding: '4px 8px',
                fontSize: '0.72rem',
                fontWeight: 800,
                background: isGameRoom ? '#fbbf24' : 'transparent',
                color: isGameRoom ? '#090d16' : '#cbd5e1',
              }}
            >
              T2 Parlor (27)
            </button>
          </div>
        </div>

        {/* Venue Quick Teleports & Controls Toolbar */}
        <div
          className="hud-pill"
          style={{
            padding: '5px 8px',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: 6,
          }}
        >
          {!isGameRoom ? (
            <>
              <button
                type="button"
                className="tactile-btn"
                onClick={() => requestTeleport(1.6, 3.6, 0)}
                title="Jump to Gas Station Forecourt"
              >
                Forecourt
              </button>
              <button
                type="button"
                className="tactile-btn"
                onClick={() => requestTeleport(1.6, -2.9, 0)}
                title="Walk inside Gas Station Casino"
              >
                Inside
              </button>
              <button
                type="button"
                className="tactile-btn"
                onClick={() => requestTeleport(3.1, -6.1, 0)}
                title="Jump to North F1 Slot Bank"
                style={{ borderColor: 'rgba(245, 158, 11, 0.55)', color: '#fde047' }}
              >
                <Gamepad2 size={14} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                Slots
              </button>
              <button
                type="button"
                className="tactile-btn"
                onClick={() => requestTeleport(-3.0, -2.2, Math.PI)}
                title="Jump to Front Window 3D Dice Lounge"
                style={{ borderColor: 'rgba(56, 189, 248, 0.5)', color: '#7dd3fc' }}
              >
                Dice &amp; BJ
              </button>
              <button
                type="button"
                className="tactile-btn"
                onClick={() => requestTeleport(6.25, -6.7, 0)}
                title="Jump to Back-Room VIP Parlor Door"
                style={{ borderColor: 'rgba(168, 85, 247, 0.55)', color: '#e9d5ff' }}
              >
                <DoorOpen size={14} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                VIP Door
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className="tactile-btn"
                onClick={() => requestTeleport(0, 3.0, 0)}
                title="Jump to Central Table Games Pit"
                style={{ borderColor: 'rgba(16, 185, 129, 0.55)', color: '#6ee7b7' }}
              >
                Table Pit
              </button>
              <button
                type="button"
                className="tactile-btn"
                onClick={() => requestTeleport(1.4, 5.4, 1.35)}
                title="Jump to Grand Jackpot Carousel"
                style={{ borderColor: 'rgba(245, 158, 11, 0.55)', color: '#fde047' }}
              >
                Carousel
              </button>
              <button
                type="button"
                className="tactile-btn"
                onClick={() => requestTeleport(-5.4, 4.2, 2.55)}
                title="Jump to VIP High-Limit Salon"
                style={{ borderColor: 'rgba(168, 85, 247, 0.55)', color: '#e9d5ff' }}
              >
                VIP Salon
              </button>
            </>
          )}

          <button
            type="button"
            className="tactile-btn"
            onClick={() => {
              worldAudio.play('click');
              setActiveInteraction({ type: 'directory' });
            }}
            title="Browse & Jump to all 9 intact F1 Pop-Up Casino games"
            style={{ borderColor: 'rgba(34, 211, 238, 0.55)', color: '#67e8f9' }}
          >
            <Compass size={14} style={{ verticalAlign: 'middle', marginRight: 4 }} />
            9 Games
          </button>

          <button
            type="button"
            className="tactile-btn"
            onClick={() => {
              worldAudio.play('vault');
              setActiveInteraction({ type: 'vault' });
            }}
            title="Open Cashier & Your Vault (Piggy Bank, Daily Streak & Hourly Chest)"
            style={{ position: 'relative' }}
          >
            <Vault size={14} style={{ verticalAlign: 'middle', marginRight: 4, color: '#fbbf24' }} />
            Vault
            {vaultReady && (
              <span
                aria-label="Vault gift ready"
                style={{
                  position: 'absolute',
                  top: -3,
                  right: -3,
                  width: 9,
                  height: 9,
                  borderRadius: '50%',
                  background: '#ef4444',
                  boxShadow: '0 0 8px #ef4444',
                }}
              />
            )}
          </button>

          <button
            type="button"
            className="tactile-btn"
            onClick={toggleCameraMode}
            title="Toggle 1st / 3rd Person Camera [V]"
          >
            <Eye size={14} style={{ verticalAlign: 'middle', marginRight: 4 }} />
            {cameraMode === 'third-person' ? '3rd' : '1st'}
          </button>

          <button
            type="button"
            className="tactile-btn"
            onClick={toggleMute}
            aria-label={muted ? 'Unmute Audio' : 'Mute Audio'}
          >
            {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
          </button>
        </div>

        {/* Live Shared Credits + Grand Jackpot Pill */}
        <div
          className="hud-pill"
          style={{
            padding: '6px 12px',
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            borderColor: 'rgba(250, 204, 21, 0.42)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Sparkles size={15} color="#f43f5e" />
            <div>
              <div style={{ fontSize: '0.58rem', color: '#94a3b8', fontWeight: 700 }}>
                GRAND JACKPOT
              </div>
              <div
                className="tabular-nums"
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontWeight: 800,
                  fontSize: '0.86rem',
                  color: '#fda4af',
                  lineHeight: 1.1,
                }}
              >
                {jackpot.toLocaleString()}
              </div>
            </div>
          </div>
          <div style={{ width: 1, height: 24, background: 'rgba(148,163,184,0.24)' }} />
          <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <Coins size={18} color="#fde047" />
            <div>
              <div style={{ fontSize: '0.58rem', color: '#94a3b8', fontWeight: 700 }}>
                PLAY CREDITS
              </div>
              <div
                className="tabular-nums"
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontWeight: 800,
                  fontSize: '1.0rem',
                  color: '#fde047',
                  lineHeight: 1.1,
                }}
              >
                {pocket.toLocaleString()} CR
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Transient Notice Banner */}
      {lastNotice && (
        <div
          className="hud-pill"
          style={{
            alignSelf: 'center',
            padding: '8px 16px',
            color: '#34d399',
            fontWeight: 700,
            fontSize: '0.88rem',
            borderColor: 'rgba(52, 211, 153, 0.5)',
          }}
        >
          {lastNotice}
        </div>
      )}

      {/* Bottom Row: Dynamic Mini-Radar + Proximity Prompt + Mobile Joystick */}
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
          gap: 12,
        }}
      >
        <div
          className="hud-pill"
          style={{
            padding: 6,
            pointerEvents: 'auto',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
          }}
        >
          <svg width={124} height={140} viewBox="0 0 150 170" style={{ display: 'block' }}>
            <rect x={0} y={0} width={150} height={170} rx={8} fill="#050812" />
            {!isGameRoom ? (
              <>
                {/* Fuel Canopy Zone */}
                <rect
                  x={toRadar(-7.95, 0.8).rx}
                  y={toRadar(-7.95, 0.8).ry}
                  width={toRadar(5.75, 0.8).rx - toRadar(-7.95, 0.8).rx}
                  height={toRadar(-7.95, 7.0).ry - toRadar(-7.95, 0.8).ry}
                  fill="rgba(34, 211, 238, 0.09)"
                  stroke="rgba(34, 211, 238, 0.42)"
                  strokeWidth={1.2}
                />
                {/* Gas Station C-Store Building Envelope */}
                <rect
                  x={toRadar(-6.5, -9.5).rx}
                  y={toRadar(-6.5, -9.5).ry}
                  width={toRadar(9.5, -9.5).rx - toRadar(-6.5, -9.5).rx}
                  height={toRadar(-6.5, -1.45).ry - toRadar(-6.5, -9.5).ry}
                  fill="rgba(148, 163, 184, 0.14)"
                  stroke="#94a3b8"
                  strokeWidth={1.5}
                />
                {/* Entrance Door Opening Highlight */}
                <line
                  x1={toRadar(0.85, -1.45).rx}
                  y1={toRadar(0.85, -1.45).ry}
                  x2={toRadar(2.35, -1.45).rx}
                  y2={toRadar(2.35, -1.45).ry}
                  stroke="#22d3ee"
                  strokeWidth={3}
                />
                {/* Back-Room VIP Parlor Portal Marker */}
                <rect
                  x={toRadar(5.7, -8.1).rx}
                  y={toRadar(5.7, -8.1).ry}
                  width={7}
                  height={4}
                  fill="#c084fc"
                />
                {/* Checkout / Vault Counter */}
                <rect
                  x={toRadar(3.5, -3.53).rx}
                  y={toRadar(3.5, -3.53).ry}
                  width={15}
                  height={5.5}
                  fill="#34d399"
                />
                {/* All 9 F1 Games inside the Gas Station */}
                {GAS_STATION_PLACEMENTS.map((p) => {
                  const pt = toRadar(p.position[0], p.position[2]);
                  const def = F1_GAMES[p.gameId];
                  return def.category === 'table' ? (
                    <rect
                      key={p.id}
                      x={pt.rx - 3.2}
                      y={pt.ry - 2.4}
                      width={6.4}
                      height={4.8}
                      rx={1.2}
                      fill={def.accentHex}
                    />
                  ) : (
                    <circle key={p.id} cx={pt.rx} cy={pt.ry} r={2.5} fill={def.accentHex} />
                  );
                })}
              </>
            ) : (
              <>
                <rect
                  x={toRadar(-9, -8).rx}
                  y={toRadar(-9, -8).ry}
                  width={126}
                  height={142}
                  fill="rgba(148, 163, 184, 0.12)"
                  stroke="#94a3b8"
                  strokeWidth={1.6}
                />
                <rect
                  x={toRadar(-9, 4).rx}
                  y={toRadar(-9, 4).ry}
                  width={32}
                  height={35}
                  fill="rgba(168, 85, 247, 0.2)"
                  stroke="#c084fc"
                  strokeWidth={1}
                />
                <rect
                  x={toRadar(5.2, -1.3).rx}
                  y={toRadar(5.2, -1.3).ry}
                  width={6}
                  height={34}
                  fill="#34d399"
                />
                {GAME_ROOM_PLACEMENTS.map((p) => {
                  const pt = toRadar(p.position[0], p.position[2]);
                  const def = F1_GAMES[p.gameId];
                  return def.category === 'table' ? (
                    <rect
                      key={p.id}
                      x={pt.rx - 3.6}
                      y={pt.ry - 2.6}
                      width={7.2}
                      height={5.2}
                      rx={1.4}
                      fill={def.accentHex}
                    />
                  ) : (
                    <circle key={p.id} cx={pt.rx} cy={pt.ry} r={2.1} fill={def.accentHex} />
                  );
                })}
              </>
            )}

            {/* Live Player Direction Cone + Dot */}
            <line
              x1={pDot.rx}
              y1={pDot.ry}
              x2={pDot.rx + coneDx}
              y2={pDot.ry + coneDy}
              stroke="#22d3ee"
              strokeWidth={2.2}
              strokeLinecap="round"
            />
            <circle cx={pDot.rx} cy={pDot.ry} r={4} fill="#ffffff" stroke="#22d3ee" strokeWidth={1.6} />
          </svg>
          <span style={{ fontSize: '0.6rem', color: '#94a3b8', marginTop: 2 }}>
            WASD Walk • Drag Look • [E] Play
          </span>
        </div>

        {/* Proximity Interaction Prompt */}
        {!activeInteraction && hoveredTarget && (
          <div
            className="hud-pill"
            style={{
              pointerEvents: 'auto',
              padding: '10px 18px',
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              borderColor: hoveredTarget.type === 'portal' ? '#c084fc' : '#fde047',
            }}
          >
            <div>
              <div
                style={{
                  fontWeight: 800,
                  color: hoveredTarget.type === 'portal' ? '#e9d5ff' : '#fde047',
                  fontSize: '0.96rem',
                }}
              >
                {hoveredTarget.label}
              </div>
              <div style={{ fontSize: '0.76rem', color: '#cbd5e1' }}>{hoveredTarget.sublabel}</div>
            </div>
            <button
              type="button"
              className="tactile-btn"
              style={{
                background: hoveredTarget.type === 'portal' ? '#9333ea' : '#f59e0b',
                color: hoveredTarget.type === 'portal' ? '#ffffff' : '#090d16',
                borderColor: hoveredTarget.type === 'portal' ? '#e9d5ff' : '#fde047',
                fontWeight: 800,
              }}
              onClick={handleTriggerHovered}
            >
              {hoveredTarget.type === 'portal' ? 'Enter [E]' : 'Open [E]'}
            </button>
          </div>
        )}

        {/* Mobile Coarse-Pointer Thumb Joystick */}
        {isCoarsePointer && !activeInteraction && (
          <div
            ref={joyRef}
            onTouchStart={(e) => {
              const t = e.touches[0];
              if (t) handleJoystickMove(t.clientX, t.clientY);
            }}
            onTouchMove={(e) => {
              const t = e.touches[0];
              if (t) handleJoystickMove(t.clientX, t.clientY);
            }}
            onTouchEnd={resetJoystick}
            onTouchCancel={resetJoystick}
            style={{
              pointerEvents: 'auto',
              width: 96,
              height: 96,
              borderRadius: '50%',
              background: 'rgba(15, 23, 42, 0.72)',
              border: '2px solid rgba(34, 211, 238, 0.45)',
              position: 'relative',
              touchAction: 'none',
            }}
          >
            <div
              style={{
                position: 'absolute',
                left: '50%',
                top: '50%',
                width: 40,
                height: 40,
                borderRadius: '50%',
                background: 'rgba(34, 211, 238, 0.85)',
                transform: `translate(calc(-50% + ${knobOffset.x}px), calc(-50% + ${knobOffset.y}px))`,
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
}
