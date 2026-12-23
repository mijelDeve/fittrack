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

test('con «Por ración» se pegan los valores del plato y se guardan por 100 g', async ({ page }) => {
  await register(page, uniqueUser('srv'));
  await navigate(page, 'Ajustes');
  const foods = page.getByRole('region', { name: 'Alimentos' });
  await foods.getByRole('button', { name: 'Nuevo alimento' }).click();
  const sheet = page.getByRole('dialog', { name: 'Nuevo alimento' });
  await sheet.getByLabel('Nombre').fill('Tallarines con atún');
  await sheet.getByRole('radio', { name: 'Por ración' }).click();
  await sheet.getByLabel('Calorías').fill('560');
  await sheet.getByLabel('Proteína').fill('31,5');
  await sheet.getByLabel('Carbohidratos').fill('84,3');
  await sheet.getByLabel('Grasa').fill('9,8');
  await sheet.getByLabel('Ración habitual (g)').fill('395');
  // 560 / 395 × 100 = 141,8 kcal por 100 g
  await expect(sheet.getByText(/Se guardan por 100 g: 142 kcal/)).toBeVisible();
  await sheet.getByRole('button', { name: 'Guardar' }).click();
  await expect(page.getByText('Alimento creado')).toBeVisible();
  await foods.getByRole('searchbox', { name: 'Buscar alimento' }).fill('tallarines');
  await expect(
    foods.getByRole('button', { name: /Tallarines con atún\s*142 kcal \/ 100 g · ración 395 g/ }),
  ).toBeVisible();
});

test('el gasto calórico se calcula con el último peso y fija el objetivo', async ({ page }) => {
  await register(page, uniqueUser('kcal'));
  await logWeight(page, '80');
  await navigate(page, 'Ajustes');
  const card = page.getByRole('region', { name: 'Gasto calórico' });

  // 30 años cumplidos hace un mes, para que la prueba no dependa de la fecha
  const birth = new Date();
  birth.setFullYear(birth.getFullYear() - 30);
  birth.setMonth(birth.getMonth() - 1);
  await card.getByLabel('Sexo').selectOption({ label: 'Hombre' });
  await card.getByLabel('Altura (cm)').fill('178');
  await card.getByLabel('Fecha de nacimiento').fill(birth.toISOString().slice(0, 10));

  // TMB = 10·80 + 6,25·178 − 5·30 + 5 = 1767,5; GET (moderado) = ×1,55 ≈ 2750
  const table = card.getByRole('table');
  await expect(
    table.getByRole('row', { name: /Metabolismo basal \(TMB\)\s*~1.770/ }),
  ).toBeVisible();
  await expect(table.getByRole('row', { name: /Gasto total \(GET\)\s*~2.750/ })).toContainText(
    /2.600-2.900/,
  );
  await expect(table.getByRole('row', { name: /Déficit moderado\s*300-400/ })).toBeVisible();
  await expect(
    table.getByRole('row', { name: /Meta para bajar grasa\s*2.350-2.450/ }),
  ).toBeVisible();

  await card.getByRole('button', { name: /Usar 2.400 kcal como objetivo/ }).click();
  await expect(page.getByText(/Objetivo de calorías: 2.400 kcal/)).toBeVisible();
  const goals = page.getByRole('region', { name: 'Objetivos diarios' });
  await expect(goals.getByLabel('Calorías (kcal)')).toHaveValue('2400');

  // Tras recargar se conservan los datos
  await page.reload();
  await expect(card.getByLabel('Altura (cm)')).toHaveValue('178');
  await expect(card.getByLabel('Sexo')).toHaveValue('male');
});
