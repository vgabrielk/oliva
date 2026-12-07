const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

const framesDir = path.join(__dirname, 'frames');
if (!fs.existsSync(framesDir)) {
  fs.mkdirSync(framesDir, { recursive: true });
}

const wsUrl = 'ws://127.0.0.1:9222/devtools/page/2021588EA83AFDFB2F3109C780D77877';
const ws = new WebSocket(wsUrl);

let msgId = 1;
function send(method, params = {}) {
  return new Promise((resolve) => {
    const id = msgId++;
    const handler = (event) => {
      const data = JSON.parse(event.data);
      if (data.id === id) {
        ws.removeEventListener('message', handler);
        resolve(data.result);
      }
    };
    ws.addEventListener('message', handler);
    ws.send(JSON.stringify({ id, method, params }));
  });
}

ws.addEventListener('open', async () => {
  console.log('Connected to CDP');
  await send('Emulation.setDeviceMetricsOverride', {
    width: 1800,
    height: 1060,
    deviceScaleFactor: 1,
    mobile: false
  });

  await send('Page.navigate', { url: 'http://localhost:3000/scratch/render_clean.html' });
  
  // Wait until animation is loaded
  for (let i = 0; i < 50; i++) {
    await new Promise(r => setTimeout(r, 200));
    const res = await send('Runtime.evaluate', {
      expression: 'window.lottieReady ? window.anim.totalFrames : 0'
    });
    if (res.result?.value > 0) {
      console.log('Lottie ready! Total frames:', res.result.value);
      break;
    }
  }

  const fps = 60;
  const duration = 3.56;
  const totalFrames = Math.round(duration * fps); // 214 frames
  const lottieTotal = 356;

  console.log(`Starting frame extraction: ${totalFrames} frames at ${fps} fps...`);
  const startTime = Date.now();

  for (let i = 0; i < totalFrames; i++) {
    const lottieFrame = (i / totalFrames) * lottieTotal;
    await send('Runtime.evaluate', {
      expression: `window.anim.goToAndStop(${lottieFrame}, true)`
    });

    const screenshot = await send('Page.captureScreenshot', { format: 'png' });
    const buffer = Buffer.from(screenshot.data, 'base64');
    const framePath = path.join(framesDir, `frame_${String(i).padStart(4, '0')}.png`);
    fs.writeFileSync(framePath, buffer);

    if (i % 25 === 0 || i === totalFrames - 1) {
      const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
      const percent = Math.round(((i + 1) / totalFrames) * 100);
      console.log(`Progress: ${i + 1}/${totalFrames} (${percent}%) in ${elapsed}s`);
    }
  }

  console.log('All frames extracted! Assembling video with ffmpeg...');
  ws.close();

  // Run ffmpeg
  const outputFile = path.join(__dirname, '..', 'images', 'poster-showcase.mp4');
  const inputPattern = path.join(framesDir, 'frame_%04d.png');

  const ffmpegArgs = [
    '-y',
    '-framerate', String(fps),
    '-i', inputPattern,
    '-c:v', 'libx264',
    '-preset', 'slow',
    '-crf', '16',
    '-pix_fmt', 'yuv420p',
    outputFile
  ];

  console.log('Running ffmpeg command: ffmpeg ' + ffmpegArgs.join(' '));
  const ffmpeg = spawn('ffmpeg', ffmpegArgs);

  ffmpeg.stderr.on('data', (d) => {
    // console.log(d.toString());
  });

  ffmpeg.on('close', (code) => {
    if (code === 0) {
      const stats = fs.statSync(outputFile);
      console.log(`SUCCESS! Video created at: ${outputFile} (Size: ${(stats.size / 1024 / 1024).toFixed(2)} MB)`);
    } else {
      console.error(`ffmpeg exited with code ${code}`);
    }
  });
});
