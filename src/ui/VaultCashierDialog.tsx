import { useEffect, useRef, useState } from 'react';
import {
  Award,
  Calendar,
  Clock,
  Coins,
  PiggyBank,
  ShieldCheck,
  Vault,
  X,
} from 'lucide-react';
import {
  START_CREDITS,
  VAULT_LEVELS,
  useF1BankStore,
} from '../store/f1BankStore';
import { useWorldStore } from '../store/worldStore';
import { worldAudio } from '../engine/audio/worldAudio';
import { closeDialogAnimated, wireDialogDismiss } from './dialogHelpers';

function formatCountdown(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, '0')}`;
}

export function VaultCashierDialog() {
  const activeInteraction = useWorldStore((s) => s.activeInteraction);
  const setActiveInteraction = useWorldStore((s) => s.setActiveInteraction);

  const pocket = useF1BankStore((s) => s.pocket);
  const vault = useF1BankStore((s) => s.vault);
  const piggy = useF1BankStore((s) => s.piggy);
  const piggyCap = useF1BankStore((s) => s.piggyCap);
  const streak = useF1BankStore((s) => s.streak);
  const nextStreak = useF1BankStore((s) => s.nextStreak);
  const canDaily = useF1BankStore((s) => s.canDaily);
  const dailyAmount = useF1BankStore((s) => s.dailyAmount);
  const canHourly = useF1BankStore((s) => s.canHourly);
  const hourlyAmount = useF1BankStore((s) => s.hourlyAmount);
  const hourlyRemainingMs = useF1BankStore((s) => s.hourlyRemainingMs);
  const level = useF1BankStore((s) => s.level);
  const levelIndex = useF1BankStore((s) => s.levelIndex);
  const levelXp = useF1BankStore((s) => s.levelXp);
  const nextLevel = useF1BankStore((s) => s.nextLevel);
  const canMercy = useF1BankStore((s) => s.canMercy);

  const syncFromStorage = useF1BankStore((s) => s.syncFromStorage);
  const depositToVault = useF1BankStore((s) => s.depositToVault);
  const withdrawFromVault = useF1BankStore((s) => s.withdrawFromVault);
  const breakPiggy = useF1BankStore((s) => s.breakPiggy);
  const collectDaily = useF1BankStore((s) => s.collectDaily);
  const collectHourly = useF1BankStore((s) => s.collectHourly);
  const mercyRefill = useF1BankStore((s) => s.mercyRefill);

  const dialogRef = useRef<HTMLDialogElement>(null);
  const [amountInput, setAmountInput] = useState('1000');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [, setTick] = useState(0);

  const isOpen = activeInteraction?.type === 'vault';

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen && !dialog.open) {
      syncFromStorage();
      setFeedback(null);
      if (document.pointerLockElement) document.exitPointerLock?.();
      dialog.showModal();
    } else if (!isOpen && dialog.open) {
      dialog.close();
    }
  }, [isOpen, syncFromStorage]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    return wireDialogDismiss(dialog, () => {
      if (useWorldStore.getState().activeInteraction?.type === 'vault') {
        setActiveInteraction(null);
      }
    });
  }, [setActiveInteraction]);

  useEffect(() => {
    if (!isOpen) return;
    const t = window.setInterval(() => {
      syncFromStorage();
      setTick((n) => n + 1);
    }, 1000);
    return () => window.clearInterval(t);
  }, [isOpen, syncFromStorage]);

  const parsedAmt = Math.max(0, Math.floor(Number(amountInput) || 0));
  const piggyPct = Math.min(100, Math.round((piggy / Math.max(1, piggyCap)) * 100));

  return (
    <dialog
      ref={dialogRef}
      className="casino-modal-dialog"
      aria-labelledby="vault-dialog-title"
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      <div className="modal-header">
        <div>
          <h1 id="vault-dialog-title" className="modal-title" style={{ color: '#fbbf24' }}>
            <Vault size={22} /> Cashier &amp; Your Vault
          </h1>
          <p className="modal-subtitle">
            Unified F1 Pop-Up Casino Bank • Shared live across all 9 whole games (play credits only)
          </p>
        </div>
        <button
          type="button"
          className="modal-close-btn"
          onClick={() => void closeDialogAnimated(dialogRef.current)}
          aria-label="Close Cashier and Vault dialog"
        >
          <X size={16} /> Close
        </button>
      </div>

      <div className="modal-body" style={{ display: 'grid', gap: 16 }}>
        {/* Pocket & Vault Balances */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: 10 }}>
          <div className="cutin-box">
            <label>Pocket Credits</label>
            <div className="cutin-val tabular-nums" style={{ color: '#fde047' }}>
              {pocket.toLocaleString()} CR
            </div>
          </div>
          <div className="cutin-box">
            <label>Saved in Vault</label>
            <div className="cutin-val tabular-nums" style={{ color: '#34d399' }}>
              {vault.toLocaleString()} CR
            </div>
          </div>
          <div className="cutin-box">
            <label>Vault VIP Tier</label>
            <div className="cutin-val" style={{ color: '#c084fc' }}>
              {level.name}
            </div>
          </div>
        </div>

        {feedback && (
          <div
            role="status"
            style={{
              background: 'rgba(34, 211, 238, 0.14)',
              border: '1px solid rgba(34, 211, 238, 0.45)',
              color: '#e0f2fe',
              padding: '10px 14px',
              borderRadius: 10,
              fontWeight: 600,
              fontSize: '0.9rem',
            }}
          >
            {feedback}
          </div>
        )}

        {/* Deposit / Withdraw Controls */}
        <section className="vault-card-box">
          <div className="vault-card-head">
            <Coins size={18} color="#fbbf24" />
            <h2>Pocket &amp; Vault Transfer</h2>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
            {[100, 500, 1000, 5000].map((v) => (
              <button
                key={v}
                type="button"
                className="tactile-btn"
                onClick={() => setAmountInput(String(v))}
              >
                {v.toLocaleString()}
              </button>
            ))}
            <button
              type="button"
              className="tactile-btn"
              onClick={() => setAmountInput(String(Math.max(pocket, vault)))}
            >
              All
            </button>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
            <input
              type="number"
              inputMode="numeric"
              min={1}
              step={1}
              value={amountInput}
              onChange={(e) => setAmountInput(e.target.value)}
              aria-label="Amount to transfer"
              className="vault-num-input"
            />
            <button
              type="button"
              className="vault-gold-btn"
              onClick={() => {
                const r = depositToVault(parsedAmt);
                worldAudio.play(r.ok ? 'vault' : 'click');
                setFeedback(r.message);
              }}
            >
              Deposit to Vault
            </button>
            <button
              type="button"
              className="tactile-btn"
              onClick={() => {
                const r = withdrawFromVault(parsedAmt);
                worldAudio.play(r.ok ? 'vault' : 'click');
                setFeedback(r.message);
              }}
            >
              Withdraw to Pocket
            </button>
          </div>

          {canMercy && (
            <button
              type="button"
              className="vault-emerald-btn"
              style={{ marginTop: 10 }}
              onClick={() => {
                const r = mercyRefill();
                worldAudio.play(r.ok ? 'vault' : 'click');
                setFeedback(r.message);
              }}
            >
              <ShieldCheck size={16} /> Pocket empty — Refill to {START_CREDITS.toLocaleString()} Credits
            </button>
          )}
        </section>

        {/* Piggy Bank + Daily Streak + Hourly Chest Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 12 }}>
          {/* Piggy Bank */}
          <section className="vault-card-box">
            <div className="vault-card-head">
              <PiggyBank size={18} color="#f472b6" />
              <h2>Piggy Bank</h2>
            </div>
            <div className="tabular-nums" style={{ fontSize: '1.25rem', fontWeight: 800, color: '#f9a8d4' }}>
              {piggy.toLocaleString()} <span style={{ fontSize: '0.82rem', color: '#94a3b8' }}>/ {piggyCap.toLocaleString()}</span>
            </div>
            <div className="vault-progress-track">
              <div className="vault-progress-fill" style={{ width: `${piggyPct}%`, background: '#ec4899' }} />
            </div>
            <p className="vault-card-desc">2% of every wager across all 9 games fills your piggy bank.</p>
            <button
              type="button"
              className="vault-gold-btn"
              disabled={piggy <= 0}
              onClick={() => {
                const r = breakPiggy();
                worldAudio.play(r.ok ? 'vault' : 'click');
                setFeedback(r.message);
              }}
            >
              Break Open
            </button>
          </section>

          {/* Daily Streak */}
          <section className="vault-card-box">
            <div className="vault-card-head">
              <Calendar size={18} color="#38bdf8" />
              <h2>7-Day Streak</h2>
            </div>
            <div style={{ display: 'flex', gap: 4, margin: '6px 0 8px' }}>
              {[1, 2, 3, 4, 5, 6, 7].map((day) => {
                const done = day <= streak;
                const next = canDaily && day === nextStreak;
                return (
                  <span
                    key={day}
                    style={{
                      flex: 1,
                      textAlign: 'center',
                      padding: '4px 0',
                      borderRadius: 6,
                      fontSize: '0.76rem',
                      fontWeight: 800,
                      background: done
                        ? '#10b981'
                        : next
                          ? 'rgba(251, 191, 36, 0.25)'
                          : 'rgba(15, 23, 42, 0.85)',
                      color: done ? '#022c22' : next ? '#fde047' : '#94a3b8',
                      border: next ? '1px solid #fbbf24' : '1px solid rgba(148,163,184,0.2)',
                    }}
                  >
                    {day}
                  </span>
                );
              })}
            </div>
            <p className="vault-card-desc">
              {canDaily
                ? `Day ${nextStreak} gift ready: +${dailyAmount.toLocaleString()} CR`
                : 'Collected today — come back tomorrow!'}
            </p>
            <button
              type="button"
              className="vault-gold-btn"
              disabled={!canDaily}
              onClick={() => {
                const r = collectDaily();
                worldAudio.play(r.ok ? 'vault' : 'click');
                setFeedback(r.message);
              }}
            >
              {canDaily ? `Collect +${dailyAmount.toLocaleString()}` : 'Collected Today'}
            </button>
          </section>

          {/* Hourly Chest */}
          <section className="vault-card-box">
            <div className="vault-card-head">
              <Clock size={18} color="#34d399" />
              <h2>Hourly Chest</h2>
            </div>
            <div className="tabular-nums" style={{ fontSize: '1.18rem', fontWeight: 800, color: canHourly ? '#34d399' : '#94a3b8' }}>
              {canHourly ? 'READY NOW' : formatCountdown(hourlyRemainingMs)}
            </div>
            <p className="vault-card-desc">Free bonus credits once every hour; also levels up your Vault.</p>
            <button
              type="button"
              className="vault-emerald-btn"
              disabled={!canHourly}
              onClick={() => {
                const r = collectHourly();
                worldAudio.play(r.ok ? 'vault' : 'click');
                setFeedback(r.message);
              }}
            >
              {canHourly ? `Open +${hourlyAmount.toLocaleString()}` : 'Recharging…'}
            </button>
          </section>
        </div>

        {/* VIP Vault Medal Ladder */}
        <section className="vault-card-box">
          <div className="vault-card-head">
            <Award size={18} color="#c084fc" />
            <h2>Vault Level Ladder ({level.name})</h2>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 6, margin: '8px 0' }}>
            {VAULT_LEVELS.map((L, idx) => {
              const unlocked = idx <= levelIndex;
              return (
                <div
                  key={L.name}
                  style={{
                    textAlign: 'center',
                    padding: '6px 4px',
                    borderRadius: 8,
                    fontSize: '0.74rem',
                    fontWeight: 700,
                    background: unlocked ? 'rgba(168, 85, 247, 0.22)' : 'rgba(15, 23, 42, 0.65)',
                    border: idx === levelIndex ? '1px solid #fbbf24' : '1px solid rgba(148,163,184,0.2)',
                    color: unlocked ? '#f8fafc' : '#64748b',
                  }}
                >
                  <div>{L.name}</div>
                  <div style={{ fontSize: '0.64rem', color: unlocked ? '#fde047' : '#475569' }}>
                    Cap {L.cap.toLocaleString()}
                  </div>
                </div>
              );
            })}
          </div>
          <p className="vault-card-desc" style={{ marginBottom: 0 }}>
            {nextLevel
              ? `${levelXp.toLocaleString()} / ${nextLevel.xp.toLocaleString()} XP to ${nextLevel.name} (bigger Piggy Cap & Gifts)`
              : 'Maximum Crown VIP Vault unlocked!'}
          </p>
        </section>
      </div>
    </dialog>
  );
}
