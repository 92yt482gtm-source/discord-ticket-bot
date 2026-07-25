const { SlashCommandBuilder, PermissionFlagsBits, ChannelType } = require('discord.js');
const db = require('../database');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('setlog')
    .setDescription('تحديد قناة لوق التذاكر المغلقة')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addChannelOption(opt =>
      opt.setName('channel')
        .setDescription('القناة التي ستُرسل فيها سجلات التذاكر')
        .addChannelTypes(ChannelType.GuildText)
        .setRequired(true)
    ),

  async execute(interaction) {
    if (!db.isAdmin(interaction.member, interaction.guild.id) && !interaction.member.permissions.has(PermissionFlagsBits.Administrator)) {
      return interaction.reply({ content: '❌ ليس لديك صلاحية لاستخدام هذا الأمر.', ephemeral: true });
    }

    const channel = interaction.options.getChannel('channel');
    db.setConfig(interaction.guild.id, 'log_channel', channel.id);

    await interaction.reply({
      content: `✅ تم تعيين **${channel}** كقناة سجلات التذاكر. عند إغلاق أي تذكرة سيُرسل السجل الكامل + ملف النص إلى هذه القناة.`,
      ephemeral: true,
    });
  },
};
