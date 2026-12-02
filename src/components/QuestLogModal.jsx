import { ELEMENT_SEALS, MAIN_QUESTS, RESOURCES } from '../game/data.js';
import { claimMainQuest, closeQuestLog, isQuestComplete, triggerNightRaid } from '../game/store.js';

export default function QuestLogModal({ game }) {
  const claimed = game.story?.claimedQuests || [];
  const chapters = [1, 2, 3, 4];
  const canRaid = (game.buildings?.wooden_barricade || 0) >= 1 && (game.buildings?.watchtower || 0) >= 1;

  return (
    <div className="overlay" onPointerDown={(e) => e.target === e.currentTarget && closeQuestLog()}>
      <section className="panel" role="dialog" aria-label="Görev Günlüğü">
        <header className="panel-head">
          <h2>📜 Dört Mührün Çöküşü (Görev Günlüğü)</h2>
          <button className="btn icon" onClick={closeQuestLog} aria-label="Kapat">✕</button>
        </header>

        <div className="panel-scroll">
          <div className="academy-bar" style={{ borderColor: '#8a6a44' }}>
            <span>
              <b>Dört Kadim Element Mührü:</b>{' '}
              {Object.values(ELEMENT_SEALS).map((s) => (
                <span key={s.id} style={{ color: game.seals?.[s.id] ? s.hex : '#8b8070', marginRight: 10 }}>
                  {game.seals?.[s.id] ? '✅' : '🔒'} {s.name}
                </span>
              ))}
            </span>
          </div>
          {game.story?.endlessMode && (
            <div className="academy-bar" style={{ borderColor: '#ffd36b' }}>
              <span>🏆 <b>Sonsuz Ustalık Modu Etkin!</b> Ocak Sv.25&apos;e kadar yükseltilebilir ve yüksek zorluklu Gece Baskınları başlatılabilir.</span>
            </div>
          )}

          {canRaid && (
            <div className="raid-banner">
              <div>
                <b>🌙 Gece Baskını Savunması (Zorluk Sv.{game.raidLevel || 1})</b>
                <small>Savunma binaların hazır! Baskını başlatıp Sönen Ocak&apos;ı koru, büyük ödül kazan.</small>
              </div>
              <button className="btn btn-ember" onClick={triggerNightRaid}>
                ⚔️ Baskını Başlat
              </button>
            </div>
          )}

          {chapters.map((ch) => {
            const list = MAIN_QUESTS.filter((q) => q.chapter === ch);
            return (
              <div key={ch} className="quest-chapter">
                <h4 className="section-title">{list[0].chapterTitle}</h4>
                <div className="quest-list">
                  {list.map((q) => {
                    const idx = MAIN_QUESTS.findIndex((x) => x.id === q.id);
                    const prevDone = idx === 0 || claimed.includes(MAIN_QUESTS[idx - 1].id);
                    const done = claimed.includes(q.id);
                    const ready = !done && prevDone && isQuestComplete(q.id, game);
                    const locked = !done && !prevDone;

                    return (
                      <article key={q.id} className={`quest-card ${done ? 'done' : ready ? 'ready' : locked ? 'locked' : 'active'}`}>
                        <div className="quest-main">
                          <div className="bcard-head">
                            <h3>{done ? '✅' : ready ? '🎁' : locked ? '🔒' : '🔥'} {q.title}</h3>
                            <span className="bcard-zone">
                              {done ? 'Tamamlandı' : ready ? 'Ödül Hazır!' : locked ? 'Kilitli' : 'Aktif'}
                            </span>
                          </div>
                          <p className="desc">{q.desc}</p>
                          <p className="hint" style={{ color: '#d8e6b5', marginTop: 4 }}>✨ {q.unlockNote}</p>
                          <div className="cost-list" style={{ marginTop: 6 }}>
                            {Object.entries(q.reward).map(([k, v]) => (
                              <span key={k} className="cost gain">
                                <img src={RESOURCES[k].icon} alt="" className="px" />
                                +{v} {RESOURCES[k].name}
                              </span>
                            ))}
                          </div>
                        </div>
                        {ready && (
                          <button className="btn btn-green" onClick={() => claimMainQuest(q.id)}>
                            {q.id === 'q9_finale' ? '✨ Finali Başlat' : '🎁 Ödülü Al'}
                          </button>
                        )}
                      </article>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
