import { useEffect, useState } from 'react';
import { ZONES } from '../game/data.js';
import { events } from '../game/store.js';

const GRID = [
  { id: 'north', col: 2, row: 1 },
  { id: 'west', col: 1, row: 2 },
  { id: 'center', col: 2, row: 2 },
  { id: 'east', col: 3, row: 2 },
  { id: 'south', col: 2, row: 3 },
];

export default function Minimap({ currentZone, unlockedZones = {} }) {
  const [pos, setPos] = useState({ zone: currentZone || 'center', nx: 0.5, ny: 0.5 });

  useEffect(() => {
    setPos((p) => (p.zone === currentZone ? p : { zone: currentZone || 'center', nx: 0.5, ny: 0.5 }));
  }, [currentZone]);

  useEffect(() => events.on('playerPos', setPos), []);

  const active = ZONES[pos.zone] || ZONES.center;

  return (
    <aside className="minimap" aria-label="Bölge Mini-Haritası">
      <div className="minimap-head" style={{ color: active.color }}>
        <span>{active.short}</span>
        <small>{active.subtitle}</small>
      </div>
      {pos.zone === 'dungeon' ? (
        <div className="mm-dungeon">
          <span>☠ Yeraltı Zindanı</span>
          <small>Güneydeki Rün Portalı ile çık</small>
        </div>
      ) : (
        <div className="minimap-grid">
        <div className="mm-line mm-v" />
        <div className="mm-line mm-h" />
        {GRID.map(({ id, col, row }) => {
          const z = ZONES[id];
          const isHere = pos.zone === id;
          const locked = id !== 'center' && !unlockedZones[id];
          return (
            <div
              key={id}
              className={`mm-cell ${isHere ? 'active' : ''} ${locked ? 'locked' : ''}`}
              style={{
                gridColumn: col,
                gridRow: row,
                borderColor: isHere ? z.color : undefined,
              }}
              title={locked ? `${z.name} (Kilitli)` : z.name}
            >
              <span className="mm-lbl">{locked ? `🔒${z.short}` : z.short}</span>
              {isHere && (
                <span
                  className="mm-dot"
                  style={{
                    left: `${Math.max(10, Math.min(90, pos.nx * 100))}%`,
                    top: `${Math.max(10, Math.min(90, pos.ny * 100))}%`,
                  }}
                />
              )}
            </div>
          );
        })}
        </div>
      )}
    </aside>
  );
}
