import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { chromium } from "playwright";

const projectDir = path.resolve(process.env.PROJECT_DIR || "projects/example");
const outDir = path.resolve("dist", path.basename(projectDir));
const fps = Number(process.env.FPS || 30);
const width = Number(process.env.WIDTH || 1080);
const height = Number(process.env.HEIGHT || 1920);
const durationSec = Number(process.env.DURATION || 15);

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".ttf": "font/ttf",
  ".mp3": "audio/mpeg",
  ".m4a": "audio/mp4",
  ".wav": "audio/wav",
};

function startStaticServer(rootDir) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const cleanUrl = decodeURIComponent((req.url || "/").split("?")[0]);
      let filePath = path.join(rootDir, cleanUrl === "/" ? "index.html" : cleanUrl);
      if (!filePath.startsWith(rootDir)) {
        res.writeHead(403);
        return res.end("Forbidden");
      }
      if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        res.writeHead(404);
        return res.end("Not found");
      }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      resolve({ server, port: addr.port });
    });
  });
}

async function main() {
  fs.mkdirSync(outDir, { recursive: true });
  const framesDir = path.join(outDir, "frames");
  fs.mkdirSync(framesDir, { recursive: true });

  const { server, port } = await startStaticServer(projectDir);
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width, height } });

  const url = `http://127.0.0.1:${port}/index.html?render=1`;
  await page.goto(url, { waitUntil: "networkidle" });

  const totalFrames = Math.max(1, Math.round(durationSec * fps));
  for (let i = 0; i < totalFrames; i++) {
    const t = i / fps;
    await page.evaluate((timeSec) => {
      if (typeof window.__seek === "function") {
        window.__seek(timeSec);
      }
    }, t);
    const framePath = path.join(framesDir, `frame_${String(i).padStart(5, "0")}.png`);
    await page.screenshot({ path: framePath, timeout: 60000 });
  }

  await browser.close();
  server.close();

  const outMp4 = path.join(outDir, `${path.basename(projectDir)}.mp4`);
  const ffArgs = [
    "-y",
    "-framerate", String(fps),
    "-i", path.join(framesDir, "frame_%05d.png"),
  ];

  const audioCandidates = ["song.wav", "audio.wav", "mix.mp3", "song.mp3"].map((f) =>
    path.join(projectDir, f)
  );
  const audioFile = audioCandidates.find((f) => fs.existsSync(f));

  if (audioFile) {
    ffArgs.push("-i", audioFile, "-c:v", "libx264", "-pix_fmt", "yuv420p", "-c:a", "aac", "-shortest", outMp4);
  } else {
    ffArgs.push("-c:v", "libx264", "-pix_fmt", "yuv420p", outMp4);
  }

  const res = spawnSync("ffmpeg", ffArgs, { stdio: "inherit" });
  if (res.status !== 0) {
    process.exit(res.status || 1);
  }
  console.log("Rendered:", outMp4);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
