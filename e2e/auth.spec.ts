import { expect, test } from '@playwright/test';
import { navigate, register, uniqueUser } from './helpers';

test('primer registro, cierre de sesión e inicio de sesión', async ({ page }) => {
  // Sin sesión, cualquier página lleva al acceso (a /setup si todavía no hay usuarios)
  await page.goto('/');
  await expect(page).toHaveURL(/\/(login|setup)$/);

  const username = uniqueUser('auth');
  await register(page, username);
  await expect(page.getByRole('heading', { name: `Hola, ${username}` })).toBeVisible();

  await navigate(page, 'Ajustes');
  await page.getByRole('button', { name: 'Cerrar sesión' }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.goto('/entrenos');
  await expect(page).toHaveURL(/\/login$/);

  await page.getByLabel('Usuario').fill(username);
  await page.getByLabel('Contraseña').fill('no-es-esta-clave');
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page.getByText('Usuario o contraseña incorrectos')).toBeVisible();

  await page.getByLabel('Contraseña').fill('contraseña-segura');
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page).toHaveURL('/');
  await expect(page.getByRole('heading', { name: `Hola, ${username}` })).toBeVisible();
});

test('la API de importación rechaza peticiones de otro origen', async ({ page, request }) => {
  await register(page, uniqueUser('csrf'));
  const cookies = await page.context().cookies();
  const res = await request.post('/api/backup/import', {
    headers: {
      Origin: 'https://atacante.example',
      Cookie: cookies.map((c) => `${c.name}=${c.value}`).join('; '),
      'Content-Type': 'application/json',
    },
    data: '{}',
  });
  expect(res.status()).toBe(403);
  expect((await request.get('/api/backup/export')).status()).toBe(401);
});
