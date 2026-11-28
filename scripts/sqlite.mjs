import { DatabaseSync } from 'node:sqlite';
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname } from 'node:path';

const migration = readFileSync(new URL('../drizzle/0000_editorial.sql', import.meta.url), 'utf8');

export function createDatabase(file) {
  if (file !== ':memory:') mkdirSync(dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec('PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000; BEGIN IMMEDIATE;');
  try {
    if (!db.prepare('PRAGMA user_version').get().user_version) {
      db.exec(migration);
      db.exec('PRAGMA user_version = 1;');
    }
    db.exec('COMMIT;');
  } catch (error) {
    db.exec('ROLLBACK;');
    throw error;
  }

  // Node's development adapter uses the same statements and transactions as D1.
  function prepare(sql, args = []) {
    const statement = db.prepare(sql);
    return {
      bind: (...values) => prepare(sql, values),
      first: () => statement.get(...args) ?? null,
      all: () => ({ results: statement.all(...args) }),
      run: () => ({ meta: { changes: statement.run(...args).changes } })
    };
  }

  return {
    prepare,
    batch(statements) {
      db.exec('BEGIN IMMEDIATE;');
      try {
        const results = statements.map((statement) => statement.run());
        db.exec('COMMIT;');
        return results;
      } catch (error) {
        db.exec('ROLLBACK;');
        throw error;
      }
    },
    close: () => db.close()
  };
}
