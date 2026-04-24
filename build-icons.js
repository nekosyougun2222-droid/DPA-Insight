const fs = require("fs");
const path = require("path");
const zlib = require("zlib");

const SRC = path.join(__dirname, "icons", "icon.svg");
const OUT_DIR = path.join(__dirname, "icons");

const TARGETS = [
  { file: "icon-192.png", size: 192, pad: 0 },
  { file: "icon-512.png", size: 512, pad: 0 },
  { file: "apple-touch-icon.png", size: 180, pad: 0 },
  { file: "icon-maskable-512.png", size: 512, pad: 64 },
  { file: "favicon-32.png", size: 32, pad: 0 },
];

async function main() {
  if (!fs.existsSync(SRC)) {
    console.warn(`[build-icons] source svg not found: ${SRC}. skipped.`);
    return;
  }

  let sharp = null;
  try {
    sharp = require("sharp");
  } catch (err) {
    console.warn("[build-icons] 'sharp' not installed. falling back to pure-JS PNG generator.");
  }

  const svg = fs.readFileSync(SRC);
  for (const t of TARGETS) {
    const outPath = path.join(OUT_DIR, t.file);
    try {
      if (sharp) {
        const inner = t.size - t.pad * 2;
        const base = sharp(svg).resize(inner, inner, { fit: "contain" });
        if (t.pad > 0) {
          await base
            .extend({
              top: t.pad,
              bottom: t.pad,
              left: t.pad,
              right: t.pad,
              background: { r: 27, g: 18, b: 48, alpha: 1 },
            })
            .png()
            .toFile(outPath);
        } else {
          await base.png().toFile(outPath);
        }
      } else {
        const buf = encodeFallbackPng(t.size, t.pad);
        fs.writeFileSync(outPath, buf);
      }
      console.log(`[build-icons] wrote ${t.file} (${t.size}x${t.size}) via ${sharp ? "sharp" : "fallback"}`);
    } catch (err) {
      console.error(`[build-icons] failed ${t.file}: ${err.message}`);
    }
  }
}

/* -----------------------------------------------------------
   Pure-JS PNG fallback (no native deps).
   Renders a diagonal pink→purple gradient square with a white
   "DPA" text-like glyph block. Good enough for iOS home-screen
   placeholder until 'sharp' is available (e.g. on Render build).
   ----------------------------------------------------------- */

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, "ascii");
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crc]);
}

function lerpColor(a, b, t) {
  return {
    r: Math.round(a.r + (b.r - a.r) * t),
    g: Math.round(a.g + (b.g - a.g) * t),
    b: Math.round(a.b + (b.b - a.b) * t),
  };
}

function encodeFallbackPng(size, pad) {
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const width = size;
  const height = size;

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr.writeUInt8(8, 8);
  ihdr.writeUInt8(6, 9);
  ihdr.writeUInt8(0, 10);
  ihdr.writeUInt8(0, 11);
  ihdr.writeUInt8(0, 12);

  const rowSize = width * 4;
  const raw = Buffer.alloc((rowSize + 1) * height);
  const c1 = { r: 0xff, g: 0x5c, b: 0x9e };
  const c2 = { r: 0xa0, g: 0x60, b: 0xe8 };
  const c3 = { r: 0x5f, g: 0x3f, b: 0xb8 };
  const outer = { r: 0x1b, g: 0x12, b: 0x30 };

  let offset = 0;
  for (let y = 0; y < height; y++) {
    raw[offset++] = 0;
    for (let x = 0; x < width; x++) {
      const inPadded = x < pad || y < pad || x >= width - pad || y >= height - pad;
      if (inPadded) {
        raw[offset++] = outer.r;
        raw[offset++] = outer.g;
        raw[offset++] = outer.b;
        raw[offset++] = 0xff;
        continue;
      }
      const ix = (x - pad) / Math.max(1, width - pad * 2);
      const iy = (y - pad) / Math.max(1, height - pad * 2);
      const diag = (ix + iy) / 2;
      let c;
      if (diag < 0.55) {
        c = lerpColor(c1, c2, diag / 0.55);
      } else {
        c = lerpColor(c2, c3, (diag - 0.55) / 0.45);
      }
      const cx = 0.3, cy = 0.25;
      const dx = ix - cx, dy = iy - cy;
      const d = Math.sqrt(dx * dx + dy * dy);
      const shine = Math.max(0, 1 - d / 0.6) * 0.4;
      c = {
        r: Math.min(255, Math.round(c.r + (255 - c.r) * shine)),
        g: Math.min(255, Math.round(c.g + (255 - c.g) * shine)),
        b: Math.min(255, Math.round(c.b + (255 - c.b) * shine)),
      };
      if (isInsideDpaGlyph(ix, iy)) {
        c = { r: 255, g: 255, b: 255 };
      } else if (isInsideInsightBar(ix, iy)) {
        c = { r: 255, g: 231, b: 163 };
      }
      raw[offset++] = c.r;
      raw[offset++] = c.g;
      raw[offset++] = c.b;
      raw[offset++] = 0xff;
    }
  }

  const compressed = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    signature,
    chunk("IHDR", ihdr),
    chunk("IDAT", compressed),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

function isInsideDpaGlyph(x, y) {
  if (y < 0.48 || y > 0.62) return false;
  const segments = [
    [0.18, 0.34],
    [0.42, 0.58],
    [0.66, 0.82],
  ];
  for (const [a, b] of segments) {
    if (x >= a && x <= b) {
      const t = (x - a) / (b - a);
      const edge = Math.min(t, 1 - t);
      if (edge > 0.12) return true;
    }
  }
  return false;
}

function isInsideInsightBar(x, y) {
  return y >= 0.68 && y <= 0.72 && x >= 0.2 && x <= 0.8;
}

main().catch((err) => {
  console.error(`[build-icons] fatal: ${err.message}`);
  process.exitCode = 0;
});
