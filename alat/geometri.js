// Langkah 1 pembakaran AO: ambil geometri pulau daripada permainan. Guna: node alat/geometri.js http://localhost:8123 keluar.json
const { chromium } = require('playwright'), fs = require('fs');
(async () => {
  const b = await chromium.launch(), p = await b.newPage(); await p.goto(process.argv[2] + '/README.md');
  const r = await p.evaluate(async () => { const m = await import('/js/dunia.js'), q = m.binaPulau({}); return { p: Array.from(q.geo.attributes.position.array, v => Math.round(v * 1e3) / 1e3), letak: q.letak }; });
  fs.writeFileSync(process.argv[3], JSON.stringify(r)); console.log('bucu', r.p.length / 3, 'objek', r.letak.length); await b.close();
})();
