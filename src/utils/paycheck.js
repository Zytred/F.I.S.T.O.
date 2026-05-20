const {
  PAYCHECK_BASE_AMOUNT,
  PAYCHECK_ITEM_BONUSES,
  getPaycheckBonusLabel,
} = require("../config/paycheck");

function calculatePaycheck(inventory) {
  const items = Array.isArray(inventory) ? inventory : [];
  const breakdown = [
    { label: "Base paycheck", amount: PAYCHECK_BASE_AMOUNT },
  ];
  let total = PAYCHECK_BASE_AMOUNT;

  for (const [itemId, bonusPer] of Object.entries(PAYCHECK_ITEM_BONUSES)) {
    const owned = items.filter((id) => id === itemId).length;
    if (owned === 0) continue;

    const amount = bonusPer * owned;
    total += amount;
    breakdown.push({
      label: getPaycheckBonusLabel(itemId),
      amount,
      owned,
    });
  }

  return { total, breakdown };
}

function formatDuration(ms) {
  const totalSeconds = Math.ceil(ms / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const parts = [];
  if (hours > 0) parts.push(`${hours}h`);
  if (minutes > 0) parts.push(`${minutes}m`);
  if (seconds > 0 && hours === 0) parts.push(`${seconds}s`);
  return parts.join(" ") || "0s";
}

module.exports = { calculatePaycheck, formatDuration };
