function required(name: string): string {
	const value = process.env[name];
	if (!value) throw new Error(`Variabel lingkungan ${name} belum diset (lihat .env.example)`);
	return value;
}

export const env = {
	get NODE_ENV() {
		return process.env.NODE_ENV ?? 'development';
	},
	get isProd() {
		return this.NODE_ENV === 'production';
	},
	get API_PORT() {
		return Number(process.env.API_PORT ?? 3001);
	},
	get APP_ORIGIN() {
		return required('APP_ORIGIN');
	},
	get DATABASE_URL() {
		return required('DATABASE_URL');
	},
	get SESSION_TTL_HOURS() {
		return Number(process.env.SESSION_TTL_HOURS ?? 8);
	}
};
