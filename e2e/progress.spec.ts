import { expect, test } from '@playwright/test';
import { navigate, register, uniqueUser } from './helpers';

const daysAgo = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toLocaleDateString('en-CA');
};

test('registrar peso y verlo en la gráfica', async ({ page }) => {
  await register(page, uniqueUser('prog'));

  for (const [ago, weight] of [
    [6, '82'],
    [3, '81,4'],
    [0, '80,9'],
  ] as const) {
    await page.getByRole('button', { name: 'Registrar peso' }).click();
    await page.getByLabel('Peso (kg)').fill(weight);
    await page.getByLabel('Fecha').fill(daysAgo(ago));
    await page.getByRole('button', { name: 'Guardar peso' }).click();
    await expect(page.getByText('Peso registrado').first()).toBeVisible();
  }

  await navigate(page, 'Progreso');
  const card = page.getByRole('region', { name: 'Peso corporal' });
  await expect(card).toContainText('80.9 kg');
  await expect(card).toContainText('−1.1 kg en el periodo');
  // La gráfica se dibuja (SVG de Recharts) con sus tres puntos
  await expect(card.locator('svg.recharts-surface')).toBeVisible();
  await expect(card.locator('.recharts-scatter-symbol')).toHaveCount(3);

  // «Ver datos» muestra la tabla equivalente
  await card.getByText('Ver datos').click();
  await expect(card.getByRole('table')).toBeVisible();
  await expect(card.getByRole('row')).toHaveCount(4);

  // Cambiar de rango mantiene la serie; sin otros datos se ven estados vacíos amables
  await page.getByRole('link', { name: '1A' }).click();
  await expect(page).toHaveURL(/rango=1A/);
  await expect(page.getByRole('region', { name: 'Peso corporal' })).toContainText('80.9 kg');
  await expect(page.getByRole('region', { name: 'Entrenos por semana' })).toContainText(
    'Todavía no hay datos',
  );
});
