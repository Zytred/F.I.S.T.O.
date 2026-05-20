const { EmbedBuilder, AttachmentBuilder } = require("discord.js");
const {
  renderSpinFramesAsync,
  renderResultImageAsync,
} = require("./imageRender");
const { formatBetLabel, getPayoutMultiplier } = require("../games/roulette/wheel");

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function buildSpinEmbed(username, bet, amount) {
  return new EmbedBuilder()
    .setTitle("Roulette")
    .setColor(0xd4af37)
    .setDescription(
      [
        `**${username}** placed a bet`,
        `**Wager:** ${amount.toLocaleString()} caps`,
        `**Bet:** ${formatBetLabel(bet)}`,
        "",
        "The wheel is spinning…",
      ].join("\n")
    )
    .setFooter({ text: "No more bets" });
}

function buildResultEmbed(username, bet, amount, result, won, payout, netChange) {
  const { number, color } = result;
  const colorEmoji =
    color === "red" ? "🔴" : color === "black" ? "⚫" : "🟢";

  const lines = [
    `**${username}**`,
    "",
    `${colorEmoji} **${number}** · **${color.toUpperCase()}**`,
    "",
    `**Your bet:** ${formatBetLabel(bet)} · ${amount.toLocaleString()} caps`,
    `**Payout:** ${getPayoutMultiplier(bet)}:1 (returns ${getPayoutMultiplier(bet)}× wager)`,
    "",
  ];

  if (won) {
    lines.push(`**You won ${payout.toLocaleString()} caps!**`);
    lines.push(`Net: **+${netChange.toLocaleString()}** caps`);
  } else {
    lines.push("**No win this spin.**");
    lines.push(`Net: **-${amount.toLocaleString()}** caps`);
  }

  return new EmbedBuilder()
    .setTitle(won ? "Roulette — Winner!" : "Roulette — Tough luck")
    .setColor(won ? 0x57f287 : 0xed4245)
    .setDescription(lines.join("\n"));
}

async function playSpinAnimation(interaction, username, bet, amount) {
  const spinEmbed = buildSpinEmbed(username, bet, amount);
  const { gif, frames } = await renderSpinFramesAsync();

  if (gif) {
    const attachment = new AttachmentBuilder(gif, { name: "spin.gif" });
    spinEmbed.setImage("attachment://spin.gif");
    await interaction.editReply({ embeds: [spinEmbed], files: [attachment] });
    await sleep(4000);
    return;
  }

  if (frames?.length) {
    for (let i = 0; i < frames.length; i++) {
      const attachment = new AttachmentBuilder(frames[i], {
        name: "spin.png",
      });
      const embed = buildSpinEmbed(username, bet, amount).setImage(
        "attachment://spin.png"
      );
      embed.setFooter({ text: `Spinning… ${i + 1}/${frames.length}` });
      await interaction.editReply({ embeds: [embed], files: [attachment] });
      await sleep(380);
    }
    return;
  }

  await interaction.editReply({ embeds: [spinEmbed] });
  await sleep(3000);
}

async function buildResultPayload(username, bet, amount, result, won, payout) {
  const netChange = won ? payout - amount : -amount;
  const embed = buildResultEmbed(
    username,
    bet,
    amount,
    result,
    won,
    payout,
    netChange
  );

  let files = [];
  try {
    const resultImage = await renderResultImageAsync(result);
    files = [new AttachmentBuilder(resultImage, { name: "result.png" })];
    embed.setImage("attachment://result.png");
  } catch (err) {
    console.error("Roulette result image failed:", err);
  }

  return { embeds: [embed], files };
}

module.exports = {
  playSpinAnimation,
  buildResultPayload,
  buildSpinEmbed,
};
