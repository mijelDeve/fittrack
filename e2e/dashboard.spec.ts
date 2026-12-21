import { expect, test } from '@playwright/test';
import { navigate, register, uniqueUser } from './helpers';

test('el dashboard refleja peso, comidas y entrenos', async ({ page }) => {
  await register(page, uniqueUser('dash'));
  await expect(page.getByRole('heading', { name: /Hola,/ })).toBeVisible();
  await expect(page.getByText('Sin registros')).toBeVisible();

  // Registrar peso desde el modal (dos veces: la diferencia se calcula con el anterior)
  await page.getByRole('button', { name: 'Registrar peso' }).click();
  await page.getByLabel('Peso (kg)').fill('81,2');
  await page.getByLabel('Fecha').fill(
    await page.evaluate(() => {
      const d = new Date();
      d.setDate(d.getDate() - 1);
      return d.toLocaleDateString('en-CA');
    }),
  );
  await page.getByRole('button', { name: 'Guardar peso' }).click();
  await expect(page.getByText('Peso registrado')).toBeVisible();

  await page.getByRole('button', { name: 'Registrar peso' }).click();
  await page.getByLabel('Peso (kg)').fill('80.7');
  await page.getByRole('button', { name: 'Guardar peso' }).click();
  await expect(page.getByText('80.7 kg')).toBeVisible();
  await expect(page.getByText(/−0\.5 kg/)).toBeVisible();

  // Una comida rápida actualiza el anillo de kcal
  await navigate(page, 'Nutrición');
  await page.getByRole('button', { name: 'Añadir a desayuno' }).click();
  await page.getByRole('tab', { name: 'Entrada rápida' }).click();
  await page.getByLabel('Calorías (kcal)').fill('700');
  await page.getByRole('button', { name: 'Añadir entrada' }).click();
  await expect(page.getByText('Entrada añadida')).toBeVisible();
  await navigate(page, 'Inicio');
  await expect(page.getByText('1,500', { exact: true })).toBeVisible(); // kcal restantes
  await expect(page.getByText('Días de racha').locator('..')).toContainText('1');
});
