const { SHOP_ITEMS } = require("../config/shopItems");
const { getUser, purchaseItem, hasItem } = require("../db");
const { buildShopMessage, parseShopPageFromId } = require("../utils/shopView");
const { handleBlackjackButton } = require("./blackjackHandler");

module.exports.handleInteraction = async (interaction, client, ack) => {
  const id = interaction.customId;

  if (!interaction.isButton() && !interaction.isStringSelectMenu()) return;

  if (interaction.isButton() && id.startsWith("bj_")) {
    return handleBlackjackButton(interaction);
  }

  if (
    interaction.isButton() &&
    (id.startsWith("shop_prev_") || id.startsWith("shop_next_"))
  ) {
    const page = parseShopPageFromId(id);
    if (page === null) return;

    return interaction.editReply(buildShopMessage(page));
  }

  if (interaction.isStringSelectMenu() && id === "shop_select") {
    const itemId = interaction.values[0];
    const item = SHOP_ITEMS[itemId];

    if (!item) {
      return interaction.editReply({
        content: "Item not found.",
        embeds: [],
        components: [],
      });
    }

    return interaction.editReply({
      content: `Buy **${item.name}** for **${item.price} caps**?`,
      components: [
        {
          type: 1,
          components: [
            {
              type: 2,
              style: 3,
              label: "Confirm",
              custom_id: `confirm_${itemId}`,
            },
            {
              type: 2,
              style: 4,
              label: "Cancel",
              custom_id: "cancel_buy",
            },
          ],
        },
      ],
    });
  }

  if (id === "cancel_buy") {
    return interaction.editReply({
      content: "Cancelled.",
      embeds: [],
      components: [],
    });
  }

  if (id.startsWith("confirm_")) {
    const itemId = id.replace("confirm_", "");
    const item = SHOP_ITEMS[itemId];

    if (!item) {
      return interaction.editReply({
        content: "Item not found.",
        embeds: [],
        components: [],
      });
    }

    const user = await getUser(interaction.user.id);
    if (!user) {
      return interaction.editReply({
        content: "Could not load your account. Try again.",
        embeds: [],
        components: [],
      });
    }

    if (user.balance < item.price) {
      return interaction.editReply({
        content: "Not enough caps.",
        embeds: [],
        components: [],
      });
    }

    if (item.unique && (await hasItem(interaction.user.id, itemId))) {
      return interaction.editReply({
        content: `You already own **${item.name}**.`,
        embeds: [],
        components: [],
      });
    }

    try {
      await purchaseItem(interaction.user.id, itemId, item.price);
    } catch (err) {
      console.error("Purchase error:", err);
      return interaction.editReply({
        content: "Purchase failed. Try again.",
        embeds: [],
        components: [],
      });
    }

    return interaction.editReply({
      content: `Purchased **${item.name}** for **${item.price} caps**.`,
      embeds: [],
      components: [],
    });
  }
};
