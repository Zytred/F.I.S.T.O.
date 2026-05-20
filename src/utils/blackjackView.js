const {
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  AttachmentBuilder,
} = require("discord.js");
const { renderBlackjackTableAsync } = require("./imageRender");
const { handValue } = require("../games/blackjack/deck");

async function buildBlackjackPayload(game, username) {
  const hideHole = !game.holeRevealed;
  const playerHands = game.hands.map((h) => h.cards);
  const activeHand = game.getActiveHand();

  let imageBuffer = null;
  try {
    imageBuffer = await renderBlackjackTableAsync(
      playerHands,
      game.dealer.cards,
      hideHole
    );
  } catch (err) {
    console.error("Card image render failed:", err);
  }

  const playerText = game.hands
    .map((hand, i) => game.getPlayerHandText(hand, i))
    .join("\n\n");

  const embed = new EmbedBuilder()
    .setTitle("Blackjack")
    .setColor(0x2b2d31)
    .setDescription(
      [
        `**Player:** ${username}`,
        `**Total wagered:** ${game.totalWagered.toLocaleString()} caps`,
        "",
        game.getDealerHandText(),
        "",
        playerText,
      ].join("\n")
    );

  if (game.phase === "ended" && game.resultText) {
    embed.addFields({ name: "Result", value: game.resultText });
  } else if (game.phase === "playing") {
    embed.setFooter({
      text: `Active hand: ${handValue(activeHand.cards)} · Hit, Stand, Double, or Split`,
    });
  }

  const files = [];
  if (imageBuffer) {
    files.push(new AttachmentBuilder(imageBuffer, { name: "table.png" }));
    embed.setImage("attachment://table.png");
  }

  const components =
    game.phase === "playing" ? [buildActionRow(game)] : [];

  return { embeds: [embed], components, files };
}

function buildActionRow(game) {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId("bj_hit")
      .setLabel("Hit")
      .setStyle(ButtonStyle.Primary)
      .setDisabled(!game.canHit()),
    new ButtonBuilder()
      .setCustomId("bj_stand")
      .setLabel("Stand")
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(!game.canStand()),
    new ButtonBuilder()
      .setCustomId("bj_double")
      .setLabel("Double")
      .setStyle(ButtonStyle.Success)
      .setDisabled(!game.canDouble()),
    new ButtonBuilder()
      .setCustomId("bj_split")
      .setLabel("Split")
      .setStyle(ButtonStyle.Danger)
      .setDisabled(!game.canSplit())
  );
}

function buildBlackjackCompleteNotice(options = {}) {
  const { timedOut = false } = options;

  const embed = new EmbedBuilder()
    .setTitle("Blackjack")
    .setColor(0x2b2d31)
    .setDescription(
      timedOut
        ? "⏱️ Game timed out — see the results below."
        : "Game complete — see the results below."
    );

  return { embeds: [embed], components: [], files: [] };
}

module.exports = {
  buildBlackjackPayload,
  buildBlackjackCompleteNotice,
};
