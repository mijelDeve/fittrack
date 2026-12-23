import { DomainError } from '@/shared/domain/DomainError';
import { err, ok, type Result } from '@/shared/domain/Result';

export const BACKUP_FORMAT = 'fittrack-backup';
export const BACKUP_VERSION = 1;

export interface BackupGoals {
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  weightUnit: 'kg' | 'lb';
}

export interface BackupExercise {
  id: string;
  name: string;
  muscleGroup: string;
}

export interface BackupSet {
  exerciseId: string;
  reps: number;
  weight: number;
  rpe: number | null;
}

export interface BackupWorkout {
  id: string;
  date: string;
  name: string | null;
  notes: string | null;
  sets: BackupSet[];
}

export interface BackupRoutineExercise {
  exerciseId: string;
  sets: number;
  repsMin: number | null;
  repsMax: number | null;
}

export interface BackupRoutine {
  id: string;
  name: string;
  notes: string | null;
  exercises: BackupRoutineExercise[];
}

export interface BackupFood {
  id: string;
  name: string;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  servingGrams: number;
}

export interface BackupFoodLogEntry {
  date: string;
  meal: string;
  foodId: string | null;
  name: string;
  grams: number | null;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface BackupEnergyProfile {
  sex: 'male' | 'female';
  birthDate: string;
  heightCm: number;
  activityLevel: string;
  goal: string;
}

export interface BackupBodyWeight {
  date: string;
  weight: number;
}

/** Todos los datos de un usuario (sin credenciales ni sesiones). */
export interface BackupData {
  goals: BackupGoals | null;
  exercises: BackupExercise[];
  workouts: BackupWorkout[];
  routines: BackupRoutine[];
  foods: BackupFood[];
  foodLog: BackupFoodLogEntry[];
  bodyWeight: BackupBodyWeight[];
  /** Ausente en respaldos anteriores a esta versión: al importarlos se conserva el actual */
  energyProfile?: BackupEnergyProfile | null;
}

export interface BackupDocument extends BackupData {
  format: typeof BACKUP_FORMAT;
  version: typeof BACKUP_VERSION;
  exportedAt: string;
}

/** Misma normalización que usa training para detectar nombres duplicados. */
export const exerciseNameKey = (name: string) =>
  name.trim().replace(/\s+/g, ' ').toLocaleLowerCase('es');

function firstDuplicate<T>(items: readonly T[], key: (item: T) => string): string | undefined {
  const seen = new Set<string>();
  for (const item of items) {
    const k = key(item);
    if (seen.has(k)) return k;
    seen.add(k);
  }
  return undefined;
}

/**
 * Comprueba la coherencia interna de un respaldo: ids únicos, referencias que existen
 * y claves naturales sin duplicar. Los rangos de cada campo se validan al recibirlo.
 */
export function validateBackup(data: BackupData): Result<BackupData, DomainError> {
  const invalid = (message: string) =>
    err(DomainError.validation(`Respaldo no válido: ${message}`));

  const dupExercise = firstDuplicate(data.exercises, (e) => e.id);
  if (dupExercise) return invalid(`ejercicio repetido (${dupExercise})`);
  const dupName = firstDuplicate(data.exercises, (e) => exerciseNameKey(e.name));
  if (dupName) return invalid(`hay dos ejercicios llamados «${dupName}»`);
  if (firstDuplicate(data.workouts, (w) => w.id)) return invalid('entreno repetido');
  if (firstDuplicate(data.routines, (r) => r.id)) return invalid('rutina repetida');
  if (firstDuplicate(data.foods, (f) => f.id)) return invalid('alimento repetido');
  const dupWeight = firstDuplicate(data.bodyWeight, (b) => b.date);
  if (dupWeight) return invalid(`dos pesos el mismo día (${dupWeight})`);

  const exerciseIds = new Set(data.exercises.map((e) => e.id));
  for (const w of data.workouts) {
    if (w.sets.length === 0) return invalid(`el entreno del ${w.date} no tiene series`);
    if (w.sets.some((s) => !exerciseIds.has(s.exerciseId)))
      return invalid(`el entreno del ${w.date} usa un ejercicio que no existe`);
  }
  for (const r of data.routines) {
    if (r.exercises.some((e) => !exerciseIds.has(e.exerciseId)))
      return invalid(`la rutina «${r.name}» usa un ejercicio que no existe`);
    if (r.exercises.some((e) => (e.repsMin === null) !== (e.repsMax === null)))
      return invalid(`la rutina «${r.name}» tiene un rango de repeticiones incompleto`);
    if (r.exercises.some((e) => e.repsMin !== null && e.repsMax !== null && e.repsMin > e.repsMax))
      return invalid(`la rutina «${r.name}» tiene un rango de repeticiones invertido`);
  }
  const foodIds = new Set(data.foods.map((f) => f.id));
  if (data.foodLog.some((e) => e.foodId !== null && !foodIds.has(e.foodId)))
    return invalid('una comida usa un alimento que no existe');
  return ok(data);
}

/** Da ids nuevos a todo lo importado (los ids del archivo no se reutilizan nunca). */
export function remapIds(data: BackupData, nextId: () => string): BackupData {
  const exerciseMap = new Map(data.exercises.map((e) => [e.id, nextId()]));
  const foodMap = new Map(data.foods.map((f) => [f.id, nextId()]));
  const mapped = (map: Map<string, string>, id: string) => {
    const next = map.get(id);
    if (!next) throw new Error(`Referencia sin validar: ${id}`);
    return next;
  };
  return {
    goals: data.goals,
    exercises: data.exercises.map((e) => ({ ...e, id: mapped(exerciseMap, e.id) })),
    workouts: data.workouts.map((w) => ({
      ...w,
      id: nextId(),
      sets: w.sets.map((s) => ({ ...s, exerciseId: mapped(exerciseMap, s.exerciseId) })),
    })),
    routines: data.routines.map((r) => ({
      ...r,
      id: nextId(),
      exercises: r.exercises.map((e) => ({ ...e, exerciseId: mapped(exerciseMap, e.exerciseId) })),
    })),
    foods: data.foods.map((f) => ({ ...f, id: mapped(foodMap, f.id) })),
    foodLog: data.foodLog.map((e) => ({
      ...e,
      foodId: e.foodId === null ? null : mapped(foodMap, e.foodId),
    })),
    bodyWeight: data.bodyWeight,
    energyProfile: data.energyProfile,
  };
}
