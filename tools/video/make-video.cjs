// Montage vidéo de présentation d'un site — capture déterministe image par image + composition HTML + ffmpeg
// Usage (depuis la racine du projet) : node tools/video/make-video.cjs tools/video/mp-auto-perfection.plan.json
// Prérequis : Playwright + Chromium et ffmpeg installés. Repérer les positions de défilement avec : node tools/video/discover.cjs <url>
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const plan = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const FPS = plan.fps || 30;
const OUT = path.resolve(plan.workdir);
const RAW = path.join(OUT, 'raw');
const FRAMES = path.join(OUT, 'frames');
for (const d of [RAW, FRAMES]) { fs.rmSync(d, { recursive: true, force: true }); fs.mkdirSync(d, { recursive: true }); }

const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// y(t) le long d'une liste de points clés [[t, y], ...] (interpolation adoucie)
function pathAt(keys, t) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [t1, y1] = keys[i];
    const [t0, y0] = keys[i - 1];
    if (t <= t1) return y0 + (y1 - y0) * ease((t - t0) / (t1 - t0 || 1));
  }
  return keys[keys.length - 1][1];
}
const total = plan.duration;
const N = Math.round(total * FPS);

async function capture(browser, kind, ctxOpts, tracks) {
  // positions de défilement nécessaires (uniques), puis une capture par position
  const ys = new Set();
  for (let f = 0; f < N; f++) {
    const t = f / FPS;
    for (const tr of tracks) if (t >= tr.from - 0.05 && t <= tr.to + 0.05) ys.add(Math.round(pathAt(tr.keys, t)));
  }
  const ctx = await browser.newContext(ctxOpts);
  const page = await ctx.newPage();
  await page.goto(plan.url, { waitUntil: 'networkidle', timeout: 90000 });
  if (plan.hideSelectors) await page.addStyleTag({ content: `${plan.hideSelectors.join(',')}{display:none!important}` });
  await page.addStyleTag({ content: 'html{scroll-behavior:auto!important}' });
  // fait défiler toute la page pour déclencher images différées et animations d'apparition
  const h = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < h; y += 300) { await page.evaluate((v) => window.scrollTo(0, v), y); await page.waitForTimeout(40); }
  await page.waitForTimeout(1200);
  const sorted = [...ys].sort((a, b) => a - b);
  for (const y of sorted) {
    await page.evaluate((v) => window.scrollTo({ top: v, behavior: 'instant' }), y);
    await page.waitForTimeout(16);
    await page.screenshot({ path: path.join(RAW, `${kind}_${y}.jpg`), type: 'jpeg', quality: 92 });
  }
  console.log(`capture ${kind}: ${sorted.length} vues (hauteur page ${h})`);
  await ctx.close();
}

(async () => {
  const browser = await chromium.launch();
  await capture(browser, 'd', { viewport: { width: 1920, height: 1080 } }, plan.desktop);
  await capture(browser, 'm', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, plan.mobile);

  const stage = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  await stage.goto('file://' + path.resolve(__dirname, 'stage.html'));
  await stage.evaluate((p) => window.setup(p), { host: plan.host, logo: fs.readFileSync(plan.logo, 'utf8'), outro: plan.outro, intro: plan.intro });

  const layerAlpha = (t, a, b, fade = 0.4) => clamp(Math.min((t - a) / fade, (b - t) / fade), 0, 1);
  for (let f = 0; f < N; f++) {
    const t = f / FPS;
    const st = { t };
    const dt = plan.desktop.find((tr) => t >= tr.from && t <= tr.to);
    if (dt) {
      st.desk = { src: path.join(RAW, `d_${Math.round(pathAt(dt.keys, t))}.jpg`), a: layerAlpha(t, dt.from, dt.to), zoom: 1 + (dt.zoom || 0) * ((t - dt.from) / (dt.to - dt.from)) };
    }
    const mt = plan.mobile.find((tr) => t >= tr.from && t <= tr.to);
    if (mt) st.mob = { src: path.join(RAW, `m_${Math.round(pathAt(mt.keys, t))}.jpg`), a: layerAlpha(t, mt.from, mt.to), big: mt.big };
    st.intro = layerAlpha(t, -1, plan.intro.to);
    st.outro = layerAlpha(t, plan.outro.from, total + 1);
    const cap = plan.captions.find((c) => t >= c.from && t <= c.to);
    if (cap) st.cap = { ...cap, a: layerAlpha(t, cap.from, cap.to, 0.35), p: (t - cap.from) / (cap.to - cap.from) };
    st.fade = Math.min(clamp(t / 0.5, 0, 1), clamp((total - t) / 0.6, 0, 1));
    await stage.evaluate((s) => window.render(s), st);
    await stage.screenshot({ path: path.join(FRAMES, `f_${String(f).padStart(4, '0')}.jpg`), type: 'jpeg', quality: 93 });
    if (f % 150 === 0) console.log(`frame ${f}/${N}`);
  }
  await browser.close();

  // Encodage web : H.264, yuv420p, faststart, sans piste audio
  const mp4 = path.resolve(plan.output);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(FRAMES, 'f_%04d.jpg'),
    '-c:v', 'libx264', '-preset', 'veryslow', '-tune', 'stillimage', '-crf', String(plan.crf || 23), '-profile:v', 'high', '-level', '4.1',
    '-pix_fmt', 'yuv420p', '-g', String(FPS * 2), '-movflags', '+faststart', '-an', mp4], { stdio: 'inherit' });
  // Image de couverture tirée d'une belle frame
  const pf = path.join(FRAMES, `f_${String(Math.round(plan.posterAt * FPS)).padStart(4, '0')}.jpg`);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', pf, '-vf', 'scale=1280:720:flags=lanczos', '-q:v', '3', path.resolve(plan.poster)], { stdio: 'inherit' });
  console.log('OK', mp4, (fs.statSync(mp4).size / 1048576).toFixed(2) + ' Mo');
})().catch((e) => { console.error(e); process.exit(1); });
