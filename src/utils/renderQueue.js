/** Serializes CPU-heavy Jimp work so the event loop can still ack interactions. */
let tail = Promise.resolve();

function enqueueTask(task) {
  const result = tail.then(() => task());
  tail = result.catch(() => {});
  return result;
}

module.exports = { enqueueTask };
