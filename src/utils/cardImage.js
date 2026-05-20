const { Jimp } = require("jimp");

const CARD_BASE = "https://deckofcardsapi.com/static/img";
const SCALE = 0.28;
const PADDING = 6;

async function loadCardImage(code) {
  const url =
    code === "BACK" ? `${CARD_BASE}/back.png` : `${CARD_BASE}/${code}.png`;
  const image = await Jimp.read(url);
  return image.scale(SCALE);
}

async function composeRow(cards) {
  if (!cards.length) {
    return new Jimp({ width: 1, height: 1, color: 0x2b2d31ff });
  }

  const images = await Promise.all(
    cards.map((card) => loadCardImage(card.hidden ? "BACK" : card.code))
  );

  const cardWidth = images[0].bitmap.width;
  const cardHeight = images[0].bitmap.height;
  const width = cards.length * cardWidth + (cards.length + 1) * PADDING;
  const canvas = new Jimp({
    width,
    height: cardHeight + PADDING * 2,
    color: 0x2b2d31ff,
  });

  let x = PADDING;
  for (const image of images) {
    canvas.composite(image, x, PADDING);
    x += cardWidth + PADDING;
  }

  return canvas;
}

async function stackRows(rows) {
  const width = Math.max(...rows.map((r) => r.bitmap.width));
  const height =
    rows.reduce((sum, r) => sum + r.bitmap.height, 0) +
    PADDING * (rows.length + 1);

  const canvas = new Jimp({ width, height, color: 0x2b2d31ff });
  let y = PADDING;

  for (const row of rows) {
    canvas.composite(row, Math.floor((width - row.bitmap.width) / 2), y);
    y += row.bitmap.height + PADDING;
  }

  return canvas;
}

async function renderBlackjackTable(playerHands, dealerCards, hideDealerHole) {
  const dealerDisplay = hideDealerHole
    ? [dealerCards[0], { code: "BACK", hidden: true }].filter(Boolean)
    : dealerCards;

  const dealerRow = await composeRow(dealerDisplay);
  const playerRows = await Promise.all(
    (playerHands.length ? playerHands : [[]]).map((hand) => composeRow(hand))
  );

  const table = await stackRows([dealerRow, ...playerRows]);
  return table.getBuffer("image/png");
}

module.exports = { renderBlackjackTable };
