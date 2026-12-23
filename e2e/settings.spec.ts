import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';
import { navigate, register, uniqueUser } from './helpers';

async function logWeight(page: Page, weight: string) {
  await page.getByRole('button', { name: 'Registrar peso' }).click();
  await page.getByLabel('Peso (kg)').fill(weight);
  await page.getByRole('button', { name: 'Guardar peso' }).click();
  await expect(page.getByText('Peso registrado').first()).toBeVisible();
}

test('exportar e importar un respaldo restaura los datos', async ({ page }) => {
  await register(page, uniqueUser('bak'));
  await logWeight(page, '77,7');

  await navigate(page, 'Ajustes');
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('link', { name: 'Exportar datos' }).click(),
  ]);
  expect(download.suggestedFilename()).toMatch(/^fittrack-\d{4}-\d{2}-\d{2}\.json$/);
  const file = await download.path();
  const backup = JSON.parse(await readFile(file, 'utf8'));
  expect(backup).toMatchObject({
    format: 'fittrack-backup',
    version: 1,
    bodyWeight: [{ weight: 77.7 }],
  });
  expect(backup.exercises.length).toBeGreaterThan(10);

  // Cambia los datos y después restaura el respaldo
  await navigate(page, 'Inicio');
  await logWeight(page, '90');
  await expect(page.getByText(/^90(\.0)? kg/).first()).toBeVisible();

  await navigate(page, 'Ajustes');
  await page.getByLabel('Importar respaldo').setInputFiles(file);
  const confirm = page.getByRole('dialog', { name: '¿Reemplazar tus datos?' });
  await expect(confirm).toBeVisible();
  await confirm.getByRole('button', { name: 'Reemplazar datos' }).click();
  await expect(page.getByText(/Respaldo importado/)).toBeVisible();

  await navigate(page, 'Inicio');
  await expect(page.getByText('77.7 kg').first()).toBeVisible();
});

test('gestionar ejercicios y alimentos, y cambiar la contraseña', async ({ page }) => {
  const username = uniqueUser('cfg');
  await register(page, username);
  await navigate(page, 'Ajustes');

  // Renombrar y cambiar de grupo un ejercicio
  const exercises = page.getByRole('region', { name: 'Ejercicios' });
  await exercises.getByRole('searchbox', { name: 'Buscar ejercicio' }).fill('dominadas');
  await exercises.getByRole('button', { name: /^Dominadas/ }).click();
  const sheet = page.getByRole('dialog', { name: 'Editar ejercicio' });
  await sheet.getByLabel('Nombre').fill('Dominadas lastradas');
  await sheet.getByLabel('Grupo muscular').selectOption({ label: 'Bíceps' });
  await sheet.getByRole('button', { name: 'Guardar' }).click();
  await expect(page.getByText('Ejercicio actualizado')).toBeVisible();
  await exercises.getByRole('searchbox', { name: 'Buscar ejercicio' }).fill('lastradas');
  await expect(
    exercises.getByRole('button', { name: /Dominadas lastradas\s*Bíceps/ }),
  ).toBeVisible();

  // Eliminar el ejercicio (sin historial)
  await exercises.getByRole('button', { name: /^Dominadas lastradas/ }).click();
  await page
    .getByRole('dialog', { name: 'Editar ejercicio' })
    .getByRole('button', { name: 'Eliminar' })
    .click();
  const confirm = page.getByRole('dialog', { name: '¿Eliminar «Dominadas lastradas»?' });
  await expect(confirm).toContainText('No tiene series registradas');
  await confirm.getByRole('button', { name: 'Eliminar' }).click();
  await expect(page.getByText('Ejercicio eliminado')).toBeVisible();
  await expect(exercises.getByText('Sin resultados')).toBeVisible();

  // Crear un alimento
  const foods = page.getByRole('region', { name: 'Alimentos' });
  await foods.getByRole('button', { name: 'Nuevo alimento' }).click();
  const foodSheet = page.getByRole('dialog', { name: 'Nuevo alimento' });
  await foodSheet.getByLabel('Nombre').fill('Tarwi cocido');
  await foodSheet.getByLabel('Calorías').fill('120');
  await foodSheet.getByLabel('Proteína').fill('4,4');
  await foodSheet.getByLabel('Carbohidratos').fill('21,3');
  await foodSheet.getByLabel('Grasa').fill('1,9');
  await foodSheet.getByLabel('Ración habitual (g)').fill('185');
  await foodSheet.getByRole('button', { name: 'Guardar' }).click();
  await expect(page.getByText('Alimento creado')).toBeVisible();
  await foods.getByRole('searchbox', { name: 'Buscar alimento' }).fill('tarwi');
  await expect(foods.getByRole('button', { name: /Tarwi cocido\s*120 kcal/ })).toBeVisible();

  // Cambiar la contraseña y entrar con la nueva
  const password = page.getByRole('region', { name: 'Cambiar contraseña' });
  await password.getByLabel('Contraseña actual').fill('contraseña-segura');
  await password.getByLabel('Nueva contraseña', { exact: true }).fill('otra-clave-larga');
  await password.getByLabel('Repite la nueva contraseña').fill('otra-clave-larga');
  await password.getByRole('button', { name: 'Cambiar contraseña' }).click();
  await expect(page.getByText(/Contraseña cambiada/)).toBeVisible();

  await page.getByRole('button', { name: 'Cerrar sesión' }).click();
  await page.getByLabel('Usuario').fill(username);
  await page.getByLabel('Contraseña').fill('otra-clave-larga');
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page).toHaveURL('/');
});

test('un alimento con ración mayor de 100 g se guarda y los errores son claros', async ({
  page,
}) => {
  await register(page, uniqueUser('food'));
  await navigate(page, 'Ajustes');
  await page
    .getByRole('region', { name: 'Alimentos' })
    .getByRole('button', { name: 'Nuevo alimento' })
    .click();
  const sheet = page.getByRole('dialog', { name: 'Nuevo alimento' });
  await sheet.getByLabel('Nombre').fill('Tallarines con atún');

  // Ración vacía: mensaje en español, no el de zod
  await sheet.getByLabel('Ración habitual (g)').fill('');
  await sheet.getByRole('button', { name: 'Guardar' }).click();
  await expect(sheet.getByText('Escribe la ración habitual en gramos')).toBeVisible();

  // Valores del plato entero en lugar de por 100 g: se explica el error
  await sheet.getByLabel('Calorías').fill('620');
  await sheet.getByLabel('Proteína').fill('35');
  await sheet.getByLabel('Carbohidratos').fill('80');
  await sheet.getByLabel('Grasa').fill('16');
  await sheet.getByLabel('Ración habitual (g)').fill('350');
  await sheet.getByRole('button', { name: 'Guardar' }).click();
  await expect(sheet.getByRole('alert')).toContainText('suman más de 100 g por cada 100 g');

  // Valores por 100 g con ración de 350 g
  await sheet.getByLabel('Calorías').fill('177');
  await sheet.getByLabel('Proteína').fill('10');
  await sheet.getByLabel('Carbohidratos').fill('23');
  await sheet.getByLabel('Grasa').fill('4,6');
  await sheet.getByRole('button', { name: 'Guardar' }).click();
  await expect(page.getByText('Alimento creado')).toBeVisible();
});
