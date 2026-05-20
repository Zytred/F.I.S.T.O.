const { BlackjackGame } = require("./engine");
const { GAME_TIMEOUT_MS } = require("./constants");
const { hasItem } = require("../../db");
const { getGuildConfig } = require("../../db/guildConfig");
const { HIGH_ROLLER_ITEM_ID, MIN_BET } = require("./constants");

const activeGames = new Map();

async function getMaxBet(userId, guildId) {
  const config = guildId
    ? await getGuildConfig(guildId)
    : null;
  const highRoller = await hasItem(userId, HIGH_ROLLER_ITEM_ID);

  if (!config) {
    const { DEFAULT_MAX_BET, HIGH_ROLLER_MAX_BET } = require("./constants");
    return highRoller ? HIGH_ROLLER_MAX_BET : DEFAULT_MAX_BET;
  }

  return highRoller
    ? config.blackjackHighRollerMaxBet
    : config.blackjackMaxBet;
}

function getGame(userId) {
  return activeGames.get(userId) ?? null;
}

function endGame(userId) {
  const game = activeGames.get(userId);
  if (!game) return null;

  if (game.timeout) clearTimeout(game.timeout);
  activeGames.delete(userId);
  return game;
}

/** Clears in-memory games that never got a Discord message (failed interaction). */
async function recoverOrphanedGame(userId, refundBalance) {
  const game = activeGames.get(userId);
  if (!game || game.messageId) return false;

  if (!game.settled && refundBalance) {
    await refundBalance(userId, game.totalWagered);
  }

  endGame(userId);
  return true;
}

function scheduleTimeout(userId, onTimeout) {
  const game = activeGames.get(userId);
  if (!game) return;

  if (game.timeout) clearTimeout(game.timeout);

  game.timeout = setTimeout(() => {
    if (activeGames.get(userId) === game) {
      onTimeout(userId, game);
    }
  }, GAME_TIMEOUT_MS);
}

function startGame(userId, bet) {
  if (activeGames.has(userId)) {
    throw new Error("You already have an active blackjack game.");
  }

  const game = new BlackjackGame(userId, bet);
  game.dealInitial();
  activeGames.set(userId, game);
  return game;
}

function validateBet(amount, maxBet, balance) {
  if (amount < MIN_BET) {
    throw new Error(`Minimum bet is **${MIN_BET}** caps.`);
  }
  if (amount > maxBet) {
    throw new Error(`Maximum bet is **${maxBet.toLocaleString()}** caps.`);
  }
  if (amount > balance) {
    throw new Error("You don't have enough caps for that bet.");
  }
}

module.exports = {
  activeGames,
  getGame,
  endGame,
  startGame,
  getMaxBet,
  validateBet,
  scheduleTimeout,
  recoverOrphanedGame,
};
