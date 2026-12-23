import { sql, type SQL } from 'drizzle-orm';
import type { UserId } from '@/shared/domain/UserId';
import type { Database } from '@/shared/infrastructure/database/client';
import type { BackupStore } from '../application/ports/BackupStore';
import { exerciseNameKey, type BackupData } from '../domain/BackupData';

type Row = Record<string, unknown>;
const num = (v: unknown) => Number(v);
const numOrNull = (v: unknown) => (v === null || v === undefined ? null : Number(v));
const json = (rows: unknown[]) => JSON.stringify(rows);

/**
 * Lee y escribe en bloque las tablas de todos los módulos. Usa SQL directo sobre las tablas
 * (sin importar los esquemas de otros módulos) y jsonb_to_recordset para insertar en lote.
 */
export class SqlBackupStore implements BackupStore {
  constructor(private readonly db: Database) {}

  private async rows(db: Pick<Database, 'execute'>, query: SQL): Promise<Row[]> {
    return (await db.execute(query)).rows as Row[];
  }

  async read(userId: UserId): Promise<BackupData> {
    const db = this.db;
    const [
      goals,
      exercises,
      workouts,
      sets,
      routines,
      routineExercises,
      foods,
      foodLog,
      bodyWeight,
      energyProfiles,
    ] = await Promise.all([
      this.rows(
        db,
        sql`SELECT kcal, protein, carbs, fat, weight_unit FROM nutrition_goals WHERE user_id = ${userId}`,
      ),
      this.rows(
        db,
        sql`SELECT id, name, muscle_group FROM exercises WHERE user_id = ${userId} ORDER BY created_at, name`,
      ),
      this.rows(
        db,
        sql`SELECT id, to_char(date, 'YYYY-MM-DD') AS date, name, notes FROM workouts WHERE user_id = ${userId} ORDER BY date, created_at`,
      ),
      this.rows(
        db,
        sql`SELECT workout_id, exercise_id, reps, weight, rpe FROM workout_sets WHERE user_id = ${userId} ORDER BY workout_id, position`,
      ),
      this.rows(
        db,
        sql`SELECT id, name, notes FROM routines WHERE user_id = ${userId} ORDER BY created_at, name`,
      ),
      this.rows(
        db,
        sql`SELECT routine_id, exercise_id, sets, reps_min, reps_max FROM routine_exercises WHERE user_id = ${userId} ORDER BY routine_id, position`,
      ),
      this.rows(
        db,
        sql`SELECT id, name, kcal, protein, carbs, fat, serving_grams FROM foods WHERE user_id = ${userId} ORDER BY created_at, name`,
      ),
      this.rows(
        db,
        sql`SELECT to_char(date, 'YYYY-MM-DD') AS date, meal, food_id, name, grams, kcal, protein, carbs, fat
                        FROM food_log_entries WHERE user_id = ${userId} ORDER BY date, created_at`,
      ),
      this.rows(
        db,
        sql`SELECT to_char(date, 'YYYY-MM-DD') AS date, weight FROM body_weight_entries WHERE user_id = ${userId} ORDER BY date`,
      ),
      this.rows(
        db,
        sql`SELECT sex, to_char(birth_date, 'YYYY-MM-DD') AS birth_date, height_cm, activity_level, goal
                        FROM energy_profiles WHERE user_id = ${userId}`,
      ),
    ]);

    const setsByWorkout = new Map<string, BackupData['workouts'][number]['sets']>();
    for (const s of sets) {
      const list = setsByWorkout.get(String(s.workout_id)) ?? [];
      list.push({
        exerciseId: String(s.exercise_id),
        reps: num(s.reps),
        weight: num(s.weight),
        rpe: numOrNull(s.rpe),
      });
      setsByWorkout.set(String(s.workout_id), list);
    }
    const exercisesByRoutine = new Map<string, BackupData['routines'][number]['exercises']>();
    for (const e of routineExercises) {
      const list = exercisesByRoutine.get(String(e.routine_id)) ?? [];
      list.push({
        exerciseId: String(e.exercise_id),
        sets: num(e.sets),
        repsMin: numOrNull(e.reps_min),
        repsMax: numOrNull(e.reps_max),
      });
      exercisesByRoutine.set(String(e.routine_id), list);
    }
    const g = goals[0];
    const p = energyProfiles[0];
    return {
      goals: g
        ? {
            kcal: num(g.kcal),
            protein: num(g.protein),
            carbs: num(g.carbs),
            fat: num(g.fat),
            weightUnit: g.weight_unit === 'lb' ? 'lb' : 'kg',
          }
        : null,
      exercises: exercises.map((e) => ({
        id: String(e.id),
        name: String(e.name),
        muscleGroup: String(e.muscle_group),
      })),
      workouts: workouts.map((w) => ({
        id: String(w.id),
        date: String(w.date),
        name: (w.name as string | null) ?? null,
        notes: (w.notes as string | null) ?? null,
        sets: setsByWorkout.get(String(w.id)) ?? [],
      })),
      routines: routines.map((r) => ({
        id: String(r.id),
        name: String(r.name),
        notes: (r.notes as string | null) ?? null,
        exercises: exercisesByRoutine.get(String(r.id)) ?? [],
      })),
      foods: foods.map((f) => ({
        id: String(f.id),
        name: String(f.name),
        kcal: num(f.kcal),
        protein: num(f.protein),
        carbs: num(f.carbs),
        fat: num(f.fat),
        servingGrams: num(f.serving_grams),
      })),
      foodLog: foodLog.map((e) => ({
        date: String(e.date),
        meal: String(e.meal),
        foodId: (e.food_id as string | null) ?? null,
        name: String(e.name),
        grams: numOrNull(e.grams),
        kcal: num(e.kcal),
        protein: num(e.protein),
        carbs: num(e.carbs),
        fat: num(e.fat),
      })),
      bodyWeight: bodyWeight.map((b) => ({ date: String(b.date), weight: num(b.weight) })),
      energyProfile: p
        ? {
            sex: p.sex === 'female' ? 'female' : 'male',
            birthDate: String(p.birth_date),
            heightCm: num(p.height_cm),
            activityLevel: String(p.activity_level),
            goal: String(p.goal),
          }
        : null,
    };
  }

  async replace(userId: UserId, data: BackupData): Promise<void> {
    await this.db.transaction(async (tx) => {
      // Orden inverso de dependencias; las series caen en cascada con sus entrenos
      await tx.execute(sql`DELETE FROM food_log_entries WHERE user_id = ${userId}`);
      await tx.execute(sql`DELETE FROM foods WHERE user_id = ${userId}`);
      await tx.execute(sql`DELETE FROM workouts WHERE user_id = ${userId}`);
      await tx.execute(sql`DELETE FROM routines WHERE user_id = ${userId}`);
      await tx.execute(sql`DELETE FROM exercises WHERE user_id = ${userId}`);
      await tx.execute(sql`DELETE FROM body_weight_entries WHERE user_id = ${userId}`);
      await tx.execute(sql`DELETE FROM nutrition_goals WHERE user_id = ${userId}`);
      if (data.energyProfile !== undefined) {
        await tx.execute(sql`DELETE FROM energy_profiles WHERE user_id = ${userId}`);
        const p = data.energyProfile;
        if (p) {
          await tx.execute(sql`INSERT INTO energy_profiles (user_id, sex, birth_date, height_cm, activity_level, goal)
            VALUES (${userId}, ${p.sex}, ${p.birthDate}, ${p.heightCm}, ${p.activityLevel}, ${p.goal})`);
        }
      }

      if (data.goals) {
        const g = data.goals;
        await tx.execute(sql`INSERT INTO nutrition_goals (user_id, kcal, protein, carbs, fat, weight_unit)
          VALUES (${userId}, ${g.kcal}, ${g.protein}, ${g.carbs}, ${g.fat}, ${g.weightUnit})`);
      }
      if (data.exercises.length > 0) {
        const rows = data.exercises.map((e, i) => ({
          ...e,
          nameKey: exerciseNameKey(e.name),
          ord: i,
        }));
        // created_at escalonado para conservar el orden original
        await tx.execute(sql`INSERT INTO exercises (id, user_id, name, name_key, muscle_group, created_at)
          SELECT x.id, ${userId}, x.name, x."nameKey", x."muscleGroup", now() + x.ord * INTERVAL '1 millisecond'
          FROM jsonb_to_recordset(${json(rows)}::jsonb) AS x(id uuid, name text, "nameKey" text, "muscleGroup" text, ord int)`);
      }
      if (data.workouts.length > 0) {
        const workouts = data.workouts.map((w, i) => ({
          id: w.id,
          date: w.date,
          name: w.name,
          notes: w.notes,
          ord: i,
        }));
        await tx.execute(sql`INSERT INTO workouts (id, user_id, date, name, notes, created_at, updated_at)
          SELECT x.id, ${userId}, x.date, x.name, x.notes, now() + x.ord * INTERVAL '1 millisecond', now()
          FROM jsonb_to_recordset(${json(workouts)}::jsonb) AS x(id uuid, date date, name text, notes text, ord int)`);
        const sets = data.workouts.flatMap((w) =>
          w.sets.map((s, position) => ({ workoutId: w.id, position, ...s })),
        );
        await tx.execute(sql`INSERT INTO workout_sets (workout_id, exercise_id, user_id, position, reps, weight, rpe)
          SELECT x."workoutId", x."exerciseId", ${userId}, x.position, x.reps, x.weight, x.rpe
          FROM jsonb_to_recordset(${json(sets)}::jsonb)
            AS x("workoutId" uuid, "exerciseId" uuid, position int, reps int, weight numeric, rpe numeric)`);
      }
      if (data.routines.length > 0) {
        const routines = data.routines.map((r, i) => ({
          id: r.id,
          name: r.name,
          notes: r.notes,
          ord: i,
        }));
        await tx.execute(sql`INSERT INTO routines (id, user_id, name, notes, created_at, updated_at)
          SELECT x.id, ${userId}, x.name, x.notes, now() + x.ord * INTERVAL '1 millisecond', now()
          FROM jsonb_to_recordset(${json(routines)}::jsonb) AS x(id uuid, name text, notes text, ord int)`);
        const exercises = data.routines.flatMap((r) =>
          r.exercises.map((e, position) => ({ routineId: r.id, position, ...e })),
        );
        if (exercises.length > 0) {
          await tx.execute(sql`INSERT INTO routine_exercises (routine_id, exercise_id, user_id, position, sets, reps_min, reps_max)
            SELECT x."routineId", x."exerciseId", ${userId}, x.position, x.sets, x."repsMin", x."repsMax"
            FROM jsonb_to_recordset(${json(exercises)}::jsonb)
              AS x("routineId" uuid, "exerciseId" uuid, position int, sets int, "repsMin" int, "repsMax" int)`);
        }
      }
      if (data.foods.length > 0) {
        const foods = data.foods.map((f, i) => ({ ...f, ord: i }));
        await tx.execute(sql`INSERT INTO foods (id, user_id, name, kcal, protein, carbs, fat, serving_grams, created_at)
          SELECT x.id, ${userId}, x.name, x.kcal, x.protein, x.carbs, x.fat, x."servingGrams", now() + x.ord * INTERVAL '1 millisecond'
          FROM jsonb_to_recordset(${json(foods)}::jsonb)
            AS x(id uuid, name text, kcal numeric, protein numeric, carbs numeric, fat numeric, "servingGrams" numeric, ord int)`);
      }
      if (data.foodLog.length > 0) {
        const entries = data.foodLog.map((e, i) => ({ ...e, ord: i }));
        await tx.execute(sql`INSERT INTO food_log_entries (id, user_id, date, meal, food_id, name, grams, kcal, protein, carbs, fat, created_at)
          SELECT gen_random_uuid(), ${userId}, x.date, x.meal, x."foodId", x.name, x.grams, x.kcal, x.protein, x.carbs, x.fat,
                 now() + x.ord * INTERVAL '1 millisecond'
          FROM jsonb_to_recordset(${json(entries)}::jsonb)
            AS x(date date, meal text, "foodId" uuid, name text, grams numeric, kcal numeric, protein numeric, carbs numeric, fat numeric, ord int)`);
      }
      if (data.bodyWeight.length > 0) {
        await tx.execute(sql`INSERT INTO body_weight_entries (user_id, date, weight)
          SELECT ${userId}, x.date, x.weight FROM jsonb_to_recordset(${json(data.bodyWeight)}::jsonb) AS x(date date, weight numeric)`);
      }
    });
  }
}
