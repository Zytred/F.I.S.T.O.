const { parentPort } = require("worker_threads");
const { renderBlackjackTable } = require("../utils/cardImage");
const {
  renderSpinFrames,
  renderResultImage,
} = require("../utils/rouletteImage");

parentPort.on("message", async (message) => {
  const { id, type, args } = message;

  try {
    let buffer;

    if (type === "blackjack") {
      buffer = await renderBlackjackTable(...args);
    } else if (type === "rouletteSpin") {
      const result = await renderSpinFrames();
      parentPort.postMessage({ id, ok: true, result });
      return;
    } else if (type === "rouletteResult") {
      buffer = await renderResultImage(...args);
    } else {
      throw new Error(`Unknown render type: ${type}`);
    }

    parentPort.postMessage({
      id,
      ok: true,
      buffer: buffer ? buffer.toString("base64") : null,
    });
  } catch (err) {
    parentPort.postMessage({
      id,
      ok: false,
      error: err?.message || String(err),
    });
  }
});
