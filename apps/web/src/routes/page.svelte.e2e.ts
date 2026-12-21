import { expect, test } from '@playwright/test';

test('pengunjung belum login diarahkan ke halaman login', async ({ page }) => {
	await page.goto('/');
	await expect(page).toHaveURL(/\/login/);
	await expect(page.getByRole('heading', { name: 'SIFO Kinerja' })).toBeVisible();
	await expect(page.getByLabel('Kode pegawai')).toBeVisible();
});
