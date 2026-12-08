import { useEffect, useRef } from 'react';
import { Compass, Gamepad2, Navigation, Play, X } from 'lucide-react';
import {
  F1_GAME_LIST,
  GAME_ROOM_PLACEMENTS,
  GAS_STATION_PLACEMENTS,
  type F1GameId,
} from '../data/f1Games';
import { useWorldStore } from '../store/worldStore';
import { worldAudio } from '../engine/audio/worldAudio';
import { closeDialogAnimated, wireDialogDismiss } from './dialogHelpers';

export function GameDirectoryDialog() {
  const activeInteraction = useWorldStore((s) => s.activeInteraction);
  const activeVenue = useWorldStore((s) => s.activeVenue);
  const setActiveInteraction = useWorldStore((s) => s.setActiveInteraction);
  const requestTeleport = useWorldStore((s) => s.requestTeleport);

  const dialogRef = useRef<HTMLDialogElement>(null);
  const isOpen = activeInteraction?.type === 'directory';

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen && !dialog.open) {
      if (document.pointerLockElement) document.exitPointerLock?.();
      dialog.showModal();
    } else if (!isOpen && dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    return wireDialogDismiss(dialog, () => {
      if (useWorldStore.getState().activeInteraction?.type === 'directory') {
        setActiveInteraction(null);
      }
    });
  }, [setActiveInteraction]);

  const placements = activeVenue === 'game-room' ? GAME_ROOM_PLACEMENTS : GAS_STATION_PLACEMENTS;

  const handlePlayNow = (gameId: F1GameId) => {
    const found = placements.find((p) => p.gameId === gameId) ?? placements[0];
    worldAudio.play('openGame');
    setActiveInteraction({
      type: 'game',
      placementId: found.id,
      gameId,
    });
  };

  const handleWalkTo = (gameId: F1GameId) => {
    const found = placements.find((p) => p.gameId === gameId);
    if (!found) return;
    worldAudio.play('click');
    const standDist = 1.65;
    const tx = found.position[0] + Math.sin(found.rotationY) * standDist;
    const tz = found.position[2] + Math.cos(found.rotationY) * standDist;
    // Face directly toward the machine/table
    const faceYaw = Math.atan2(tx - found.position[0], tz - found.position[2]);
    requestTeleport(tx, tz, faceYaw);
  };

  return (
    <dialog
      ref={dialogRef}
      className="casino-modal-dialog"
      style={{ maxInlineSize: 'min(94vw, 900px)' }}
      aria-labelledby="directory-dialog-title"
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      <div className="modal-header">
        <div>
          <h1 id="directory-dialog-title" className="modal-title" style={{ color: '#22d3ee' }}>
            <Compass size={22} /> All 9 Whole F1 Pop-Up Casino Games
          </h1>
          <p className="modal-subtitle">
            Every game runs 100% intact inside the {activeVenue === 'game-room' ? 'Tier 2 Parlor' : 'Tier 1 Gas Station'} — jump right to a 3D machine or launch immediately
          </p>
        </div>
        <button
          type="button"
          className="modal-close-btn"
          onClick={() => void closeDialogAnimated(dialogRef.current)}
          aria-label="Close Games Directory"
        >
          <X size={16} /> Close
        </button>
      </div>

      <div className="modal-body">
        <div className="directory-grid">
          {F1_GAME_LIST.map((game) => (
            <article
              key={game.id}
              className="directory-card"
              style={{ borderColor: `color-mix(in srgb, ${game.accentHex} 45%, rgba(148,163,184,0.22))` }}
            >
              <div className="directory-thumb">
                <img src={game.previewImage} alt={game.title} decoding="async" />
                <span
                  className="directory-type-badge"
                  style={{ background: game.accentHex }}
                >
                  {game.category === 'slot' ? 'VIDEO SLOT' : '3D TABLE'}
                </span>
              </div>
              <div className="directory-meta">
                <h3>{game.title}</h3>
                <p>{game.subtitle}</p>
                <div className="directory-actions">
                  <button
                    type="button"
                    className="vault-gold-btn"
                    style={{ flex: 1, justifyContent: 'center' }}
                    onClick={() => handlePlayNow(game.id)}
                  >
                    <Play size={14} /> Play Whole Game
                  </button>
                  <button
                    type="button"
                    className="tactile-btn"
                    onClick={() => handleWalkTo(game.id)}
                    title={`Teleport in front of ${game.title} in 3D`}
                  >
                    <Navigation size={14} /> 3D Spot
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>

        <div
          style={{
            marginTop: 14,
            padding: '10px 14px',
            borderRadius: 10,
            background: 'rgba(15, 23, 42, 0.75)',
            border: '1px solid rgba(148, 163, 184, 0.22)',
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            fontSize: '0.84rem',
            color: '#cbd5e1',
          }}
        >
          <Gamepad2 size={18} color="#fbbf24" style={{ flexShrink: 0 }} />
          <span>
            Walk through the glowing <strong>Back-Room VIP Door</strong> inside the Gas Station to step straight into the 27-station Game Room Parlor — or switch venues anytime from the top HUD bar.
          </span>
        </div>
      </div>
    </dialog>
  );
}
