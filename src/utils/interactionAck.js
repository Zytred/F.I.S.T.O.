const { MessageFlags } = require("discord.js");
const {
  wasAlreadyAcknowledged,
  markAcknowledged,
  explainUnknownInteraction,
} = require("./gatewayHealth");

/** Discord rejects interactions not acked within ~3 seconds of creation. */
const MAX_INTERACTION_AGE_MS = 2800;

const EPHEMERAL_SLASH_COMMANDS = new Set([
  "blackjack",
  "roulette",
  "collect",
  "config",
  "stop",
  "reseteconomy",
]);

function getInteractionAge(interaction) {
  return Date.now() - interaction.createdTimestamp;
}

function isStale(interaction) {
  return getInteractionAge(interaction) > MAX_INTERACTION_AGE_MS;
}

async function ackSlashCommand(interaction) {
  if (wasAlreadyAcknowledged(interaction.id)) {
    return;
  }

  try {
    if (EPHEMERAL_SLASH_COMMANDS.has(interaction.commandName)) {
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    } else {
      await interaction.deferReply();
    }
    markAcknowledged(interaction.id);
  } catch (err) {
    if (err.code === 10062) {
      explainUnknownInteraction(interaction, getInteractionAge);
    }
    throw err;
  }
}

async function ackComponent(interaction) {
  if (wasAlreadyAcknowledged(interaction.id)) {
    return;
  }

  try {
    if (interaction.isStringSelectMenu()) {
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    } else {
      const id = interaction.customId;

      if (id === "cancel_buy" || id.startsWith("confirm_")) {
        await interaction.deferReply({ flags: MessageFlags.Ephemeral });
      } else {
        await interaction.deferUpdate();
      }
    }
    markAcknowledged(interaction.id);
  } catch (err) {
    if (err.code === 10062) {
      explainUnknownInteraction(interaction, getInteractionAge);
    }
    throw err;
  }
}

function getComponentAckMode(interaction) {
  if (interaction.isStringSelectMenu()) return { mode: "reply" };

  const id = interaction.customId;
  if (id === "cancel_buy" || id.startsWith("confirm_")) {
    return { mode: "reply" };
  }

  return { mode: "update" };
}

async function respondComponentError(interaction, content, ack) {
  if (ack.mode === "update") {
    await interaction.followUp({
      content,
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  await interaction.editReply({
    content,
    embeds: [],
    components: [],
  });
}

async function respondSlashGateError(interaction, content) {
  await interaction.editReply({ content, embeds: [], components: [] });
}

module.exports = {
  EPHEMERAL_SLASH_COMMANDS,
  getInteractionAge,
  isStale,
  ackSlashCommand,
  ackComponent,
  getComponentAckMode,
  respondComponentError,
  respondSlashGateError,
};
