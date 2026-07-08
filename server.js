// dg-shadow-filler — THROWAWAY test app for the CaaS disk-guard (v1.14.0).
// On boot it writes FILL_MB (default 60) of zeros to a file in the app's
// WRITABLE layer (git/nixpacks apps get NO named volume) so the guard's
// SizeRw measurement sees it as over-cap. Then serves HTTP on $PORT so the
// container stays "running" and passes health. Delete the deployment + repo
// after the test — this has no real purpose.

const fs = require('fs');
const http = require('http');

const SIZE_MB = Math.max(1, parseInt(process.env.FILL_MB || '60', 10));
const FILE = process.env.FILL_PATH || './disk-fill.bin';

function fill() {
  try {
    const chunk = Buffer.alloc(1024 * 1024, 0); // 1 MiB of zeros
    const fd = fs.openSync(FILE, 'w');
    for (let i = 0; i < SIZE_MB; i++) fs.writeSync(fd, chunk);
    fs.closeSync(fd);
    console.log(`[filler] wrote ${SIZE_MB} MiB to ${FILE} (writable layer)`);
  } catch (e) {
    console.error('[filler] write failed:', e && e.message);
  }
}

fill();

const port = process.env.PORT || 3000;
http
  .createServer((req, res) => {
    let sz = 0;
    try {
      sz = fs.statSync(FILE).size;
    } catch (_) {
      /* file gone */
    }
    res.writeHead(200, { 'Content-Type': 'text/plain' });
    res.end(`dg-shadow-filler ok — fill=${Math.round(sz / 1048576)} MiB\n`);
  })
  .listen(port, () => console.log(`[filler] listening on ${port}`));
