const {
  SlashCommandBuilder,
  PermissionFlagsBits,
  EmbedBuilder,
} = require("discord.js");
const {
  getGuildConfig,
  upsertGuildConfig,
  resetGuildConfig,
} = require("../db/guildConfig");
const {
  BLACKJACK_MAX_BET_DEFAULT,
  BLACKJACK_HIGH_ROLLER_MAX_BET_DEFAULT,
  ROULETTE_MAX_BET_DEFAULT,
  ROULETTE_HIGH_ROLLER_MAX_BET_DEFAULT,
} = require("../config/defaults");

function formatConfigEmbed(config, guild) {
  const outputChannel = config.outputChannelId
    ? `<#${config.outputChannelId}>`
    : "Not set (commands work in any channel)";

  return new EmbedBuilder()
    .setTitle(`Server config — ${guild.name}`)
    .setColor(0x2b2d31)
    .setDescription("Admin-only settings for this server.")
    .addFields(
      {
        name: "Output channel",
        value: outputChannel,
        inline: false,
      },
      {
        name: "All channels",
        value: config.allChannels ? "Enabled" : "Disabled",
        inline: true,
      },
      {
        name: "Blackjack max bet (standard)",
        value: `${config.blackjackMaxBet.toLocaleString()} caps`,
        inline: true,
      },
      {
        name: "Blackjack max bet (High Roller)",
        value: `${config.blackjackHighRollerMaxBet.toLocaleString()} caps`,
        inline: true,
      },
      {
        name: "Roulette max bet (standard)",
        value: `${config.rouletteMaxBet.toLocaleString()} caps`,
        inline: true,
      },
      {
        name: "Roulette max bet (High Roller)",
        value: `${config.rouletteHighRollerMaxBet.toLocaleString()} caps`,
        inline: true,
      }
    )
    .setFooter({
      text: "When All Channels is off and no output channel is set, commands work everywhere.",
    });
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName("config")
    .setDescription("Configure bot settings for this server")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addStringOption((option) =>
      option
        .setName("setting")
        .setDescription("Which setting to view or change")
        .setRequired(true)
        .addChoices(
          { name: "View settings", value: "view" },
          { name: "Output channel", value: "output_channel" },
          { name: "All channels", value: "all_channels" },
          { name: "Blackjack max bet (standard)", value: "blackjack_max_bet" },
          {
            name: "Blackjack max bet (High Roller)",
            value: "blackjack_high_roller_max_bet",
          },
          { name: "Roulette max bet (standard)", value: "roulette_max_bet" },
          {
            name: "Roulette max bet (High Roller)",
            value: "roulette_high_roller_max_bet",
          },
          { name: "Reset to defaults", value: "reset" }
        )
    )
    .addChannelOption((option) =>
      option
        .setName("channel")
        .setDescription("Output channel (for Output channel setting)")
        .setRequired(false)
    )
    .addBooleanOption((option) =>
      option
        .setName("clear")
        .setDescription("Clear output channel (for Output channel setting)")
        .setRequired(false)
    )
    .addBooleanOption((option) =>
      option
        .setName("enabled")
        .setDescription("On/off (for All channels setting)")
        .setRequired(false)
    )
    .addIntegerOption((option) =>
      option
        .setName("amount")
        .setDescription("Bet limit in caps (for game max bet settings)")
        .setRequired(false)
        .setMinValue(1)
    ),

  async execute(interaction) {
    if (!interaction.inGuild()) {
      return interaction.editReply({
        content: "Config can only be used in a server.",
      });
    }

    const setting = interaction.options.getString("setting");
    const guildId = interaction.guildId;

    try {
      if (setting === "view") {
        const config = await getGuildConfig(guildId);
        const embed = formatConfigEmbed(config, interaction.guild);
        return interaction.editReply({ embeds: [embed] });
      }

      if (setting === "output_channel") {
        const clear = interaction.options.getBoolean("clear");
        const channel = interaction.options.getChannel("channel");

        if (clear) {
          await upsertGuildConfig(guildId, { outputChannelId: null });
          return interaction.editReply(
            "Output channel cleared. Commands can be used in any channel (unless **All Channels** is off and you set a channel again)."
          );
        }

        if (!channel) {
          return interaction.editReply(
            "Provide a **channel**, or set **clear** to `true` to remove the restriction."
          );
        }

        if (!channel.isTextBased()) {
          return interaction.editReply(
            "Choose a text channel for the output channel."
          );
        }

        await upsertGuildConfig(guildId, { outputChannelId: channel.id });

        return interaction.editReply(
          `Output channel set to ${channel}. Commands (except \`/config\`) are limited to that channel while **All Channels** is off.`
        );
      }

      if (setting === "all_channels") {
        const enabled = interaction.options.getBoolean("enabled");

        if (enabled === null) {
          return interaction.editReply(
            "Provide **enabled** (`true` or `false`) for the All channels setting."
          );
        }

        await upsertGuildConfig(guildId, { allChannels: enabled });

        return interaction.editReply(
          enabled
            ? "**All Channels** enabled — commands work in every channel."
            : "**All Channels** disabled — output channel rules apply."
        );
      }

      if (setting === "blackjack_max_bet") {
        const amount = interaction.options.getInteger("amount");

        if (amount === null) {
          return interaction.editReply(
            "Provide **amount** for the blackjack max bet setting."
          );
        }

        const config = await getGuildConfig(guildId);

        if (amount > config.blackjackHighRollerMaxBet) {
          return interaction.editReply(
            `Standard blackjack max bet cannot exceed the High Roller max (**${config.blackjackHighRollerMaxBet.toLocaleString()}**).`
          );
        }

        await upsertGuildConfig(guildId, { blackjackMaxBet: amount });

        return interaction.editReply(
          `Blackjack max bet (non–High Roller) set to **${amount.toLocaleString()}** caps.`
        );
      }

      if (setting === "blackjack_high_roller_max_bet") {
        const amount = interaction.options.getInteger("amount");

        if (amount === null) {
          return interaction.editReply(
            "Provide **amount** for the High Roller blackjack max bet setting."
          );
        }

        const config = await getGuildConfig(guildId);

        if (amount < config.blackjackMaxBet) {
          return interaction.editReply(
            `High Roller max bet must be at least the standard max (**${config.blackjackMaxBet.toLocaleString()}**).`
          );
        }

        await upsertGuildConfig(guildId, {
          blackjackHighRollerMaxBet: amount,
        });

        return interaction.editReply(
          `Blackjack max bet (High Roller) set to **${amount.toLocaleString()}** caps.`
        );
      }

      if (setting === "roulette_max_bet") {
        const amount = interaction.options.getInteger("amount");

        if (amount === null) {
          return interaction.editReply(
            "Provide **amount** for the roulette max bet setting."
          );
        }

        const config = await getGuildConfig(guildId);

        if (amount > config.rouletteHighRollerMaxBet) {
          return interaction.editReply(
            `Standard roulette max bet cannot exceed the High Roller max (**${config.rouletteHighRollerMaxBet.toLocaleString()}**).`
          );
        }

        await upsertGuildConfig(guildId, { rouletteMaxBet: amount });

        return interaction.editReply(
          `Roulette max bet (non–High Roller) set to **${amount.toLocaleString()}** caps.`
        );
      }

      if (setting === "roulette_high_roller_max_bet") {
        const amount = interaction.options.getInteger("amount");

        if (amount === null) {
          return interaction.editReply(
            "Provide **amount** for the High Roller roulette max bet setting."
          );
        }

        const config = await getGuildConfig(guildId);

        if (amount < config.rouletteMaxBet) {
          return interaction.editReply(
            `High Roller roulette max must be at least the standard max (**${config.rouletteMaxBet.toLocaleString()}**).`
          );
        }

        await upsertGuildConfig(guildId, {
          rouletteHighRollerMaxBet: amount,
        });

        return interaction.editReply(
          `Roulette max bet (High Roller) set to **${amount.toLocaleString()}** caps.`
        );
      }

      if (setting === "reset") {
        await resetGuildConfig(guildId);

        return interaction.editReply(
          [
            "Server config reset to defaults.",
            "• Output channel: none",
            "• All channels: off",
            `• Blackjack max bet: **${BLACKJACK_MAX_BET_DEFAULT.toLocaleString()}**`,
            `• Blackjack High Roller max: **${BLACKJACK_HIGH_ROLLER_MAX_BET_DEFAULT.toLocaleString()}**`,
            `• Roulette max bet: **${ROULETTE_MAX_BET_DEFAULT.toLocaleString()}**`,
            `• Roulette High Roller max: **${ROULETTE_HIGH_ROLLER_MAX_BET_DEFAULT.toLocaleString()}**`,
          ].join("\n")
        );
      }
    } catch (err) {
      console.error("Config error:", err);
      return interaction.editReply(
        "Something went wrong while saving config. Try again."
      );
    }
  },
};
