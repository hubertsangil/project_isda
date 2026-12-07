/**
 * A stand-in for @op-engineering/op-sqlite backed by Node's built-in SQLite, so
 * data-layer tests run real SQL. Use it with
 *   jest.mock('@op-engineering/op-sqlite', () => require('<path>/jest/sqliteStub').opSqlite);
 * and call reset() before each test for a new empty in-memory database.
 */
const { DatabaseSync } = require('node:sqlite');

let engine = null;

const returnsRows = sql => /^\s*(SELECT|PRAGMA|WITH)\b/i.test(sql) || /\bRETURNING\b/i.test(sql);

async function execute(sql, params = []) {
  const statement = engine.prepare(sql);
  if (returnsRows(sql)) return { rows: statement.all(...params).map(row => ({ ...row })) };
  statement.run(...params);
  return { rows: [] };
}

const opSqlite = {
  open: () => ({
    execute,
    transaction: async work => {
      engine.exec('BEGIN');
      try {
        await work({ execute });
        engine.exec('COMMIT');
      } catch (error) {
        engine.exec('ROLLBACK');
        throw error;
      }
    },
    close: () => undefined,
  }),
};

module.exports = {
  opSqlite,
  /** Replaces the database with a new, empty in-memory one. */
  reset() {
    engine?.close();
    engine = new DatabaseSync(':memory:');
  },
  /** Runs raw SQL directly, e.g. to build a v1 database before the app opens it. */
  exec: sql => engine.exec(sql),
  /** The first column of the first row. */
  scalar: (sql, ...params) => Object.values(engine.prepare(sql).all(...params)[0] ?? {})[0],
};
