import {
	getDeleteQuery,
	getInsertQuery,
	getInsertUpdateQuery,
	getSelectQuery,
	getUpdateQuery,
} from "./query-builder";
import invariant from "tiny-invariant";
import { PostgresConnector } from "./postgres-connector";

const SCHEMA = "family-tree";

/**
 * Qualify the table name with the schema so queries do not depend on the
 * connection search_path (unreliable through the Neon pooler, where a
 * separate SET may land on a different pooled client).
 */
function qualifyTable(query: string, table: string): string {
	return query.replace(`"${table}"`, `"${SCHEMA}"."${table}"`);
}

export class TableRef<RowType extends { id: string | number }> {
	TABLE: string;
	db: PostgresConnector;

	constructor(db: PostgresConnector, table: string) {
		this.TABLE = table;
		this.db = db;
	}

	async query(sql: string, args: any[] = []) {
		return this.db.query(sql, args) as unknown as Promise<RowType[]>;
	}

	async select(where: Where, options: SqlOptions = {}) {
		const built = getSelectQuery(this.TABLE, where, options);
		const query = { ...built, query: qualifyTable(built.query, this.TABLE) };
		const res = await this.db.query(query.query, query.values);
		return res as unknown as RowType[];
	}

	async selectOne(where: Where, options: SqlOptions = {}) {
		const rows = await this.select(where, {
			...options,
			size: 1,
		});
		return rows[0] as RowType;
	}

	async insert(data: UpdateSet) {
		const built = getInsertQuery(this.TABLE, data);
		const query = { ...built, query: qualifyTable(built.query, this.TABLE) };
		const res = await this.db.query(query.query, query.values);
		return { ...res, query: query.query, values: query.values };
	}

	async insertAndSelect(data: UpdateSet) {
		const built = getInsertQuery(this.TABLE, data);
		const query = {
			...built,
			query: qualifyTable(built.query, this.TABLE).slice(0, -1) + " RETURNING id", // only Postgres
		};
		const res = await this.db.query(query.query, query.values);
		// pg-promise query() resolves to the rows array for SELECT/RETURNING.
		const rows = res as unknown as RowType[];
		let firstRow = rows[0];
		return this.selectOne({ id: firstRow.id });
	}

	async update(data: UpdateSet, where: Where) {
		const built = getUpdateQuery(this.TABLE, data, where);
		const query = { ...built, query: qualifyTable(built.query, this.TABLE) };
		const res = await this.db.query(query.query, query.values);
		return { ...res, query: query.query, values: query.values };
	}

	async deleteOne(where: Where) {
		const built = getDeleteQuery(this.TABLE, where);
		const query = { ...built, query: qualifyTable(built.query, this.TABLE) };
		const res = await this.db.query(query.query, query.values);
		return { ...res, query: query.query, values: query.values };
	}

	async insertIfNotExists(data: UpdateSet, where: Where) {
		// console.log({ where });
		const found = await this.selectOne(where);
		// console.log({ found });
		if (found) {
			return;
		}
		return this.insert(data);
	}

	async insertUpdate(
		data: UpdateSet,
		conflictColumns: string[],
		updatePlus: UpdateSet = {},
	) {
		const built = getInsertUpdateQuery(
			this.TABLE,
			data,
			conflictColumns,
			updatePlus,
		);
		const query = { ...built, query: qualifyTable(built.query, this.TABLE) };
		const res = await this.db.query(query.query, query.values);
		return { ...res, query: query.query, values: query.values };
	}

	async *selectPages(where: Where, options: SqlOptions): AsyncGenerator<any[]> {
		const pageSize = options.limit;
		invariant(pageSize, "pageSize must be greater than 0");
		let rows: any[] = [];
		let offset = 0;
		do {
			rows = await this.select(where, { ...options, offset });
			yield rows;
			offset += pageSize;
		} while (rows.length);
	}
}

export type Where = Record<string, any>;
export type UpdateSet = Record<string, any>;
export type InsertSet = Record<string, any>;

export interface SqlOptions {
	limit?: number;
	size?: number;
	offset?: number;
	sort?: string | Record<string, number>;
	group?: string | string[];
	fields?: string[];
	distinct?: boolean;
}
