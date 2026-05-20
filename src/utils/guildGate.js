const { PermissionFlagsBits } = require("discord.js");
const { getGuildConfig } = require("../db/guildConfig");

const BYPASS_COMMANDS = new Set(["config", "stop", "reseteconomy"]);
const OWNER_ID = "958771688256983060";

async function canUseBotInChannel(interaction) {
  if (!interaction.inGuild()) {
    return {
      ok: false,
      message: "This bot can only be used inside a server.",
    };
  }

  if (interaction.user.id === OWNER_ID) {
    return { ok: true };
  }

  if (BYPASS_COMMANDS.has(interaction.commandName)) {
    return { ok: true };
  }

  if (
    interaction.memberPermissions?.has(PermissionFlagsBits.Administrator)
  ) {
    return { ok: true };
  }

  const config = await getGuildConfig(interaction.guildId);

  if (config.allChannels) {
    return { ok: true };
  }

  if (!config.outputChannelId) {
    return { ok: true };
  }

  if (interaction.channelId === config.outputChannelId) {
    return { ok: true };
  }

  return {
    ok: false,
    message: `Use bot commands in <#${config.outputChannelId}>, or ask an admin to enable **All Channels** with \`/config\`.`,
  };
}

async function canUseComponentsInChannel(interaction) {
  if (!interaction.inGuild()) {
    return { ok: false, message: "This bot can only be used inside a server." };
  }

  if (interaction.user.id === OWNER_ID) {
    return { ok: true };
  }

  if (
    interaction.memberPermissions?.has(PermissionFlagsBits.Administrator)
  ) {
    return { ok: true };
  }

  const config = await getGuildConfig(interaction.guildId);

  if (config.allChannels) {
    return { ok: true };
  }

  if (!config.outputChannelId) {
    return { ok: true };
  }

  if (interaction.channelId === config.outputChannelId) {
    return { ok: true };
  }

  return {
    ok: false,
    message: `Use the bot in <#${config.outputChannelId}>.`,
  };
}

module.exports = { canUseBotInChannel, canUseComponentsInChannel };
