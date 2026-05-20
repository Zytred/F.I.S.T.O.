const path = require("path");
const { Worker } = require("worker_threads");

let worker;
let nextId = 0;
let taskChain = Promise.resolve();
const pending = new Map();

function getWorker() {
  if (!worker) {
    worker = new Worker(path.join(__dirname, "../workers/imageRenderWorker.js"));

    worker.on("message", (message) => {
      const entry = pending.get(message.id);
      if (!entry) return;
      pending.delete(message.id);

      if (!message.ok) {
        entry.reject(new Error(message.error || "Image render failed"));
        return;
      }

      if (message.result !== undefined) {
        entry.resolve(message.result);
        return;
      }

      entry.resolve(
        message.buffer ? Buffer.from(message.buffer, "base64") : null
      );
    });

    worker.on("error", (err) => {
      for (const entry of pending.values()) {
        entry.reject(err);
      }
      pending.clear();
      worker = null;
    });
  }

  return worker;
}

function runInWorker(type, args) {
  return new Promise((resolve, reject) => {
    const id = ++nextId;
    pending.set(id, { resolve, reject });
    getWorker().postMessage({ id, type, args });
  });
}

function enqueueRender(type, args) {
  const run = taskChain.then(() => runInWorker(type, args));
  taskChain = run.catch(() => {});
  return run;
}

function renderBlackjackTableAsync(playerHands, dealerCards, hideHole) {
  return enqueueRender("blackjack", [playerHands, dealerCards, hideHole]);
}

function renderSpinFramesAsync() {
  return enqueueRender("rouletteSpin", []);
}

function renderResultImageAsync(result) {
  return enqueueRender("rouletteResult", [result]);
}

function warmupImageWorker() {
  return enqueueRender("rouletteResult", [
    { number: 0, color: "green" },
  ]).catch(() => {});
}

module.exports = {
  renderBlackjackTableAsync,
  renderSpinFramesAsync,
  renderResultImageAsync,
  warmupImageWorker,
};
