/**
 * Cegah open redirect: hanya terima path internal ("/..."), tolak URL absolut,
 * protocol-relative ("//host") dan varian backslash ("/\\host").
 */
export function safeRedirectPath(value: string | null | undefined, fallback: string): string {
	if (!value || !value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) {
		return fallback;
	}
	return value;
}
