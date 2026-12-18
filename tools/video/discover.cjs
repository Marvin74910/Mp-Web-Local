// Usage: node discover.cjs URL  → liste titres/sections avec position, desktop + mobile
const { chromium } = require('playwright');
(async () => {
  const url = process.argv[2];
  const b = await chromium.launch();
  for (const [name, opts] of [['desktop', { viewport: { width: 1920, height: 1080 } }], ['mobile', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }]]) {
    const p = await b.newPage(opts);
    await p.goto(url, { waitUntil: 'networkidle', timeout: 60000 });
    const info = await p.evaluate(() => {
      const out = [...document.querySelectorAll('h1,h2,h3,section[id],a[href^="tel:"]')].map(e => ({ tag: e.tagName, id: e.id, text: (e.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 70), y: Math.round(e.getBoundingClientRect().top + scrollY) }));
      return { title: document.title, h: document.documentElement.scrollHeight, out };
    });
    console.log(`== ${name} — ${info.title} — hauteur ${info.h}`);
    for (const o of info.out) console.log(`${String(o.y).padStart(6)} ${o.tag}${o.id ? '#' + o.id : ''} ${o.text}`);
    await p.close();
  }
  await b.close();
})();
