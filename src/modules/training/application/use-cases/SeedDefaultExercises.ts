import type { IdGenerator } from '@/shared/application/ports/IdGenerator';
import type { UserId } from '@/shared/domain/UserId';
import { Exercise } from '../../domain/Exercise';
import type { ExerciseRepository } from '../ports/ExerciseRepository';
import { DEFAULT_EXERCISES } from './defaultExercises';

/** Carga los ejercicios por defecto de un usuario nuevo. */
export class SeedDefaultExercises {
  constructor(private readonly deps: { exercises: ExerciseRepository; ids: IdGenerator }) {}

  async execute(userId: UserId): Promise<void> {
    const exercises = DEFAULT_EXERCISES.map((e) =>
      Exercise.restore({ id: this.deps.ids.next(), userId, ...e }),
    );
    await this.deps.exercises.saveMany(exercises);
  }
}
