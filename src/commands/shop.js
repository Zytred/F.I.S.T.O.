const { SlashCommandBuilder } = require("discord.js");
const { buildShopMessage } = require("../utils/shopView");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("shop")
    .setDescription("View shop"),

  async execute(interaction) {
    await interaction.editReply(buildShopMessage(0));
  },
};
