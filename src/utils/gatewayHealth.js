const { Status } = require("discord.js");

let gatewayReady = false;
let readySince = 0;
const acknowledgedInteractions = new Set();

function markGatewayReady() {
  gatewayReady = true;
  readySince = Date.now();
}

function markGatewayNotReady() {
  gatewayReady = false;
}

function markGatewayDisconnected(reason) {
  gatewayReady = false;
  console.error(
    [
      "",
      "=== BOT DISCONNECTED FROM DISCORD ===",
      reason,
      "If this bot also runs on a host (Railway, VPS, pm2, another PC),",
      "only ONE copy may use the token at a time.",
      "Stop every other copy, wait a few seconds, then restart this one.",
      "===================================",
      "",
    ].join("\n")
  );
}

function isGatewayReady(client) {
  if (!client.isReady()) return false;
  if (!gatewayReady) return false;
  if (client.ws.status !== Status.Ready) return false;
  return true;
}

function wasAlreadyAcknowledged(interactionId) {
  return acknowledgedInteractions.has(interactionId);
}

function markAcknowledged(interactionId) {
  acknowledgedInteractions.add(interactionId);
  if (acknowledgedInteractions.size > 500) {
    const oldest = acknowledgedInteractions.values().next().value;
    acknowledgedInteractions.delete(oldest);
  }
}

function explainUnknownInteraction(interaction, getInteractionAge) {
  const age = getInteractionAge(interaction);
  const lines = [
    "",
    `[10062] Could not acknowledge /${interaction.commandName || interaction.customId}`,
    `  interaction id: ${interaction.id}`,
    `  age: ${age}ms (Discord requires ack within ~3000ms of creation)`,
    "",
  ];

  if (age >= 3000) {
    lines.push(
      "The interaction was already too old when the bot tried to respond.",
      "Common causes: too many commands at once, or the bot was busy with other work.",
      "Try spacing commands slightly apart."
    );
  } else {
    lines.push(
      "Another program may be using the same bot token (hosted copy, second terminal).",
      "Only one gateway connection is allowed per token."
    );
  }

  lines.push("");
  console.error(lines.join("\n"));
}

module.exports = {
  markGatewayReady,
  markGatewayNotReady,
  markGatewayDisconnected,
  wasAlreadyAcknowledged,
  markAcknowledged,
  explainUnknownInteraction,
};
