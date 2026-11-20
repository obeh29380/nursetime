import { Database } from "bun:sqlite";

const db = new Database(process.env.DB_PATH ?? "nursetime.db", { create: true });

db.exec(`
  CREATE TABLE IF NOT EXISTS feedings (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    started_at  TEXT NOT NULL,
    ended_at    TEXT,
    memo        TEXT,
    user        TEXT,
    bottle_type TEXT,
    amount_ml   INTEGER,
    completed   INTEGER NOT NULL DEFAULT 0,
    created_at  TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
  )
`);

// 既存 DB へのカラム追加マイグレーション
const feedingCols = db.prepare("PRAGMA table_info(feedings)").all() as { name: string }[];
const _addFeedingCol = (col: string, def: string) => {
  if (!feedingCols.some(c => c.name === col)) db.exec(`ALTER TABLE feedings ADD COLUMN ${col} ${def}`);
};
_addFeedingCol("user", "TEXT");
_addFeedingCol("bottle_type", "TEXT");
_addFeedingCol("amount_ml", "INTEGER");

export type Feeding = {
  id: number;
  started_at: string;
  ended_at: string | null;
  memo: string | null;
  user: string | null;
  bottle_type: string | null;
  amount_ml: number | null;
  completed: number;
  created_at: string;
};

export const feedings = {
  list: (): Feeding[] =>
    db.prepare("SELECT * FROM feedings ORDER BY started_at DESC").all() as Feeding[],

  get: (id: number): Feeding | null =>
    db.prepare("SELECT * FROM feedings WHERE id = ?").get(id) as Feeding | null,

  create: (started_at: string, ended_at: string | null, memo: string | null, user: string | null, bottle_type: string | null, amount_ml: number | null): Feeding =>
    db.prepare(
      "INSERT INTO feedings (started_at, ended_at, memo, user, bottle_type, amount_ml) VALUES (?, ?, ?, ?, ?, ?) RETURNING *"
    ).get(started_at, ended_at, memo, user, bottle_type, amount_ml) as Feeding,

  update: (id: number, started_at: string, ended_at: string | null, memo: string | null, bottle_type: string | null, amount_ml: number | null): Feeding | null =>
    db.prepare(
      "UPDATE feedings SET started_at=?, ended_at=?, memo=?, bottle_type=?, amount_ml=? WHERE id=? RETURNING *"
    ).get(started_at, ended_at, memo, bottle_type, amount_ml, id) as Feeding | null,

  delete: (id: number): void => {
    db.run("DELETE FROM feedings WHERE id = ?", [id]);
  },

  toggleComplete: (id: number): Feeding | null =>
    db.prepare(
      "UPDATE feedings SET completed = 1 - completed WHERE id = ? RETURNING *"
    ).get(id) as Feeding | null,
};

db.exec(`
  CREATE TABLE IF NOT EXISTS diapers (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    changed_at TEXT NOT NULL,
    type       TEXT NOT NULL,
    user       TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
  )
`);

const diaperCols = db.prepare("PRAGMA table_info(diapers)").all() as { name: string }[];
if (!diaperCols.some(c => c.name === "user")) {
  db.exec("ALTER TABLE diapers ADD COLUMN user TEXT");
}

export type Diaper = {
  id: number;
  changed_at: string;
  type: string;
  user: string | null;
  created_at: string;
};

export const diapers = {
  list: (): Diaper[] =>
    db.prepare("SELECT * FROM diapers ORDER BY changed_at DESC").all() as Diaper[],

  get: (id: number): Diaper | null =>
    db.prepare("SELECT * FROM diapers WHERE id = ?").get(id) as Diaper | null,

  create: (changed_at: string, type: string, user: string | null): Diaper =>
    db.prepare(
      "INSERT INTO diapers (changed_at, type, user) VALUES (?, ?, ?) RETURNING *"
    ).get(changed_at, type, user) as Diaper,

  update: (id: number, changed_at: string, type: string): Diaper | null =>
    db.prepare(
      "UPDATE diapers SET changed_at=?, type=? WHERE id=? RETURNING *"
    ).get(changed_at, type, id) as Diaper | null,

  delete: (id: number): void => {
    db.run("DELETE FROM diapers WHERE id = ?", [id]);
  },
};

export type DailyCount = { date: string; count: number };
export type FeedingTypeCount = { label: string; count: number };
export type HourlyCount = { hour: number; count: number };
export type DailyMl = { date: string; ml: number };
export type StatsData = {
  dailyFeedings: DailyCount[];
  dailyDiapers: DailyCount[];
  feedingTypes: FeedingTypeCount[];
  hourlyFeedings: HourlyCount[];
  dailyMilkMl: DailyMl[];
};

export const stats = {
  get(days: number): StatsData {
    const cutoff = days > 0
      ? new Date(Date.now() - (days - 1) * 86400000).toISOString().slice(0, 10)
      : null;

    const dailyFeedings = (cutoff
      ? db.prepare(`SELECT date(started_at) as date, count(*) as count FROM feedings WHERE date(started_at) >= ? GROUP BY date ORDER BY date`).all(cutoff)
      : db.prepare(`SELECT date(started_at) as date, count(*) as count FROM feedings GROUP BY date ORDER BY date`).all()
    ) as DailyCount[];

    const dailyDiapers = (cutoff
      ? db.prepare(`SELECT date(changed_at) as date, count(*) as count FROM diapers WHERE date(changed_at) >= ? GROUP BY date ORDER BY date`).all(cutoff)
      : db.prepare(`SELECT date(changed_at) as date, count(*) as count FROM diapers GROUP BY date ORDER BY date`).all()
    ) as DailyCount[];

    const rawTypes = (cutoff
      ? db.prepare(`SELECT memo, bottle_type, count(*) as count FROM feedings WHERE date(started_at) >= ? GROUP BY memo, bottle_type`).all(cutoff)
      : db.prepare(`SELECT memo, bottle_type, count(*) as count FROM feedings GROUP BY memo, bottle_type`).all()
    ) as { memo: string | null; bottle_type: string | null; count: number }[];

    const feedingTypes: FeedingTypeCount[] = rawTypes.map(r => {
      let label = r.memo ?? "その他";
      if (r.memo === "左") label = "母乳(左)";
      else if (r.memo === "右") label = "母乳(右)";
      else if (r.memo === "ミルク" && r.bottle_type) label = `哺乳瓶(${r.bottle_type})`;
      else if (r.memo === "ミルク") label = "哺乳瓶";
      return { label, count: r.count };
    });

    const rawHourly = (cutoff
      ? db.prepare(`SELECT CAST(strftime('%H', started_at) AS INTEGER) as hour, count(*) as count FROM feedings WHERE date(started_at) >= ? GROUP BY hour`).all(cutoff)
      : db.prepare(`SELECT CAST(strftime('%H', started_at) AS INTEGER) as hour, count(*) as count FROM feedings GROUP BY hour`).all()
    ) as { hour: number; count: number }[];

    const hourMap = new Map(rawHourly.map(r => [r.hour, r.count]));
    const hourlyFeedings: HourlyCount[] = Array.from({ length: 24 }, (_, i) => ({
      hour: i,
      count: hourMap.get(i) ?? 0,
    }));

    const dailyMilkMl = (cutoff
      ? db.prepare(`SELECT date(started_at) as date, CAST(sum(amount_ml) AS INTEGER) as ml FROM feedings WHERE memo='ミルク' AND amount_ml IS NOT NULL AND date(started_at) >= ? GROUP BY date ORDER BY date`).all(cutoff)
      : db.prepare(`SELECT date(started_at) as date, CAST(sum(amount_ml) AS INTEGER) as ml FROM feedings WHERE memo='ミルク' AND amount_ml IS NOT NULL GROUP BY date ORDER BY date`).all()
    ) as DailyMl[];

    return { dailyFeedings, dailyDiapers, feedingTypes, hourlyFeedings, dailyMilkMl };
  },
};
