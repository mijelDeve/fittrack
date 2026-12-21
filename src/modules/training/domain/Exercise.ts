import { DomainError } from '@/shared/domain/DomainError';
import { Entity } from '@/shared/domain/Entity';
import { err, ok, type Result } from '@/shared/domain/Result';
import type { UserId } from '@/shared/domain/UserId';
import { isMuscleGroup, type MuscleGroup } from './MuscleGroup';

export const EXERCISE_NAME_MAX = 60;

/** Clave para unicidad case-insensitive del nombre. */
export function exerciseNameKey(name: string): string {
  return name.trim().replace(/\s+/g, ' ').toLocaleLowerCase('es');
}

function validateName(raw: string): Result<string, DomainError> {
  const name = raw.trim().replace(/\s+/g, ' ');
  if (name.length === 0) return err(DomainError.validation('El nombre es obligatorio', 'name'));
  if (name.length > EXERCISE_NAME_MAX) {
    return err(DomainError.validation(`Máximo ${EXERCISE_NAME_MAX} caracteres`, 'name'));
  }
  return ok(name);
}

function validateGroup(raw: string): Result<MuscleGroup, DomainError> {
  return isMuscleGroup(raw)
    ? ok(raw)
    : err(DomainError.validation('Grupo muscular inválido', 'muscleGroup'));
}

export class Exercise extends Entity {
  private constructor(
    id: string,
    readonly userId: UserId,
    private _name: string,
    private _muscleGroup: MuscleGroup,
  ) {
    super(id);
  }

  static create(props: {
    id: string;
    userId: UserId;
    name: string;
    muscleGroup: string;
  }): Result<Exercise, DomainError> {
    const name = validateName(props.name);
    if (!name.ok) return name;
    const group = validateGroup(props.muscleGroup);
    if (!group.ok) return group;
    return ok(new Exercise(props.id, props.userId, name.value, group.value));
  }

  static restore(props: { id: string; userId: UserId; name: string; muscleGroup: MuscleGroup }) {
    return new Exercise(props.id, props.userId, props.name, props.muscleGroup);
  }

  get name() {
    return this._name;
  }
  get nameKey() {
    return exerciseNameKey(this._name);
  }
  get muscleGroup() {
    return this._muscleGroup;
  }

  rename(raw: string): Result<void, DomainError> {
    const name = validateName(raw);
    if (!name.ok) return name;
    this._name = name.value;
    return ok(undefined);
  }

  changeMuscleGroup(raw: string): Result<void, DomainError> {
    const group = validateGroup(raw);
    if (!group.ok) return group;
    this._muscleGroup = group.value;
    return ok(undefined);
  }
}
