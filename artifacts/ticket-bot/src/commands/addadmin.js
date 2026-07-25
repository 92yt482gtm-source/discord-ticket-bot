const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const db = require('../database');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('addadmin')
    .setDescription('إضافة رتبة كإداري للبوت (صلاحيات كاملة على التذاكر)')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addRoleOption(opt =>
      opt.setName('role')
        .setDescription('الرتبة المراد إضافتها كإداري')
        .setRequired(true)
    ),

  async execute(interaction) {
    if (!interaction.member.permissions.has(PermissionFlagsBits.Administrator)) {
      return interaction.reply({ content: '❌ فقط صاحب الإدارة يمكنه استخدام هذا الأمر.', ephemeral: true });
    }

    const role = interaction.options.getRole('role');
    const existingAdmins = db.getAdminRoles(interaction.guild.id);

    if (existingAdmins.includes(role.id)) {
      return interaction.reply({ content: `⚠️ الرتبة ${role} هي بالفعل رتبة إداري.`, ephemeral: true });
    }

    db.addAdminRole(interaction.guild.id, role.id);

    await interaction.reply({
      content: `✅ تم إضافة الرتبة ${role} كإداري للبوت.\nأصحاب هذه الرتبة يمكنهم: استلام وإغلاق التذاكر، ورؤية جميع أنواع التذاكر.`,
      ephemeral: true,
    });
  },
};
