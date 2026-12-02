import { useEffect, useRef, useState } from 'react';
import { BREW_RECIPE, BUILDINGS, BUILDING_KEYS, PATHS, RESOURCES, RESOURCE_KEYS, WEAPON_KEYS, WEAPONS, ZONES } from '../game/data.js';
import {
  brewPotion, buildingProductionAt, canAfford, closePanel, craftWeapon, equipWeapon, maxLevel, productionPerMin,
  resetGame, startUpgrade, toast, upgradeCost, upgradeTimeMs,
} from '../game/store.js';
import { fmt, fmtRate } from './HUD.jsx';
import CraftingTab from './CraftingTab.jsx';

function CostList({ cost, resources }) {
  return (
    <div className="cost-list">
      {Object.entries(cost).map(([k, v]) => (
        <span key={k} className={`cost ${resources[k] >= v ? 'ok' : 'missing'}`} title={RESOURCES[k].name}>
          <img src={RESOURCES[k].icon} alt="" className="px" />
          {v}
        </span>
      ))}
    </div>
  );
}

function fmtTime(ms) {
  const s = Math.ceil(ms / 1000);
  if (s < 60) return `${s}sn`;
  const m = Math.floor(s / 60);
  return `${m}dk ${s % 60}sn`;
}

function BuildingCard({ id, game, highlighted }) {
  const def = BUILDINGS[id];
  const lvl = game.buildings[id];
  const cost = upgradeCost(id, lvl);
  const affordable = canAfford(cost, game.resources);
  const cap = maxLevel(id, game);
  const busy = !!game.construction;
  const isBuilding = game.construction?.key === id;
  const now = buildingProductionAt(id, lvl, game);
  const next = buildingProductionAt(id, lvl + 1, game);
  const ref = useRef(null);

  useEffect(() => {
    if (highlighted) ref.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [highlighted]);

  let reason = null;
  if (isBuilding) reason = 'İnşa ediliyor…';
  else if (busy) reason = 'Başka inşaat sürüyor';
  else if (lvl >= cap) reason = def.isCore ? 'Azami seviye' : `Önce Sönen Ocak Sv.${lvl + 1} olmalı`;
  else if (!affordable) reason = 'Yetersiz kaynak';

  const onUpgrade = () => {
    const r = startUpgrade(id);
    if (!r.ok) toast(r.reason);
    else toast(`${def.name} için inşaat başladı`, def.image);
  };

  let progress = null;
  if (isBuilding) {
    const c = game.construction;
    const pct = Math.min(100, ((Date.now() - c.startedAt) / (c.endsAt - c.startedAt)) * 100);
    progress = (
      <div className="progress">
        <div className="progress-fill" style={{ width: `${pct}%` }} />
        <span>Sv.{c.targetLevel} · {fmtTime(Math.max(0, c.endsAt - Date.now()))}</span>
      </div>
    );
  }

  return (
    <article ref={ref} className={`bcard ${highlighted ? 'highlight' : ''} ${lvl === 0 ? 'unbuilt' : ''}`}>
      <div className="bcard-img">
        <img src={def.image} alt={def.name} className="px" />
        <span className="lvl">{lvl > 0 ? `Sv.${lvl}` : 'Arsa'}</span>
      </div>
      <div className="bcard-body">
        <div className="bcard-head">
          <h3>{def.name}</h3>
          <span className="bcard-zone" style={{ color: ZONES[def.zone]?.color }}>
            {ZONES[def.zone]?.short}
          </span>
        </div>
        <p className="desc">{def.desc}</p>
        <div className="prod">
          {Object.keys(def.produces).map((r) => (
            <div key={r} className="prod-row">
              <img src={RESOURCES[r].icon} alt="" className="px" />
              <span>
                {RESOURCES[r].name}: <b>{fmtRate(now[r])}/dk</b> <small>({(now[r] / 60).toFixed(2)}/sn)</small>
                <span className="arrow"> → {fmtRate(next[r])}/dk</span>
              </span>
            </div>
          ))}
        </div>
        {progress || (
          <>
            <div className="up-row">
              <span className="label">{lvl === 0 ? 'İnşa maliyeti' : `Sv.${lvl + 1} maliyeti`}</span>
              <CostList cost={cost} resources={game.resources} />
              <span className="time">⏳ {fmtTime(upgradeTimeMs(lvl))}</span>
            </div>
            <button className="btn btn-ember wide" disabled={!!reason} onClick={onUpgrade}>
              {reason || (lvl === 0 ? 'İnşa Et' : 'Yükselt')}
            </button>
          </>
        )}
      </div>
    </article>
  );
}

export default function VillagePanel({ game, focus }) {
  const [confirmReset, setConfirmReset] = useState(false);
  const [tab, setTab] = useState('buildings');
  const rates = productionPerMin(game);
  const maxBrew = Math.floor(
    Math.min(...Object.entries(BREW_RECIPE.cost).map(([k, v]) => game.resources[k] / v))
  );
  const path = game.story.path ? PATHS[game.story.path] : null;

  return (
    <div className="overlay" onPointerDown={(e) => e.target === e.currentTarget && closePanel()}>
      <section className="panel" role="dialog" aria-label="Köy Yönetimi">
        <header className="panel-head">
          <h2>🏛 Köy Yönetimi</h2>
          <div className="panel-tabs">
            <button className={`tab ${tab === 'buildings' ? 'active' : ''}`} onClick={() => setTab('buildings')}>
              🏛 Binalar
            </button>
            <button className={`tab ${tab === 'craft' ? 'active' : ''}`} onClick={() => setTab('craft')}>
              ⚗️ Üretim &amp; Ticaret
            </button>
            <button className={`tab ${tab === 'weapons' ? 'active' : ''}`} onClick={() => setTab('weapons')}>
              ⚔️ Silahlar
            </button>
          </div>
          <button className="btn icon" onClick={closePanel} aria-label="Kapat">✕</button>
        </header>

        <div className="panel-scroll">
          {tab === 'craft' ? (
            <CraftingTab game={game} />
          ) : tab === 'weapons' ? (
            <div className="craft-grid">
              {WEAPON_KEYS.map((wId) => {
                const w = WEAPONS[wId];
                const owned = game.ownedWeapons?.includes(wId);
                const equipped = game.equippedWeapon === wId;
                return (
                  <article key={wId} className={`craft-card ${equipped ? 'auto-on' : ''}`}>
                    <div className="hcard-head">
                      <img src={w.image} alt={w.name} className="px hcard-icon" />
                      <div>
                        <h3>{w.name}</h3>
                        <small>
                          Seviye {w.tier} · Yakın Dövüş: <b>{w.meleeDamage + (game.weaponBonus || 0)}</b>
                          {w.spellDamage ? ` · Büyü: ${w.spellDamage + (game.weaponBonus || 0)}` : ''}
                        </small>
                      </div>
                    </div>
                    <p className="desc">{w.desc}</p>
                    {!owned && <p className="hint" style={{ color: '#ffb8a0', marginBottom: 6 }}>🔒 {w.unlockHint}</p>}
                    <button
                      className={`btn ${equipped ? 'btn-green' : 'btn-ember'} wide`}
                      disabled={!owned}
                      onClick={() => equipWeapon(wId)}
                    >
                      {equipped ? '✅ Kuşanıldı' : owned ? '⚔️ Kuşan' : '🔒 Görevle Açılır'}
                    </button>
                  </article>
                );
              })}
            </div>
          ) : (
            <>
          <div className="summary">
            {RESOURCE_KEYS.map((k) => (
              <div key={k} className="sum-item">
                <img src={RESOURCES[k].icon} alt="" className="px" />
                <div>
                  <b>{fmt(game.resources[k])}</b> <span>{RESOURCES[k].name}</span>
                  <small>+{fmtRate(rates[k])}/dk · {(rates[k] / 60).toFixed(2)}/sn</small>
                </div>
              </div>
            ))}
          </div>
          {path && (
            <div className={`path-note badge-${game.story.path}`}>
              {path.badge} <b>{path.name}</b> etkin — {path.desc}
            </div>
          )}

          <h4 className="section-title">Binalar</h4>
          <div className="bgrid">
            {BUILDING_KEYS.map((id) => (
              <BuildingCard key={id} id={id} game={game} highlighted={focus === id} />
            ))}
          </div>

          <h4 className="section-title">İksir Kaynatma</h4>
          <div className="brew">
            <div className="recipe">
              <span className="cost"><img src={RESOURCES.herbs.icon} alt="" className="px" />5</span>
              <span>+</span>
              <span className="cost"><img src={RESOURCES.wood.icon} alt="" className="px" />2</span>
              <span>→</span>
              <span className="cost"><img src={RESOURCES.potions.icon} alt="" className="px big" />1 İksir</span>
            </div>
            <div className="brew-btns">
              <button className="btn btn-green" disabled={maxBrew < 1} onClick={() => brewPotion(1)}>Kaynat ×1</button>
              <button className="btn btn-green" disabled={maxBrew < 5} onClick={() => brewPotion(5)}>×5</button>
              <button className="btn btn-green" disabled={maxBrew < 1} onClick={() => brewPotion(maxBrew)}>Hepsi ({maxBrew})</button>
            </div>
            <p className="hint">İksirler Şifacı Kulübesi yükseltmelerinde kullanılır. Toplam kaynatılan: {game.stats.brewed}</p>
          </div>

          <div className="panel-foot">
            <span className="hint">İlerleme otomatik kaydedilir. Kısayollar: K = panel, Esc = kapat</span>
            {!confirmReset ? (
              <button className="btn small ghost" onClick={() => setConfirmReset(true)}>İlerlemeyi sıfırla</button>
            ) : (
              <span className="confirm">
                Emin misin?
                <button className="btn small danger" onClick={() => resetGame()}>Evet, sıfırla</button>
                <button className="btn small ghost" onClick={() => setConfirmReset(false)}>Vazgeç</button>
              </span>
            )}
          </div>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
