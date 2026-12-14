import * as SQLite from "expo-sqlite";

export type LocalMedia = {
  id: string;
  uri: string;
  filename: string;
  mediaType: "audio" | "video";
  duration: number;
  modifiedAt: number;
};

let database: SQLite.SQLiteDatabase | null = null;

async function getDatabase() {
  if (!database) {
    database = await SQLite.openDatabaseAsync("playit-mobile.db");
    await database.execAsync(`
      PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS media (
        id TEXT PRIMARY KEY NOT NULL,
        uri TEXT NOT NULL,
        filename TEXT NOT NULL,
        media_type TEXT NOT NULL CHECK(media_type IN ('audio', 'video')),
        duration REAL NOT NULL DEFAULT 0,
        modified_at INTEGER NOT NULL DEFAULT 0
      );
      CREATE INDEX IF NOT EXISTS idx_media_type ON media(media_type);
      CREATE INDEX IF NOT EXISTS idx_media_filename ON media(filename);
    `);
  }
  return database;
}

export async function replaceMediaLibrary(items: LocalMedia[]) {
  const db = await getDatabase();
  await db.withTransactionAsync(async () => {
    await db.runAsync("DELETE FROM media");
    for (const item of items) {
      await db.runAsync(
        "INSERT OR REPLACE INTO media (id, uri, filename, media_type, duration, modified_at) VALUES (?, ?, ?, ?, ?, ?)",
        item.id,
        item.uri,
        item.filename,
        item.mediaType,
        item.duration,
        item.modifiedAt
      );
    }
  });
}

export async function getSavedMedia(): Promise<LocalMedia[]> {
  const db = await getDatabase();
  return db.getAllAsync<LocalMedia>(
    "SELECT id, uri, filename, media_type AS mediaType, duration, modified_at AS modifiedAt FROM media ORDER BY filename COLLATE NOCASE ASC"
  );
}