const fs = require('fs');
const path = require('path');

// Stații montane relevante + altitudine hardcodată
const MOUNTAIN_STATIONS = {
  { key: 'Vârful Omu',         alt: 2504, masiv: 'Bucegi' },
  { key: 'Țarcu',              alt: 2180, masiv: 'Munții Țarcu' },
  { key: 'Bâlea Lac',          alt: 2070, masiv: 'Făgăraș' },
  { key: 'Călimani – Rețițiș', alt: 2022, masiv: 'Călimani' },
  { key: 'Ceahlău – Toaca',    alt: 1897, masiv: 'Ceahlău' },
  { key: 'Vlădeasa 1800',      alt: 1836, masiv: 'Vlădeasa, Apuseni' },
  { key: 'Iezer',              alt: 1785, masiv: 'Munții Rodnei' },
  { key: 'Lăcăuți',           alt: 1776, masiv: 'Munții Vrancei' },
  { key: 'Parâng',             alt: 1548, masiv: 'Parâng' },
  { key: 'Sinaia 1500',        alt: 1500, masiv: 'Bucegi' },
  { key: 'Cuntu',              alt: 1456, masiv: 'Munții Țarcu' },
  { key: 'Păltiniș',          alt: 1453, masiv: 'Cindrel' },
  { key: 'Semenic',            alt: 1432, masiv: 'Semenic' },
  { key: 'Băișoara',          alt: 1360, masiv: 'Muntele Mare, Apuseni' },
  { key: 'Stâna de Vale',      alt: 1102, masiv: 'Vlădeasa, Apuseni' },
  { key: 'Predeal',            alt: 1090, masiv: 'Zona Bucegi–Baiului' },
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
