const { SlashCommandBuilder } = require("discord.js");
const { resetAllUsers, STARTING_BALANCE } = require("../db");

const OWNER_ID = "958771688256983060";

module.exports = {
  data: new SlashCommandBuilder()
    .setName("reseteconomy")
    .setDescription("Reset every user's caps and inventory"),

  async execute(interaction) {
    if (interaction.user.id !== OWNER_ID) {
      return interaction.editReply({
        content: "You cannot use this command.",
      });
    }

    const count = await resetAllUsers();

    return interaction.editReply(
      `Economy reset complete. **${count}** user(s) set to **${STARTING_BALANCE} caps** with empty inventories.`
    );
  },
};
