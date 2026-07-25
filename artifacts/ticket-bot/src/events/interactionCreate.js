const { InteractionType } = require('discord.js');
const handleTicketCreate = require('../handlers/ticketCreate');
const handleTicketClaim = require('../handlers/ticketClaim');
const handleTicketClose = require('../handlers/ticketClose');

module.exports = {
  name: 'interactionCreate',
  once: false,
  async execute(interaction, client) {
    try {
      // Slash commands
      if (interaction.isChatInputCommand()) {
        const command = client.commands.get(interaction.commandName);
        if (!command) return;
        await command.execute(interaction);
        return;
      }

      // Select menu: ticket category selection
      if (interaction.isStringSelectMenu() && interaction.customId === 'ticket_category_select') {
        await handleTicketCreate(interaction);
        return;
      }

      // Buttons
      if (interaction.isButton()) {
        if (interaction.customId === 'ticket_claim') {
          await handleTicketClaim(interaction);
          return;
        }
        if (interaction.customId === 'ticket_close') {
          await handleTicketClose(interaction);
          return;
        }
      }
    } catch (err) {
      console.error('Interaction error:', err);
      const reply = { content: '❌ حدث خطأ أثناء تنفيذ الأمر.', ephemeral: true };
      if (interaction.replied || interaction.deferred) {
        await interaction.followUp(reply).catch(() => {});
      } else {
        await interaction.reply(reply).catch(() => {});
      }
    }
  },
};
