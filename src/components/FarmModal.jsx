import { FARM_ICONS, RESOURCES, SEED_KEYS, SEEDS } from '../game/data.js';
import {
  canAfford, closeFarmPlot, harvestPlot, plantSeed, speedUpPlotAd, speedUpPlotMana,
} from '../game/store.js';
import { adService } from '../services/adService.ts';

function fmtRem(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(s / 60);
  return `${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export default function FarmModal({ plotId, game }) {
  const plot = game.farmPlots[plotId];
  if (!plot) return null;

  const now = Date.now();
  const seed = plot.seedId ? SEEDS[plot.seedId] : null;
  const rem = seed ? Math.max(0, plot.readyAt - now) : 0;
  const ready = !!seed && rem <= 0;
  const pct = seed ? Math.min(100, Math.max(0, (1 - rem / seed.growMs) * 100)) : 0;

  const onWatchAd = async () => {
    const res = await adService.showRewardedAd({
      rewardLabel: 'Tarla Büyümesini 15 Dakika Hızlandır',
      durationSec: 3,
    });
    if (res.rewarded) speedUpPlotAd(plotId);
  };

  return (
    <div className="overlay" onPointerDown={(e) => e.target === e.currentTarget && closeFarmPlot()}>
      <section className="panel lock-panel" role="dialog" aria-label="Ekim Tarlası">
        <header className="panel-head">
          <div className="panel-title">
            <img src={FARM_ICONS.seedPouch} alt="" className="px panel-icon" />
            <h2>Ekim Tarlası #{plotId + 1}</h2>
          </div>
          <button className="btn icon" onClick={closeFarmPlot} aria-label="Kapat">✕</button>
        </header>

        <div className="panel-scroll">
          {!seed ? (
            <>
              <p className="desc" style={{ marginBottom: 10 }}>
                Ekmek istediğin tohumu seç. Ürünler gerçek zamanlı büyür; oyundan çıksan bile saat işlemeye devam eder.
              </p>
              <div className="seed-list">
                {SEED_KEYS.map((id) => {
                  const s = SEEDS[id];
                  const free = game.seedStock?.[id] || 0;
                  const ok = free > 0 || canAfford(s.cost, game.resources);
                  return (
                    <article key={id} className="seed-card">
                      <img src={s.image} alt={s.name} className="px seed-img" />
                      <div className="seed-body">
                        <div className="bcard-head">
                          <h3>{s.name}</h3>
                          <span className="bcard-zone">⏳ {Math.round(s.growMs / 60000)} dk</span>
                        </div>
                        <p className="desc">{s.desc}</p>
                        <div className="up-row">
                          {free > 0 ? (
                            <span className="cost gain">🎒 Çantada: {free} Bedava Tohum</span>
                          ) : (
                            <div className="cost-list">
                              {Object.entries(s.cost).map(([k, v]) => (
                                <span key={k} className={`cost ${game.resources[k] >= v ? 'ok' : 'missing'}`}>
                                  <img src={RESOURCES[k].icon} alt="" className="px" />
                                  {v}
                                </span>
                              ))}
                            </div>
                          )}
                          <button className="btn small btn-green" disabled={!ok} onClick={() => plantSeed(plotId, id)}>
                            🌱 Ek
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </>
          ) : ready ? (
            <div className="farm-ready">
              <img src={seed.image} alt={seed.name} className="px farm-big" />
              <h3>{seed.name} Hasada Hazır!</h3>
              <p className="desc">{seed.desc}</p>
              <button className="btn btn-green wide" onClick={() => harvestPlot(plotId)}>
                🌾 Hasat Et
              </button>
            </div>
          ) : (
            <div className="farm-growing">
              <img src={seed.image} alt={seed.name} className="px farm-big" />
              <h3>{seed.name} Büyüyor…</h3>
              <div className="progress" style={{ width: '100%' }}>
                <div className="progress-fill" style={{ width: `${pct}%` }} />
                <span>⏳ Kalan Süre: {fmtRem(rem)}</span>
              </div>
              <div className="speedup-row">
                <button className="btn btn-ember wide speedup-btn" onClick={onWatchAd}>
                  <img src={FARM_ICONS.hourglass} alt="" className="px" />
                  <span>Reklam İzle (-15 Dk Hızlandır)</span>
                </button>
                <button
                  className="btn btn-arcane wide speedup-btn"
                  disabled={!canAfford({ mana: 2 }, game.resources)}
                  onClick={() => speedUpPlotMana(plotId)}
                >
                  <img src={RESOURCES.mana.icon} alt="" className="px" />
                  <span>Kristal ile Anında Büyüt (2 Mana)</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
