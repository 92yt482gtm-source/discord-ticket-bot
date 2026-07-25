const {
  PermissionFlagsBits,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChannelType,
} = require('discord.js');
const db = require('../database');
const { CATEGORIES } = require('./ticketPanel');

module.exports = async function handleTicketCreate(interaction) {
  await interaction.deferReply({ ephemeral: true });

  const guild = interaction.guild;
  const member = interaction.member;
  const category = interaction.values[0]; // 'inquiry' | 'complaint' | 'admin_complaint'
  const catInfo = CATEGORIES[category];

  // Count existing open tickets by this user in this guild
  // (optional: limit one open ticket per user)

  const ticketCount = db.getTicketCount(guild.id);
  const ticketNumber = String(ticketCount + 1).padStart(4, '0');
  const channelName = `ticket-${ticketNumber}`;

  // Build permission overwrites
  const overwrites = [
    // Deny everyone
    {
      id: guild.roles.everyone.id,
      deny: [PermissionFlagsBits.ViewChannel],
    },
    // Allow creator
    {
      id: member.id,
      allow: [
        PermissionFlagsBits.ViewChannel,
        PermissionFlagsBits.SendMessages,
        PermissionFlagsBits.ReadMessageHistory,
      ],
    },
    // Allow bot
    {
      id: interaction.client.user.id,
      allow: [
        PermissionFlagsBits.ViewChannel,
        PermissionFlagsBits.SendMessages,
        PermissionFlagsBits.ReadMessageHistory,
        PermissionFlagsBits.ManageChannels,
        PermissionFlagsBits.ManageMessages,
      ],
    },
  ];

  // Allow category role
  const categoryRoleId = db.getCategoryRole(guild.id, category);
  if (categoryRoleId) {
    overwrites.push({
      id: categoryRoleId,
      allow: [
        PermissionFlagsBits.ViewChannel,
        PermissionFlagsBits.SendMessages,
        PermissionFlagsBits.ReadMessageHistory,
        PermissionFlagsBits.ManageMessages,
      ],
    });
  }

  // Allow all admin roles
  const adminRoles = db.getAdminRoles(guild.id);
  for (const roleId of adminRoles) {
    if (roleId === categoryRoleId) continue; // already added
    overwrites.push({
      id: roleId,
      allow: [
        PermissionFlagsBits.ViewChannel,
        PermissionFlagsBits.SendMessages,
        PermissionFlagsBits.ReadMessageHistory,
        PermissionFlagsBits.ManageMessages,
      ],
    });
  }

  // Find ticket category parent channel (or use guild default)
  let parent = null;
  const setupCategory = db.getConfig(guild.id, 'ticket_category_id');
  if (setupCategory) {
    parent = guild.channels.cache.get(setupCategory) || null;
  }

  // Create channel
  const channel = await guild.channels.create({
    name: channelName,
    type: ChannelType.GuildText,
    parent: parent,
    permissionOverwrites: overwrites,
    topic: `تذكرة ${catInfo.emoji} ${catInfo.label} | المستخدم: ${member.user.tag}`,
  });

  // Save ticket to DB
  const ticketId = db.createTicket(guild.id, channel.id, member.id, category);

  // Build ticket embed
  const embed = new EmbedBuilder()
    .setTitle(`${catInfo.emoji} تذكرة #${ticketNumber} — ${catInfo.label}`)
    .setDescription(
      `مرحباً ${member}!\n\n` +
      `تم فتح تذكرتك بنجاح. سيقوم أحد الإداريين بمساعدتك في أقرب وقت.\n\n` +
      `**النوع:** ${catInfo.emoji} ${catInfo.label}\n` +
      `**الرقم:** \`#${ticketId}\`\n` +
      `**التاريخ:** <t:${Math.floor(Date.now() / 1000)}:F>`
    )
    .setColor(catInfo.color)
    .setFooter({ text: `معرف التذكرة: ${ticketId}` })
    .setTimestamp();

  const claimBtn = new ButtonBuilder()
    .setCustomId('ticket_claim')
    .setLabel('استلام التذكرة')
    .setEmoji('✋')
    .setStyle(ButtonStyle.Primary);

  const closeBtn = new ButtonBuilder()
    .setCustomId('ticket_close')
    .setLabel('إغلاق التذكرة')
    .setEmoji('🔒')
    .setStyle(ButtonStyle.Danger);

  const row = new ActionRowBuilder().addComponents(claimBtn, closeBtn);

  await channel.send({ embeds: [embed], components: [row] });

  // Ping the member
  const pingMsg = await channel.send(`${member} تم إنشاء تذكرتك! يرجى وصف مشكلتك أو استفسارك.`);
  setTimeout(() => pingMsg.delete().catch(() => {}), 5000);

  await interaction.editReply({
    content: `✅ تم إنشاء تذكرتك في ${channel}`,
  });
};
