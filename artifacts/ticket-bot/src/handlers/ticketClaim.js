const { PermissionFlagsBits, EmbedBuilder } = require('discord.js');
const db = require('../database');
const { CATEGORIES } = require('./ticketPanel');

module.exports = async function handleTicketClaim(interaction) {
  await interaction.deferReply({ ephemeral: true });

  const ticket = db.getTicketByChannel(interaction.channel.id);
  if (!ticket) {
    return interaction.editReply({ content: '❌ هذه ليست قناة تذكرة.' });
  }
  if (ticket.status !== 'open') {
    return interaction.editReply({ content: '❌ هذه التذكرة مغلقة.' });
  }
  if (ticket.claimant_id) {
    const claimant = await interaction.guild.members.fetch(ticket.claimant_id).catch(() => null);
    return interaction.editReply({
      content: `❌ هذه التذكرة مستلمة بالفعل بواسطة ${claimant ? claimant.toString() : 'شخص آخر'}.`,
    });
  }

  // Check if user is allowed to claim (admin role or category role)
  const member = interaction.member;
  const isAdmin = db.isAdmin(member, interaction.guild.id);
  const categoryRoleId = db.getCategoryRole(interaction.guild.id, ticket.category);
  const hasCategoryRole = categoryRoleId && member.roles.cache.has(categoryRoleId);

  if (!isAdmin && !hasCategoryRole) {
    return interaction.editReply({ content: '❌ ليس لديك صلاحية لاستلام هذه التذكرة.' });
  }

  // Save claimant
  db.updateTicketClaim(interaction.channel.id, member.id);

  // Update permissions: deny SendMessages for creator, allow for claimant
  const channel = interaction.channel;

  // Deny creator from sending
  const creatorOverwrite = channel.permissionOverwrites.cache.get(ticket.creator_id);
  await channel.permissionOverwrites.edit(ticket.creator_id, {
    SendMessages: false,
  });

  // Ensure claimant can send (in case they only had role perms)
  await channel.permissionOverwrites.edit(member.id, {
    ViewChannel: true,
    SendMessages: true,
    ReadMessageHistory: true,
  });

  const catInfo = CATEGORIES[ticket.category] || { emoji: '🎫', label: ticket.category, color: 0x5865f2 };

  const embed = new EmbedBuilder()
    .setTitle('✋ تم استلام التذكرة')
    .setDescription(
      `قام ${member} باستلام هذه التذكرة.\n\n` +
      `**ملاحظة:** لن يتمكن صاحب التذكرة من إرسال رسائل إلا من خلال المستلم.\n` +
      `يمكن للمستلم إلغاء الاستلام باستخدام \`/unclaim\`.`
    )
    .setColor(0x22c55e)
    .setTimestamp();

  await channel.send({ embeds: [embed] });
  await interaction.editReply({ content: '✅ تم استلام التذكرة بنجاح.' });
};
