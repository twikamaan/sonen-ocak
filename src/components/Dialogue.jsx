import { useEffect, useMemo, useState } from 'react';
import { PATHS, PORTRAITS } from '../game/data.js';
import { choosePath, closeDialog, finishFinale, finishIntro } from '../game/store.js';

// Diyalog senaryoları: her düğüm bir konuşmacı + metin, isteğe bağlı seçenekler
const SCRIPTS = {
  intro: {
    start: 'a',
    nodes: {
      a: { who: 'oracle', text: 'Dur, yolcu… Adımların ormanın sessizliğini bozdu. Ben bu köyün Yaşlı Kâhini, Ateşin Bekçisiyim.', next: 'b' },
      b: { who: 'oracle', text: 'Şu taş halkayı görüyor musun? O, Sönen Ocak. Ama kendi kendine sönmüyor… Kül Tarikatı, vadimizi koruyan Dört Kadim Element Mührünü (Ateş, Toprak, Su ve Hava) parçaladı.', next: 'c' },
      c: { who: 'oracle', text: 'Mühürler çöktükçe Ocak soğuyor, karanlık yaratıklar ormana yayılıyor. Sen şifacının çırağısın, değil mi? Ellerinde otların kokusu var.', next: 'd' },
      d: {
        who: 'healer',
        text: '(Kâhine ne cevap vereceksin?)',
        choices: [
          { text: 'Evet. Ocak için ne gerekiyorsa yaparım!', next: 'brave' },
          { text: 'Ben sadece bir çırağım… Ne yapabilirim ki?', next: 'humble' },
        ],
      },
      brave: { who: 'oracle', text: 'Cesaretin alev kadar parlak. Güzel… buna çok ihtiyacımız olacak.', next: 'e' },
      humble: { who: 'oracle', text: 'Büyük ateşler küçük kıvılcımlardan doğar, çocuk. Korkma; orman sana yol gösterecek.', next: 'e' },
      e: { who: 'oracle', text: 'Ormana gir. Parlayan şifalı otları, mantarları ve devrik kütükleri topla. Köyün binalarını kur ve yükselt.', next: 'f' },
      f: { who: 'oracle', text: 'Görevin şu: Sönen Ocak\'ı 2. seviyeye yükselt. Alev yeniden kükrediğinde sana seçmen gereken yolu göstereceğim.', next: 'end', task: 'Sönen Ocak\'ı Sv.2\'ye yükselt' },
    },
    onEnd: () => finishIntro(),
  },
  path: {
    start: 'a',
    nodes: {
      a: { who: 'oracle', text: 'Hissediyor musun? Sönen Ocak yeniden kükrüyor! Ruhlar uyandı ve senden bir karar bekliyor.', next: 'b' },
      b: { who: 'oracle', text: 'Alev iki yol bilir. Işık Yolu şifa ve bereket getirir. Gölge Yolu ise kadim rünlerin ve derin ormanın gücünü.', next: 'c' },
      c: {
        who: 'healer',
        text: '(Hangi yolu seçeceksin? Bu seçim kalıcıdır.)',
        choices: [
          { text: `${PATHS.light.badge} Işık Yolu`, sub: PATHS.light.desc, next: 'light', action: () => choosePath('light'), cls: 'light' },
          { text: `${PATHS.shadow.badge} Gölge Yolu`, sub: PATHS.shadow.desc, next: 'shadow', action: () => choosePath('shadow'), cls: 'shadow' },
        ],
      },
      light: { who: 'oracle', text: 'Işık Yolu… Güneşin ve şifanın izinden yürüyeceksin. Otlar senin için daha gür bitecek. Köy sana minnettar.', next: 'end' },
      shadow: { who: 'oracle', text: 'Gölge Yolu… Karanlık kötü değildir, çocuk; yalnızca derindir. Rünler artık senin sesini duyuyor.', next: 'end' },
    },
    onEnd: () => closeDialog(),
  },
  finaleLight: {
    start: 'a',
    nodes: {
      a: { who: 'oracle', text: 'Başardın, genç şifacı… Yozlaşmış Muhafız düştü ve Kadim Emanet köyümüze geri döndü.', next: 'b' },
      b: { who: 'oracle', text: 'Seçtiğin Işık Yolu, Sönen Ocak\'ı altın bir güneş gibi yeniden alevlendirdi. Ormanın karanlığı artık bu meydandan çekiliyor.', next: 'c' },
      c: { who: 'healer', text: 'Bu köy artık kendi ayakları üzerinde duruyor. Ocak bir daha asla sönmeyecek!', next: 'd' },
      d: { who: 'oracle', text: 'Altın Işık Aurası artık köyün üzerinde sonsuza dek parlayacak. Dilersen Sonsuz Ustalık modunda köyü daha da yüceltebilirsin.', next: 'end', task: 'Sonsuz Ustalık Modu Açıldı!' },
    },
    onEnd: () => finishFinale(),
  },
  finaleShadow: {
    start: 'a',
    nodes: {
      a: { who: 'oracle', text: 'Kadim rünler titriyor… Yozlaşmış Muhafız\'ı dize getirdin ve Kadim Emanet\'i ele geçirdin.', next: 'b' },
      b: { who: 'oracle', text: 'Seçtiğin Gölge Yolu, karanlığın derin gücünü köyün koruyucusuna dönüştürdü. Artık gecenin yaratıkları bile Ocağa hürmet ediyor.', next: 'c' },
      c: { who: 'healer', text: 'Gölgeye hükmettik. Köyümüzün rünleri artık kırılmaz!', next: 'd' },
      d: { who: 'oracle', text: 'Mor Gölge Rünleri artık Sönen Ocak\'ı sonsuza dek saracak. Sonsuz Ustalık modunda gücünün sınırlarını zorlayabilirsin.', next: 'end', task: 'Sonsuz Ustalık Modu Açıldı!' },
    },
    onEnd: () => finishFinale(),
  },
};

export default function Dialogue({ kind, game }) {
  const scriptKey = kind === 'finale' ? (game?.story?.path === 'shadow' ? 'finaleShadow' : 'finaleLight') : kind;
  const script = SCRIPTS[scriptKey];
  const [nodeId, setNodeId] = useState(script.start);
  const [shown, setShown] = useState(0);
  const node = script.nodes[nodeId];
  const speaker = PORTRAITS[node.who];
  const full = node.text;
  const done = shown >= full.length;

  useEffect(() => {
    setShown(0);
  }, [nodeId]);

  useEffect(() => {
    if (done) return;
    const t = setTimeout(() => setShown((s) => Math.min(full.length, s + 2)), 28);
    return () => clearTimeout(t);
  }, [shown, done, full]);

  const advance = () => {
    if (!done) return setShown(full.length);
    if (node.choices) return;
    if (node.next === 'end') script.onEnd();
    else setNodeId(node.next);
  };

  const pick = (c) => {
    c.action?.();
    if (c.next === 'end') script.onEnd();
    else setNodeId(c.next);
  };

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === ' ' || e.key === 'Enter' || e.key === 'e' || e.key === 'E') {
        e.preventDefault();
        advance();
      }
      if (node.choices && done && /^[1-9]$/.test(e.key)) {
        const c = node.choices[Number(e.key) - 1];
        if (c) pick(c);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const side = node.who === 'healer' ? 'right' : 'left';
  const portraits = useMemo(() => ['oracle', 'healer'], []);

  return (
    <div className="dialog-overlay">
      <div className="dialog-portraits">
        {portraits.map((p) => (
          <img
            key={p}
            src={PORTRAITS[p].src}
            alt={PORTRAITS[p].name}
            className={`portrait px portrait-${p} ${node.who === p ? 'active' : 'dim'}`}
          />
        ))}
      </div>
      <div className={`dialog-box side-${side}`} onClick={advance}>
        <div className="dialog-name">{speaker.name}</div>
        <p className="dialog-text">{full.slice(0, shown)}</p>
        {node.task && done && <div className="dialog-task">📜 Yeni görev: {node.task}</div>}
        {node.choices && done ? (
          <div className="choices">
            {node.choices.map((c, i) => (
              <button key={i} className={`choice ${c.cls || ''}`} onClick={(e) => { e.stopPropagation(); pick(c); }}>
                <span>{i + 1}. {c.text}</span>
                {c.sub && <small>{c.sub}</small>}
              </button>
            ))}
          </div>
        ) : (
          <div className="dialog-next">{done ? '▼ devam (dokun / Boşluk)' : ''}</div>
        )}
      </div>
    </div>
  );
}
