const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const db = require('../database');

const CATEGORY_CHOICES = [
  { name: 'استفسار', value: 'inquiry' },
  { name: 'شكوى', value: 'complaint' },
  { name: 'شكوى على اداري', value: 'admin_complaint' },
];

module.exports = {
  data: new SlashCommandBuilder()
    .setName('setrole')
    .setDescription('تخصيص رتبة لقسم معين من التذاكر')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addStringOption(opt =>
      opt.setName('category')
        .setDescription('قسم التذكرة')
        .setRequired(true)
        .addChoices(...CATEGORY_CHOICES)
    )
    .addRoleOption(opt =>
      opt.setName('role')
        .setDescription('الرتبة التي ستستقبل هذا القسم')
        .setRequired(true)
    ),

  async execute(interaction) {
    if (!db.isAdmin(interaction.member, interaction.guild.id) && !interaction.member.permissions.has(PermissionFlagsBits.Administrator)) {
      return interaction.reply({ content: '❌ ليس لديك صلاحية لاستخدام هذا الأمر.', ephemeral: true });
    }

    const category = interaction.options.getString('category');
    const role = interaction.options.getRole('role');

    const LABELS = { inquiry: 'استفسار', complaint: 'شكوى', admin_complaint: 'شكوى على اداري' };

    db.setCategoryRole(interaction.guild.id, category, role.id);

    await interaction.reply({
      content: `✅ تم تخصيص الرتبة ${role} لقسم **${LABELS[category]}**.\nستتمكن هذه الرتبة فقط من رؤية واستلام تذاكر هذا القسم.`,
      ephemeral: true,
    });
  },
};
