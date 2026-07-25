const {
  EmbedBuilder,
  ActionRowBuilder,
  StringSelectMenuBuilder,
  StringSelectMenuOptionBuilder,
} = require('discord.js');

const CATEGORIES = {
  inquiry: { label: 'استفسار', description: 'لديك سؤال أو تحتاج إلى مساعدة', emoji: '🔵', color: 0x3b82f6 },
  complaint: { label: 'شكوى', description: 'لديك شكوى أو مشكلة تريد الإبلاغ عنها', emoji: '🟡', color: 0xf59e0b },
  admin_complaint: { label: 'شكوى على اداري', description: 'لديك شكوى على أحد الإداريين', emoji: '🔴', color: 0xef4444 },
};

module.exports = { CATEGORIES };

module.exports.buildPanel = function buildPanel() {
  const embed = new EmbedBuilder()
    .setTitle('🎫 نظام التذاكر')
    .setDescription(
      'مرحباً! لفتح تذكرة جديدة، اختر نوع تذكرتك من القائمة أدناه.\n\n' +
      '🔵 **استفسار** — لديك سؤال أو تحتاج مساعدة\n' +
      '🟡 **شكوى** — لديك شكوى أو مشكلة\n' +
      '🔴 **شكوى على اداري** — شكوى ضد أحد الإداريين\n\n' +
      '*سيتم إنشاء قناة خاصة لتذكرتك.*'
    )
    .setColor(0x5865f2)
    .setFooter({ text: 'نظام التذاكر • اختر من القائمة أدناه' })
    .setTimestamp();

  const selectMenu = new StringSelectMenuBuilder()
    .setCustomId('ticket_category_select')
    .setPlaceholder('📋 اختر نوع تذكرتك...')
    .addOptions(
      new StringSelectMenuOptionBuilder()
        .setLabel('استفسار')
        .setDescription('لديك سؤال أو تحتاج إلى مساعدة')
        .setValue('inquiry')
        .setEmoji('🔵'),
      new StringSelectMenuOptionBuilder()
        .setLabel('شكوى')
        .setDescription('لديك شكوى أو مشكلة تريد الإبلاغ عنها')
        .setValue('complaint')
        .setEmoji('🟡'),
      new StringSelectMenuOptionBuilder()
        .setLabel('شكوى على اداري')
        .setDescription('لديك شكوى على أحد الإداريين')
        .setValue('admin_complaint')
        .setEmoji('🔴'),
    );

  const row = new ActionRowBuilder().addComponents(selectMenu);

  return { embeds: [embed], components: [row] };
};
