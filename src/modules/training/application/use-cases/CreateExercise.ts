import type { IdGenerator } from '@/shared/application/ports/IdGenerator';
import { DomainError } from '@/shared/domain/DomainError';
import { err, ok, type Result } from '@/shared/domain/Result';
import type { UserId } from '@/shared/domain/UserId';
import { Exercise } from '../../domain/Exercise';
import type { ExerciseDto } from '../dto';
import type { ExerciseRepository } from '../ports/ExerciseRepository';
import { toExerciseDto } from './exerciseMappers';

export class CreateExercise {
  constructor(private readonly deps: { exercises: ExerciseRepository; ids: IdGenerator }) {}

  async execute(
    userId: UserId,
    input: { name: string; muscleGroup: string },
  ): Promise<Result<ExerciseDto, DomainError>> {
    const exercise = Exercise.create({ id: this.deps.ids.next(), userId, ...input });
    if (!exercise.ok) return exercise;
    if (await this.deps.exercises.findByNameKey(userId, exercise.value.nameKey)) {
      return err(DomainError.conflict('Ya tienes un ejercicio con ese nombre', 'name'));
    }
    await this.deps.exercises.save(exercise.value);
    return ok(toExerciseDto(exercise.value));
  }
}
