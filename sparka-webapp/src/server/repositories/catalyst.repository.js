import catalyst from 'zcatalyst-sdk-node';

// The only Data Store table the site uses (create it in the Catalyst console):
//   RateLimits: limit_key (varchar 80, unique), expires_at (bigint), count (int)
// Leads and products live in Zoho CRM; Discovery progress stays in the visitor's browser.
const RATE_LIMITS = 'RateLimits';
export const TABLES = { rateLimits: RATE_LIMITS };

// Only rate-limit keys built from [A-Za-z0-9-] reach queries; this guard keeps ZCQL injection impossible.
const assertSafe = (value) => {
  if (!/^[A-Za-z0-9-]{1,80}$/.test(value)) throw new Error('Unsafe query value');
  return value;
};

export function createCatalystRepository(req) {
  const app = catalyst.initialize(req);
  const datastore = app.datastore();
  const zcql = app.zcql();

  const findOne = async (table, column, value) => {
    const rows = await zcql.executeZCQLQuery(
      `SELECT * FROM ${table} WHERE ${column} = '${assertSafe(value)}' LIMIT 1`
    );
    return rows.length ? rows[0][table] : null;
  };

  return {
    // Fixed-window counter shared by every server instance. Read-then-write can undercount
    // under a burst of simultaneous requests; that is acceptable for abuse protection.
    async hitRateLimit(key, expiresAt) {
      const row = await findOne(RATE_LIMITS, 'limit_key', key);
      if (row) {
        const count = Number(row.count) + 1;
        await datastore.table(RATE_LIMITS).updateRow({ ROWID: row.ROWID, count });
        return count;
      }
      await datastore.table(RATE_LIMITS).insertRow({ limit_key: key, expires_at: expiresAt, count: 1 });
      // Now and then, clear counters from windows that have ended.
      if (Math.random() < 0.05) {
        zcql.executeZCQLQuery(`DELETE FROM ${RATE_LIMITS} WHERE expires_at < ${Number(Date.now())}`).catch(() => {});
      }
      return 1;
    },
  };
}
