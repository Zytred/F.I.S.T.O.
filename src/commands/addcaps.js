const { SlashCommandBuilder, PermissionFlagsBits } = require("discord.js");
const { updateBalance, getUser } = require("../db");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("addcaps")
    .setDescription("Admin only: add caps to a user")
    .addUserOption((option) =>
      option
        .setName("user")
        .setDescription("Target user")
        .setRequired(true)
    )
    .addIntegerOption((option) =>
      option
        .setName("amount")
        .setDescription("Amount to add")
        .setRequired(true)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  async execute(interaction) {
    const target = interaction.options.getUser("user");
    const amount = interaction.options.getInteger("amount");

    if (amount === 0) {
      return interaction.editReply("Amount cannot be zero.");
    }

    await getUser(target.id);
    await updateBalance(target.id, amount);

    return interaction.editReply(
      `Added ${amount} caps to ${target.username}.`
    );
  },
};
