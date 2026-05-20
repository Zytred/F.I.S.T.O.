const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const { getInventory } = require("../db");
const { SHOP_ITEMS } = require("../config/shopItems");

function displayName(itemId) {
  return SHOP_ITEMS[itemId]?.name || itemId;
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName("inventory")
    .setDescription("View your items"),

  async execute(interaction) {
    const items = await getInventory(interaction.user.id);

    const embed = new EmbedBuilder()
      .setTitle(`${interaction.user.username}'s Inventory`)
      .setColor(0x2b2d31);

    if (!items || items.length === 0) {
      embed.setDescription("No items owned.");
      return interaction.editReply({ embeds: [embed] });
    }

    const grouped = items.reduce((acc, itemId) => {
      const name = displayName(itemId);
      acc[name] = (acc[name] || 0) + 1;
      return acc;
    }, {});

    const desc = Object.entries(grouped)
      .map(([name, count]) => `${name} x${count}`)
      .join("\n");

    embed.setDescription(desc);

    return interaction.editReply({ embeds: [embed] });
  },
};
