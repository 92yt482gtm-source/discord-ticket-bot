const { EmbedBuilder, AttachmentBuilder } = require('discord.js');
const db = require('../database');
const { CATEGORIES } = require('./ticketPanel');

module.exports = async function handleTicketClose(interaction) {
  await interaction.deferReply({ ephemeral: true });

  const ticket = db.getTicketByChannel(interaction.channel.id);
  if (!ticket) {
    return interaction.editReply({ content: '❌ هذه ليست قناة تذكرة.' });
  }
  if (ticket.status !== 'open') {
    return interaction.editReply({ content: '❌ هذه التذكرة مغلقة بالفعل.' });
  }

  const member = interaction.member;
  const isAdmin = db.isAdmin(member, interaction.guild.id);
  const isClaimant = ticket.claimant_id && ticket.claimant_id === member.id;

  if (!isAdmin && !isClaimant) {
    return interaction.editReply({
      content: '❌ فقط الإداريون أو مستلم التذكرة يمكنهم إغلاق هذه التذكرة.',
    });
  }

  // Mark closed
  db.closeTicket(interaction.channel.id);

  const catInfo = CATEGORIES[ticket.category] || { emoji: '🎫', label: ticket.category, color: 0x5865f2 };

  // Fetch messages for transcript
  const messages = [];
  let lastId;
  while (true) {
    const options = { limit: 100 };
    if (lastId) options.before = lastId;
    const fetched = await interaction.channel.messages.fetch(options);
    if (fetched.size === 0) break;
    messages.push(...fetched.values());
    lastId = fetched.last()?.id;
    if (fetched.size < 100) break;
  }

  messages.sort((a, b) => a.createdTimestamp - b.createdTimestamp);

  // Build transcript text
  const creator = await interaction.guild.members.fetch(ticket.creator_id).catch(() => null);
  const claimant = ticket.claimant_id
    ? await interaction.guild.members.fetch(ticket.claimant_id).catch(() => null)
    : null;

  const lines = [
    `═══════════════════════════════════════`,
    `         سجل تذكرة - ${interaction.guild.name}`,
    `═══════════════════════════════════════`,
    `رقم التذكرة   : #${ticket.id}`,
    `النوع          : ${catInfo.emoji} ${catInfo.label}`,
    `صاحب التذكرة  : ${creator ? `${creator.user.tag} (${creator.id})` : ticket.creator_id}`,
    `المستلم        : ${claimant ? `${claimant.user.tag} (${claimant.id})` : 'لم يُستلم'}`,
    `أُغلق بواسطة   : ${member.user.tag} (${member.id})`,
    `تاريخ الفتح    : ${new Date(ticket.created_at * 1000).toLocaleString('ar-SA', { timeZone: 'Asia/Riyadh' })}`,
    `تاريخ الإغلاق  : ${new Date().toLocaleString('ar-SA', { timeZone: 'Asia/Riyadh' })}`,
    `═══════════════════════════════════════`,
    ``,
    `                 المحادثة`,
    ``,
  ];

  for (const msg of messages) {
    if (msg.author.bot && msg.components.length > 0) continue; // skip panel messages
    const time = new Date(msg.createdTimestamp).toLocaleString('ar-SA', { timeZone: 'Asia/Riyadh' });
    const tag = msg.author.tag;
    const content = msg.content || (msg.embeds.length ? '[embed]' : '') || (msg.attachments.size ? '[مرفق]' : '');
    if (content) lines.push(`[${time}] ${tag}: ${content}`);
    for (const att of msg.attachments.values()) {
      lines.push(`[${time}] ${tag}: [مرفق: ${att.name} | ${att.url}]`);
    }
  }

  lines.push('', '═══════════════════════════════════════');
  lines.push('           نهاية سجل التذكرة');
  lines.push('═══════════════════════════════════════');

  const transcriptText = lines.join('\n');
  const buffer = Buffer.from(transcriptText, 'utf8');
  const attachment = new AttachmentBuilder(buffer, { name: `ticket-${ticket.id}-log.txt` });

  // Build log embed
  const logEmbed = new EmbedBuilder()
    .setTitle(`${catInfo.emoji} تذكرة مغلقة — #${ticket.id}`)
    .setColor(0xef4444)
    .addFields(
      { name: '📋 النوع', value: `${catInfo.emoji} ${catInfo.label}`, inline: true },
      { name: '👤 صاحب التذكرة', value: creator ? `${creator.user.tag}\n(${creator.id})` : ticket.creator_id, inline: true },
      { name: '✋ المستلم', value: claimant ? `${claimant.user.tag}\n(${claimant.id})` : 'لم يُستلم', inline: true },
      { name: '🔒 أُغلق بواسطة', value: `${member.user.tag}\n(${member.id})`, inline: true },
      { name: '📅 فُتحت في', value: `<t:${ticket.created_at}:F>`, inline: true },
      { name: '🕐 أُغلقت في', value: `<t:${Math.floor(Date.now() / 1000)}:F>`, inline: true },
      { name: '💬 عدد الرسائل', value: `${messages.filter(m => !m.author.bot).length}`, inline: true },
    )
    .setTimestamp();

  // Send to log channel
  const logChannelId = db.getConfig(interaction.guild.id, 'log_channel');
  if (logChannelId) {
    const logChannel = interaction.guild.channels.cache.get(logChannelId);
    if (logChannel) {
      await logChannel.send({ embeds: [logEmbed], files: [attachment] });
    }
  }

  // Inform in ticket channel before deleting
  const closeEmbed = new EmbedBuilder()
    .setTitle('🔒 تم إغلاق التذكرة')
    .setDescription(`أُغلقت التذكرة بواسطة ${member}.\nسيتم حذف هذه القناة خلال 5 ثوان...`)
    .setColor(0xef4444)
    .setTimestamp();

  await interaction.editReply({ content: '✅ تم إغلاق التذكرة.' });
  await interaction.channel.send({ embeds: [closeEmbed] });

  // Delete channel after delay
  setTimeout(async () => {
    await interaction.channel.delete('تذكرة مغلقة').catch(() => {});
  }, 5000);
};
