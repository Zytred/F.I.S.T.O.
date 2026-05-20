const { SlashCommandBuilder, PermissionFlagsBits } = require("discord.js");
const { getUser, removeItem } = require("../db");
const { SHOP_ITEMS_LIST, SHOP_ITEMS } = require("../config/shopItems");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("removeitem")
    .setDescription("Admin only: remove an item from a user")
    .addUserOption((option) =>
      option
        .setName("user")
        .setDescription("Target user")
        .setRequired(true)
    )
    .addStringOption((option) =>
      option
        .setName("item")
        .setDescription("Item to remove")
        .setRequired(true)
        .addChoices(
          ...SHOP_ITEMS_LIST.map((item) => ({
            name: item.name,
            value: item.id,
          }))
        )
    )
    .addIntegerOption((option) =>
      option
        .setName("amount")
        .setDescription("How many to remove (default 1)")
        .setMinValue(1)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  async execute(interaction) {
    const target = interaction.options.getUser("user");
    const itemId = interaction.options.getString("item");
    const amount = interaction.options.getInteger("amount") ?? 1;
    const item = SHOP_ITEMS[itemId];

    await getUser(target.id);

    const { removed } = await removeItem(target.id, itemId, amount);

    if (removed === 0) {
      return interaction.editReply(
        `${target.username} does not have **${item.name}**.`
      );
    }

    const label = removed === 1 ? item.name : `${removed}x ${item.name}`;

    return interaction.editReply(
      `Removed **${label}** from ${target.username}.`
    );
  },
};
