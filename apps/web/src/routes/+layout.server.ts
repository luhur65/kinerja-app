import { takeFlash } from '#lib/server/flash.js';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = ({ cookies }) => {
	return { flash: takeFlash(cookies) };
};
