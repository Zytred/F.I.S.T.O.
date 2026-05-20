const sqlite3 = require("sqlite3").verbose();
const path = require("path");
const {
  ALL_CHANNELS_DEFAULT,
  BLACKJACK_MAX_BET_DEFAULT,
  BLACKJACK_HIGH_ROLLER_MAX_BET_DEFAULT,
  ROULETTE_MAX_BET_DEFAULT,
  ROULETTE_HIGH_ROLLER_MAX_BET_DEFAULT,
} = require("../config/defaults");

const db = new sqlite3.Database(path.join(process.cwd(), "economy.db"));

db.serialize(() => {
  db.run(`
    CREATE TABLE IF NOT EXISTS guild_config (
      guild_id TEXT PRIMARY KEY,
      output_channel_id TEXT,
      all_channels INTEGER NOT NULL DEFAULT 0,
      blackjack_max_bet INTEGER NOT NULL DEFAULT 5000,
      blackjack_high_roller_max_bet INTEGER NOT NULL DEFAULT 100000,
      roulette_max_bet INTEGER NOT NULL DEFAULT 5000,
      roulette_high_roller_max_bet INTEGER NOT NULL DEFAULT 100000
    )
  `);

  db.run(
    "ALTER TABLE guild_config ADD COLUMN roulette_max_bet INTEGER NOT NULL DEFAULT 5000",
    (err) => {
      if (err && !String(err.message).includes("duplicate column")) {
        console.error("Migration error (roulette_max_bet):", err.message);
      }
    }
  );

  db.run(
    "ALTER TABLE guild_config ADD COLUMN roulette_high_roller_max_bet INTEGER NOT NULL DEFAULT 100000",
    (err) => {
      if (err && !String(err.message).includes("duplicate column")) {
        console.error(
          "Migration error (roulette_high_roller_max_bet):",
          err.message
        );
      }
    }
  );
});

function rowToConfig(row) {
  return {
    guildId: row.guild_id,
    outputChannelId: row.output_channel_id || null,
    allChannels: Boolean(row.all_channels),
    blackjackMaxBet: row.blackjack_max_bet,
    blackjackHighRollerMaxBet: row.blackjack_high_roller_max_bet,
    rouletteMaxBet: row.roulette_max_bet ?? ROULETTE_MAX_BET_DEFAULT,
    rouletteHighRollerMaxBet:
      row.roulette_high_roller_max_bet ?? ROULETTE_HIGH_ROLLER_MAX_BET_DEFAULT,
  };
}

function getDefaults(guildId) {
  return {
    guildId,
    outputChannelId: null,
    allChannels: ALL_CHANNELS_DEFAULT,
    blackjackMaxBet: BLACKJACK_MAX_BET_DEFAULT,
    blackjackHighRollerMaxBet: BLACKJACK_HIGH_ROLLER_MAX_BET_DEFAULT,
    rouletteMaxBet: ROULETTE_MAX_BET_DEFAULT,
    rouletteHighRollerMaxBet: ROULETTE_HIGH_ROLLER_MAX_BET_DEFAULT,
  };
}

const configCache = new Map();
const CACHE_TTL_MS = 30_000;

function invalidateGuildConfigCache(guildId) {
  configCache.delete(guildId);
}

function fetchGuildConfig(guildId) {
  return new Promise((resolve, reject) => {
    db.get(
      "SELECT * FROM guild_config WHERE guild_id = ?",
      [guildId],
      (err, row) => {
        if (err) return reject(err);
        if (!row) return resolve(getDefaults(guildId));
        resolve(rowToConfig(row));
      }
    );
  });
}

function getGuildConfig(guildId) {
  const cached = configCache.get(guildId);
  if (cached && cached.expiresAt > Date.now()) {
    return Promise.resolve(cached.config);
  }

  return fetchGuildConfig(guildId).then((config) => {
    configCache.set(guildId, {
      config,
      expiresAt: Date.now() + CACHE_TTL_MS,
    });
    return config;
  });
}

function upsertGuildConfig(guildId, patch) {
  return new Promise(async (resolve, reject) => {
    try {
      const current = await getGuildConfig(guildId);
      const next = { ...current, ...patch, guildId };

      db.run(
        `INSERT INTO guild_config (
          guild_id,
          output_channel_id,
          all_channels,
          blackjack_max_bet,
          blackjack_high_roller_max_bet,
          roulette_max_bet,
          roulette_high_roller_max_bet
        ) VALUES (?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(guild_id) DO UPDATE SET
          output_channel_id = excluded.output_channel_id,
          all_channels = excluded.all_channels,
          blackjack_max_bet = excluded.blackjack_max_bet,
          blackjack_high_roller_max_bet = excluded.blackjack_high_roller_max_bet,
          roulette_max_bet = excluded.roulette_max_bet,
          roulette_high_roller_max_bet = excluded.roulette_high_roller_max_bet`,
        [
          guildId,
          next.outputChannelId,
          next.allChannels ? 1 : 0,
          next.blackjackMaxBet,
          next.blackjackHighRollerMaxBet,
          next.rouletteMaxBet,
          next.rouletteHighRollerMaxBet,
        ],
        (err) => {
          if (err) reject(err);
          else {
            invalidateGuildConfigCache(guildId);
            resolve(next);
          }
        }
      );
    } catch (err) {
      reject(err);
    }
  });
}

function resetGuildConfig(guildId) {
  return upsertGuildConfig(guildId, getDefaults(guildId));
}

module.exports = {
  getGuildConfig,
  upsertGuildConfig,
  resetGuildConfig,
  getDefaults,
  invalidateGuildConfigCache,
};
