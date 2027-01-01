// node render.mjs  ->  frames, hny2027_wireframe_v1.mp4, storyboard.png
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const require = createRequire(import.meta.url);
let playwright;
try { playwright = require('playwright'); }
catch { playwright = createRequire(path.join(execFileSync('npm', ['root', '-g']).toString().trim(), 'x.js'))('playwright'); }

const here = path.dirname(fileURLToPath(import.meta.url));
const frames = process.env.FRAMES_DIR || path.join(os.tmpdir(), 'hny2027_frames');
const out = path.join(here, 'hny2027_wireframe_v1.mp4');
fs.mkdirSync(frames, { recursive: true });
for (const f of fs.readdirSync(frames)) if (/^(f\d{4}\.png|cues\.wav)$/.test(f)) fs.unlinkSync(path.join(frames, f));

const browser = await playwright.chromium.launch();
const page = await browser.newPage({ viewport: { width: 1080, height: 1500 }, deviceScaleFactor: 1 });
const errors = [];
page.on('pageerror', e => errors.push(e.message));
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
await page.goto(pathToFileURL(path.join(here, 'index.html')).href + '?render');
await page.evaluate(async () => { await window.ready; await document.fonts.ready; });
const info = await page.evaluate(() => ({
  T: window.TIMING,
  fonts: [...document.fonts].map(f => f.family + ':' + f.status),
}));
console.log(info.fonts.join(' '));
if (info.fonts.some(f => !f.endsWith(':loaded'))) throw new Error('font not loaded');
const N = Math.round(info.T.duration * info.T.fps);
for (let i = 0; i < N; i++) {
  await page.evaluate(t => window.seek(t), i / info.T.fps);
  await page.screenshot({ path: path.join(frames, `f${String(i).padStart(4, '0')}.png`) });
}
await browser.close();
if (errors.length) throw new Error(errors.join('\n'));

const wav = path.join(frames, 'cues.wav');
execFileSync('python3', [path.join(here, 'make_audio.py'), JSON.stringify(info.T), wav]);
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(info.T.fps), '-i', path.join(frames, 'f%04d.png'), '-i', wav,
  '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k',
  '-t', String(info.T.duration), '-movflags', '+faststart', out]);
execFileSync('python3', [path.join(here, 'make_storyboard.py'), frames, path.join(here, 'storyboard.png'), path.join(here, '..', 'fonts')]);
console.log('wrote', out, 'frames:', N);
