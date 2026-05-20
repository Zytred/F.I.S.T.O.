const { SlashCommandBuilder } = require("discord.js");
const { getUser, updateBalance } = require("../db");
const { getMaxBet, validateBet, parseBet } = require("../games/roulette/betting");
const {
  spin,
  isWinningBet,
  calculatePayout,
} = require("../games/roulette/wheel");
const {
  playSpinAnimation,
  buildResultPayload,
  buildSpinEmbed,
} = require("../utils/rouletteView");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("roulette")
    .setDescription("Play roulette for caps")
    .addIntegerOption((option) =>
      option
        .setName("bet")
        .setDescription("How many caps to wager")
        .setRequired(true)
        .setMinValue(1)
    )
    .addStringOption((option) =>
      option
        .setName("type")
        .setDescription("What to bet on")
        .setRequired(true)
        .addChoices(
          { name: "Red", value: "red" },
          { name: "Black", value: "black" },
          { name: "Odd", value: "odd" },
          { name: "Even", value: "even" },
          { name: "Low (1–18)", value: "low" },
          { name: "High (19–36)", value: "high" },
          { name: "1st dozen (1–12)", value: "dozen_1" },
          { name: "2nd dozen (13–24)", value: "dozen_2" },
          { name: "3rd dozen (25–36)", value: "dozen_3" },
          { name: "Straight number", value: "number" }
        )
    )
    .addIntegerOption((option) =>
      option
        .setName("number")
        .setDescription("0–36 (required for straight number bets)")
        .setMinValue(0)
        .setMaxValue(36)
    ),

  async execute(interaction) {
    const amount = interaction.options.getInteger("bet");
    const type = interaction.options.getString("type");
    const numberOption = interaction.options.getInteger("number");

    let bet;
    try {
      bet = parseBet(type, numberOption);
    } catch (err) {
      return interaction.editReply({ content: err.message });
    }

    bet.amount = amount;

    const user = await getUser(interaction.user.id);
    if (!user) {
      return interaction.editReply({
        content: "Could not load your account.",
      });
    }

    const maxBet = await getMaxBet(interaction.user.id, interaction.guildId);

    try {
      validateBet(amount, maxBet, user.balance);
    } catch (err) {
      return interaction.editReply({ content: err.message });
    }

    await updateBalance(interaction.user.id, -amount);

    const result = spin();
    const won = isWinningBet(bet, result);
    const payout = calculatePayout(bet, won);

    try {
      await playSpinAnimation(
        interaction,
        interaction.user.username,
        bet,
        amount
      );

      if (payout > 0) {
        await updateBalance(interaction.user.id, payout);
      }

      const payload = await buildResultPayload(
        interaction.user.username,
        bet,
        amount,
        result,
        won,
        payout
      );

      await interaction.channel.send(payload);
      await interaction.editReply({
        embeds: [
          buildSpinEmbed(interaction.user.username, bet, amount).setDescription(
            "Spin complete — result posted below."
          ),
        ],
        files: [],
      });
    } catch (err) {
      console.error("Roulette error:", err);

      if (payout > 0) {
        await updateBalance(interaction.user.id, -payout).catch(() => {});
      }
      await updateBalance(interaction.user.id, amount).catch(() => {});

      const spinEmbed = buildSpinEmbed(
        interaction.user.username,
        bet,
        amount
      );

      try {
        await interaction.editReply({
          embeds: [
            spinEmbed.setDescription(
              "Something went wrong during the spin. Your bet was refunded."
            ),
          ],
          files: [],
        });
      } catch {
        // interaction may have expired
      }
    }
  },
};
