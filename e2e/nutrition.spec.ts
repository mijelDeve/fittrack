import { expect, test } from '@playwright/test';
import { navigate, register, uniqueUser } from './helpers';

test('registrar comidas y ver los totales del día', async ({ page }) => {
  await register(page, uniqueUser('nut'));
  await navigate(page, 'Nutrición');
  await expect(page.getByRole('heading', { name: 'Nutrición' })).toBeVisible();

  // Alimento del catálogo con gramos y vista previa
  await page.getByRole('button', { name: 'Añadir a almuerzo' }).click();
  await page.getByRole('searchbox', { name: 'Buscar alimento' }).fill('pollo');
  await page.getByRole('button', { name: /Pechuga de pollo cocida/ }).click();
  await page.getByLabel('Gramos').fill('200');
  await expect(page.getByRole('dialog').getByText('330', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Añadir', exact: true }).click();
  await expect(page.getByText('Pechuga de pollo cocida añadido')).toBeVisible();

  // Entrada rápida
  await page.getByRole('button', { name: 'Añadir a cena' }).click();
  await page.getByRole('tab', { name: 'Entrada rápida' }).click();
  await page.getByLabel('Calorías (kcal)').fill('500');
  await page.getByLabel('Proteína (g)').fill('30');
  await page.getByLabel('Carbohidratos (g)').fill('50,5');
  await page.getByLabel('Grasa (g)').fill('15');
  await page.getByRole('button', { name: 'Añadir entrada' }).click();
  await expect(page.getByText('Entrada añadida')).toBeVisible();

  // Totales: 330 + 500 kcal
  await expect(page.getByText(/830\s*\/\s*2,200 kcal/)).toBeVisible();
  await expect(page.getByRole('region', { name: 'Almuerzo' })).toContainText('330 kcal');

  // Editar gramos de una entrada
  await page.getByRole('button', { name: /Pechuga de pollo cocida/ }).click();
  await page.getByLabel('Gramos').fill('100');
  await page.getByRole('button', { name: 'Guardar' }).click();
  await expect(page.getByText(/665\s*\/\s*2,200 kcal/)).toBeVisible();

  // Copiar el día al siguiente
  await page.getByRole('link', { name: 'Día siguiente' }).click();
  await page.getByRole('button', { name: 'Copiar todo del día anterior' }).click();
  await expect(page.getByText('2 entradas copiadas del día anterior')).toBeVisible();
  await expect(page.getByText(/665\s*\/\s*2,200 kcal/)).toBeVisible();
});
