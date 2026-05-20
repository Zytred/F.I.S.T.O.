const RANKS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
const SUITS = ["S", "H", "D", "C"];

const SUIT_SYMBOLS = { S: "♠", H: "♥", D: "♦", C: "♣" };

function rankToCode(rank) {
  return rank === "10" ? "0" : rank;
}

function createCard(rank, suit) {
  return {
    rank,
    suit,
    code: `${rankToCode(rank)}${suit}`,
  };
}

function createDeck(deckCount = 6) {
  const deck = [];

  for (let d = 0; d < deckCount; d++) {
    for (const suit of SUITS) {
      for (const rank of RANKS) {
        deck.push(createCard(rank, suit));
      }
    }
  }

  return shuffle(deck);
}

function shuffle(deck) {
  const copy = [...deck];

  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }

  return copy;
}

function cardRankValue(rank) {
  if (rank === "A") return 11;
  if (["K", "Q", "J"].includes(rank)) return 10;
  return parseInt(rank, 10);
}

function handValue(cards) {
  let total = 0;
  let aces = 0;

  for (const card of cards) {
    if (card.rank === "A") {
      aces++;
      total += 11;
    } else {
      total += cardRankValue(card.rank);
    }
  }

  while (total > 21 && aces > 0) {
    total -= 10;
    aces--;
  }

  return total;
}

function isBlackjack(cards) {
  return cards.length === 2 && handValue(cards) === 21;
}

function isSoftHand(cards) {
  let total = 0;
  let aces = 0;

  for (const card of cards) {
    if (card.rank === "A") {
      aces++;
      total += 11;
    } else {
      total += cardRankValue(card.rank);
    }
  }

  while (total > 21 && aces > 0) {
    total -= 10;
    aces--;
  }

  return aces > 0 && total <= 21 && cards.some((c) => c.rank === "A");
}

function formatCard(card) {
  const rank = card.rank;
  return `${rank}${SUIT_SYMBOLS[card.suit]}`;
}

function formatHand(cards) {
  return cards.map(formatCard).join("  ");
}

function canSplitCards(cards) {
  if (cards.length !== 2) return false;
  return cardRankValue(cards[0].rank) === cardRankValue(cards[1].rank);
}

module.exports = {
  createDeck,
  handValue,
  isBlackjack,
  isSoftHand,
  formatCard,
  formatHand,
  canSplitCards,
  cardRankValue,
};
