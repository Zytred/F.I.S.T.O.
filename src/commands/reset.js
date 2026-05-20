const { SlashCommandBuilder, PermissionFlagsBits } = require("discord.js");
const { resetUser, STARTING_BALANCE } = require("../db");
const { endGame } = require("../games/blackjack/manager");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("reset")
    .setDescription("Admin only: reset a user's caps and inventory")
    .addUserOption((option) =>
      option
        .setName("user")
        .setDescription("Target user")
        .setRequired(true)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  async execute(interaction) {
    const target = interaction.options.getUser("user");

    try {
      await resetUser(target.id);
      endGame(target.id);

      await interaction.editReply(
        `Reset **${target.username}**: **${STARTING_BALANCE} caps**, inventory cleared.`
      );
    } catch (err) {
      console.error("Reset error:", err);
      await interaction.editReply(
        "Failed to reset that user. Try again in a moment."
      );
    }
  },
};
