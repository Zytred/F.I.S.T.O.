const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const { getUser, updateBalance, setLastCollect } = require("../db");
const { PAYCHECK_COOLDOWN_MS } = require("../config/paycheck");
const { calculatePaycheck, formatDuration } = require("../utils/paycheck");

function getCollectStatus(lastCollectAt) {
  if (!lastCollectAt) {
    return { canCollect: true, remainingMs: 0 };
  }

  const elapsed = Date.now() - lastCollectAt;
  if (elapsed >= PAYCHECK_COOLDOWN_MS) {
    return { canCollect: true, remainingMs: 0 };
  }

  return {
    canCollect: false,
    remainingMs: PAYCHECK_COOLDOWN_MS - elapsed,
  };
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName("collect")
    .setDescription("Collect your hourly paycheck"),

  async execute(interaction) {
    const user = await getUser(interaction.user.id);

    if (!user) {
      return interaction.editReply({
        content: "Could not load your account. Try again.",
      });
    }

    const status = getCollectStatus(user.last_collect_at);
    if (!status.canCollect) {
      return interaction.editReply({
        content: `Your next paycheck is ready in **${formatDuration(status.remainingMs)}**.`,
      });
    }

    const { total, breakdown } = calculatePaycheck(user.inventory);

    await updateBalance(interaction.user.id, total);
    await setLastCollect(interaction.user.id);

    const updated = await getUser(interaction.user.id);
    const lines = breakdown.map((entry) => {
      const suffix =
        entry.owned && entry.owned > 1 ? ` (×${entry.owned})` : "";
      return `• **${entry.label}**${suffix}: +${entry.amount.toLocaleString()}`;
    });

    const embed = new EmbedBuilder()
      .setTitle("Paycheck collected")
      .setColor(0x57f287)
      .setDescription(
        [
          `You received **${total.toLocaleString()} caps**.`,
          "",
          "**Breakdown**",
          ...lines,
          "",
          `New balance: **${updated.balance.toLocaleString()}** caps`,
          `Next paycheck in **1 hour**.`,
        ].join("\n")
      );

    return interaction.editReply({ embeds: [embed] });
  },
};
