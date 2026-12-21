/**
 * Error aplikasi yang aman ditampilkan ke client.
 * Lempar dari service; error handler mengubahnya ke `{ error: { code, message, fields? } }`.
 */
export class AppError extends Error {
	constructor(
		public readonly status: number,
		public readonly code: string,
		message: string,
		public readonly fields?: Record<string, string>
	) {
		super(message);
		this.name = 'AppError';
	}
}

export const notFound = (message = 'Data tidak ditemukan') =>
	new AppError(404, 'NOT_FOUND', message);
export const forbidden = (message = 'Anda tidak memiliki hak akses') =>
	new AppError(403, 'FORBIDDEN', message);
export const unauthorized = (message = 'Silakan login terlebih dahulu') =>
	new AppError(401, 'UNAUTHORIZED', message);
export const conflict = (message: string) => new AppError(409, 'CONFLICT', message);
export const badRequest = (message: string, fields?: Record<string, string>) =>
	new AppError(400, 'BAD_REQUEST', message, fields);
export const tooManyRequests = (message: string) => new AppError(429, 'TOO_MANY_ATTEMPTS', message);
