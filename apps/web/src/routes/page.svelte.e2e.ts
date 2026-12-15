import { expect, test } from '@playwright/test';

test('halaman awal menampilkan nama aplikasi', async ({ page }) => {
	await page.goto('/');
	await expect(page.getByRole('heading', { name: 'SIFO Kinerja' })).toBeVisible();
	await expect(page.getByTestId('status-api')).toBeVisible();
});
