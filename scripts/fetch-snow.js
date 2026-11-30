const fs = require('fs');
const path = require('path');

// Stații montane relevante + altitudine hardcodată
const MOUNTAIN_STATIONS = {
  'VF.OMU':       { label: 'Vf. Omu',       alt: 2505 },
  'BALEA LAC':    { label: 'Bâlea Lac',      alt: 2037 },
  'VLADEASA':     { label: 'Vlădeasa',       alt: 1836 },
  'SEMENIC':      { label: 'Semenic',        alt: 1432 },
  'SINAIA 1500':  { label: 'Sinaia 1500',    alt: 1500 },
  'PREDEAL':      { label: 'Predeal',        alt: 1090 },
  'TARCU':        { label: 'Țarcu',          alt: 1946 },
  'PARÂNG':       { label: 'Parâng',         alt: 1585 },
};

function parseSnowCm(str) {
  if (!str || str === 'indisponibil') return null;
  const m = str.match(/(\d+)\s*cm/);
  return m ? parseInt(m[1]) : null;
}

async function main() {
  const res = await fetch('https://www.meteoromania.ro/wp-json/meteoapi/v2/starea-vremii');
  const json = await res.json();

  const today = json.date.slice(0, 10); // "2026-11-30"
  const entry = { date: today };

  for (const feature of json.features) {
    const name = (feature.properties.nume || '').toUpperCase().trim();
    if (MOUNTAIN_STATIONS[name]) {
      const cm = parseSnowCm(feature.properties.zapada);
      entry[MOUNTAIN_STATIONS[name].label] = cm;
    }
  }

  // Citește istoricul existent
  const histPath = path.join('public', 'snow_history.json');
  let history = [];
  if (fs.existsSync(histPath)) {
    history = JSON.parse(fs.readFileSync(histPath, 'utf8'));
  }

  // Înlocuiește sau adaugă entry-ul de azi
  const idx = history.findIndex(e => e.date === today);
  if (idx >= 0) history[idx] = entry;
  else history.push(entry);

  // Păstrează ultimele 60 de zile
  history = history.slice(-60);
  
  fs.mkdirSync(path.dirname(histPath), { recursive: true });
  fs.writeFileSync(histPath, JSON.stringify(history, null, 2));
  console.log('Updated:', entry);
}

main().catch(e => { console.error(e); process.exit(1); });
