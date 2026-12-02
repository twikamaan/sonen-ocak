import { useState } from 'react';
import { APPRENTICE_ICON, BUILDINGS, ELEMENT_KEYS, ELEMENTAL_SPELLS, HELPER_SPRITES, HELPERS, RESOURCES } from '../game/data.js';
import {
  assignApprentice, assignGolem, assignedApprentices, assignedGolems, canAfford, closeAcademy,
  getElementSpellPower, helperCap, helperCost, openPanel, spellUpgradeCost, trainHelper, upgradeElementSpell,
} from '../game/store.js';
import CraftingTab from './CraftingTab.jsx';

function CostChips({ cost, resources }) {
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

export default function AcademyPanel({ game }) {
  const [tab, setTab] = useState('helpers');
  const cap = helperCap(game);
  const appOwned = game.helpers.apprentices;
  const appUsed = assignedApprentices(game);
  const appFree = appOwned - appUsed;
  const appCost = helperCost('apprentice', game);

  const golOwned = game.helpers.golems;
  const golUsed = assignedGolems(game);
  const golFree = golOwned - golUsed;
  const golCost = helperCost('golem', game);

  const academyLvl = game.buildings.mage_academy || 0;

  return (
    <div className="overlay" onPointerDown={(e) => e.target === e.currentTarget && closeAcademy()}>
      <section className="panel" role="dialog" aria-label="Akademi ve Çıraklar">
        <header className="panel-head">
          <div className="panel-title">
            <img src={APPRENTICE_ICON} alt="" className="px panel-icon" />
            <h2>Akademi &amp; Çıraklar</h2>
          </div>
          <div className="panel-tabs">
            <button className={`tab ${tab === 'helpers' ? 'active' : ''}`} onClick={() => setTab('helpers')}>
              🧙 Çırak &amp; Golem
            </button>
            <button className={`tab ${tab === 'mastery' ? 'active' : ''}`} onClick={() => setTab('mastery')}>
              ✨ Element Ustalığı
            </button>
            <button className={`tab ${tab === 'craft' ? 'active' : ''}`} onClick={() => setTab('craft')}>
              ⚗️ Üretim &amp; Ticaret
            </button>
          </div>
          <button className="btn icon" onClick={closeAcademy} aria-label="Kapat">✕</button>
        </header>

        <div className="panel-scroll">
          {tab === 'craft' ? (
            <CraftingTab game={game} />
          ) : tab === 'mastery' ? (
            <div className="craft-grid">
              {ELEMENT_KEYS.map((el) => {
                const def = ELEMENTAL_SPELLS[el];
                const open = !!game.unlockedSpells?.[el];
                const power = getElementSpellPower(el, game);
                const cost = spellUpgradeCost(el, game);
                const maxed = power.level >= 5;
                return (
                  <article key={el} className={`craft-card ${open ? 'auto-on' : ''}`}>
                    <div className="hcard-head">
                      <img src={def.icon} alt={def.name} className="px hcard-icon" />
                      <div>
                        <h3 style={{ color: def.color }}>{def.element}: {def.name}</h3>
                        <small>
                          {open ? `Sv.${power.level}/5 · Hasar: ${power.damage} · Mana: ${def.mana}` : '🔒 Kilitli'}
                        </small>
                      </div>
                    </div>
                    <p className="desc">{def.desc}</p>
                    {!open ? (
                      <p className="hint" style={{ color: '#ffb8a0' }}>🔒 Açılış: {def.unlockHint}</p>
                    ) : maxed ? (
                      <button className="btn btn-green wide" disabled>⭐ Azami Ustalık (Sv.5)</button>
                    ) : (
                      <>
                        <div className="up-row">
                          <span className="label">Sv.{power.level + 1} maliyeti:</span>
                          <CostChips cost={cost} resources={game.resources} />
                        </div>
                        <button
                          className="btn btn-arcane wide"
                          disabled={!canAfford(cost, game.resources)}
                          onClick={() => upgradeElementSpell(el)}
                        >
                          ✨ Sv.{power.level + 1}&apos;e Yükselt (+%25 Güç)
                        </button>
                      </>
                    )}
                  </article>
                );
              })}
            </div>
          ) : (
            <>
              <div className="academy-bar">
                <span>
                  🏛 Büyücü Akademisi: <b>{academyLvl > 0 ? `Sv.${academyLvl}` : 'İnşa edilmedi'}</b> · Yardımcı Kapasitesi: <b>{cap} Çırak / {cap} Golem</b>
                </span>
                {academyLvl === 0 && (
                  <button className="btn small btn-ember" onClick={() => openPanel('mage_academy')}>
                    Akademi İnşa Et (+2 Kapasite)
                  </button>
                )}
              </div>

              <div className="helper-grid">
                {/* Çırak Büyücü */}
                <article className="hcard">
                  <div className="hcard-head">
                    <img src={HELPER_SPRITES.apprentice} alt="" className="px hcard-icon" />
                    <div>
                      <h3>{HELPERS.apprentice.name}</h3>
                      <small>Sahip: <b>{appOwned}/{cap}</b> · Boşta: <b>{appFree}</b></small>
                    </div>
                  </div>
                  <p className="desc">{HELPERS.apprentice.desc}</p>
                  <div className="up-row">
                    <span className="label">Yetiştirme maliyeti</span>
                    <CostChips cost={appCost} resources={game.resources} />
                  </div>
                  <button
                    className="btn btn-ember wide"
                    disabled={appOwned >= cap || !canAfford(appCost, game.resources)}
                    onClick={() => trainHelper('apprentice')}
                  >
                    {appOwned >= cap ? 'Kapasite Dolu (Akademiyi Yükselt)' : '✨ Çırak Büyücü Yetiştir'}
                  </button>

                  <h4 className="sub-title">Bina Atamaları (+%100 üretim / çırak)</h4>
                  <div className="assign-list">
                    {HELPERS.apprentice.assignableBuildings.map((bKey) => {
                      const bDef = BUILDINGS[bKey];
                      const bLvl = game.buildings[bKey] || 0;
                      const cnt = game.helpers.buildingAssign[bKey] || 0;
                      return (
                        <div className="assign-row" key={bKey}>
                          <img src={bDef.image} alt="" className="px" />
                          <div className="assign-info">
                            <b>{bDef.name}</b>
                            <small>
                              {bLvl > 0 ? `Sv.${bLvl} · +${cnt * 100}% bonus` : 'Henüz inşa edilmedi'}
                            </small>
                          </div>
                          <div className="assign-ctrl">
                            <button className="btn small" disabled={cnt <= 0} onClick={() => assignApprentice(bKey, -1)}>−</button>
                            <span>{cnt}</span>
                            <button className="btn small btn-green" disabled={appFree <= 0 || bLvl <= 0} onClick={() => assignApprentice(bKey, 1)}>+</button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </article>

                {/* Taş Golem */}
                <article className="hcard">
                  <div className="hcard-head">
                    <img src={HELPER_SPRITES.golem} alt="" className="px hcard-icon" />
                    <div>
                      <h3>{HELPERS.golem.name}</h3>
                      <small>Sahip: <b>{golOwned}/{cap}</b> · Boşta: <b>{golFree}</b></small>
                    </div>
                  </div>
                  <p className="desc">{HELPERS.golem.desc}</p>
                  <div className="up-row">
                    <span className="label">Yetiştirme maliyeti</span>
                    <CostChips cost={golCost} resources={game.resources} />
                  </div>
                  <button
                    className="btn btn-ember wide"
                    disabled={golOwned >= cap || !canAfford(golCost, game.resources)}
                    onClick={() => trainHelper('golem')}
                  >
                    {golOwned >= cap ? 'Kapasite Dolu (Akademiyi Yükselt)' : '🪨 Taş Golem Yarat'}
                  </button>

                  <h4 className="sub-title">Bölge Atamaları (otomatik toplama)</h4>
                  <div className="assign-list">
                    {Object.entries(HELPERS.golem.zoneRates).map(([zId, cfg]) => {
                      const cnt = game.helpers.zoneAssign[zId] || 0;
                      const yields = Object.entries(cfg.produces)
                        .map(([rk, rv]) => `+${rv * Math.max(1, cnt)}/dk ${RESOURCES[rk].name}`)
                        .join(' · ');
                      return (
                        <div className="assign-row" key={zId}>
                          <img src={RESOURCES[Object.keys(cfg.produces)[0]].icon} alt="" className="px" />
                          <div className="assign-info">
                            <b>{cfg.name}</b>
                            <small>{cnt > 0 ? yields : `Golem başı: ${yields}`}</small>
                          </div>
                          <div className="assign-ctrl">
                            <button className="btn small" disabled={cnt <= 0} onClick={() => assignGolem(zId, -1)}>−</button>
                            <span>{cnt}</span>
                            <button className="btn small btn-green" disabled={golFree <= 0} onClick={() => assignGolem(zId, 1)}>+</button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </article>
              </div>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
