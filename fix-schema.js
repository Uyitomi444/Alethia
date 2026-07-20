const fs = require('fs');
let schema = fs.readFileSync('prisma/schema.prisma', 'utf8');

// Replace postgresql with sqlite
schema = schema.replace('provider = "postgresql"', 'provider = "sqlite"\n  url      = env("DATABASE_URL")');

// Remove @db.Uuid and @db.Date
schema = schema.replace(/@db\.Uuid/g, '');
schema = schema.replace(/@db\.Date/g, '');

// SQLite doesn't support enums in Prisma schema directly in older versions, but Prisma 5 supports them? No, Prisma SQLite does not support Enums.
