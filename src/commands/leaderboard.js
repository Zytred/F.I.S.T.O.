const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const { getAllUsers } = require("../db");

const DISCORD_ID_PATTERN = /^\d{17,20}$/;

module.exports = {
  data: new SlashCommandBuilder()
    .setName("leaderboard")
    .setDescription("Top caps holders"),

  async execute(interaction) {
    const users = await getAllUsers();
    const validUsers = users.filter((u) => DISCORD_ID_PATTERN.test(u.user_id));

    const embed = new EmbedBuilder()
      .setTitle("Caps Leaderboard")
      .setColor(0x2b2d31);

    if (!validUsers.length) {
      embed.setDescription("No one on the leaderboard yet.");
      return interaction.editReply({ embeds: [embed] });
    }

    const fetched = await Promise.all(
      validUsers.map(async (u) => {
        const member = await interaction.client.users
          .fetch(u.user_id)
          .catch(() => null);
        if (!member) return null;
        return { mention: `<@${u.user_id}>`, balance: u.balance };
      })
    );

    const entries = fetched.filter(Boolean);

    if (!entries.length) {
      embed.setDescription("No one on the leaderboard yet.");
      return interaction.editReply({ embeds: [embed] });
    }

    const lines = entries.map(
      (entry, i) => `${i + 1}. ${entry.mention} — ${entry.balance}`
    );

    embed.setDescription(lines.join("\n"));

    await interaction.editReply({ embeds: [embed] });
  },
};
