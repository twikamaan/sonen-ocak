import { useEffect, useState } from 'react';
import { FARM_ICONS } from '../game/data.js';
import { adService } from '../services/adService.ts';

export default function AdOverlay() {
  const [ad, setAd] = useState(() => adService.getState());
  useEffect(() => adService.subscribe(setAd), []);

  if (!ad) return null;

  const pct = ((ad.totalSec - ad.remainingSec) / ad.totalSec) * 100;

  return (
    <div className="overlay ad-overlay">
      <section className="offline-modal ad-modal" role="dialog" aria-label="Ödüllü Reklam">
        <img src={FARM_ICONS.hourglass} alt="" className="px offline-logo" />
        <small className="ad-tag">ÖDÜLLÜ REKLAM (SİMÜLASYON · ADMOB HAZIR)</small>
        <h2>{ad.rewardLabel}</h2>
        <p className="offline-sub">Ödülünün tanımlanması için lütfen bekle…</p>
        <div className="progress" style={{ marginBottom: 14 }}>
          <div className="progress-fill" style={{ width: `${pct}%` }} />
          <span>{ad.remainingSec} saniye kaldı</span>
        </div>
        <button className="btn small ghost" onClick={() => adService.cancelAd()}>
          İptal Et (Ödül Almadan Kapat)
        </button>
      </section>
    </div>
  );
}
