// Where the progress lies: one row for each sync code, in one SQLite file. The code itself is never stored, only its hash.
import { createHash } from 'node:crypto'
import { DatabaseSync } from 'node:sqlite'

const hash = (code: string) => createHash('sha256').update(code).digest('hex')
const day = (now: number) => Math.floor(now / 86_400_000)

/** Days without use until a row is deleted. */
export const KEEP_DAYS = 365

export interface Entry {
  rev: number
  /** Packed with gzip. */
  data: Uint8Array
}

export class Shelf {
  private db: DatabaseSync
  private now: () => number

  constructor(file: string, now: () => number = Date.now) {
    this.now = now
    this.db = new DatabaseSync(file)
    // The second container waits while the first one writes, for the moment in which a new version takes over.
    this.db.exec(`
      PRAGMA busy_timeout = 5000;
      PRAGMA secure_delete = ON;
      CREATE TABLE IF NOT EXISTS progress (code TEXT PRIMARY KEY, rev INTEGER NOT NULL, used INTEGER NOT NULL, data BLOB NOT NULL) STRICT, WITHOUT ROWID;
    `)
  }

  get(code: string): Entry | null {
    const id = hash(code)
    const row = this.db.prepare('SELECT rev, used, data FROM progress WHERE code = ?').get(id) as { rev: number; used: number; data: Uint8Array } | undefined
    if (!row) return null
    if (row.used !== day(this.now())) this.db.prepare('UPDATE progress SET used = ? WHERE code = ?').run(day(this.now()), id)
    return { rev: row.rev, data: row.data }
  }

  /** False if there is something under this code already. */
  create(code: string, data: Uint8Array): boolean {
    return this.db.prepare('INSERT INTO progress (code, rev, used, data) VALUES (?, 1, ?, ?) ON CONFLICT DO NOTHING').run(hash(code), day(this.now()), data).changes === 1
  }

  /** Only replaces the state the device has seen. Otherwise another device was faster, and nothing is written. */
  replace(code: string, rev: number, data: Uint8Array): boolean {
    return this.db.prepare('UPDATE progress SET rev = rev + 1, used = ?, data = ? WHERE code = ? AND rev = ?').run(day(this.now()), data, hash(code), rev).changes === 1
  }

  has = (code: string) => !!this.db.prepare('SELECT 1 FROM progress WHERE code = ?').get(hash(code))
  remove = (code: string) => void this.db.prepare('DELETE FROM progress WHERE code = ?').run(hash(code))
  count = () => (this.db.prepare('SELECT count(*) AS n FROM progress').get() as { n: number }).n
  /** Deletes what nobody has used for a year. */
  tidy = () => void this.db.prepare('DELETE FROM progress WHERE used < ?').run(day(this.now()) - KEEP_DAYS)
  close = () => this.db.close()
}
