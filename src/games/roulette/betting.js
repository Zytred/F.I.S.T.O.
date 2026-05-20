const { hasItem } = require("../../db");
const { getGuildConfig } = require("../../db/guildConfig");
const { HIGH_ROLLER_ITEM_ID, MIN_BET } = require("../../config/economy");
const {
  ROULETTE_MAX_BET_DEFAULT,
  ROULETTE_HIGH_ROLLER_MAX_BET_DEFAULT,
} = require("../../config/defaults");

async function getMaxBet(userId, guildId) {
  const highRoller = await hasItem(userId, HIGH_ROLLER_ITEM_ID);
  const config = guildId ? await getGuildConfig(guildId) : null;

  if (!config) {
    return highRoller
      ? ROULETTE_HIGH_ROLLER_MAX_BET_DEFAULT
      : ROULETTE_MAX_BET_DEFAULT;
  }

  return highRoller
    ? config.rouletteHighRollerMaxBet
    : config.rouletteMaxBet;
}

function validateBet(amount, maxBet, balance) {
  if (amount < MIN_BET) {
    throw new Error(`Minimum bet is **${MIN_BET}** caps.`);
  }
  if (amount > maxBet) {
    throw new Error(
      `Maximum roulette bet is **${maxBet.toLocaleString()}** caps.`
    );
  }
  if (amount > balance) {
    throw new Error("You don't have enough caps for that bet.");
  }
}

function parseBet(type, numberOption) {
  if (type === "number") {
    if (numberOption === null || numberOption === undefined) {
      throw new Error("Pick a **number** between 0 and 36 for a straight bet.");
    }
    if (numberOption < 0 || numberOption > 36) {
      throw new Error("Straight bets must be on **0–36**.");
    }
    return { type: "number", number: numberOption };
  }

  return { type };
}

module.exports = { getMaxBet, validateBet, parseBet };
