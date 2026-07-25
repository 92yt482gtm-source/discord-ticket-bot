# بوت تذاكر Discord

بوت Discord متكامل لإدارة التذاكر مع نظام أقسام، صلاحيات، استلام، إغلاق، وسجلات كاملة.

## Run & Operate

- `pnpm --filter @workspace/ticket-bot run start` — تشغيل البوت (workflow: Ticket Bot)
- `pnpm --filter @workspace/api-server run dev` — تشغيل API server (port 5000)

## Stack

- pnpm workspaces, Node.js 24, discord.js v14
- قاعدة بيانات: SQLite (node:sqlite — مدمج في Node.js 24)
- لا توجد dependencies خارجية لقاعدة البيانات

## Where things live

- `artifacts/ticket-bot/src/` — كود البوت الرئيسي
- `artifacts/ticket-bot/src/commands/` — الأوامر (setup, setrole, setlog, addadmin, removeadmin, unclaim, ticketinfo, listsettings)
- `artifacts/ticket-bot/src/handlers/` — معالجات الأحداث (ticketCreate, ticketClaim, ticketClose)
- `artifacts/ticket-bot/src/events/` — أحداث Discord (ready, interactionCreate)
- `artifacts/ticket-bot/src/database.js` — قاعدة البيانات SQLite
- `artifacts/ticket-bot/data/tickets.db` — ملف قاعدة البيانات (يُنشأ تلقائياً)

## Slash Commands

| الأمر | الوصف | الصلاحية المطلوبة |
|---|---|---|
| `/setup #channel` | إرسال لوحة التذاكر | Administrator |
| `/setrole <قسم> <رتبة>` | تخصيص رتبة لقسم | Administrator |
| `/setlog #channel` | تعيين قناة السجلات | Administrator |
| `/addadmin <رتبة>` | إضافة رتبة إداري | Administrator |
| `/removeadmin <رتبة>` | إزالة رتبة إداري | Administrator |
| `/unclaim` | إلغاء استلام التذكرة | المستلم أو الإداري |
| `/ticketinfo` | عرض معلومات التذكرة | المتورطون في التذكرة |
| `/listsettings` | عرض إعدادات البوت | Administrator |

## Architecture decisions

- استخدام `node:sqlite` المدمج في Node.js 24 بدل `better-sqlite3` لتجنب مشاكل native modules
- الأوامر تُنشر تلقائياً عند تشغيل البوت (ready event)
- صلاحيات قناة التذكرة تُضبط ديناميكياً عند الإنشاء/الاستلام

## Product

- لوحة تذاكر بقائمة منسدلة (Select Menu) — 3 أقسام: استفسار، شكوى، شكوى على اداري
- كل قسم له رتبة خاصة تراه فقط
- زر استلام (يمنع صاحب التذكرة من الكتابة) وزر إغلاق
- عند الإغلاق: embed + ملف .txt كامل يُرسل لقناة السجلات

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- البوت يستخدم `--experimental-sqlite` flag لتفعيل node:sqlite
- عند رفعه على Railway: يجب تعيين DISCORD_TOKEN كـ environment variable
- الأوامر تحتاج وقتاً (حتى ساعة) للظهور globally في Discord

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
