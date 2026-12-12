/**
 * Builds the narrated walkthrough video from app screenshots.
 *
 * 1. Renders one 1920x1080 slide per scene (HTML -> PNG with Playwright/Chromium).
 * 2. Pairs each slide with its narration WAV (from tts.py) using ffmpeg.
 * 3. Joins the scenes, writes public/media/walkthrough.mp4, a poster image,
 *    WebVTT captions and chapters.json for the site's chapter list.
 *
 * Usage: node make-walkthrough.mjs <narration-dir>
 * Needs: ffmpeg on PATH and Playwright with Chromium available.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const here = path.dirname(fileURLToPath(import.meta.url));
const site = path.resolve(here, '..');
const voDir = path.resolve(process.argv[2] ?? 'vo');
const work = fs.mkdtempSync('/tmp/medt-walkthrough-');
const out = path.join(site, 'public', 'media');
fs.mkdirSync(out, { recursive: true });

const { scenes } = JSON.parse(fs.readFileSync(path.join(site, 'media-src', 'walkthrough.json'), 'utf8'));
const durations = JSON.parse(fs.readFileSync(path.join(voDir, 'durations.json'), 'utf8'));
const LEAD = 0.45;
const TAIL = 0.75;

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const screenUrl = (name) => 'data:image/webp;base64,' + fs.readFileSync(path.join(site, 'public', 'screens', `${name}.webp`)).toString('base64');

function slideHtml(scene, index) {
  const dots = scenes
    .map((s, i) => `<span class="dot ${i === index ? 'on' : i < index ? 'done' : ''}"></span>`)
    .join('');
  const isIntro = scene.id === 'intro';
  const isOutro = scene.id === 'outro';
  const body = isOutro
    ? `<ul class="road">
         <li><b>AI voice assistant</b><span>Travel and scheduling help, in the patient's language</span></li>
         <li><b>Wellness retreats</b><span>Verified stays for rest and recovery</span></li>
         <li><b>Therapy programmes</b><span>Physiotherapy, rehabilitation and traditional therapies</span></li>
       </ul><p class="note">Roadmap items are plans, not available in the app today.</p>`
    : `<p class="say">${esc(scene.text)}</p>`;
  return `<!doctype html><html><head><meta charset="utf-8"><style>
  *{box-sizing:border-box;margin:0}
  body{width:1920px;height:1080px;overflow:hidden;font-family:Inter,system-ui,sans-serif;color:#F5F5F7;background:#000;letter-spacing:-0.01em}
  .logo{position:absolute;left:120px;top:84px;font-weight:600;font-size:34px;letter-spacing:-1px}
  .demo{position:absolute;left:120px;bottom:84px;color:#A1A1A6;font-size:22px}
  .copy{position:absolute;left:120px;top:${isIntro ? 330 : isOutro ? 190 : 270}px;width:${isIntro ? 1000 : 920}px}
  .kicker{display:block;color:#A1A1A6;font-weight:600;font-size:28px}
  h1{font-size:${isIntro ? 112 : 80}px;line-height:1.04;font-weight:600;letter-spacing:-0.045em;margin:18px 0 34px}
  .say{font-size:34px;line-height:1.45;color:#A1A1A6;font-weight:400}
  .road{list-style:none;padding:0;display:grid;gap:0}
  .road li{border-top:1px solid #333336;padding:24px 0;display:grid;gap:6px}
  .road b{font-size:38px;font-weight:600;letter-spacing:-0.03em}.road span{font-size:26px;color:#A1A1A6}
  .note{margin-top:24px;font-size:24px;color:#FFD479}
  .stage{position:absolute;right:120px;top:60px;width:600px;height:960px;border-radius:48px;background:#1D1D1F;display:grid;place-items:center}
  .phone{width:420px;height:908px;border-radius:62px;background:#2C2C2E;padding:14px;box-shadow:0 50px 100px rgba(0,0,0,.6),inset 0 0 0 2px #3A3A3C;position:relative}
  .phone img{width:100%;height:100%;object-fit:cover;object-position:top;border-radius:49px;display:block}
  .notch{position:absolute;top:30px;left:50%;transform:translateX(-50%);width:120px;height:34px;border-radius:20px;background:#000}
  .dots{position:absolute;left:120px;bottom:150px;display:flex;gap:10px}
  .dot{width:10px;height:10px;border-radius:50%;background:#424245}.dot.done{background:#86868B}.dot.on{background:#2997FF;width:36px;border-radius:6px}
  </style></head><body>
  <div class="logo">medT</div>
  <div class="copy"><span class="kicker">${esc(scene.kicker)}</span><h1>${esc(scene.title)}</h1>${body}</div>
  <div class="stage"><div class="phone"><img src="${screenUrl(scene.screen)}"><div class="notch"></div></div></div>
  <div class="dots">${dots}</div>
  <div class="demo">Pilot demo · fictional hospitals, prices and reviews</div>
  </body></html>`;
}

const fontCss = (() => {
  const dir = path.join(site, '..', '..', 'node_modules', '@fontsource-variable', 'inter', 'files');
  const file = fs.readdirSync(dir).find((f) => f.includes('latin-wght-normal') && f.endsWith('.woff2'));
  return `@font-face{font-family:"Inter";font-weight:100 900;src:url(data:font/woff2;base64,${fs.readFileSync(path.join(dir, file)).toString('base64')}) format("woff2")}`;
})();

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
for (const [i, scene] of scenes.entries()) {
  await page.setContent(slideHtml(scene, i).replace('<style>', `<style>${fontCss}`), { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: path.join(work, `${scene.id}.png`) });
  if (i === 0) await page.screenshot({ path: path.join(out, 'walkthrough-poster.jpg'), type: 'jpeg', quality: 82 });
}
await browser.close();

const ff = (args) => execFileSync('ffmpeg', ['-loglevel', 'error', '-y', ...args], { stdio: 'inherit' });
const list = [];
const chapters = [];
const cues = [];
let t = 0;
const fmt = (s) => {
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = (s % 60).toFixed(3).padStart(6, '0');
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${sec}`;
};
for (const scene of scenes) {
  const d = LEAD + durations[scene.id] + TAIL;
  const clip = path.join(work, `${scene.id}.mp4`);
  ff([
    '-loop', '1', '-framerate', '30', '-i', path.join(work, `${scene.id}.png`),
    '-i', path.join(voDir, `${scene.id}.wav`),
    '-filter_complex',
    `[0:v]fade=t=in:st=0:d=0.3:color=0x000000,fade=t=out:st=${(d - 0.3).toFixed(2)}:d=0.3:color=0x000000,format=yuv420p[v];` +
      `[1:a]adelay=${Math.round(LEAD * 1000)}:all=1,apad,atrim=0:${d.toFixed(3)},aresample=48000[a]`,
    '-map', '[v]', '-map', '[a]', '-t', d.toFixed(3),
    '-c:v', 'libx264', '-preset', 'medium', '-tune', 'stillimage', '-crf', '26', '-r', '30',
    '-c:a', 'aac', '-b:a', '128k', '-ac', '1', clip,
  ]);
  list.push(`file '${clip}'`);
  chapters.push({ id: scene.id, title: scene.chapter, start: Number(t.toFixed(2)) });
  // Split narration into sentences and time them by length.
  const sentences = scene.text.match(/[^.!?]+[.!?]+/g)?.map((s) => s.trim()) ?? [scene.text];
  const total = sentences.reduce((n, s) => n + s.length, 0);
  let at = t + LEAD;
  for (const s of sentences) {
    const len = (durations[scene.id] * s.length) / total;
    cues.push(`${fmt(at)} --> ${fmt(at + len)}\n${s}`);
    at += len;
  }
  t += d;
}
fs.writeFileSync(path.join(work, 'list.txt'), list.join('\n'));
ff(['-f', 'concat', '-safe', '0', '-i', path.join(work, 'list.txt'), '-c', 'copy', '-movflags', '+faststart', path.join(out, 'walkthrough.mp4')]);
fs.writeFileSync(path.join(out, 'walkthrough.en.vtt'), `WEBVTT\n\n${cues.join('\n\n')}\n`);
fs.writeFileSync(path.join(site, 'src', 'data', 'chapters.json'), JSON.stringify({ duration: Number(t.toFixed(2)), chapters }, null, 2) + '\n');
ff(['-i', path.join(voDir, 'assistant.wav'), '-c:a', 'libmp3lame', '-b:a', '96k', '-ac', '1', path.join(out, 'assistant-sample.mp3')]);
console.log(`Walkthrough: ${t.toFixed(1)}s, ${scenes.length} scenes -> ${out}`);
