const { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder } = require('discord.js');
const db = require('../database');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('unclaim')
    .setDescription('إلغاء استلام التذكرة الحالية')
    .setDefaultMemberPermissions(PermissionFlagsBits.SendMessages),

  async execute(interaction) {
    const ticket = db.getTicketByChannel(interaction.channel.id);
    if (!ticket) {
      return interaction.reply({ content: '❌ هذا الأمر يُستخدم فقط داخل قناة تذكرة.', ephemeral: true });
    }
    if (ticket.status !== 'open') {
      return interaction.reply({ content: '❌ هذه التذكرة مغلقة.', ephemeral: true });
    }
    if (!ticket.claimant_id) {
      return interaction.reply({ content: '❌ هذه التذكرة لم يُستلم بعد.', ephemeral: true });
    }

    const member = interaction.member;
    const isAdmin = db.isAdmin(member, interaction.guild.id);
    const isClaimant = ticket.claimant_id === member.id;

    if (!isAdmin && !isClaimant) {
      return interaction.reply({ content: '❌ فقط مستلم التذكرة أو الإداريون يمكنهم إلغاء الاستلام.', ephemeral: true });
    }

    // Fetch previous claimant info
    const prevClaimant = await interaction.guild.members.fetch(ticket.claimant_id).catch(() => null);

    // Clear claimant in DB
    db.clearTicketClaim(interaction.channel.id);

    // Restore creator's SendMessages permission
    await interaction.channel.permissionOverwrites.edit(ticket.creator_id, {
      SendMessages: true,
    }).catch(() => {});

    // Remove explicit claimant override if they're not the creator or admin role
    if (ticket.claimant_id !== ticket.creator_id) {
      const claimantMember = prevClaimant;
      if (claimantMember) {
        // Check if claimant still has access via roles
        const adminRoles = db.getAdminRoles(interaction.guild.id);
        const categoryRoleId = db.getCategoryRole(interaction.guild.id, ticket.category);
        const hasRoleAccess =
          claimantMember.roles.cache.some(r => adminRoles.includes(r.id)) ||
          (categoryRoleId && claimantMember.roles.cache.has(categoryRoleId));

        if (!hasRoleAccess) {
          // Remove their explicit channel access
          await interaction.channel.permissionOverwrites.delete(ticket.claimant_id).catch(() => {});
        } else {
          // Just remove explicit SendMessages, let role handle it
          await interaction.channel.permissionOverwrites.edit(ticket.claimant_id, {
            SendMessages: null,
          }).catch(() => {});
        }
      }
    }

    const embed = new EmbedBuilder()
      .setTitle('🔄 تم إلغاء الاستلام')
      .setDescription(
        `تم إلغاء استلام التذكرة${prevClaimant ? ` من ${prevClaimant}` : ''}.\n` +
        `التذكرة متاحة الآن للاستلام مجدداً.`
      )
      .setColor(0xf59e0b)
      .setTimestamp();

    await interaction.reply({ embeds: [embed] });
  },
};
