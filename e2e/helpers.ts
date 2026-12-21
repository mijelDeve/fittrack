import { expect, type Page } from '@playwright/test';

export function uniqueUser(prefix: string) {
  return `${prefix}${Date.now().toString(36)}${Math.floor(Math.random() * 1e4)}`;
}

/** Registra un usuario nuevo desde /setup y deja la sesión iniciada. */
export async function register(page: Page, username: string, password = 'contraseña-segura') {
  await page.goto('/setup');
  await page.getByLabel('Usuario').fill(username);
  await page.getByLabel('Contraseña', { exact: true }).fill(password);
  await page.getByLabel('Repite la contraseña').fill(password);
  await page.getByRole('button', { name: 'Crear cuenta' }).click();
  await expect(page).toHaveURL('/');
}

export async function navigate(page: Page, label: string) {
  await page
    .getByRole('navigation', { name: 'Principal' })
    .getByRole('link', { name: label })
    .click();
}
