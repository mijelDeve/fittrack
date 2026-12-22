import type { UserId } from '@/shared/domain/UserId';
import type { RoutineSummaryDto } from '../dto';
import type { ExerciseRepository } from '../ports/ExerciseRepository';
import type { RoutineRepository } from '../ports/RoutineRepository';
import { toRoutineSummaryDto } from './routineMappers';

export class ListRoutines {
  constructor(
    private readonly deps: { routines: RoutineRepository; exercises: ExerciseRepository },
  ) {}

  async execute(userId: UserId): Promise<RoutineSummaryDto[]> {
    const routines = await this.deps.routines.list(userId);
    const exercises = await this.deps.exercises.findByIds(userId, [
      ...new Set(routines.flatMap((r) => r.exerciseIds())),
    ]);
    const names = new Map(exercises.map((e) => [e.id, e.name]));
    return routines.map((r) => toRoutineSummaryDto(r, names));
  }
}
