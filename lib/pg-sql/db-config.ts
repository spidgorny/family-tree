import { PostgresConnector } from "./postgres-connector";
import invariant from "tiny-invariant";
import { MagicPgTable } from "./magic-pg-table";
import PgPromise from "pg-promise";
import { IClient } from "pg-promise/typescript/pg-subset";

let dbConnection: IClient;

export async function getDb(): Promise<MagicPgTable> {
	invariant(process.env.POSTGRES_HOST, "process.env.POSTGRES_HOST");
	if (!dbConnection) {
		console.log(
			"connecting to",
			process.env.POSTGRES_USER,
			"@",
			process.env.POSTGRES_HOST,
			"/",
			process.env.POSTGRES_DATABASE,
		);
		const pgp = PgPromise();
		dbConnection = pgp({
			user: process.env.POSTGRES_USER,
			host: process.env.POSTGRES_HOST,
			database: process.env.POSTGRES_DATABASE,
			password: process.env.POSTGRES_PASSWORD,
			ssl: {
				rejectUnauthorized: false,
			},
			schema: ["family-tree"],
		} as unknown as Parameters<typeof pgp>[0]) as unknown as IClient;
	}
	// NOTE: the `schema` connection option alone does not put
	// "family-tree" on the search_path for this pool (verified: removing
	// this SET breaks queries with `relation "people" does not exist`),
	// so keep it. Proper fix would be schema-qualifying table names in
	// the query builder.
	await dbConnection.query("SET search_path TO 'family-tree'");
	const connector = new PostgresConnector(dbConnection);
	// logger.info(' -- connected');
	const target = new MagicPgTable(connector);
	return new Proxy(target, target) as MagicPgTable;
}

export async function testDb() {
	const db = await getDb();
	// pg-promise's query() resolves to the rows array for SELECTs.
	const rows = (await db.query("SELECT $1::text as message", [
		"Hello world!",
	])) as unknown as Array<{ message: string }>;
	console.log("testDb", rows);
}
