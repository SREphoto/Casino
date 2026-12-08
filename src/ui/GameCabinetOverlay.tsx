import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Coins, Maximize2, Minimize2, Sparkles, Vault } from 'lucide-react';
import { F1_GAMES, F1_GAME_LIST, type F1GameId } from '../data/f1Games';
import { useWorldStore } from '../store/worldStore';
import { useF1BankStore } from '../store/f1BankStore';
import { worldAudio } from '../engine/audio/worldAudio';
import { closeDialogAnimated, wireDialogDismiss } from './dialogHelpers';

/**
 * Hosts any of the 9 intact F1 Pop-Up Casino games inside a full-viewport same-origin iframe.
 * Zero edits are made to the game math, reels, bonus rounds, assets, CSS, or audio:
 * - Same-origin localStorage (`f1casino.*`) keeps credits, vault, piggy, streak & mute synced live
 * - Intercepts the embedded game's "‹ Lobby" links so clicking Lobby smoothly exits back to the 3D world
 */
export function GameCabinetOverlay() {
  const activeInteraction = useWorldStore((s) => s.activeInteraction);
  const setActiveInteraction = useWorldStore((s) => s.setActiveInteraction);
  const pocket = useF1BankStore((s) => s.pocket);
  const vault = useF1BankStore((s) => s.vault);
  const syncFromStorage = useF1BankStore((s) => s.syncFromStorage);

  const dialogRef = useRef<HTMLDialogElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [loaded, setLoaded] = useState(false);
  const [expanded, setExpanded] = useState(false);

  const isGameOpen = activeInteraction?.type === 'game';
  const currentGameId: F1GameId | null = isGameOpen ? activeInteraction.gameId : null;
  const gameDef = currentGameId ? F1_GAMES[currentGameId] : null;

  const closeToWorld = useCallback(() => {
    worldAudio.play('click');
    syncFromStorage();
    void closeDialogAnimated(dialogRef.current);
  }, [syncFromStorage]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isGameOpen && !dialog.open) {
      setLoaded(false);
      if (document.pointerLockElement) {
        document.exitPointerLock?.();
      }
      dialog.showModal();
    } else if (!isGameOpen && dialog.open) {
      dialog.close();
    }
  }, [isGameOpen]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    return wireDialogDismiss(dialog, () => {
      syncFromStorage();
      if (useWorldStore.getState().activeInteraction?.type === 'game') {
        setActiveInteraction(null);
      }
    });
  }, [setActiveInteraction, syncFromStorage]);

  // Live poll localStorage while playing so 3D HUD & dock stay synchronized with every spin/roll/hand
  useEffect(() => {
    if (!isGameOpen) return;
    const timer = window.setInterval(() => {
      syncFromStorage();
    }, 450);
    return () => window.clearInterval(timer);
  }, [isGameOpen, syncFromStorage]);

  // Non-invasive same-origin iframe bridge: makes "‹ Lobby" cleanly exit back to the 3D world
  const handleIframeLoad = useCallback(() => {
    setLoaded(true);
    syncFromStorage();

    const iframe = iframeRef.current;
    if (!iframe) return;
    try {
      const win = iframe.contentWindow;
      const doc = iframe.contentDocument;
      if (!win || !doc) return;

      // Hide redundant external F1 Apex link inside embedded topbar & relabel Lobby links to "‹ 3D World"
      const patchLobbyLinks = () => {
        const lobbyLinks = doc.querySelectorAll<HTMLAnchorElement>(
          '#top-lobby-btn, a[href="../index.html"], a[href="../index.html#lobby"], a[href="#lobby"]'
        );
        lobbyLinks.forEach((link) => {
          if (link.classList.contains('brand')) {
            // Clicking the brand banner shouldn't kick back to the 2D lobby hall
            link.addEventListener('click', (e) => e.preventDefault());
            return;
          }
          link.textContent = '‹ 3D World';
          link.title = 'Stand up and return to the 3D Casino';
          if (link.dataset.worldBridged === '1') return;
          link.dataset.worldBridged = '1';
          link.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            closeToWorld();
          });
        });

        const extBack = doc.querySelector<HTMLAnchorElement>('a.back-btn');
        if (extBack) {
          extBack.style.display = 'none';
        }
      };

      patchLobbyLinks();

      // If an index.html hash-routed game (#slots / #blackjack / #dice) tries to route to #lobby, close to 3D world
      win.addEventListener('hashchange', () => {
        const hash = win.location.hash || '';
        if (hash === '' || hash === '#lobby') {
          closeToWorld();
        }
      });

      // Allow Esc inside the iframe to return cleanly to the 3D world (unless an in-game modal/vault is open)
      win.addEventListener('keydown', (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
          const openModal = doc.querySelector('.modal-wrap, #vault-root:not([hidden])');
          if (!openModal) {
            e.preventDefault();
            closeToWorld();
          }
        }
      });
    } catch {
      // Same-origin access should always succeed; fail safely if restricted
    }
  }, [closeToWorld, syncFromStorage]);

  const handleSwitchGame = (targetId: F1GameId) => {
    if (!activeInteraction || activeInteraction.type !== 'game') return;
    if (targetId === activeInteraction.gameId) return;
    worldAudio.play('openGame');
    setLoaded(false);
    setActiveInteraction({
      type: 'game',
      placementId: activeInteraction.placementId,
      gameId: targetId,
    });
  };

  const handleOpenVault = () => {
    worldAudio.play('vault');
    syncFromStorage();
    setActiveInteraction({ type: 'vault' });
  };

  return (
    <dialog
      ref={dialogRef}
      className={`game-iframe-dialog ${expanded ? 'is-expanded' : ''}`}
      aria-label={gameDef ? `${gameDef.title} — F1 Pop-Up Casino` : 'Casino Game'}
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      {gameDef && (
        <div className="game-overlay-shell">
          {/* Sleek Host Dock Bar */}
          <div className="game-host-bar">
            <div className="game-host-left">
              <button
                type="button"
                className="game-exit-btn"
                onClick={closeToWorld}
                title="Stand up from machine and return to 3D World [Esc]"
              >
                <ArrowLeft size={16} />
                <span>Back to 3D World</span>
              </button>

              <div className="game-host-title-group">
                <span
                  className="game-host-dot"
                  style={{ background: gameDef.accentHex, boxShadow: `0 0 12px ${gameDef.accentHex}` }}
                />
                <span className="game-host-title">{gameDef.title}</span>
                <span className="game-host-badge">
                  {gameDef.category === 'slot' ? 'VIDEO SLOT' : 'TABLE GAME'}
                </span>
              </div>
            </div>

            {/* Quick switcher pills across all 9 intact F1 games */}
            <div className="game-quick-strip" role="tablist" aria-label="Switch casino game">
              {F1_GAME_LIST.map((g) => {
                const active = g.id === gameDef.id;
                return (
                  <button
                    key={g.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    className={`game-quick-pill ${active ? 'active' : ''}`}
                    style={
                      active
                        ? {
                            borderColor: g.accentHex,
                            color: '#ffffff',
                            background: `color-mix(in srgb, ${g.accentHex} 24%, rgba(15, 23, 42, 0.92))`,
                          }
                        : undefined
                    }
                    onClick={() => handleSwitchGame(g.id)}
                  >
                    {g.shortTitle}
                  </button>
                );
              })}
            </div>

            <div className="game-host-right">
              <button
                type="button"
                className="game-vault-mini-btn"
                onClick={handleOpenVault}
                title="Open Your Vault, Piggy Bank & Daily Streak"
              >
                <Vault size={14} color="#fbbf24" />
                <span className="tabular-nums">{vault.toLocaleString()}</span>
              </button>

              <div className="game-pocket-pill" title="Shared Play Credits (Synced with every machine)">
                <Coins size={15} color="#fde047" />
                <span className="tabular-nums">{pocket.toLocaleString()}</span>
              </div>

              <button
                type="button"
                className="game-icon-btn"
                onClick={() => setExpanded((e) => !e)}
                title={expanded ? 'Framed cabinet view' : 'Expand full viewport'}
                aria-label={expanded ? 'Framed cabinet view' : 'Expand full viewport'}
              >
                {expanded ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
              </button>
            </div>
          </div>

          {/* Intact F1 Pop-Up Casino Game Viewport */}
          <div className="game-iframe-stage">
            {!loaded && (
              <div className="game-iframe-loader">
                <Sparkles size={26} color={gameDef.accentHex} />
                <div style={{ fontWeight: 700, fontSize: '1.05rem', color: '#f8fafc' }}>
                  Powering up {gameDef.title}…
                </div>
                <div style={{ fontSize: '0.82rem', color: '#94a3b8' }}>{gameDef.subtitle}</div>
              </div>
            )}
            <iframe
              key={gameDef.url}
              ref={iframeRef}
              src={gameDef.url}
              title={gameDef.title}
              className={`game-iframe ${loaded ? 'is-ready' : ''}`}
              onLoad={handleIframeLoad}
              allow="autoplay; fullscreen"
            />
          </div>
        </div>
      )}
    </dialog>
  );
}
