/** Token sesi: 32 byte acak, base64url (aturan AGENT.md §4.8). */
export function generateToken(): string {
	const bytes = crypto.getRandomValues(new Uint8Array(32));
	return Buffer.from(bytes).toString('base64url');
}

/** Hash SHA-256 (hex) — yang disimpan di DB hanya hash token, bukan token mentah. */
export function sha256Hex(value: string): string {
	return new Bun.CryptoHasher('sha256').update(value).digest('hex');
}

// Tanpa karakter ambigu (0/O, 1/l/I) agar mudah dibacakan/diketik ulang
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';

/** Password sementara acak untuk akun baru / reset (AUTH-05, AUTH-07). */
export function generateTempPassword(length = 12): string {
	const out: string[] = [];
	// rejection sampling: hindari bias modulo
	const limit = 256 - (256 % ALPHABET.length);
	while (out.length < length) {
		for (const b of crypto.getRandomValues(new Uint8Array(length * 2))) {
			if (b < limit && out.length < length) out.push(ALPHABET[b % ALPHABET.length]!);
		}
	}
	return out.join('');
}

/**
 * Argon2id dengan parameter default Bun (kuat). Khusus `bun test` (NODE_ENV=test) memakai
 * parameter ringan agar tes cepat — tidak pernah berlaku di dev/produksi.
 */
export function hashPassword(password: string): Promise<string> {
	if (process.env.NODE_ENV === 'test') {
		return Bun.password.hash(password, { algorithm: 'argon2id', memoryCost: 4096, timeCost: 1 });
	}
	return Bun.password.hash(password, 'argon2id');
}

export function verifyPassword(password: string, hash: string): Promise<boolean> {
	return Bun.password.verify(password, hash);
}
