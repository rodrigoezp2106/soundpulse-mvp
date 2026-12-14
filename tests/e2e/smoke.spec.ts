import { expect, test } from '@playwright/test';

test.describe('Flujos públicos, tema oscuro y privacidad', () => {
  test('muestra la landing, permite alternar modo oscuro y navegar a /privacy', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toContainText(
      'Tus rankings musicales y playlists privadas'
    );

    const themeBtn = page.getByRole('button', { name: /cambiar a modo oscuro/i });
    await themeBtn.click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

    await page.getByRole('link', { name: /política de privacidad/i }).first().click();
    await expect(page).toHaveURL(/\/privacy$/);
    await expect(page.getByRole('heading', { name: /política de privacidad/i })).toBeVisible();
  });
});
