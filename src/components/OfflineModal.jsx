import { LOGO, RESOURCES } from '../game/data.js';
import { claimOfflineReport } from '../game/store.js';

function fmtDuration(ms) {
  const mins = Math.floor(ms / 60000);
  if (mins < 60) return `${mins} dakika`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m > 0 ? `${h} saat ${m} dakika` : `${h} saat`;
}

export default function OfflineModal({ report }) {
  return (
    <div className="overlay">
      <section className="offline-modal" role="dialog" aria-label="Çevrimdışı Kazançlar">
        <img src={LOGO} alt="" className="px offline-logo" />
        <h2>Hoş Geldin!</h2>
        <p className="offline-sub">
          Sen yokken (<b>{fmtDuration(report.elapsedMs)}</b>) köyün, çırakların ve golemlerin boş durmadı:
        </p>
        <div className="offline-grid">
          {Object.entries(report.gains).map(([k, v]) => (
            <div className="offline-item" key={k}>
              <img src={RESOURCES[k].icon} alt="" className="px" />
              <div>
                <b>+{v}</b>
                <small>{RESOURCES[k].name}</small>
              </div>
            </div>
          ))}
        </div>
        <button className="btn btn-ember wide offline-claim" onClick={claimOfflineReport}>
          ✨ Hepsini Topla
        </button>
      </section>
    </div>
  );
}
