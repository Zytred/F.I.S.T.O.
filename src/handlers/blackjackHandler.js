const { getUser, updateBalance } = require("../db");
const {
  buildBlackjackPayload,
  buildBlackjackCompleteNotice,
} = require("../utils/blackjackView");
const {
  getGame,
  endGame,
  scheduleTimeout,
} = require("../games/blackjack/manager");

async function settleBlackjack(game) {
  if (game.settled) return;
  game.settled = true;

  const payout = game.getPayout();
  if (payout > 0) {
    await updateBalance(game.userId, payout);
  }
}

async function publishBlackjackResult(channel, game, username) {
  const payload = await buildBlackjackPayload(game, username);
  await channel.send(payload);
  return payload;
}

async function completeBlackjackGame(channel, game, username) {
  await settleBlackjack(game);
  await publishBlackjackResult(channel, game, username);
  endGame(game.userId);
}

function blackjackError(interaction, content) {
  return interaction.followUp({ content, ephemeral: true });
}

async function handleBlackjackButton(interaction) {
  const game = getGame(interaction.user.id);

  if (!game) {
    return blackjackError(
      interaction,
      "You don't have an active blackjack game. Use `/blackjack` to start one."
    );
  }

  if (!game.messageId) {
    game.messageId = interaction.message.id;
  } else if (interaction.message.id !== game.messageId) {
    return blackjackError(
      interaction,
      "This isn't your active game message."
    );
  }

  if (game.phase !== "playing") {
    return blackjackError(interaction, "This game is already over.");
  }

  const id = interaction.customId;
  let balanceCharged = 0;

  try {
    if (id === "bj_hit") {
      if (!game.canHit()) {
        return blackjackError(interaction, "You can't hit right now.");
      }
      game.hit();
    } else if (id === "bj_stand") {
      if (!game.canStand()) {
        return blackjackError(interaction, "You can't stand right now.");
      }
      game.stand();
    } else if (id === "bj_double") {
      if (!game.canDouble()) {
        return blackjackError(interaction, "You can't double down right now.");
      }
      const hand = game.getActiveHand();
      const user = await getUser(interaction.user.id);
      if (!user || user.balance < hand.bet) {
        return blackjackError(
          interaction,
          `You need **${hand.bet}** more caps to double down.`
        );
      }
      await updateBalance(interaction.user.id, -hand.bet);
      balanceCharged = hand.bet;
      game.double(hand.bet);
    } else if (id === "bj_split") {
      if (!game.canSplit()) {
        return blackjackError(interaction, "You can't split right now.");
      }
      const hand = game.getActiveHand();
      const user = await getUser(interaction.user.id);
      if (!user || user.balance < hand.bet) {
        return blackjackError(
          interaction,
          `You need **${hand.bet}** more caps to split.`
        );
      }
      await updateBalance(interaction.user.id, -hand.bet);
      balanceCharged = hand.bet;
      game.split(hand.bet);
    }

    if (game.phase === "ended") {
      await completeBlackjackGame(
        interaction.channel,
        game,
        interaction.user.username
      );
      await interaction.editReply(buildBlackjackCompleteNotice());
      return;
    }

    const payload = await buildBlackjackPayload(
      game,
      interaction.user.username
    );
    await interaction.editReply(payload);
  } catch (err) {
    console.error("Blackjack action error:", err);

    if (balanceCharged > 0) {
      await updateBalance(interaction.user.id, balanceCharged).catch(() => {});
    }

    try {
      await interaction.followUp({
        content:
          "Something went wrong with that action. Any extra bet for double/split was refunded.",
        ephemeral: true,
      });
    } catch {
      // interaction may have expired
    }
  }
}

function registerBlackjackTimeout(userId, client) {
  scheduleTimeout(userId, async (uid, game) => {
    if (game.phase === "playing") {
      while (game.canStand()) {
        game.stand();
      }
    }

    if (game.phase !== "ended") {
      game.playDealer();
    }

    try {
      const channel = await client.channels.fetch(game.channelId);
      const discordUser = await client.users.fetch(uid).catch(() => null);
      const username = discordUser?.username ?? "Player";

      await settleBlackjack(game);
      await publishBlackjackResult(channel, game, username);
    } catch (err) {
      console.error("Blackjack timeout failed:", err);
    } finally {
      endGame(uid);
    }
  });
}

module.exports = {
  handleBlackjackButton,
  registerBlackjackTimeout,
  completeBlackjackGame,
};
