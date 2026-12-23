interface MysqlError {
	code: string;
	sqlMessage: string;
}

/** Ambil error MySQL asli; Drizzle membungkusnya di `cause`. */
function mysqlError(error: unknown): MysqlError | null {
	for (let e = error, i = 0; e instanceof Error && i < 5; e = e.cause, i++) {
		if ('code' in e && typeof e.code === 'string' && 'sqlMessage' in e) {
			return { code: e.code, sqlMessage: String(e.sqlMessage) };
		}
	}
	return null;
}

/** Pelanggaran unique pada kolom tertentu (nama constraint Drizzle: `<tabel>_<kolom>_unique`). */
export function isDuplicate(error: unknown, column: string): boolean {
	const e = mysqlError(error);
	return e?.code === 'ER_DUP_ENTRY' && e.sqlMessage.includes(`_${column}_unique`);
}

/** Nilai foreign key menunjuk ke baris yang tidak ada (kolom, mis. `jabatan_id`). */
export function isMissingReference(error: unknown, column: string): boolean {
	const e = mysqlError(error);
	return (
		e?.code === 'ER_NO_REFERENCED_ROW_2' && e.sqlMessage.includes(`FOREIGN KEY (\`${column}\`)`)
	);
}

/** Baris masih direferensikan foreign key lain. */
export function isReferenced(error: unknown): boolean {
	return mysqlError(error)?.code === 'ER_ROW_IS_REFERENCED_2';
}
