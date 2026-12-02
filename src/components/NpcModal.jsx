import { useState } from 'react';
import {
  BLACKSMITH_QUESTS, ELEMENT_SEALS, FARM_ICONS, HUNTER_QUESTS, ORACLE_SPELL_QUEST, RESOURCES, VILLAGERS,
} from '../game/data.js';
import {
  advanceBlacksmithQuest, advanceHunterQuest, buyBarricadeKit, buyBlacksmithUpgrade, canAfford, closeNpc,
  completeNpcOrder, completeOracleSpellQuest, getRumorText, giftNpc,
} from '../game/store.js';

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

export default function NpcModal({ npcId, game }) {
  const [branch, setBranch] = useState('greet'); // 'greet' | 'question' | 'legend' | 'quest' | 'rumor' | 'trade'
  const [rumor, setRumor] = useState(null);
  const npc = VILLAGERS[npcId];
  if (!npc) return null;

  const trust = game.trust?.[npcId] ?? 50;
  const lowTrust = trust < 30;
  const canRumor = trust >= 50;

  const bsStep = game.quests?.blacksmithStep || 0;
  const bsQuest = npcId === 'blacksmith' ? BLACKSMITH_QUESTS[bsStep] : null;
  const bsShopOpen = npcId === 'blacksmith' && bsStep >= 3;

  const hnStep = game.quests?.hunterStep || 0;
  const hnQuest = npcId === 'hunter' ? HUNTER_QUESTS[hnStep] : null;

  const showOracleQuest = npcId === 'oracle' && !game.quests?.oracleSpellDone;
  const kills = game.stats?.forestKills || 0;
  const upgradeCost = { gold: 35 + (game.weaponBonus || 0) * 3, ore: 8 };
  const barricadeCost = { wood: 20, ore: 5, gold: 15 };

  const activeText =
    branch === 'question'
      ? npc.question
      : branch === 'legend'
      ? npc.legend
      : branch === 'rumor'
      ? rumor || getRumorText(npcId)
      : lowTrust
      ? npc.coldGreeting
      : npc.greeting;

  return (
    <div className="overlay" onPointerDown={(e) => e.target === e.currentTarget && closeNpc()}>
      <section className="panel npc-panel" role="dialog" aria-label={npc.name}>
        <header className="panel-head">
          <div className="panel-title">
            <img src={npc.image} alt="" className="px panel-icon" />
            <div>
              <h2>{npc.name}</h2>
              <small className="npc-sub">{npc.title}</small>
            </div>
          </div>
          <div className="trust-pill" title="NPC Güven Puanı (0-100)">
            <img src={FARM_ICONS.heart} alt="Güven" className="px" />
            <div>
              <b>{trust}/100</b>
              <div className="trust-bar"><div style={{ width: `${trust}%` }} className={lowTrust ? 'low' : ''} /></div>
            </div>
          </div>
          <button className="btn icon" onClick={closeNpc} aria-label="Kapat">✕</button>
        </header>

        <div className="panel-scroll">
          <div className="npc-hero">
            <img src={npc.image} alt={npc.name} className="px npc-sprite" />
            <div>
              <p className="npc-quote">&ldquo;{activeText}&rdquo;</p>
              <div className="npc-actions-row">
                <button className={`btn small ${branch === 'question' ? 'btn-ember' : ''}`} onClick={() => setBranch('question')}>
                  🔍 Sorgula
                </button>
                <button className={`btn small ${branch === 'quest' ? 'btn-ember' : ''}`} onClick={() => setBranch('quest')}>
                  🤝 Yardım / Görevler
                </button>
                <button className={`btn small ${branch === 'legend' ? 'btn-ember' : ''}`} onClick={() => setBranch('legend')}>
                  📖 Eski Efsaneyi Sor
                </button>
                <button
                  className={`btn small btn-arcane ${branch === 'rumor' ? 'active' : ''}`}
                  disabled={!canRumor}
                  onClick={() => { setRumor(getRumorText(npcId)); setBranch('rumor'); }}
                >
                  🔮 Söylenti / Tüyo {canRumor ? '' : '(50+)'}
                </button>
                <button className={`btn small ${branch === 'trade' ? 'btn-green' : ''}`} onClick={() => setBranch('trade')}>
                  ⚖️ Ticaret Yap
                </button>
              </div>
              <div className="npc-actions-row" style={{ marginTop: 6 }}>
                <button className="btn small ghost" disabled={!canAfford({ potions: 1 }, game.resources)} onClick={() => giftNpc(npcId, 'potion')}>
                  🎁 İksir Hediye (+8 Güven)
                </button>
                <button className="btn small ghost" disabled={!canAfford({ gold: 15 }, game.resources)} onClick={() => giftNpc(npcId, 'gold')}>
                  🪙 15 Altın Hediye (+6 Güven)
                </button>
              </div>
            </div>
          </div>

          {/* Görevler Sekmesi (veya varsayılan açılışta aktif ana görev varsa görünür) */}
          {(branch === 'quest' || branch === 'greet') && (
            <>
              {bsQuest && (
                <>
                  <h4 className="section-title">❗ Demirci Görev Zinciri ({bsStep + 1}/3)</h4>
                  <article className="craft-card auto-on">
                    <div className="craft-head"><h3>{bsQuest.title}</h3></div>
                    <p className="desc">&ldquo;{bsQuest.dialog}&rdquo;</p>
                    <div className="up-row">
                      {bsQuest.needForestKills && (
                        <span className={`cost ${kills >= bsQuest.needForestKills ? 'ok' : 'missing'}`}>
                          ⚔️ Orman Düşmanı Avı: {kills}/{bsQuest.needForestKills}
                        </span>
                      )}
                      {bsQuest.cost && <CostChips cost={bsQuest.cost} resources={game.resources} />}
                    </div>
                    <button
                      className="btn btn-ember wide"
                      disabled={(bsQuest.needForestKills && kills < bsQuest.needForestKills) || (bsQuest.cost && !canAfford(bsQuest.cost, game.resources))}
                      onClick={advanceBlacksmithQuest}
                    >
                      ⚒️ {bsQuest.buttonLabel}
                    </button>
                  </article>
                </>
              )}

              {hnQuest && (
                <>
                  <h4 className="section-title">❗ Orman Avcısı Görevleri ({hnStep + 1}/2)</h4>
                  <article className="craft-card auto-on">
                    <div className="craft-head"><h3>{hnQuest.title}</h3></div>
                    <p className="desc">&ldquo;{hnQuest.dialog}&rdquo;</p>
                    <div className="up-row">
                      {hnQuest.needForestKills && (
                        <span className={`cost ${kills >= hnQuest.needForestKills ? 'ok' : 'missing'}`}>
                          ⚔️ Orman Düşmanı Avı: {kills}/{hnQuest.needForestKills}
                        </span>
                      )}
                      {hnQuest.cost && <CostChips cost={hnQuest.cost} resources={game.resources} />}
                    </div>
                    <button
                      className="btn btn-ember wide"
                      disabled={(hnQuest.needForestKills && kills < hnQuest.needForestKills) || (hnQuest.cost && !canAfford(hnQuest.cost, game.resources))}
                      onClick={advanceHunterQuest}
                    >
                      🏹 {hnQuest.buttonLabel}
                    </button>
                  </article>
                </>
              )}

              {showOracleQuest && (
                <>
                  <h4 className="section-title">❗ Kadim Ateş Mührü Görevi</h4>
                  <article className="craft-card auto-on">
                    <div className="craft-head"><h3>{ORACLE_SPELL_QUEST.title}</h3></div>
                    <p className="desc">&ldquo;{ORACLE_SPELL_QUEST.dialog}&rdquo;</p>
                    <div className="up-row">
                      <span className={`cost ${(game.buildings.mage_academy || 0) >= 1 ? 'ok' : 'missing'}`}>
                        🏛 Büyücü Akademisi Sv.{game.buildings.mage_academy || 0}/1
                      </span>
                      <CostChips cost={ORACLE_SPELL_QUEST.cost} resources={game.resources} />
                    </div>
                    <button
                      className="btn btn-arcane wide"
                      disabled={(game.buildings.mage_academy || 0) < 1 || !canAfford(ORACLE_SPELL_QUEST.cost, game.resources)}
                      onClick={completeOracleSpellQuest}
                    >
                      🔥 {ORACLE_SPELL_QUEST.buttonLabel}
                    </button>
                  </article>
                </>
              )}

              {npcId === 'fisherman' && !game.seals?.water && (
                <div className="rumor-box" style={{ borderColor: ELEMENT_SEALS.water.hex }}>
                  💧 <b>Su Mührü Görevi:</b> {ELEMENT_SEALS.water.reqText} (İskelenin hemen kuzeyindeki parlayan Su Mührüne yaklaşıp E&apos;ye bas!)
                </div>
              )}

              {npcId === 'alchemist' && !game.seals?.air && (
                <div className="rumor-box" style={{ borderColor: ELEMENT_SEALS.air.hex }}>
                  🌪 <b>Hava Mührü Görevi:</b> {ELEMENT_SEALS.air.reqText} (Bataklık kulübesinin yakınındaki Hava Mührüne yaklaşıp E&apos;ye bas!)
                </div>
              )}
            </>
          )}

          {/* Ticaret / Dükkan Sekmesi */}
          {branch === 'trade' && (
            lowTrust ? (
              <div className="lock-status blocked" style={{ marginTop: 14 }}>
                💔 Güven puanın 30&apos;un altında! Ticaret ve dükkan kapalı. Hediye vererek veya ana görevleri tamamlayarak güven kazan.
              </div>
            ) : (
              <>
                {bsShopOpen && (
                  <>
                    <h4 className="section-title">⚒️ Demirci Dükkanı</h4>
                    <div className="craft-grid">
                      <article className="craft-card">
                        <div className="craft-head"><h3>Silah Bileme (+8 Hasar)</h3><span className="bcard-zone">Bonus: +{game.weaponBonus || 0}</span></div>
                        <p className="desc">Tüm yakın dövüş ve büyü saldırılarını kalıcı olarak güçlendirir.</p>
                        <div className="up-row"><CostChips cost={upgradeCost} resources={game.resources} /></div>
                        <button className="btn btn-ember wide" disabled={!canAfford(upgradeCost, game.resources)} onClick={buyBlacksmithUpgrade}>
                          ⚒️ Silahı Bile (+8 Hasar)
                        </button>
                      </article>
                      <article className="craft-card">
                        <div className="craft-head"><h3>Barikat Malzemesi</h3><span className="bcard-zone">Stok: {game.barricadeKits || 0}</span></div>
                        <p className="desc">Köy savunma barikatları için güçlendirilmiş kereste ve demir çivi.</p>
                        <div className="up-row"><CostChips cost={barricadeCost} resources={game.resources} /></div>
                        <button className="btn btn-green wide" disabled={!canAfford(barricadeCost, game.resources)} onClick={buyBarricadeKit}>
                          🛡 Barikat Malzemesi Al
                        </button>
                      </article>
                    </div>
                  </>
                )}

                <h4 className="section-title">Tekrarlanabilir Siparişler (+5 Güven)</h4>
                <div className="craft-grid">
                  {npc.orders.map((o) => {
                    const ok = canAfford(o.cost, game.resources);
                    return (
                      <article key={o.id} className="craft-card">
                        <div className="craft-head"><h3>{o.name}</h3></div>
                        <div className="craft-io">
                          <CostChips cost={o.cost} resources={game.resources} />
                          <span className="craft-arrow">➜</span>
                          <div className="cost-list">
                            {Object.entries(o.gives).map(([k, v]) => (
                              <span key={k} className="cost gain" title={RESOURCES[k].name}>
                                <img src={RESOURCES[k].icon} alt="" className="px" />
                                +{v}
                              </span>
                            ))}
                          </div>
                        </div>
                        <button className="btn btn-ember wide" disabled={!ok} onClick={() => completeNpcOrder(npc.id, o.id)}>
                          {ok ? '🤝 Siparişi Teslim Et' : 'Yetersiz Kaynak'}
                        </button>
                      </article>
                    );
                  })}
                </div>
              </>
            )
          )}
        </div>
      </section>
    </div>
  );
}
