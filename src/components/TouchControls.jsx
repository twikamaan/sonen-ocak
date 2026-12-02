import { useEffect, useRef, useState } from 'react';
import { COMBAT_ICONS, ELEMENT_KEYS, ELEMENTAL_SPELLS } from '../game/data.js';
import { events, getMeleeStats } from '../game/store.js';
import { queueAction, virtualInput } from '../game/input.js';

function Joystick() {
  const ref = useRef(null);
  const [knob, setKnob] = useState({ x: 0, y: 0, active: false });
  const activeId = useRef(null);

  const update = (e) => {
    const r = ref.current.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    const maxR = r.width * 0.38;
    let dx = e.clientX - cx;
    let dy = e.clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    const nx = dx / maxR;
    const ny = dy / maxR;
    const mag = Math.hypot(nx, ny);
    if (mag < 0.16) {
      virtualInput.dx = 0;
      virtualInput.dy = 0;
    } else {
      virtualInput.dx = nx;
      virtualInput.dy = ny;
    }
    setKnob({ x: dx, y: dy, active: true });
  };

  const end = () => {
    activeId.current = null;
    virtualInput.dx = 0;
    virtualInput.dy = 0;
    setKnob({ x: 0, y: 0, active: false });
  };

  useEffect(() => end, []);

  return (
    <div
      ref={ref}
      className={`joystick ${knob.active ? 'active' : ''}`}
      onPointerDown={(e) => {
        e.preventDefault();
        activeId.current = e.pointerId;
        e.currentTarget.setPointerCapture(e.pointerId);
        update(e);
      }}
      onPointerMove={(e) => activeId.current === e.pointerId && update(e)}
      onPointerUp={end}
      onPointerCancel={end}
      onLostPointerCapture={end}
    >
      <span className="joy-arrow up">▲</span>
      <span className="joy-arrow down">▼</span>
      <span className="joy-arrow left">◀</span>
      <span className="joy-arrow right">▶</span>
      <div
        className="joy-knob"
        style={{ transform: `translate(calc(-50% + ${knob.x}px), calc(-50% + ${knob.y}px))` }}
      />
    </div>
  );
}

// Son etkileşim hedefi ve savaş durumu (bileşen yeniden açıldığında da hatırlansın)
let lastTarget = null;
let lastCombat = { mana: 100, cds: { fire: 0, water: 0, earth: 0, air: 0 } };
events.on('target', (t) => (lastTarget = t));
events.on('combatState', (c) => (lastCombat = c));

export default function TouchControls({ isTouch, game }) {
  const [target, setTarget] = useState(lastTarget);
  const [combat, setCombat] = useState(lastCombat);

  useEffect(() => events.on('target', setTarget), []);
  useEffect(() => events.on('combatState', setCombat), []);

  if (!isTouch) {
    return (
      <div className="kb-hint">
        <b>WASD / Yön tuşları</b> yürü · <b>E / Boşluk</b> topla &amp; etkileş · <b>F</b> saldır · <b>1-4</b> büyü · <b>K</b> köy
        {target && <span className="kb-target"> — {target.kind === 'item' ? `${target.label} topla` : `${target.label}`}</span>}
      </div>
    );
  }

  const { weapon } = getMeleeStats(game);
  const potions = Math.floor(game.resources.potions || 0);

  return (
    <div className="touch">
      <Joystick />

      <div className="touch-pad-right">
        {/* Üst yay: 4 Element Büyüsü + İksir */}
        <div className="touch-spells">
          {ELEMENT_KEYS.map((el, idx) => {
            const def = ELEMENTAL_SPELLS[el];
            const open = !!game.unlockedSpells?.[el];
            const cd = combat.cds?.[el] || 0;
            const noMana = (combat.mana ?? 100) < def.mana;
            return (
              <button
                key={el}
                className={`touch-round spell ${!open || cd > 0 || noMana ? 'cd' : ''}`}
                style={open ? { borderColor: def.color } : undefined}
                onPointerDown={(e) => { e.preventDefault(); events.emit('castSpell', idx + 1); }}
              >
                <img src={def.icon} alt={def.name} className="px" />
                {!open && <em className="t-lock">🔒</em>}
                {open && cd > 0 && <em className="t-cd">{(cd / 1000).toFixed(0)}</em>}
              </button>
            );
          })}
          <button
            className={`touch-round potion ${potions < 1 ? 'cd' : ''}`}
            onPointerDown={(e) => { e.preventDefault(); events.emit('castSpell', 'heal'); }}
          >
            <img src={COMBAT_ICONS.potion} alt="İksir" className="px" />
            <em className="t-cnt">{potions}</em>
          </button>
        </div>

        {/* Alt ana butonlar: Etkileşim (E / Topla) ve Saldırı (Kılıç/Sopa) */}
        <div className="touch-main-btns">
          <button
            className={`touch-round interact ${target ? 'ready' : ''}`}
            onPointerDown={(e) => { e.preventDefault(); queueAction(); }}
          >
            <strong>E</strong>
            <small>{target ? target.label.slice(0, 10) : 'TOPLA'}</small>
          </button>
          <button
            className="touch-round attack"
            onPointerDown={(e) => { e.preventDefault(); events.emit('meleeAttack'); }}
          >
            <img src={weapon.image} alt={weapon.name} className="px" />
            <small>VUR</small>
          </button>
        </div>
      </div>
    </div>
  );
}
