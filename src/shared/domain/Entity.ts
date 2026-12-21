export abstract class Entity<Id extends string = string> {
  protected constructor(readonly id: Id) {}

  equals(other: Entity<Id>): boolean {
    return other.constructor === this.constructor && other.id === this.id;
  }
}
