const {
  EmbedBuilder,
  ActionRowBuilder,
  StringSelectMenuBuilder,
  ButtonBuilder,
  ButtonStyle,
} = require("discord.js");
const { SHOP_ITEMS_LIST } = require("../config/shopItems");

const PER_PAGE = 5;

function getPage(items, page) {
  return items.slice(page * PER_PAGE, page * PER_PAGE + PER_PAGE);
}

function getTotalPages(itemCount = SHOP_ITEMS_LIST.length) {
  return Math.max(1, Math.ceil(itemCount / PER_PAGE));
}

function buildShopMessage(page) {
  const items = SHOP_ITEMS_LIST;
  const totalPages = getTotalPages(items.length);
  const safePage = Math.max(0, Math.min(page, totalPages - 1));
  const pageItems = getPage(items, safePage);

  const embed = new EmbedBuilder()
    .setTitle("Shop")
    .setDescription(
      pageItems.map((i) => `**${i.name}** — ${i.price} caps`).join("\n") ||
        "No items on this page."
    )
    .setFooter({ text: `Page ${safePage + 1} / ${totalPages}` });

  const components = [];

  if (pageItems.length > 0) {
    components.push(
      new ActionRowBuilder().addComponents(
        new StringSelectMenuBuilder()
          .setCustomId("shop_select")
          .setPlaceholder("Select an item")
          .addOptions(
            pageItems.map((item) => ({
              label: item.name.slice(0, 100),
              description: `${item.price} caps`.slice(0, 100),
              value: item.id,
            }))
          )
      )
    );
  }

  if (totalPages > 1) {
    components.push(
      new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId(`shop_prev_${safePage}`)
          .setLabel("Previous")
          .setStyle(ButtonStyle.Secondary)
          .setDisabled(safePage === 0),
        new ButtonBuilder()
          .setCustomId(`shop_next_${safePage}`)
          .setLabel("Next")
          .setStyle(ButtonStyle.Secondary)
          .setDisabled(safePage >= totalPages - 1)
      )
    );
  }

  return { embeds: [embed], components };
}

function parseShopPageFromId(customId) {
  const match = customId.match(/^shop_(?:prev|next)_(\d+)$/);
  if (!match) return null;

  const currentPage = parseInt(match[1], 10);
  const totalPages = getTotalPages();

  if (customId.startsWith("shop_prev_")) {
    return Math.max(0, currentPage - 1);
  }

  return Math.min(totalPages - 1, currentPage + 1);
}

module.exports = {
  PER_PAGE,
  buildShopMessage,
  parseShopPageFromId,
};
