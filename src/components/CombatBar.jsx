import { useEffect, useState } from 'react';
import { COMBAT_ICONS, ELEMENT_KEYS, ELEMENTAL_SPELLS, RESOURCES } from '../game/data.js';
import { events, getMeleeStats } from '../game/store.js';

export default function CombatBar({ game, isTouch = false }) {
  const [st, setSt] = useState({
    inDungeon: game.currentZone === 'dungeon',
    hp: 100,
    maxHp: 100,
    mana: 100,
    maxMana: 100,
    cds: { fire: 0, water: 0, earth: 0, air: 0 },
    boss: null,
  });

  useEffect(() => events.on('combatState', setSt), []);

  const { weapon, damage } = getMeleeStats(game);
  const hpPct = Math.max(0, Math.min(100, (st.hp / st.maxHp) * 100));
  const manaPct = Math.max(0, Math.min(100, (st.mana / st.maxMana) * 100));
  const potions = Math.floor(game.resources.potions || 0);

  return (
    <>
      {st.boss && (
        <div className="boss-bar">
          <div className="boss-head">
            <span>☠ BOSS: {st.boss.name}</span>
            <b>{st.boss.hp} / {st.boss.maxHp}</b>
          </div>
          <div className="boss-track">
            <div className="boss-fill" style={{ width: `${(st.boss.hp / st.boss.maxHp) * 100}%` }} />
          </div>
        </div>
      )}

      <div className={`combat-bar ${isTouch ? 'touch-mode' : ''}`}>
        <div className="vitals-row">
          <div className="hp-box">
            <img src={COMBAT_ICONS.hp} alt="Can" className="px" />
            <div className="hp-track">
              <div className="hp-fill" style={{ width: `${hpPct}%` }} />
              <span>{st.hp} / {st.maxHp} HP</span>
            </div>
          </div>
          <div className="mana-box">
            <img src={RESOURCES.mana.icon} alt="Mana" className="px" />
            <div className="mana-track">
              <div className="mana-fill" style={{ width: `${manaPct}%` }} />
              <span>{st.mana} / {st.maxMana} MP</span>
            </div>
          </div>
        </div>

        {!isTouch && (
        <div className="spell-row">
          <button
            className="spell-btn"
            onPointerDown={(e) => { e.preventDefault(); events.emit('meleeAttack'); }}
            title={`${weapon.name} ile Saldır (${damage} Hasar · Tuş: F / Boşluk)`}
          >
            <kbd>F</kbd>
            <img src={weapon.image} alt={weapon.name} className="px" />
            <span>Vur ({damage})</span>
          </button>

          {ELEMENT_KEYS.map((el, idx) => {
            const def = ELEMENTAL_SPELLS[el];
            const open = !!game.unlockedSpells?.[el];
            const cd = st.cds?.[el] || 0;
            const noMana = st.mana < def.mana;
            return (
              <button
                key={el}
                className={`spell-btn ${!open || cd > 0 || noMana ? 'cd' : ''}`}
                style={open ? { borderColor: def.color } : undefined}
                onPointerDown={(e) => { e.preventDefault(); events.emit('castSpell', idx + 1); }}
                title={open ? `${def.name} (${def.mana} MP · Tuş: ${idx + 1})` : `Kilitli: ${def.unlockHint}`}
              >
                <kbd>{idx + 1}</kbd>
                <img src={def.icon} alt={def.name} className="px" />
                <span>{open ? def.name.split(' ')[0] : '🔒'}</span>
                {open && cd > 0 && <em className="cd-tag">{(cd / 1000).toFixed(1)}s</em>}
                {open && cd <= 0 && <em className="mp-tag">{def.mana}</em>}
              </button>
            );
          })}

          <button
            className={`spell-btn ${potions < 1 ? 'cd' : ''}`}
            onPointerDown={(e) => { e.preventDefault(); events.emit('castSpell', 'heal'); }}
            title="Şifa İksiri İç (+50 HP, Tuş: Q)"
          >
            <kbd>Q</kbd>
            <img src={COMBAT_ICONS.potion} alt="Şifa İksiri" className="px" />
            <span>İksir ({potions})</span>
          </button>
        </div>
        )}
      </div>
    </>
  );
}
