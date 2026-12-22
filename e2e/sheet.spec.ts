import { expect, test } from '@playwright/test';
import { register, uniqueUser } from './helpers';

test('el bottom sheet se cierra deslizando y se puede reabrir enseguida', async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name !== 'iphone-14', 'El gesto es del bottom sheet de móvil');
  await register(page, uniqueUser('sheet'));

  const sheet = page.locator('dialog[open]');
  const openSheet = async () => {
    await page.getByRole('button', { name: 'Registrar peso' }).click();
    await expect(page.getByLabel('Peso (kg)')).toBeVisible();
    // Espera a que termine de entrar para medir la cabecera en su sitio
    await sheet.evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)));
    const box = (await sheet.getByRole('heading', { name: 'Registrar peso' }).boundingBox())!;
    return { x: box.x + box.width + 30, y: box.y + box.height / 2 };
  };

  const { x, y } = await openSheet();
  // Un arrastre corto y lento no lo cierra: vuelve a su sitio
  await page.mouse.move(x, y);
  await page.mouse.down();
  for (let i = 1; i <= 10; i++) {
    await page.mouse.move(x, y + i * 5);
    await page.waitForTimeout(40);
  }
  await page.mouse.up();
  await expect(sheet).toHaveCount(1);
  await page.waitForTimeout(300); // deja que vuelva a su sitio

  // Un gesto rápido sí lo cierra, aunque sea corto
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y + 80, { steps: 2 });
  await page.mouse.up();
  await expect(page.getByLabel('Peso (kg)')).toHaveCount(0);

  // Reabrir durante la animación de salida deja el panel abierto y el formulario vacío
  await page.getByLabel('Fecha').first().waitFor({ state: 'detached' });
  await openSheet();
  await page.getByLabel('Peso (kg)').fill('80');
  await page.getByRole('button', { name: 'Cerrar' }).click();
  await page.getByRole('button', { name: 'Registrar peso' }).click();
  await expect(page.getByLabel('Peso (kg)')).toHaveValue('');
  await page.waitForTimeout(400);
  await expect(page.getByLabel('Peso (kg)')).toBeVisible();
});
