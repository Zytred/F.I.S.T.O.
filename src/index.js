require("dotenv").config();

const fs = require("fs");
const path = require("path");
const {
  Client,
  Collection,
  GatewayIntentBits,
  MessageFlags,
} = require("discord.js");

const { ensureSingleInstance } = require("./utils/instanceLock");
const { handleInteraction } = require("./handlers/interactionHandler");
const { safeReplyError } = require("./utils/interaction");
const { canUseBotInChannel, canUseComponentsInChannel } = require("./utils/guildGate");
const {
  getInteractionAge,
  isStale,
  ackSlashCommand,
  ackComponent,
  getComponentAckMode,
  respondComponentError,
  respondSlashGateError,
} = require("./utils/interactionAck");
const {
  markGatewayReady,
  markGatewayNotReady,
  markGatewayDisconnected,
} = require("./utils/gatewayHealth");
const { warmupImageWorker } = require("./utils/imageRender");

ensureSingleInstance();

const client = new Client({
  intents: [GatewayIntentBits.Guilds],
  rest: { timeout: 30_000 },
});

client.commands = new Collection();

const commandsPath = path.join(__dirname, "commands");
const commandFiles = fs
  .readdirSync(commandsPath)
  .filter((file) => file.endsWith(".js"));

for (const file of commandFiles) {
  const command = require(`./commands/${file}`);

  if (!command.data || !command.data.name) continue;

  client.commands.set(command.data.name, command);
}

let readyLogged = false;

function onClientReady() {
  if (readyLogged) return;
  readyLogged = true;

  markGatewayReady();
  console.log(`Logged in as ${client.user.tag} (PID ${process.pid})`);
  console.log(`Commands loaded: ${[...client.commands.keys()].join(", ")}`);
  setTimeout(() => void warmupImageWorker(), 60_000);
}

client.once("ready", onClientReady);
client.once("clientReady", onClientReady);

client.on("shardDisconnect", (_event, shardId) => {
  markGatewayDisconnected(`Shard ${shardId} disconnected.`);
});

client.on("shardReconnecting", (shardId) => {
  markGatewayNotReady();
  console.warn(`Shard ${shardId} reconnecting…`);
});

client.on("shardResume", (shardId) => {
  markGatewayReady();
  console.log(`Shard ${shardId} resumed.`);
});

client.on("error", (err) => {
  console.error("Client error:", err);
});

/** Run command work one-at-a-time so a burst of commands cannot pile up before ack. */
let commandChain = Promise.resolve();

function enqueueCommandWork(fn) {
  const run = commandChain.then(() => fn());
  commandChain = run.catch(() => {});
  return run;
}

async function handleSlashCommand(interaction) {
  const label = interaction.commandName;
  const ageAtReceive = getInteractionAge(interaction);

  if (isStale(interaction)) {
    console.warn(`Dropped stale /${label} (age ${ageAtReceive}ms)`);
    return;
  }

  await ackSlashCommand(interaction);

  await enqueueCommandWork(async () => {
    const command = client.commands.get(interaction.commandName);
    if (!command) {
      return interaction.editReply({
        content: "Unknown command.",
        embeds: [],
        components: [],
      });
    }

    const channelGate = await canUseBotInChannel(interaction);
    if (!channelGate.ok) {
      return respondSlashGateError(interaction, channelGate.message);
    }

    try {
      await command.execute(interaction, client);
    } catch (err) {
      console.error("Command error:", err);
      await safeReplyError(interaction);
    }
  });
}

async function handleComponentInteraction(interaction) {
  const label = interaction.customId;
  const ageAtReceive = getInteractionAge(interaction);

  if (isStale(interaction)) {
    console.warn(`Dropped stale component ${label} (age ${ageAtReceive}ms)`);
    return;
  }

  await ackComponent(interaction);

  await enqueueCommandWork(async () => {
    const componentAck = getComponentAckMode(interaction);

    const channelGate = await canUseComponentsInChannel(interaction);
    if (!channelGate.ok) {
      return respondComponentError(
        interaction,
        channelGate.message,
        componentAck
      );
    }

    try {
      await handleInteraction(interaction, client, componentAck);
    } catch (err) {
      console.error("Interaction error:", err);

      try {
        if (componentAck.mode === "update") {
          await interaction.followUp({
            content: "Something went wrong. Try again in a moment.",
            flags: MessageFlags.Ephemeral,
          });
        } else {
          await interaction.editReply({
            content: "Something went wrong. Try again in a moment.",
            embeds: [],
            components: [],
          });
        }
      } catch {
        // interaction may have expired
      }
    }
  });
}

client.on("interactionCreate", (interaction) => {
  void (async () => {
    try {
      if (interaction.isChatInputCommand()) {
        await handleSlashCommand(interaction);
        return;
      }

      if (interaction.isButton() || interaction.isStringSelectMenu()) {
        await handleComponentInteraction(interaction);
      }
    } catch (err) {
      if (err.code !== 10062) {
        const label = interaction.commandName || interaction.customId;
        console.error(
          `Interaction failed (age ${getInteractionAge(interaction)}ms, ${label}):`,
          err
        );
      }
    }
  })();
});

client.login(process.env.TOKEN);
