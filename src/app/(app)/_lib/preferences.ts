import { cache } from 'react';
import { getContainer, type UserId } from '@/composition-root';

/** Unidad de peso preferida del usuario (Ajustes → Objetivos). Memoizada por petición. */
export const getWeightUnit = cache(async (userId: UserId): Promise<'kg' | 'lb'> => {
  return (await getContainer().nutrition.getGoals.execute(userId)).weightUnit;
});
