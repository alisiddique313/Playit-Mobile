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
      CREATE TABLE IF NOT EXISTS favorite_media (
        id TEXT PRIMARY KEY NOT NULL,
        uri TEXT NOT NULL,
        filename TEXT NOT NULL,
        media_type TEXT NOT NULL CHECK(media_type IN ('audio', 'video')),
        duration REAL NOT NULL DEFAULT 0,
        modified_at INTEGER NOT NULL DEFAULT 0,
        added_at INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS play_history (
        id TEXT NOT NULL,
        uri TEXT NOT NULL,
        filename TEXT NOT NULL,
        media_type TEXT NOT NULL CHECK(media_type IN ('audio', 'video')),
        duration REAL NOT NULL DEFAULT 0,
        played_at INTEGER NOT NULL,
        PRIMARY KEY (id, played_at)
      );
      CREATE INDEX IF NOT EXISTS idx_history_played_at ON play_history(played_at DESC);
      CREATE TABLE IF NOT EXISTS media_scan_state (
        media_type TEXT PRIMARY KEY NOT NULL CHECK(media_type IN ('audio', 'video')),
        scanned_at INTEGER NOT NULL
      );
    `);
  }
  return database;
}

const mediaColumns = "id, uri, filename, media_type AS mediaType, duration, modified_at AS modifiedAt";

export async function replaceMediaLibrary(items: LocalMedia[], mediaType?: "audio" | "video") {
  const db = await getDatabase();
  await db.withTransactionAsync(async () => {
    if (mediaType) {
      await db.runAsync("DELETE FROM media WHERE media_type = ?", mediaType);
    } else {
      await db.runAsync("DELETE FROM media");
    }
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
    `SELECT ${mediaColumns} FROM media ORDER BY filename COLLATE NOCASE ASC`
  );
}

export async function setMediaFavorite(item: LocalMedia, favorite: boolean) {
  const db = await getDatabase();
  if (!favorite) {
    await db.runAsync("DELETE FROM favorite_media WHERE id = ?", item.id);
    return;
  }
  await db.runAsync(
    "INSERT OR REPLACE INTO favorite_media (id, uri, filename, media_type, duration, modified_at, added_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
    item.id,
    item.uri,
    item.filename,
    item.mediaType,
    item.duration,
    item.modifiedAt,
    Date.now()
  );
}

export async function getFavoriteMedia(): Promise<LocalMedia[]> {
  const db = await getDatabase();
  return db.getAllAsync<LocalMedia>(
    `SELECT id, uri, filename, media_type AS mediaType, duration, modified_at AS modifiedAt FROM favorite_media ORDER BY added_at DESC`
  );
}

export async function recordPlayback(item: LocalMedia) {
  const db = await getDatabase();
  await db.runAsync(
    "INSERT INTO play_history (id, uri, filename, media_type, duration, played_at) VALUES (?, ?, ?, ?, ?, ?)",
    item.id,
    item.uri,
    item.filename,
    item.mediaType,
    item.duration,
    Date.now()
  );
}

export async function getRecentHistory(limit = 50): Promise<LocalMedia[]> {
  const db = await getDatabase();
  return db.getAllAsync<LocalMedia>(
    `SELECT h.id, h.uri, h.filename, h.media_type AS mediaType, h.duration, 0 AS modifiedAt
     FROM play_history h
     INNER JOIN (
       SELECT id, MAX(played_at) AS latest_played
       FROM play_history
       GROUP BY id
     ) latest ON latest.id = h.id AND latest.latest_played = h.played_at
     ORDER BY h.played_at DESC
     LIMIT ?`,
    Math.max(1, Math.min(200, Math.floor(limit)))
  );
}
export async function hasCompletedMediaScan(mediaType: "audio" | "video"): Promise<boolean> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ scanned: number }>(
    "SELECT 1 AS scanned FROM media_scan_state WHERE media_type = ?",
    mediaType
  );
  return Boolean(row?.scanned);
}

export async function markMediaScanComplete(mediaType?: "audio" | "video") {
  const db = await getDatabase();
  const types: Array<"audio" | "video"> = mediaType ? [mediaType] : ["audio", "video"];
  await db.withTransactionAsync(async () => {
    for (const type of types) {
      await db.runAsync(
        "INSERT OR REPLACE INTO media_scan_state (media_type, scanned_at) VALUES (?, ?)",
        type,
        Date.now()
      );
    }
  });
}

export async function removeMediaRecord(id: string) {
  const db = await getDatabase();
  await db.withTransactionAsync(async () => {
    await db.runAsync("DELETE FROM media WHERE id = ?", id);
    await db.runAsync("DELETE FROM favorite_media WHERE id = ?", id);
    await db.runAsync("DELETE FROM play_history WHERE id = ?", id);
  });
}
