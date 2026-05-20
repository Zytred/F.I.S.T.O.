const { MessageFlags } = require("discord.js");

async function safeReplyError(interaction, content = "Command failed.") {
  try {
    if (interaction.deferred || interaction.replied) {
      await interaction.editReply({
        content,
        embeds: [],
        components: [],
        files: [],
      });
    } else {
      await interaction.reply({
        content,
        flags: MessageFlags.Ephemeral,
      });
    }
  } catch (err) {
    if (err.code !== 10062) {
      console.error("Could not send error reply:", err);
    }
  }
}
module.exports = { safeReplyError };
