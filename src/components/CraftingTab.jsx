import { CRAFT_RECIPES, RESOURCES } from '../game/data.js';
import { canAfford, craftRecipe, toggleAutoCraft } from '../game/store.js';

export default function CraftingTab({ game }) {
  const hasApprentice = game.helpers.apprentices >= 1;

  return (
    <div className="craft-wrap">
      <div className="craft-info">
        {hasApprentice ? (
          <span>✨ <b>{game.helpers.apprentices} Çırak Büyücü</b> hazır — "Otomatik Üret" açılan tarifler kaynak oldukça her 4 sn&apos;de bir otomatik işlenir.</span>
        ) : (
          <span>💡 <b>İpucu:</b> Otomatik üretimi açmak için <b>Akademi &amp; Çıraklar</b> panelinden en az 1 Çırak Büyücü yetiştir.</span>
        )}
      </div>

      <div className="craft-grid">
        {CRAFT_RECIPES.map((r) => {
          const ok = canAfford(r.cost, game.resources);
          const auto = !!game.autoCraft[r.id];
          return (
            <article key={r.id} className={`craft-card ${auto ? 'auto-on' : ''}`}>
              <div className="craft-head">
                <h3>{r.name}</h3>
                <button
                  type="button"
                  className={`toggle-btn ${auto ? 'on' : ''}`}
                  onClick={() => toggleAutoCraft(r.id)}
                  title={hasApprentice ? 'Otomatik üretimi aç/kapat' : 'En az 1 Çırak Büyücü gerekir'}
                >
                  <span className="toggle-dot" />
                  Otomatik {auto ? 'Açık' : 'Kapalı'}
                </button>
              </div>
              <p className="desc">{r.desc}</p>
              <div className="craft-io">
                <div className="cost-list">
                  {Object.entries(r.cost).map(([k, v]) => (
                    <span key={k} className={`cost ${game.resources[k] >= v ? 'ok' : 'missing'}`} title={RESOURCES[k].name}>
                      <img src={RESOURCES[k].icon} alt="" className="px" />
                      {v}
                    </span>
                  ))}
                </div>
                <span className="craft-arrow">➜</span>
                <div className="cost-list">
                  {Object.entries(r.gives).map(([k, v]) => (
                    <span key={k} className="cost gain" title={RESOURCES[k].name}>
                      <img src={RESOURCES[k].icon} alt="" className="px" />
                      +{v}
                    </span>
                  ))}
                </div>
              </div>
              <button
                className={`btn ${r.isTrade ? 'btn-ember' : 'btn-green'} wide`}
                disabled={!ok}
                onClick={() => craftRecipe(r.id)}
              >
                {r.isTrade ? '💰 Sat / Takas Et' : '⚗️ Üret'}
              </button>
            </article>
          );
        })}
      </div>
    </div>
  );
}
