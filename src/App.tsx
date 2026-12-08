import { CasinoWorldCanvas } from './scene/CasinoWorldCanvas';
import { HudOverlay } from './ui/HudOverlay';
import { GameCabinetOverlay } from './ui/GameCabinetOverlay';
import { VaultCashierDialog } from './ui/VaultCashierDialog';
import { GameDirectoryDialog } from './ui/GameDirectoryDialog';

export function App() {
  return (
    <main style={{ position: 'relative', inlineSize: '100%', blockSize: '100%', overflow: 'hidden' }}>
      <CasinoWorldCanvas />
      <HudOverlay />
      <GameCabinetOverlay />
      <VaultCashierDialog />
      <GameDirectoryDialog />
    </main>
  );
}

export default App;
