const { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder } = require('discord.js');
const db = require('../database');

const LABELS = { inquiry: '🔵 استفسار', complaint: '🟡 شكوى', admin_complaint: '🔴 شكوى على اداري' };

module.exports = {
  data: new SlashCommandBuilder()
    .setName('listsettings')
    .setDescription('عرض إعدادات البوت الحالية (الرتب المخصصة، القنوات، الإداريون)')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  async execute(interaction) {
    if (!db.isAdmin(interaction.member, interaction.guild.id) && !interaction.member.permissions.has(PermissionFlagsBits.Administrator)) {
      return interaction.reply({ content: '❌ ليس لديك صلاحية لاستخدام هذا الأمر.', ephemeral: true });
    }

    const guildId = interaction.guild.id;

    // Category roles
    const catRoles = db.getAllCategoryRoles(guildId);
    const catRolesText = catRoles.length
      ? catRoles.map(r => `${LABELS[r.category] || r.category}: <@&${r.role_id}>`).join('\n')
      : 'لم يتم تعيين رتب بعد';

    // Admin roles
    const adminRoles = db.getAdminRoles(guildId);
    const adminRolesText = adminRoles.length
      ? adminRoles.map(r => `<@&${r}>`).join('\n')
      : 'لم يتم إضافة رتب إداري بعد';

    // Log channel
    const logChannelId = db.getConfig(guildId, 'log_channel');
    const logText = logChannelId ? `<#${logChannelId}>` : 'لم يتم تعيين قناة لوق';

    // Ticket category
    const ticketCatId = db.getConfig(guildId, 'ticket_category_id');
    const catText = ticketCatId ? `<#${ticketCatId}>` : 'لا يوجد (يُنشأ في القناة الافتراضية)';

    const embed = new EmbedBuilder()
      .setTitle('⚙️ إعدادات بوت التذاكر')
      .setColor(0x5865f2)
      .addFields(
        { name: '🎫 رتب الأقسام', value: catRolesText },
        { name: '🛡️ رتب الإداريين', value: adminRolesText },
        { name: '📝 قناة السجلات', value: logText, inline: true },
        { name: '📁 فئة التذاكر', value: catText, inline: true },
      )
      .setTimestamp();

    await interaction.reply({ embeds: [embed], ephemeral: true });
  },
};
