import type { UserId } from '@/composition-root';

/** Unidad de peso preferida del usuario (se configura en Ajustes en la fase de nutrición). */
export async function getWeightUnit(_userId: UserId): Promise<'kg' | 'lb'> {
  return 'kg';
}
