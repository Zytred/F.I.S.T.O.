const RED_NUMBERS = new Set([
  1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36,
]);

const WHEEL_ORDER = [
  0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10,
  5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26,
];

function getColor(number) {
  if (number === 0) return "green";
  return RED_NUMBERS.has(number) ? "red" : "black";
}

function spin() {
  const index = Math.floor(Math.random() * WHEEL_ORDER.length);
  const number = WHEEL_ORDER[index];
  return { number, color: getColor(number) };
}

function formatBetLabel(bet) {
  const labels = {
    red: "Red",
    black: "Black",
    odd: "Odd",
    even: "Even",
    low: "1–18",
    high: "19–36",
    dozen_1: "1st dozen (1–12)",
    dozen_2: "2nd dozen (13–24)",
    dozen_3: "3rd dozen (25–36)",
    number: `Number ${bet.number}`,
  };
  return labels[bet.type] || bet.type;
}

function isWinningBet(bet, result) {
  const { number, color } = result;

  switch (bet.type) {
    case "red":
      return color === "red";
    case "black":
      return color === "black";
    case "odd":
      return number !== 0 && number % 2 === 1;
    case "even":
      return number !== 0 && number % 2 === 0;
    case "low":
      return number >= 1 && number <= 18;
    case "high":
      return number >= 19 && number <= 36;
    case "dozen_1":
      return number >= 1 && number <= 12;
    case "dozen_2":
      return number >= 13 && number <= 24;
    case "dozen_3":
      return number >= 25 && number <= 36;
    case "number":
      return number === bet.number;
    default:
      return false;
  }
}

function getPayoutMultiplier(bet) {
  if (bet.type === "number") return 36;
  if (bet.type.startsWith("dozen_")) return 3;
  return 2;
}

function calculatePayout(bet, won) {
  if (!won) return 0;
  return bet.amount * getPayoutMultiplier(bet);
}

module.exports = {
  RED_NUMBERS,
  WHEEL_ORDER,
  getColor,
  spin,
  formatBetLabel,
  isWinningBet,
  getPayoutMultiplier,
  calculatePayout,
};
