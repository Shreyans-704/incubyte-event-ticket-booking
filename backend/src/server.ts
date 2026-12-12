import 'dotenv/config';
import { createApp } from './app';
import { createDb } from './db/database';

const port = Number(process.env.PORT || 4000);
const dbPath = process.env.DATABASE_PATH || './data/app.db';
const db = createDb(dbPath);
const app = createApp(db);

app.listen(port, () => {
  console.log(`Backend listening on http://localhost:${port} (db: ${dbPath})`);
});
