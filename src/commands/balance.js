const { SlashCommandBuilder } = require("discord.js");
const { getUser } = require("../db");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("balance")
    .setDescription("Check your caps"),

  async execute(interaction) {
    const user = await getUser(interaction.user.id);

    if (!user) {
      return interaction.editReply({
        content: "Could not load your balance. Try again.",
        embeds: [],
        components: [],
      });
    }

    await interaction.editReply({
      content: `Caps: **${user.balance}**`,
      embeds: [],
      components: [],
    });
  },
};
