const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const db = require('../database');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('removeadmin')
    .setDescription('إزالة رتبة من صلاحيات الإداري في البوت')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addRoleOption(opt =>
      opt.setName('role')
        .setDescription('الرتبة المراد إزالتها من الإداريين')
        .setRequired(true)
    ),

  async execute(interaction) {
    if (!interaction.member.permissions.has(PermissionFlagsBits.Administrator)) {
      return interaction.reply({ content: '❌ فقط صاحب الإدارة يمكنه استخدام هذا الأمر.', ephemeral: true });
    }

    const role = interaction.options.getRole('role');
    const existingAdmins = db.getAdminRoles(interaction.guild.id);

    if (!existingAdmins.includes(role.id)) {
      return interaction.reply({ content: `⚠️ الرتبة ${role} ليست رتبة إداري أصلاً.`, ephemeral: true });
    }

    db.removeAdminRole(interaction.guild.id, role.id);

    await interaction.reply({
      content: `✅ تم إزالة الرتبة ${role} من صلاحيات الإداري.`,
      ephemeral: true,
    });
  },
};
