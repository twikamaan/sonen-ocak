import {
  closeTestModal, resetGame, testAddResources, testFullUnlock, testGrowFarms, testStartNightRaid,
} from '../game/store.js';

export default function TestModal() {
  return (
    <div className="overlay" onClick={closeTestModal}>
      <section className="panel test-panel" onClick={(e) => e.stopPropagation()}>
        <div className="panel-head">
          <h2>🛠️ Test / Geliştirici Menüsü</h2>
          <button className="btn small ghost" onClick={closeTestModal}>✕</button>
        </div>

        <div className="panel-body">
          <p className="muted" style={{ marginTop: 0 }}>
            Oyunun tüm bölgelerini, 4 Element büyüsünü, silahlarını, tarımını ve Gece Baskınlarını tek tıkla test et:
          </p>

          <div className="test-grid">
            <button className="btn test-btn test-unlock" onClick={testFullUnlock}>
              <strong>🔓 Her Şeyi Aç (Full Unlock)</strong>
              <small>5 bölge + Zindan, 3 silah, 4 Element Büyüsü &amp; Mühür, Sönen Ocak Sv.5 ve tüm dükkanlar.</small>
            </button>

            <button className="btn test-btn test-res" onClick={testAddResources}>
              <strong>💰 +500 Tüm Kaynaklar</strong>
              <small>Ot, Odun, Rün, İksir, Kutsal Alev, Maden, Mana, Altın ve Kadim Parşömen (+500).</small>
            </button>

            <button className="btn test-btn test-farm" onClick={testGrowFarms}>
              <strong>⚡ Tarlaları Anında Büyüt</strong>
              <small>Ekili tüm tarlaları hemen hasada hazırlar (hepsi boşsa 6 tarlayı hazır ekili yapar).</small>
            </button>

            <button className="btn test-btn test-raid" onClick={testStartNightRaid}>
              <strong>🌙 Gece / Baskın Başlat</strong>
              <small>Merkez Meydan&apos;da gece atmosferini açar ve anında bir Gece Baskını dalgası başlatır.</small>
            </button>

            <button className="btn test-btn danger" onClick={resetGame}>
              <strong>🔄 Oyunu Sıfırla (Normal Başlangıç)</strong>
              <small>Kayıtlı ilerlemeyi siler ve oyunu en baştan temiz olarak başlatır.</small>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
