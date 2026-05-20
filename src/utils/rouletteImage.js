const path = require("path");
const fs = require("fs");
const { Jimp, loadFont, measureText, measureTextHeight } = require("jimp");

const FONT_64 = path.join(
  __dirname,
  "../../node_modules/@jimp/plugin-print/fonts/open-sans/open-sans-64-white/open-sans-64-white.fnt"
);

const FONT_16 = path.join(
  __dirname,
  "../../node_modules/@jimp/plugin-print/fonts/open-sans/open-sans-16-white/open-sans-16-white.fnt"
);

const COLOR_MAP = {
  red: 0xc0392bff,
  black: 0x1c1c1cff,
  green: 0x27ae60ff,
};

const SPIN_GIF_PATH = path.join(__dirname, "../assets/roulette-spin.gif");

let font64 = null;
let font16 = null;

const BG_PATH = path.join(__dirname, "../assets/roulette-result.png");

async function fonts() {
  if (!font64) {
    font64 = await loadFont(FONT_64);
    font16 = await loadFont(FONT_16);
  }
  return { font64, font16 };
}

function setPixel(img, x, y, rgba) {
  if (x < 0 || y < 0 || x >= img.bitmap.width || y >= img.bitmap.height) return;

  const idx = (img.bitmap.width * y + x) << 2;
  img.bitmap.data[idx] = (rgba >> 24) & 255;
  img.bitmap.data[idx + 1] = (rgba >> 16) & 255;
  img.bitmap.data[idx + 2] = (rgba >> 8) & 255;
  img.bitmap.data[idx + 3] = rgba & 255;
}

async function renderSpinFrames() {
  if (fs.existsSync(SPIN_GIF_PATH)) {
    return { gif: fs.readFileSync(SPIN_GIF_PATH), frames: null };
  }

  const frames = [];
  for (let i = 0; i < 10; i++) {
    const img = new Jimp({ width: 420, height: 420, color: 0x0a4a25ff });
    frames.push(await img.getBuffer("image/png"));
  }

  return { gif: null, frames };
}

async function renderResultImage(result) {
  const { font64, font16 } = await fonts();
  const { number, color } = result;

  const img = await Jimp.read(BG_PATH);

  const layout = {
    title: { x: 24, y: 20 },
    box: { x: 73, y: 243, w: 356, h: 76 },
    labelOffsetY: 40,
  };

  const box = layout.box;

  for (let y = box.y; y < box.y + box.h; y++) {
    for (let x = box.x; x < box.x + box.w; x++) {
      setPixel(img, x, y, COLOR_MAP[color]);
    }
  }

  const centerX = box.x + box.w / 2;
  const centerY = box.y + box.h / 2;

  const numText = String(number);
  const tw = measureText(font64, numText);
  const th = measureTextHeight(font64, numText, tw);

  img.print({
    font: font64,
    x: Math.round(centerX - tw / 2),
    y: Math.round(centerY - th / 2),
    text: numText,
  });

  return img.getBuffer("image/png");
}

module.exports = { renderSpinFrames, renderResultImage };