import { useEffect, useState } from 'react';
import { APPRENTICE_ICON, LOGO, PATHS, RESOURCES, RESOURCE_KEYS } from '../game/data.js';
import {
  getActiveMainQuest, hasClaimableQuest, openAcademy, openPanel, openQuestLog, openTestModal, productionPerMin, resetGame,
} from '../game/store.js';
import { sound } from '../game/sound.js';

export function fmt(n) {
  const v = Math.floor(n);
  if (v >= 100000) return `${(v / 1000).toFixed(0)}B`;
  if (v >= 10000) return `${(v / 1000).toFixed(1)}B`;
  return String(v);
}
export function fmtRate(r) {
  if (r === 0) return '0';
  return r >= 10 ? r.toFixed(0) : r.toFixed(1);
}

export default function HUD({ game }) {
  const [confirmReset, setConfirmReset] = useState(false);
  const [muted, setMuted] = useState(() => sound.isMuted());
  useEffect(() => sound.subscribe(setMuted), []);

  const rates = productionPerMin(game);
  const path = game.story.path ? PATHS[game.story.path] : null;
  const activeQuest = getActiveMainQuest(game);
  const claimable = hasClaimableQuest(game);

  let quest;
  if (!game.story.introSeen) quest = null;
  else if (game.story.endlessMode) quest = '🏆 Sonsuz Ustalık Modu · Köy efsaneleşti!';
  else if (activeQuest) quest = `${claimable ? '🎁 Ödül Hazır: ' : '📜 '}${activeQuest.title} — ${activeQuest.desc}`;
  else quest = 'Köy yeniden canlandı. Ocak gururla yanıyor!';

  return (
    <header className="hud">
      <div className="hud-row">
        <div className="hud-brand">
          <img src={LOGO} alt="" className="px" />
          <span>Sönen Ocak</span>
        </div>
        <div className="hud-resources">
          {RESOURCE_KEYS.map((k) => (
            <div className="res" key={k} title={`${RESOURCES[k].name}: +${fmtRate(rates[k])}/dk`}>
              <img src={RESOURCES[k].icon} alt={RESOURCES[k].name} className="px" />
              <div className="res-text">
                <b>{fmt(game.resources[k])}</b>
                <small>+{fmtRate(rates[k])}/dk</small>
              </div>
            </div>
          ))}
        </div>
        <div className="hud-actions">
          {path && (
            <span className={`badge badge-${game.story.path}`} title={path.desc}>
              {path.badge} {path.name}
            </span>
          )}
          <button className={`btn ${claimable ? 'btn-green' : ''}`} onClick={() => openQuestLog()} title="Görev Günlüğü (J)">
            📜 Görevler {claimable && <span className="notif-dot" />}
          </button>
          <button className="btn btn-arcane hud-btn-icon" onClick={() => openAcademy()}>
            <img src={APPRENTICE_ICON} alt="" className="px" />
            <span>Akademi</span>
          </button>
          <button className="btn btn-ember" onClick={() => openPanel()}>
            🏛 Köy Yönetimi
          </button>
          <button className="btn small btn-test" onClick={() => openTestModal()} title="Test / Geliştirici Menüsü">
            🛠️ TEST
          </button>
          <button className="btn small" onClick={() => sound.toggleMute()} title={muted ? 'Sesi Aç' : 'Sesi Kapat'}>
            {muted ? '🔇' : '🔊'}
          </button>
          {!confirmReset ? (
            <button className="btn small ghost" onClick={() => setConfirmReset(true)} title="Yeni Oyun / İlerlemeyi Sıfırla">
              ↺ Sıfırla
            </button>
          ) : (
            <span className="hud-reset-confirm">
              <button className="btn small danger" onClick={() => { setConfirmReset(false); resetGame(); }}>
                Sıfırla!
              </button>
              <button className="btn small ghost" onClick={() => setConfirmReset(false)}>✕</button>
            </span>
          )}
        </div>
      </div>
      {quest && <div className="quest">{quest}{game.construction && ' · ⚒ inşaat sürüyor'}</div>}
    </header>
  );
}
