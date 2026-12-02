import { useEffect, useMemo, useSyncExternalStore } from 'react';
import PhaserGame from './game/PhaserGame.jsx';
import {
  closeAcademy, closeFarmPlot, closeLockModal, closeNpc, closePanel, closeQuestLog, closeTestModal, getUI, openAcademy,
  openPanel, openQuestLog, startGameLoop, store,
} from './game/store.js';
import HUD from './components/HUD.jsx';
import Minimap from './components/Minimap.jsx';
import CombatBar from './components/CombatBar.jsx';
import VillagePanel from './components/VillagePanel.jsx';
import AcademyPanel from './components/AcademyPanel.jsx';
import QuestLogModal from './components/QuestLogModal.jsx';
import TestModal from './components/TestModal.jsx';
import NpcModal from './components/NpcModal.jsx';
import FarmModal from './components/FarmModal.jsx';
import ZoneLockModal from './components/ZoneLockModal.jsx';
import AdOverlay from './components/AdOverlay.jsx';
import OfflineModal from './components/OfflineModal.jsx';
import Dialogue from './components/Dialogue.jsx';
import TouchControls from './components/TouchControls.jsx';
import Toasts from './components/Toasts.jsx';

export function useGameStore() {
  return useSyncExternalStore(store.subscribe, store.getSnapshot);
}

export default function App() {
  const { game, ui } = useGameStore();
  const isTouch = useMemo(
    () => typeof window !== 'undefined' && (window.matchMedia?.('(pointer: coarse)').matches || 'ontouchstart' in window),
    []
  );

  useEffect(() => startGameLoop(), []);

  // Klavye kısayolları: K = Köy Yönetimi, C = Akademi & Çıraklar, Esc = kapat
  useEffect(() => {
    const onKey = (e) => {
      const u = getUI();
      if (e.key === 'Escape') {
        if (u.panelOpen) closePanel();
        if (u.academyOpen) closeAcademy();
        if (u.questLogOpen) closeQuestLog();
        if (u.testModalOpen) closeTestModal();
        if (u.npcModal) closeNpc();
        if (u.farmModal !== null) closeFarmPlot();
        if (u.lockModal) closeLockModal();
      }
      const anyModal = u.dialog || u.offlineReport || u.testModalOpen || u.npcModal || u.farmModal !== null || u.lockModal;
      if ((e.key === 'k' || e.key === 'K') && !anyModal) (u.panelOpen ? closePanel() : openPanel());
      if ((e.key === 'c' || e.key === 'C') && !anyModal) (u.academyOpen ? closeAcademy() : openAcademy());
      if ((e.key === 'j' || e.key === 'J') && !anyModal) (u.questLogOpen ? closeQuestLog() : openQuestLog());
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Mobil tarayıcılarda sayfanın kaymasını / yakınlaşmasını engelle
  useEffect(() => {
    const prevent = (e) => e.preventDefault();
    document.addEventListener('gesturestart', prevent);
    return () => document.removeEventListener('gesturestart', prevent);
  }, []);

  const modalOpen = ui.panelOpen || ui.academyOpen || ui.questLogOpen || ui.testModalOpen || !!ui.npcModal || ui.farmModal !== null || !!ui.lockModal || !!ui.dialog || !!ui.offlineReport;

  return (
    <div className="app">
      <PhaserGame />
      <HUD game={game} />
      {!modalOpen && <Minimap currentZone={game.currentZone} unlockedZones={game.unlockedZones} />}
      {!modalOpen && <CombatBar game={game} isTouch={isTouch} />}
      {ui.zoneBanner && (
        <div className="zone-banner" key={ui.zoneBanner.id} style={{ borderColor: ui.zoneBanner.color }}>
          <small>{ui.zoneBanner.subtitle}</small>
          <strong style={{ color: ui.zoneBanner.color }}>{ui.zoneBanner.name}</strong>
        </div>
      )}
      <div className="float-deltas">
        {ui.floats.map((f) => (
          <div className={`float-pill ${f.positive ? 'pos' : 'neg'}`} key={f.id}>
            {f.icon && <img src={f.icon} alt="" className="px" />}
            <span>{f.text}</span>
          </div>
        ))}
      </div>
      <Toasts toasts={ui.toasts} />
      {!modalOpen && <TouchControls isTouch={isTouch} game={game} />}
      {ui.panelOpen && <VillagePanel game={game} focus={ui.focusBuilding} />}
      {ui.academyOpen && <AcademyPanel game={game} />}
      {ui.questLogOpen && <QuestLogModal game={game} />}
      {ui.testModalOpen && <TestModal />}
      {ui.npcModal && <NpcModal npcId={ui.npcModal} game={game} />}
      {ui.farmModal !== null && <FarmModal plotId={ui.farmModal} game={game} />}
      {ui.lockModal && <ZoneLockModal zoneId={ui.lockModal} game={game} />}
      {ui.offlineReport && <OfflineModal report={ui.offlineReport} />}
      {ui.dialog && <Dialogue kind={ui.dialog} game={game} />}
      <AdOverlay />
    </div>
  );
}
