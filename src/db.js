const sqlite3 = require("sqlite3").verbose();

const STARTING_BALANCE = 500;

const db = new sqlite3.Database("./economy.db");
db.serialize(() => {
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      user_id TEXT PRIMARY KEY,
      balance INTEGER DEFAULT 100,
      inventory TEXT DEFAULT '[]'
    )
  `);

  db.run(
    "ALTER TABLE users ADD COLUMN inventory TEXT DEFAULT '[]'",
    (err) => {
      if (err && !String(err.message).includes("duplicate column")) {
        console.error("Migration error:", err.message);
      }
    }
  );

  db.run("ALTER TABLE users ADD COLUMN last_collect_at INTEGER", (err) => {
    if (err && !String(err.message).includes("duplicate column")) {
      console.error("Migration error (last_collect_at):", err.message);
    }
  });
});

function getUser(userId) {
  return new Promise((resolve) => {
    db.get(
      "SELECT * FROM users WHERE user_id = ?",
      [userId],
      (err, row) => {
        if (err) {
          console.error(err);
          return resolve(null);
        }

        if (row) {
          try {
            row.inventory = JSON.parse(row.inventory || "[]");
          } catch {
            row.inventory = [];
          }
          row.last_collect_at = row.last_collect_at ?? null;
          return resolve(row);
        }

        const newUser = {
          user_id: userId,
          balance: STARTING_BALANCE,
          inventory: [],
          last_collect_at: null,
        };

        db.run(
          "INSERT INTO users (user_id, balance, inventory) VALUES (?, ?, ?)",
          [userId, STARTING_BALANCE, JSON.stringify([])],
          (insertErr) => {
            if (insertErr) console.error(insertErr);
            resolve(newUser);
          }
        );
      }
    );
  });
}

function updateBalance(userId, amount) {
  return new Promise((resolve, reject) => {
    db.run(
      "UPDATE users SET balance = balance + ? WHERE user_id = ?",
      [amount, userId],
      (err) => {
        if (err) {
          console.error(err);
          return reject(err);
        }
        resolve();
      }
    );
  });
}

function setInventory(userId, inventory) {
  return new Promise((resolve, reject) => {
    db.run(
      "UPDATE users SET inventory = ? WHERE user_id = ?",
      [JSON.stringify(inventory), userId],
      (err) => {
        if (err) {
          console.error(err);
          return reject(err);
        }
        resolve();
      }
    );
  });
}

async function purchaseItem(userId, itemId, price) {
  const user = await getUser(userId);
  if (!user) throw new Error("User not found");
  if (user.balance < price) throw new Error("Insufficient balance");

  const inventory = Array.isArray(user.inventory) ? [...user.inventory] : [];
  inventory.push(itemId);

  await new Promise((resolve, reject) => {
    db.run(
      "UPDATE users SET balance = ?, inventory = ? WHERE user_id = ?",
      [user.balance - price, JSON.stringify(inventory), userId],
      (err) => {
        if (err) reject(err);
        else resolve();
      }
    );
  });

  return { balance: user.balance - price, inventory };
}

function getAllUsers() {
  return new Promise((resolve, reject) => {
    db.all(
      `SELECT user_id, balance FROM users
       WHERE user_id GLOB '[0-9]*'
         AND user_id NOT GLOB '*[^0-9]*'
         AND length(user_id) >= 17
       ORDER BY balance DESC
       LIMIT 10`,
      [],
      (err, rows) => {
        if (err) {
          console.error(err);
          return reject(err);
        }
        resolve(rows || []);
      }
    );
  });
}

async function hasItem(userId, itemId) {
  const user = await getUser(userId);
  if (!user) return false;
  return user.inventory.includes(itemId);
}

async function getInventory(userId) {
  const user = await getUser(userId);
  if (!user) return [];
  return Array.isArray(user.inventory) ? user.inventory : [];
}

async function removeItem(userId, itemId, amount = 1) {
  const user = await getUser(userId);
  if (!user) throw new Error("User not found");

  const inventory = Array.isArray(user.inventory) ? [...user.inventory] : [];
  let removed = 0;

  for (let i = 0; i < amount; i++) {
    const index = inventory.indexOf(itemId);
    if (index === -1) break;
    inventory.splice(index, 1);
    removed++;
  }

  if (removed === 0) {
    return { removed: 0, inventory };
  }

  await setInventory(userId, inventory);
  return { removed, inventory };
}

function setLastCollect(userId, timestamp = Date.now()) {
  return new Promise((resolve, reject) => {
    db.run(
      "UPDATE users SET last_collect_at = ? WHERE user_id = ?",
      [timestamp, userId],
      (err) => {
        if (err) {
          console.error(err);
          return reject(err);
        }
        resolve();
      }
    );
  });
}

function resetUser(userId) {
  return new Promise((resolve, reject) => {
    db.run(
      `INSERT INTO users (user_id, balance, inventory, last_collect_at) VALUES (?, ?, ?, NULL)
       ON CONFLICT(user_id) DO UPDATE SET
         balance = excluded.balance,
         inventory = excluded.inventory,
         last_collect_at = NULL`,
      [userId, STARTING_BALANCE, JSON.stringify([])],
      (err) => {
        if (err) {
          console.error(err);
          return reject(err);
        }
        resolve();
      }
    );
  });
}

function resetAllUsers() {
  return new Promise((resolve, reject) => {
    db.run(
      "UPDATE users SET balance = ?, inventory = ?, last_collect_at = NULL",
      [STARTING_BALANCE, JSON.stringify([])],
      function (err) {
        if (err) {
          console.error(err);
          return reject(err);
        }
        resolve(this.changes);
      }
    );
  });
}

module.exports = {
  STARTING_BALANCE,
  getUser,
  updateBalance,
  getAllUsers,
  hasItem,
  getInventory,
  purchaseItem,
  setInventory,
  removeItem,
  resetUser,
  resetAllUsers,
  setLastCollect,
};
