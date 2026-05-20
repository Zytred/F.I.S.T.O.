const fs = require("fs");
const path = require("path");

const LOCK_PATH = path.join(__dirname, "..", "..", ".fisto-bot.lock");

function ensureSingleInstance() {
  if (fs.existsSync(LOCK_PATH)) {
    const raw = fs.readFileSync(LOCK_PATH, "utf8").trim();
    const pid = Number.parseInt(raw, 10);

    if (!Number.isNaN(pid)) {
      try {
        process.kill(pid, 0);
        console.error(
          `Another bot instance is already running (PID ${pid}). Stop it before starting again.`
        );
        console.error(`Lock file: ${LOCK_PATH}`);
        process.exit(1);
      } catch {
        // Stale lock from a crashed process.
      }
    }
  }

  fs.writeFileSync(LOCK_PATH, String(process.pid));
  console.log(`Instance lock: ${LOCK_PATH} (PID ${process.pid})`);

  const release = () => {
    try {
      if (fs.existsSync(LOCK_PATH)) {
        const current = fs.readFileSync(LOCK_PATH, "utf8").trim();
        if (current === String(process.pid)) {
          fs.unlinkSync(LOCK_PATH);
        }
      }
    } catch {
      // ignore
    }
  };

  process.on("exit", release);
  process.on("SIGINT", () => {
    release();
    process.exit(0);
  });
  process.on("SIGTERM", () => {
    release();
    process.exit(0);
  });
}

module.exports = { ensureSingleInstance, LOCK_PATH };
