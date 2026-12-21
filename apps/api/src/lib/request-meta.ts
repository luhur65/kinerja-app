export interface RequestMeta {
	ip: string;
	userAgent: string | null;
}

interface ServerLike {
	requestIP(request: Request): { address: string } | null;
}

/** Ambil IP klien & user agent. X-Forwarded-For hanya dipercaya bila TRUST_PROXY aktif. */
export function getRequestMeta(
	request: Request,
	server: ServerLike | null | undefined,
	trustProxy: boolean
): RequestMeta {
	let ip: string | undefined;
	if (trustProxy) {
		ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || undefined;
	}
	ip ??= server?.requestIP(request)?.address ?? 'unknown';
	const userAgent = request.headers.get('user-agent')?.slice(0, 255) ?? null;
	return { ip: ip.slice(0, 64), userAgent };
}
