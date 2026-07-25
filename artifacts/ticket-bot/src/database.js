const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const dataDir = path.join(__dirname, '..', 'data');
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

const db = new Database(path.join(dataDir, 'tickets.db'));

db.exec(`
  CREATE TABLE IF NOT EXISTS config (
    guild_id TEXT NOT NULL,
    key TEXT NOT NULL,
    value TEXT,
    PRIMARY KEY (guild_id, key)
  );

  CREATE TABLE IF NOT EXISTS admin_roles (
    guild_id TEXT NOT NULL,
    role_id TEXT NOT NULL,
    PRIMARY KEY (guild_id, role_id)
  );

  CREATE TABLE IF NOT EXISTS category_roles (
    guild_id TEXT NOT NULL,
    category TEXT NOT NULL,
    role_id TEXT NOT NULL,
    PRIMARY KEY (guild_id, category)
  );

  CREATE TABLE IF NOT EXISTS tickets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    guild_id TEXT NOT NULL,
    channel_id TEXT NOT NULL UNIQUE,
    creator_id TEXT NOT NULL,
    category TEXT NOT NULL,
    claimant_id TEXT,
    status TEXT DEFAULT 'open',
    created_at INTEGER DEFAULT (strftime('%s', 'now')),
    closed_at INTEGER
  );
`);

// Config helpers
function getConfig(guildId, key) {
  const row = db.prepare('SELECT value FROM config WHERE guild_id = ? AND key = ?').get(guildId, key);
  return row ? row.value : null;
}

function setConfig(guildId, key, value) {
  db.prepare('INSERT OR REPLACE INTO config (guild_id, key, value) VALUES (?, ?, ?)').run(guildId, key, value);
}

// Admin roles
function getAdminRoles(guildId) {
  return db.prepare('SELECT role_id FROM admin_roles WHERE guild_id = ?').all(guildId).map(r => r.role_id);
}

function addAdminRole(guildId, roleId) {
  db.prepare('INSERT OR IGNORE INTO admin_roles (guild_id, role_id) VALUES (?, ?)').run(guildId, roleId);
}

function removeAdminRole(guildId, roleId) {
  db.prepare('DELETE FROM admin_roles WHERE guild_id = ? AND role_id = ?').run(guildId, roleId);
}

// Category roles
function getCategoryRole(guildId, category) {
  const row = db.prepare('SELECT role_id FROM category_roles WHERE guild_id = ? AND category = ?').get(guildId, category);
  return row ? row.role_id : null;
}

function setCategoryRole(guildId, category, roleId) {
  db.prepare('INSERT OR REPLACE INTO category_roles (guild_id, category, role_id) VALUES (?, ?, ?)').run(guildId, category, roleId);
}

function getAllCategoryRoles(guildId) {
  return db.prepare('SELECT category, role_id FROM category_roles WHERE guild_id = ?').all(guildId);
}

// Tickets
function createTicket(guildId, channelId, creatorId, category) {
  const result = db.prepare(
    'INSERT INTO tickets (guild_id, channel_id, creator_id, category) VALUES (?, ?, ?, ?)'
  ).run(guildId, channelId, creatorId, category);
  return result.lastInsertRowid;
}

function getTicketByChannel(channelId) {
  return db.prepare('SELECT * FROM tickets WHERE channel_id = ?').get(channelId);
}

function getTicketById(id) {
  return db.prepare('SELECT * FROM tickets WHERE id = ?').get(id);
}

function updateTicketClaim(channelId, claimantId) {
  db.prepare('UPDATE tickets SET claimant_id = ? WHERE channel_id = ?').run(claimantId, channelId);
}

function clearTicketClaim(channelId) {
  db.prepare('UPDATE tickets SET claimant_id = NULL WHERE channel_id = ?').run(channelId);
}

function closeTicket(channelId) {
  db.prepare("UPDATE tickets SET status = 'closed', closed_at = strftime('%s', 'now') WHERE channel_id = ?").run(channelId);
}

function getTicketCount(guildId) {
  const row = db.prepare('SELECT COUNT(*) as count FROM tickets WHERE guild_id = ?').get(guildId);
  return row ? row.count : 0;
}

// Is admin helper
function isAdmin(member, guildId) {
  if (member.permissions.has('Administrator')) return true;
  const adminRoles = getAdminRoles(guildId);
  return member.roles.cache.some(r => adminRoles.includes(r.id));
}

module.exports = {
  getConfig, setConfig,
  getAdminRoles, addAdminRole, removeAdminRole,
  getCategoryRole, setCategoryRole, getAllCategoryRoles,
  createTicket, getTicketByChannel, getTicketById,
  updateTicketClaim, clearTicketClaim, closeTicket,
  getTicketCount, isAdmin,
};
