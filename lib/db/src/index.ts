import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "./schema";

const { Pool } = pg;

if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL must be set. Did you forget to provision a database?",
  );
}

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: Number(process.env.PG_POOL_MAX ?? 15),
  connectionTimeoutMillis: Number(process.env.PG_CONNECTION_TIMEOUT_MS ?? 5000),
  idleTimeoutMillis: Number(process.env.PG_IDLE_TIMEOUT_MS ?? 30000),
  statement_timeout: Number(process.env.PG_STATEMENT_TIMEOUT_MS ?? 10000),
});

// node-postgres emits 'error' when the server drops a pooled connection (database restart,
// failover, maintenance). pg-pool re-emits errors from idle clients on the pool, and an 'error'
// event with no listener throws and crashes the process. Log it instead: the pool has already
// discarded the broken client and opens a new connection on the next checkout.
pool.on("error", (err) => {
  console.error(`[db] PostgreSQL dropped an idle pooled connection: ${err.message}`);
});

export const db = drizzle(pool, { schema });

type TransactionCallback = Parameters<typeof db.transaction>[0];
export type Transaction = Parameters<TransactionCallback>[0];
export type TransactionConfig = Parameters<typeof db.transaction>[1];

/**
 * Builds a transaction runner that owns the whole connection lifecycle: check out, BEGIN,
 * COMMIT or ROLLBACK, release.
 *
 * drizzle-orm's pool transaction (node-postgres adapter, 0.45) sends BEGIN before entering the
 * try/finally that releases the client, so a failed BEGIN leaves that connection checked out for
 * good. Here the release is in a finally around everything that follows the checkout.
 *
 * The connection goes back to the pool for reuse only when the transaction ended cleanly: it
 * committed, or the callback threw and ROLLBACK succeeded (drizzle then rethrows the callback's own
 * error). After a failed BEGIN, COMMIT or ROLLBACK the connection's state is unknown, so it is
 * destroyed and the pool opens a new one when needed.
 *
 * pg-pool stops listening for a client's 'error' events while the client is checked out, so the
 * runner listens itself for as long as it holds the connection. If the server drops the connection
 * mid-transaction, the running or next query rejects and that error reaches the caller as usual;
 * without this listener the same event would also crash the process. A connection that reported
 * an error is never returned for reuse.
 */
export function createTransactionRunner(targetPool: pg.Pool) {
  return async function runInTransaction<T>(
    fn: (tx: Transaction) => Promise<T>,
    config?: TransactionConfig,
  ): Promise<T> {
    const client = await targetPool.connect();
    let connectionFailed = false;
    const onClientError = () => {
      connectionFailed = true;
    };
    client.on("error", onClientError);
    let discard = true;
    let callbackFailed = false;
    let callbackError: unknown;
    try {
      const result = await drizzle(client, { schema }).transaction(async (tx) => {
        try {
          return await fn(tx);
        } catch (err) {
          callbackFailed = true;
          callbackError = err;
          throw err;
        }
      }, config);
      discard = false;
      return result;
    } catch (err) {
      discard = !(callbackFailed && err === callbackError);
      throw err;
    } finally {
      // Detach before release: pg-pool re-attaches its own idle listener synchronously in release().
      client.removeListener("error", onClientError);
      client.release(discard || connectionFailed);
    }
  };
}

/** Use instead of `db.transaction` so a connection is never left checked out. */
export const runInTransaction = createTransactionRunner(pool);

export * from "./schema";
