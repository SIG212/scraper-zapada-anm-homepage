const fs = require('fs');
const path = require('path');
const https = require('https');

// Mapare: nume exact din ANM API (uppercase) → label frumos
const STATIONS = {
  'VARFUL OMU':        { name: 'Vârful Omu',         alt: 2504 },
  'TARCU':             { name: 'Țarcu',              alt: 2180 },
  'BALEA LAC':         { name: 'Bâlea Lac',           alt: 2070 },
  'CALIMANI (RETITIS)': { name: 'Călimani – Rețițiș', alt: 2022 },
  'CEAHLAU TOACA':     { name: 'Ceahlău – Toaca',    alt: 1897 },
  'VLADEASA 1800':     { name: 'Vlădeasa 1800',       alt: 1836 },
  'IEZER':             { name: 'Iezer',              alt: 1785 },
  'LACAUTI':           { name: 'Lăcăuți',            alt: 1776 },
  'PARANG':            { name: 'Parâng',             alt: 1548 },
  'SINAIA 1500':       { name: 'Sinaia 1500',         alt: 1500 },
  'CUNTU':             { name: 'Cuntu',              alt: 1456 },
  'PALTINIS':           { name: 'Păltiniș',           alt: 1453 },
  'SEMENIC':           { name: 'Semenic',            alt: 1432 },
  'BAISOARA':           { name: 'Băișoara',           alt: 1360 },
  'STANA DE VALE':     { name: 'Stâna de Vale',      alt: 1102 },
  'PREDEAL':            { name: 'Predeal',            alt: 1090 },
};

const ANM_URL = 'https://www.meteoromania.ro/wp-json/meteoapi/v2/starea-vremii';
const histPath = path.join(__dirname, '..', 'public', 'snow_history.json');

function fetchJSON(url) {
  return new Promise((resolve, reject) => {
    https.get(url, { headers: { 'User-Agent': 'snow-bot/1.0' } }, res => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try { resolve(JSON.parse(data)); }
        catch (e) { reject(e); }
      });
    }).on('error', reject);
  });
}

function parseZapada(str) {
  if (!str) return null;
  const match = str.match(/(\d+)\s*cm/);
  if (match) return parseInt(match[1]);
  if (str.toLowerCase().includes('discontinuu')) return 0;
  return null; // "indisponibil" etc.
}

async function main() {
  const today = new Date().toISOString().slice(0, 10);

  const json = await fetchJSON(ANM_URL);
  const features = json.features ?? [];

  // Inițializează toate stațiile cu null
  const entry = { date: today };
  for (const s of Object.values(STATIONS)) {
    entry[s.name] = null;
  }

  // Parcurge răspunsul ANM
  for (const feature of features) {
    const props = feature.properties ?? {};
    const numeRaw = (props.nume ?? '').toUpperCase().trim();

    // Caută match exact sau partial
    let stationKey = null;
    for (const key of Object.keys(STATIONS)) {
      if (numeRaw === key || numeRaw.includes(key) || key.includes(numeRaw)) {
        stationKey = key;
        break;
      }
    }

    if (stationKey) {
      const val = parseZapada(props.zapada);
      entry[STATIONS[stationKey].name] = val;
      console.log(`${STATIONS[stationKey].name}: ${val} cm (raw: "${props.zapada}")`);
    }
  }

  fs.mkdirSync(path.dirname(histPath), { recursive: true });

  let history = [];
  if (fs.existsSync(histPath)) {
    history = JSON.parse(fs.readFileSync(histPath, 'utf8'));
  }

  history = history.filter(e => e.date !== today);
  history.push(entry);
  if (history.length > 60) history = history.slice(-60);

  fs.writeFileSync(histPath, JSON.stringify(history, null, 2));
  console.log('\nDone. snow_history.json actualizat.');
}

main().catch(e => { console.error(e); process.exit(1); });
