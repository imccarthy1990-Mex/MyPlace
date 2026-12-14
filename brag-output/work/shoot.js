const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const mode = process.argv[2];
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  await p.goto('file://' + path.join(__dirname, 'index.html'));
  await p.evaluate(() => window.ready);
  await p.waitForTimeout(300);
  if (mode === 'stills') {
    const times = process.argv.slice(3).map(Number);
    for (const t of times) {
      await p.evaluate(t => window.render(t), t);
      await p.screenshot({ path: path.join(__dirname, 'stills', `t${t.toFixed(2)}.png`) });
    }
  } else {
    const { spawn } = require('child_process');
    const fps = 30, N = 660;
    const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'png', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '16', '-pix_fmt', 'yuv420p', path.join(__dirname, 'video.mp4')], { stdio: ['pipe', 'inherit', 'inherit'] });
    for (let f = 0; f < N; f++) {
      await p.evaluate(t => window.render(t), f / fps);
      const buf = await p.screenshot({ type: 'png' });
      if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
      if (f % 60 === 0) process.stdout.write(`frame ${f}\n`);
    }
    ff.stdin.end();
    await new Promise(r => ff.on('close', r));
  }
  await b.close();
})();
