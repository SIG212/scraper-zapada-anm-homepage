const fs = require('fs');
const path = require('path');
const https = require('https');

const STATIONS = [
  { id: 152, name: 'Vârful Omu' },
  { id: 132, name: 'Țarcu' },
  { id: 12,  name: 'Bâlea Lac' },
  { id: 35,  name: 'Călimani – Rețițiș' },
  { id: 41,  name: 'Ceahlău – Toaca' },
  { id: 155, name: 'Vlădeasa 1800' },
  { id: 73,  name: 'Iezer' },
  { id: 78,  name: 'Lăcăuți' },
  { id: 94,  name: 'Parâng' },
  { id: 121, name: 'Sinaia 1500' },
  { id: 49,  name: 'Cuntu' },
  { id: 93,  name: 'Păltiniș' },
  { id: 116, name: 'Semenic' },
  { id: 11,  name: 'Băișoara' },
  { id: 125, name: 'Stâna de Vale' },
  { id: 103, name: 'Predeal' },
  { id: 160, name: 'Straja' },
  { id: 161, name: 'Rânca' },
  { id: 28,  name: 'Bucin' },
  { id: 62,  name: 'Fundata' },
  { id: 86,  name: 'Obârșia Lotrului' },
  { id: 96,  name: 'Penteleu' },
  { id: 101, name: 'Poiana Stampei' },
  { id: 109, name: 'Roșia Montană' },
];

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

async function main() {
  const today = new Date().toISOString().slice(0, 10);
  const entry = { date: today };

  for (const station of STATIONS) {
    try {
      const json = await fetchJSON(
        `https://www.climbromania.ro/api/meteoromania/stations/${station.id}`
      );
      const reading = json.last_reading ?? json.data?.last_reading ?? null;
      entry[station.name] = reading?.snow_depth_cm ?? null;
      console.log(`${station.name}: ${entry[station.name]} cm`);
    } catch (e) {
      console.error(`Eroare la ${station.name}:`, e.message);
      entry[station.name] = null;
    }
  }

  fs.mkdirSync(path.dirname(histPath), { recursive: true });

  let history = [];
  if (fs.existsSync(histPath)) {
    history = JSON.parse(fs.readFileSync(histPath, 'utf8'));
  }

  // Înlocuiește ziua de azi dacă există deja
  history = history.filter(e => e.date !== today);
  history.push(entry);

  // Păstrează ultimele 60 de zile
  if (history.length > 60) history = history.slice(-60);

  fs.writeFileSync(histPath, JSON.stringify(history, null, 2));
  console.log('\nDone. snow_history.json actualizat.');
}

main().catch(e => { console.error(e); process.exit(1); });
