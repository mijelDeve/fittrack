import { expect, test } from '@playwright/test';
import { navigate, register, uniqueUser } from './helpers';

test('crear una rutina, empezar un entreno con ella y guardar un entreno como rutina', async ({
  page,
}) => {
  await register(page, uniqueUser('rut'));
  await navigate(page, 'Entrenos');
  await page.getByRole('link', { name: 'Rutinas' }).click();
  await expect(page.getByText('Aún no tienes rutinas')).toBeVisible();

  // Crear la rutina con dos ejercicios
  await page.getByRole('link', { name: 'Nueva rutina' }).click();
  await page.getByLabel('Nombre').fill('Torso A');
  await page.getByRole('button', { name: 'Añadir ejercicio' }).click();
  await page.getByLabel('Buscar ejercicio').fill('banca');
  await page.getByRole('dialog').getByRole('button', { name: 'Press de banca' }).click();
  await page.getByRole('button', { name: 'Añadir ejercicio' }).click();
  await page.getByLabel('Buscar ejercicio').fill('Remo con barra');
  await page.getByRole('dialog').getByRole('button', { name: 'Remo con barra' }).click();
  await page.getByLabel('Repeticiones de Press de banca').fill('8-12');
  await page.getByRole('button', { name: 'Más series de Press de banca' }).click();
  await expect(page.getByLabel('Series de Press de banca', { exact: true })).toHaveText('4');
  await page.getByLabel('Repeticiones de Remo con barra').fill('10');
  await page.getByRole('button', { name: 'Guardar', exact: true }).click();
  await expect(page.getByText('Rutina creada')).toBeVisible();
  await expect(page).toHaveURL(/\/entrenos\/rutinas\/[0-9a-f-]{36}$/);

  // Aparece en la lista y se empieza desde ella
  await page.getByRole('link', { name: 'Rutinas', exact: true }).click();
  await expect(page.getByText('2 ejercicios · 7 series')).toBeVisible();
  await page.getByRole('link', { name: 'Empezar entreno con Torso A' }).click();
  await expect(page).toHaveURL(/\/entrenos\/nuevo\?rutina=/);
  await expect(page.getByLabel('Nombre')).toHaveValue('Torso A');
  await expect(page.getByText('Objetivo: 4 × 8–12')).toBeVisible();
  await expect(page.getByLabel('Press de banca, serie 4: peso')).toBeVisible();
  await expect(page.getByLabel('Remo con barra, serie 3: peso')).toBeVisible();

  // Sin historial, las repeticiones vacías toman el objetivo: basta con escribir el peso
  for (let i = 1; i <= 4; i++) await page.getByLabel(`Press de banca, serie ${i}: peso`).fill('60');
  for (let i = 1; i <= 3; i++) await page.getByLabel(`Remo con barra, serie ${i}: peso`).fill('50');
  await page.getByRole('button', { name: 'Guardar', exact: true }).click();
  await expect(page.getByText('Entreno guardado')).toBeVisible();
  await expect(page).toHaveURL(/\/entrenos\/[0-9a-f-]{36}$/);
  await expect(page.getByLabel('Press de banca, serie 1: repeticiones')).toHaveValue('8');

  // Guardar ese entreno como rutina nueva
  await page.getByRole('button', { name: 'Guardar como rutina' }).click();
  await expect(page).toHaveURL(/\/entrenos\/rutinas\/[0-9a-f-]{36}\?creada=1$/);
  await expect(page.getByText('Rutina creada a partir del entreno')).toBeVisible();
  await expect(page.getByLabel('Series de Remo con barra', { exact: true })).toHaveText('3');
  await expect(page.getByLabel('Repeticiones de Remo con barra')).toHaveValue('10');

  // Eliminarla
  await page.getByRole('button', { name: 'Eliminar rutina' }).click();
  await page.getByRole('button', { name: 'Eliminar', exact: true }).click();
  await expect(page).toHaveURL('/entrenos/rutinas');
  await expect(page.getByRole('link', { name: 'Empezar entreno con Torso A' })).toHaveCount(1);
});
