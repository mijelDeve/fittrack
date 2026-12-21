import { expect, test } from '@playwright/test';
import { navigate, register, uniqueUser } from './helpers';

test('crear un entreno con 2 ejercicios y 3 series', async ({ page }) => {
  await register(page, uniqueUser('ent'));
  await navigate(page, 'Entrenos');
  await page.getByRole('link', { name: 'Nuevo entreno' }).first().click();
  await expect(page).toHaveURL('/entrenos/nuevo');

  await page.getByLabel('Nombre').fill('Torso A');

  // Ejercicio 1 con dos series
  await page.getByRole('button', { name: 'Añadir ejercicio' }).click();
  await page.getByLabel('Buscar ejercicio').fill('banca');
  await page.getByRole('dialog').getByRole('button', { name: 'Press de banca' }).click();
  await page.getByLabel('Press de banca, serie 1: peso').fill('80,5');
  await page.getByLabel('Press de banca, serie 1: repeticiones').fill('8');
  await page.getByLabel('Press de banca, serie 1: RPE').fill('8');
  await page.getByRole('button', { name: 'Añadir serie a Press de banca' }).click();
  await expect(page.getByLabel('Press de banca, serie 2: peso')).toHaveValue('80,5');

  // Ejercicio 2 creado desde el buscador
  await page.getByRole('button', { name: 'Añadir ejercicio' }).click();
  await page.getByLabel('Buscar ejercicio').fill('Remo Pendlay');
  await page.getByRole('button', { name: 'Crear y añadir' }).click();
  await page.getByLabel('Remo Pendlay, serie 1: peso').fill('60');
  await page.getByLabel('Remo Pendlay, serie 1: repeticiones').fill('10');

  await page.getByRole('button', { name: 'Guardar', exact: true }).click();
  await expect(page.getByText('Entreno guardado')).toBeVisible();
  await expect(page).toHaveURL(/\/entrenos\/[0-9a-f-]{36}$/);
  await expect(page.getByRole('heading', { name: 'Torso A' })).toBeVisible();

  await navigate(page, 'Entrenos');
  const card = page.getByRole('link', { name: /Torso A/ });
  await expect(card).toContainText('3 series');
  await expect(card).toContainText('1,888 kg de volumen');

  // «Repetir entreno» muestra la pista de la última vez
  await card.click();
  await page.getByRole('button', { name: 'Repetir entreno' }).click();
  await expect(page.getByText('Entreno repetido con la fecha de hoy')).toBeVisible();
  await expect(page.getByText(/Última vez: 2×8 @ 80\.5 kg/)).toBeVisible();
});
