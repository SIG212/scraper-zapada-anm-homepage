// components/SnowChart.jsx
'use client';
import { useEffect, useState } from 'react';

const STATIONS = ['Vf. Omu', 'Bâlea Lac', 'Vlădeasa', 'Semenic', 'Sinaia 1500'];
const COLORS = ['#3b82f6', '#06b6d4', '#8b5cf6', '#f59e0b', '#10b981'];

const RAW_URL = 'https://raw.githubusercontent.com/SIG212/scraper-zapada-anm-homepage/main/public/snow_history.json';

export default function SnowChart() {
  const [data, setData] = useState([]);

  useEffect(() => {
    fetch(RAW_URL).then(r => r.json()).then(setData).catch(console.error);
  }, []);

  if (!data.length) return <div style={{ color: '#888', fontSize: 13 }}>Se încarcă datele...</div>;

  const labels = data.map(d => d.date.slice(5)); // "11-30"
  const W = 600, H = 220, PL = 40, PR = 16, PT = 16, PB = 32;
  const chartW = W - PL - PR;
  const chartH = H - PT - PB;

  // Calculează max pentru scala Y
  const allVals = data.flatMap(d => STATIONS.map(s => d[s]).filter(v => v != null));
  const maxVal = Math.max(...allVals, 10);

  function xPos(i) { return PL + (i / (data.length - 1)) * chartW; }
  function yPos(v) { return PT + chartH - (v / maxVal) * chartH; }

  function polyline(station) {
    const pts = data
      .map((d, i) => d[station] != null ? `${xPos(i)},${yPos(d[station])}` : null)
      .filter(Boolean);
    return pts.join(' ');
  }

  return (
    <div style={{ fontFamily: 'Inter, sans-serif' }}>
      <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: '#888', marginBottom: 10 }}>
        Strat de zăpadă · ultimele 60 zile
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block' }}>
        {/* Grid linii orizontale */}
        {[0, 0.25, 0.5, 0.75, 1].map(t => {
          const y = PT + chartH - t * chartH;
          return (
            <g key={t}>
              <line x1={PL} y1={y} x2={W - PR} y2={y} stroke="#f0f0f0" strokeWidth="1" />
              <text x={PL - 4} y={y + 4} textAnchor="end" fontSize="9" fill="#bbb">
                {Math.round(t * maxVal)}
              </text>
            </g>
          );
        })}

        {/* Linii per stație */}
        {STATIONS.map((station, si) => (
          <polyline
            key={station}
            points={polyline(station)}
            fill="none"
            stroke={COLORS[si]}
            strokeWidth="2"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        ))}

        {/* Labels X — din 7 în 7 zile */}
        {data.map((d, i) => i % 7 === 0 && (
          <text key={i} x={xPos(i)} y={H - 6} textAnchor="middle" fontSize="9" fill="#bbb">
            {labels[i]}
          </text>
        ))}
      </svg>

      {/* Legenda */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px 16px', marginTop: 10 }}>
        {STATIONS.map((s, i) => {
          const last = [...data].reverse().find(d => d[s] != null);
          return (
            <div key={s} style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <div style={{ width: 20, height: 3, background: COLORS[i], borderRadius: 2 }} />
              <span style={{ fontSize: 11, fontWeight: 600, color: '#555' }}>{s}</span>
              {last && <span style={{ fontSize: 11, color: '#aaa' }}>{last[s]} cm</span>}
            </div>
          );
        })}
      </div>
    </div>
  );
}
