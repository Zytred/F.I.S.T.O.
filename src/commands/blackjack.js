const { SlashCommandBuilder } = require("discord.js");
const { getUser, updateBalance } = require("../db");
const {
  buildBlackjackPayload,
  buildBlackjackCompleteNotice,
} = require("../utils/blackjackView");
const {
  startGame,
  getGame,
  getMaxBet,
  validateBet,
  endGame,
  recoverOrphanedGame,
} = require("../games/blackjack/manager");
const {
  registerBlackjackTimeout,
  completeBlackjackGame,
} = require("../handlers/blackjackHandler");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("blackjack")
    .setDescription("Play blackjack for caps")
    .addIntegerOption((option) =>
      option
        .setName("bet")
        .setDescription("How many caps to bet")
        .setRequired(true)
        .setMinValue(1)
    ),

  async execute(interaction, client) {
    await recoverOrphanedGame(interaction.user.id, updateBalance);

    if (getGame(interaction.user.id)) {
      return interaction.editReply({
        content:
          "You already have an active game. Finish it before starting a new one.",
      });
    }

    const bet = interaction.options.getInteger("bet");
    const user = await getUser(interaction.user.id);

    if (!user) {
      return interaction.editReply({
        content: "Could not load your account.",
      });
    }

    const maxBet = await getMaxBet(
      interaction.user.id,
      interaction.guildId
    );
    try {
      validateBet(bet, maxBet, user.balance);
    } catch (err) {
      return interaction.editReply({ content: err.message });
    }

    let game;
    let betDeducted = false;

    try {
      await updateBalance(interaction.user.id, -bet);
      betDeducted = true;

      game = startGame(interaction.user.id, bet);
      game.channelId = interaction.channelId;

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

      const message = await interaction.fetchReply();
      game.messageId = message.id;
      registerBlackjackTimeout(interaction.user.id, client);
    } catch (err) {
      console.error("Blackjack start error:", err);

      if (game) {
        endGame(interaction.user.id);
      } else if (betDeducted) {
        await updateBalance(interaction.user.id, bet).catch(() => {});
      }

      try {
        await interaction.editReply({
          content:
            "Could not start blackjack. Your bet was refunded if it was charged.",
          embeds: [],
          components: [],
          files: [],
        });
      } catch {
        await recoverOrphanedGame(interaction.user.id, updateBalance);
      }
    }
  },
};
