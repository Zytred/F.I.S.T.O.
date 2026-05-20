const { SHOP_ITEMS } = require("./shopItems");

const PAYCHECK_BASE_AMOUNT = 500;

const PAYCHECK_COOLDOWN_MS = 60 * 60 * 1000;

const PAYCHECK_ITEM_BONUSES = {
  high_roller: 10000,
  raider: 500,
  vaultDweller: 250
};

function getPaycheckBonusLabel(itemId) {
  return SHOP_ITEMS[itemId]?.name ?? itemId;
}

module.exports = {
  PAYCHECK_BASE_AMOUNT,
  PAYCHECK_COOLDOWN_MS,
  PAYCHECK_ITEM_BONUSES,
  getPaycheckBonusLabel,
};
