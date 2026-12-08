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
  body{width:1920px;height:1080px;overflow:hidden;font-family:"Plus Jakarta Sans",Inter,system-ui,sans-serif;color:#fff;
    background:radial-gradient(1200px 800px at 85% 20%,#7B52F0 0%,transparent 60%),radial-gradient(900px 700px at 0% 100%,#2A0F7A 0%,transparent 60%),linear-gradient(135deg,#3A1A96,#5A2BD9);}
  .ring{position:absolute;border-radius:50%;border:2px solid rgba(255,255,255,.08)}
  .logo{position:absolute;left:110px;top:80px;display:flex;align-items:center;gap:14px;font-weight:800;font-size:40px;letter-spacing:-1px}
  .logo i{width:52px;height:52px;border-radius:14px;background:#fff;color:#5A2BD9;display:grid;place-items:center;font-style:normal;font-size:34px}
  .demo{position:absolute;left:110px;bottom:80px;background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.25);padding:10px 18px;border-radius:999px;font-size:22px;font-weight:600}
  .copy{position:absolute;left:110px;top:${isIntro ? 300 : isOutro ? 170 : 250}px;width:${isIntro ? 980 : 900}px}
  .kicker{display:inline-block;background:#FF5A36;color:#fff;font-weight:800;font-size:22px;letter-spacing:2px;text-transform:uppercase;padding:10px 20px;border-radius:999px}
  h1{font-size:${isIntro ? 104 : 76}px;line-height:1.04;font-weight:800;letter-spacing:-2.5px;margin:30px 0 34px}
  .say{font-size:34px;line-height:1.45;color:#E9E3FF;font-weight:500}
  .road{list-style:none;padding:0;display:grid;gap:18px}
  .road li{background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.2);border-radius:22px;padding:22px 28px;display:grid;gap:6px}
  .road b{font-size:36px}.road span{font-size:26px;color:#E9E3FF}
  .note{margin-top:24px;font-size:24px;color:#FFD9CC}
  .phone{position:absolute;right:${isIntro || isOutro ? 210 : 190}px;top:70px;width:440px;height:940px;border-radius:64px;background:#0E0A22;padding:16px;
    box-shadow:0 60px 120px rgba(10,0,40,.55),0 0 0 2px rgba(255,255,255,.12) inset;transform:rotate(${isIntro ? -4 : 0}deg)}
  .phone img{width:100%;height:100%;object-fit:cover;object-position:top;border-radius:50px;display:block}
  .notch{position:absolute;top:30px;left:50%;transform:translateX(-50%);width:120px;height:32px;border-radius:20px;background:#0E0A22}
  .dots{position:absolute;left:110px;bottom:150px;display:flex;gap:10px}
  .dot{width:14px;height:14px;border-radius:50%;background:rgba(255,255,255,.25)}.dot.done{background:rgba(255,255,255,.6)}.dot.on{background:#FF5A36;width:44px;border-radius:8px}
  </style></head><body>
  <div class="ring" style="width:900px;height:900px;right:-200px;top:-300px"></div>
  <div class="ring" style="width:600px;height:600px;left:-250px;bottom:-300px"></div>
  <div class="logo"><i>✱</i>medT</div>
  <div class="copy"><span class="kicker">${esc(scene.kicker)}</span><h1>${esc(scene.title)}</h1>${body}</div>
  <div class="phone"><img src="${screenUrl(scene.screen)}"><div class="notch"></div></div>
  <div class="dots">${dots}</div>
  <div class="demo">Pilot demo · fictional hospitals, prices and reviews</div>
  </body></html>`;
}

const fontCss = (() => {
  const dir = path.join(site, '..', '..', 'node_modules', '@fontsource-variable', 'plus-jakarta-sans', 'files');
  const file = fs.readdirSync(dir).find((f) => f.includes('latin-wght-normal') && f.endsWith('.woff2'));
  return `@font-face{font-family:"Plus Jakarta Sans";font-weight:200 800;src:url(data:font/woff2;base64,${fs.readFileSync(path.join(dir, file)).toString('base64')}) format("woff2")}`;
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
    `[0:v]fade=t=in:st=0:d=0.3:color=0x2A0F7A,fade=t=out:st=${(d - 0.3).toFixed(2)}:d=0.3:color=0x2A0F7A,format=yuv420p[v];` +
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
