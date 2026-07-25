const { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder } = require('discord.js');
const db = require('../database');
const { CATEGORIES } = require('../handlers/ticketPanel');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('ticketinfo')
    .setDescription('عرض معلومات التذكرة الحالية كاملة')
    .setDefaultMemberPermissions(PermissionFlagsBits.SendMessages),

  async execute(interaction) {
    const ticket = db.getTicketByChannel(interaction.channel.id);
    if (!ticket) {
      return interaction.reply({ content: '❌ هذا الأمر يُستخدم فقط داخل قناة تذكرة.', ephemeral: true });
    }

    const member = interaction.member;
    const isAdmin = db.isAdmin(member, interaction.guild.id);
    const isInvolved =
      ticket.creator_id === member.id ||
      ticket.claimant_id === member.id ||
      isAdmin;

    if (!isInvolved) {
      return interaction.reply({ content: '❌ ليس لديك صلاحية لعرض معلومات هذه التذكرة.', ephemeral: true });
    }

    const catInfo = CATEGORIES[ticket.category] || { emoji: '🎫', label: ticket.category, color: 0x5865f2 };

    const creator = await interaction.guild.members.fetch(ticket.creator_id).catch(() => null);
    const claimant = ticket.claimant_id
      ? await interaction.guild.members.fetch(ticket.claimant_id).catch(() => null)
      : null;

    const statusEmoji = ticket.status === 'open' ? '🟢' : '🔴';
    const statusLabel = ticket.status === 'open' ? 'مفتوحة' : 'مغلقة';

    const embed = new EmbedBuilder()
      .setTitle(`${catInfo.emoji} معلومات التذكرة #${ticket.id}`)
      .setColor(catInfo.color)
      .addFields(
        { name: '🔖 رقم التذكرة', value: `\`#${ticket.id}\``, inline: true },
        { name: '📋 النوع', value: `${catInfo.emoji} ${catInfo.label}`, inline: true },
        { name: `${statusEmoji} الحالة`, value: statusLabel, inline: true },
        { name: '👤 صاحب التذكرة', value: creator ? `${creator} (${creator.user.tag})` : `<@${ticket.creator_id}>`, inline: true },
        {
          name: '✋ المستلم',
          value: ticket.claimant_id
            ? (claimant ? `${claimant} (${claimant.user.tag})` : `<@${ticket.claimant_id}>`)
            : 'لم يُستلم بعد',
          inline: true,
        },
        { name: '📅 تاريخ الفتح', value: `<t:${ticket.created_at}:F>`, inline: true },
        {
          name: '🕐 تاريخ الإغلاق',
          value: ticket.closed_at ? `<t:${ticket.closed_at}:F>` : 'لم تُغلق',
          inline: true,
        },
        {
          name: '📁 القناة',
          value: `<#${ticket.channel_id}>`,
          inline: true,
        },
      )
      .setTimestamp();

    // Show category roles
    const allRoles = db.getAllCategoryRoles(interaction.guild.id);
    const roleForCategory = allRoles.find(r => r.category === ticket.category);
    if (roleForCategory) {
      embed.addFields({ name: '🛡️ رتبة القسم', value: `<@&${roleForCategory.role_id}>`, inline: true });
    }

    await interaction.reply({ embeds: [embed], ephemeral: false });
  },
};
