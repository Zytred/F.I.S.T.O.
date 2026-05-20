const { EmbedBuilder } = require("discord.js");

function baseEmbed() {
  return new EmbedBuilder().setColor(0x2b2d31);
}

module.exports = { baseEmbed };