const { SlashCommandBuilder } = require("discord.js");

const OWNER_ID = "958771688256983060";

module.exports = {
  data: new SlashCommandBuilder()
    .setName("stop")
    .setDescription("Shut down the bot"),

  async execute(interaction, client) {
    if (interaction.user.id !== OWNER_ID) {
      return interaction.editReply({
        content: "You cannot use this command.",
      });
    }

    await interaction.editReply({
      content: "Shutting down...",
    });

    console.log(`Stop requested by ${interaction.user.tag}`);

    client.destroy();
    process.exit(0);
  },
};
