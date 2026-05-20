const {
  createDeck,
  handValue,
  isBlackjack,
  isSoftHand,
  formatHand,
  canSplitCards,
} = require("./deck");

function createHand(bet) {
  return {
    cards: [],
    bet,
    stood: false,
    doubled: false,
    busted: false,
    blackjack: false,
    splitAces: false,
  };
}

class BlackjackGame {
  constructor(userId, bet) {
    this.userId = userId;
    this.deck = createDeck();
    this.dealer = { cards: [] };
    this.hands = [createHand(bet)];
    this.activeHandIndex = 0;
    this.phase = "playing";
    this.splitUsed = false;
    this.holeRevealed = false;
    this.resultText = "";
    this.totalWagered = bet;
    this.messageId = null;
    this.timeout = null;
  }

  draw() {
    if (!this.deck.length) {
      this.deck = createDeck();
    }
    return this.deck.pop();
  }

  getActiveHand() {
    return this.hands[this.activeHandIndex];
  }

  dealerUpcard() {
    return this.dealer.cards[0];
  }

  dealerHasBlackjack() {
    return isBlackjack(this.dealer.cards);
  }

  allPlayerHandsDone() {
    return this.hands.every(
      (h) => h.stood || h.busted || h.blackjack || h.splitAces
    );
  }

  dealInitial() {
    this.hands[0].cards.push(this.draw(), this.draw());
    this.dealer.cards.push(this.draw(), this.draw());

    this.hands[0].blackjack = isBlackjack(this.hands[0].cards);

    if (this.hands[0].blackjack || this.dealerShowsAceOrTen()) {
      this.holeRevealed = true;
    }

    if (this.dealerHasBlackjack()) {
      this.finishGame(this.buildDealerBlackjackMessage());
      return;
    }

    if (this.hands[0].blackjack) {
      this.finishGame(
        `**Blackjack!** You win **${Math.floor(this.hands[0].bet * 2.5)}** caps.`
      );
      return;
    }
  }

  dealerShowsAceOrTen() {
    const up = this.dealerUpcard();
    if (!up) return false;
    return up.rank === "A" || ["10", "J", "Q", "K"].includes(up.rank);
  }

  canHit() {
    if (this.phase !== "playing") return false;
    const hand = this.getActiveHand();
    return (
      !hand.stood &&
      !hand.busted &&
      !hand.blackjack &&
      !hand.splitAces &&
      handValue(hand.cards) < 21
    );
  }

  canStand() {
    if (this.phase !== "playing") return false;
    const hand = this.getActiveHand();
    return !hand.stood && !hand.busted && !hand.blackjack && !hand.splitAces;
  }

  canDouble() {
    if (this.phase !== "playing") return false;
    const hand = this.getActiveHand();
    return (
      hand.cards.length === 2 &&
      !hand.doubled &&
      !hand.stood &&
      !hand.busted &&
      !hand.splitAces
    );
  }

  canSplit() {
    if (this.phase !== "playing" || this.splitUsed) return false;
    const hand = this.getActiveHand();
    return (
      this.hands.length === 1 &&
      hand.cards.length === 2 &&
      canSplitCards(hand.cards) &&
      !hand.doubled
    );
  }

  hit() {
    const hand = this.getActiveHand();
    hand.cards.push(this.draw());

    const total = handValue(hand.cards);
    if (total > 21) {
      hand.busted = true;
      this.advanceHand();
    } else if (total === 21) {
      hand.stood = true;
      this.advanceHand();
    }
  }

  stand() {
    const hand = this.getActiveHand();
    hand.stood = true;
    this.advanceHand();
  }

  double(extraBetCost) {
    const hand = this.getActiveHand();
    hand.bet += extraBetCost;
    this.totalWagered += extraBetCost;
    hand.doubled = true;
    hand.cards.push(this.draw());

    const total = handValue(hand.cards);
    if (total > 21) {
      hand.busted = true;
    } else {
      hand.stood = true;
    }

    this.advanceHand();
  }

  split(extraBetCost) {
    const hand = this.getActiveHand();
    const [first, second] = hand.cards;
    const isAces = first.rank === "A";

    this.totalWagered += extraBetCost;
    this.splitUsed = true;

    const handA = createHand(hand.bet);
    handA.cards = [first, this.draw()];
    handA.splitAces = isAces;
    if (isAces) handA.stood = true;

    const handB = createHand(hand.bet);
    handB.cards = [second, this.draw()];
    handB.splitAces = isAces;
    if (isAces) handB.stood = true;

    this.hands = [handA, handB];
    this.activeHandIndex = 0;

    if (isAces) {
      this.playDealer();
    }
  }

  advanceHand() {
    for (let i = this.activeHandIndex + 1; i < this.hands.length; i++) {
      const hand = this.hands[i];
      if (!hand.stood && !hand.busted && !hand.blackjack && !hand.splitAces) {
        this.activeHandIndex = i;
        return;
      }
    }

    this.playDealer();
  }

  playDealer() {
    this.phase = "dealer";
    this.holeRevealed = true;

    while (handValue(this.dealer.cards) < 17) {
      this.dealer.cards.push(this.draw());
    }

    this.resolvePayouts();
  }

  resolvePayouts() {
    const dealerTotal = handValue(this.dealer.cards);
    const dealerBj = isBlackjack(this.dealer.cards);
    const dealerBust = dealerTotal > 21;

    const lines = [];
    let netPayout = 0;

    for (let i = 0; i < this.hands.length; i++) {
      const hand = this.hands[i];
      const playerTotal = handValue(hand.cards);
      const label = this.hands.length > 1 ? `Hand ${i + 1}` : "Your hand";

      if (hand.busted) {
        lines.push(`${label}: **Bust** (-${hand.bet} caps)`);
        continue;
      }

      if (hand.blackjack && !dealerBj) {
        const win = Math.floor(hand.bet * 2.5);
        netPayout += win;
        lines.push(`${label}: **Blackjack!** (+${win - hand.bet} caps)`);
        continue;
      }

      if (dealerBj) {
        lines.push(`${label}: **Loss** (dealer blackjack, -${hand.bet} caps)`);
        continue;
      }

      if (dealerBust || playerTotal > dealerTotal) {
        netPayout += hand.bet * 2;
        lines.push(`${label}: **Win** (+${hand.bet} caps)`);
        continue;
      }

      if (playerTotal === dealerTotal) {
        netPayout += hand.bet;
        lines.push(`${label}: **Push** (bet returned)`);
        continue;
      }

      lines.push(`${label}: **Loss** (-${hand.bet} caps)`);
    }

    const netChange = netPayout - this.totalWagered;
    const summary =
      netChange > 0
        ? `**Net: +${netChange} caps**`
        : netChange < 0
          ? `**Net: ${netChange} caps**`
          : "**Net: ±0 caps**";

    this.finishGame([...lines, "", summary].join("\n"));
  }

  buildDealerBlackjackMessage() {
    if (this.hands[0].blackjack) {
      return "**Push** — you and the dealer both have blackjack. Bet returned.";
    }
    return "**Dealer blackjack!** You lose your bet.";
  }

  finishGame(resultText) {
    this.phase = "ended";
    this.holeRevealed = true;
    this.resultText = resultText;
  }

  getPayout() {
    if (this.phase !== "ended") return 0;

    if (this.dealerHasBlackjack()) {
      if (this.hands.every((h) => h.blackjack)) {
        return this.totalWagered;
      }
      return 0;
    }

    if (this.hands.length === 1 && this.hands[0].blackjack) {
      return Math.floor(this.hands[0].bet * 2.5);
    }

    const dealerTotal = handValue(this.dealer.cards);
    const dealerBj = isBlackjack(this.dealer.cards);
    const dealerBust = dealerTotal > 21;
    let payout = 0;

    for (const hand of this.hands) {
      if (hand.busted) continue;

      if (hand.blackjack && !dealerBj) {
        payout += Math.floor(hand.bet * 2.5);
        continue;
      }

      if (dealerBj) continue;

      if (dealerBust || handValue(hand.cards) > dealerTotal) {
        payout += hand.bet * 2;
        continue;
      }

      if (handValue(hand.cards) === dealerTotal) {
        payout += hand.bet;
      }
    }

    return payout;
  }

  getPlayerHandText(hand, index) {
    const total = handValue(hand.cards);
    const prefix =
      this.hands.length > 1
        ? `**Hand ${index + 1}**${index === this.activeHandIndex && this.phase === "playing" ? " ◀" : ""}`
        : "**Your hand**";

    let status = `Total: **${hand.busted ? "Bust" : total}**`;
    if (isSoftHand(hand.cards) && !hand.busted && total <= 21) {
      status += " (soft)";
    }
    if (hand.blackjack) status = "**Blackjack**";
    if (hand.doubled) status += " · doubled";
    if (hand.stood && !hand.busted) status += " · stood";

    return `${prefix}\n${formatHand(hand.cards)}\n${status}`;
  }

  getDealerHandText() {
    if (!this.holeRevealed) {
      const up = this.dealer.cards[0];
      const visible = up ? formatHand([up]) : "—";
      return `**Dealer**\n${visible}  🂠\nShowing: **${handValue([up])}**`;
    }

    const total = handValue(this.dealer.cards);
    let status = `Total: **${total > 21 ? "Bust" : total}**`;
    if (isBlackjack(this.dealer.cards)) status = "**Blackjack**";
    else if (isSoftHand(this.dealer.cards) && total <= 21) {
      status += " (soft)";
    }

    return `**Dealer**\n${formatHand(this.dealer.cards)}\n${status}`;
  }
}

module.exports = { BlackjackGame };
