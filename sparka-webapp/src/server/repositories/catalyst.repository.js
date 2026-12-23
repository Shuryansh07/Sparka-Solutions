import catalyst from 'zcatalyst-sdk-node';

// Required Data Store tables (create in the Catalyst console):
//   Products:        sku (varchar 64, unique), category (varchar 60), active (boolean), payload (text)
//   DiscoveryDrafts: token (varchar 32, unique), expires_at (varchar 30), payload (text)
//   RateLimits:      limit_key (varchar 80, unique), expires_at (bigint), count (int)
const DRAFTS = 'DiscoveryDrafts';
const PRODUCTS = 'Products';
const RATE_LIMITS = 'RateLimits';
export const TABLES = { drafts: DRAFTS, products: PRODUCTS, rateLimits: RATE_LIMITS };
const PAGE = 300; // ZCQL returns at most 300 rows per query

const productRow = (p) => ({
  sku: p.sku,
  category: p.category,
  active: p.active,
  payload: JSON.stringify(p),
});

// Only server-generated tokens and validated SKUs reach queries; this guard keeps ZCQL injection impossible.
const assertSafe = (value) => {
  if (!/^[A-Za-z0-9-]{1,64}$/.test(value)) throw new Error('Unsafe query value');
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

    async listProducts() {
      const products = [];
      for (let offset = 0; ; offset += PAGE) {
        const rows = await zcql.executeZCQLQuery(`SELECT * FROM ${PRODUCTS} LIMIT ${offset},${PAGE}`);
        products.push(...rows.map((r) => JSON.parse(r[PRODUCTS].payload)));
        if (rows.length < PAGE) return products;
      }
    },

    async upsertProducts(products) {
      let inserted = 0;
      let updated = 0;
      for (const product of products) {
        const row = await findOne(PRODUCTS, 'sku', product.sku);
        if (row) {
          await datastore.table(PRODUCTS).updateRow({ ROWID: row.ROWID, ...productRow(product) });
          updated++;
        } else {
          await datastore.table(PRODUCTS).insertRow(productRow(product));
          inserted++;
        }
      }
      return { inserted, updated };
    },

    async createDraft(draft) {
      const row = await datastore
        .table(DRAFTS)
        .insertRow({ token: draft.token, expires_at: draft.expiresAt, payload: JSON.stringify(draft) });
      return { ...draft, rowId: row.ROWID };
    },

    async getDraft(token) {
      const row = await findOne(DRAFTS, 'token', token);
      return row ? { ...JSON.parse(row.payload), rowId: row.ROWID } : null;
    },

    async updateDraft(token, patch) {
      const row = await findOne(DRAFTS, 'token', token);
      if (!row) return null;
      const draft = { ...JSON.parse(row.payload), ...patch };
      await datastore
        .table(DRAFTS)
        .updateRow({ ROWID: row.ROWID, expires_at: draft.expiresAt, payload: JSON.stringify(draft) });
      return draft;
    },

  };
}
