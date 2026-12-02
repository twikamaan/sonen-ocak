import { RESOURCES, ZONE_LOCKS, ZONES } from '../game/data.js';
import { checkZoneLockStatus, closeLockModal, unlockZone } from '../game/store.js';

export default function ZoneLockModal({ zoneId, game }) {
  const lock = ZONE_LOCKS[zoneId];
  const zone = ZONES[zoneId];
  if (!lock || !zone) return null;

  const status = checkZoneLockStatus(zoneId, game);

  return (
    <div className="overlay" onPointerDown={(e) => e.target === e.currentTarget && closeLockModal()}>
      <section className="panel lock-panel" role="dialog" aria-label={lock.name}>
        <header className="panel-head">
          <h2>🔒 {lock.name}</h2>
          <button className="btn icon" onClick={closeLockModal} aria-label="Kapat">✕</button>
        </header>

        <div className="panel-scroll">
          <div className="npc-hero">
            <img src={lock.image} alt={lock.name} className="px npc-sprite" />
            <div>
              <h3 className="lock-zone-title" style={{ color: zone.color }}>{zone.name}</h3>
              <p className="desc" style={{ marginTop: 4 }}>{lock.requirementText}</p>
            </div>
          </div>

          {lock.cost && (
            <div className="up-row" style={{ marginTop: 12 }}>
              <span className="label">Tamir Maliyeti:</span>
              <div className="cost-list">
                {Object.entries(lock.cost).map(([k, v]) => (
                  <span key={k} className={`cost ${game.resources[k] >= v ? 'ok' : 'missing'}`}>
                    <img src={RESOURCES[k].icon} alt="" className="px" />
                    {v} {RESOURCES[k].name}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className={`lock-status ${status.ok ? 'ready' : 'blocked'}`}>
            {status.ok ? '✅ Tüm şartlar sağlandı! Geçidi açabilirsin.' : `🔒 Eksik: ${status.missing}`}
          </div>

          <button
            className="btn btn-ember wide"
            disabled={!status.ok}
            onClick={() => unlockZone(zoneId)}
          >
            {status.ok ? `🔓 ${lock.actionLabel}` : 'Şartlar Henüz Sağlanmadı'}
          </button>
        </div>
      </section>
    </div>
  );
}
