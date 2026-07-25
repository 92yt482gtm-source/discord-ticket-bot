const { SlashCommandBuilder, PermissionFlagsBits, ChannelType } = require('discord.js');
const db = require('../database');
const { buildPanel } = require('../handlers/ticketPanel');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('setup')
    .setDescription('إرسال لوحة التذاكر إلى قناة معينة')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addChannelOption(opt =>
      opt.setName('channel')
        .setDescription('القناة التي ستُرسل فيها لوحة التذاكر')
        .addChannelTypes(ChannelType.GuildText)
        .setRequired(true)
    )
    .addChannelOption(opt =>
      opt.setName('category')
        .setDescription('فئة القنوات التي ستُنشأ فيها تذاكر (اختياري)')
        .addChannelTypes(ChannelType.GuildCategory)
        .setRequired(false)
    ),

  async execute(interaction) {
    if (!db.isAdmin(interaction.member, interaction.guild.id) && !interaction.member.permissions.has(PermissionFlagsBits.Administrator)) {
      return interaction.reply({ content: '❌ ليس لديك صلاحية لاستخدام هذا الأمر.', ephemeral: true });
    }

    const channel = interaction.options.getChannel('channel');
    const category = interaction.options.getChannel('category');

    if (category) {
      db.setConfig(interaction.guild.id, 'ticket_category_id', category.id);
    }

    const panel = buildPanel();
    await channel.send(panel);

    await interaction.reply({
      content: `✅ تم إرسال لوحة التذاكر إلى ${channel}${category ? ` وستُنشأ التذاكر في فئة **${category.name}**` : ''}.`,
      ephemeral: true,
    });
  },
};
