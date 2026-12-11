import { ValueObject } from '../value-object/index.js';

export abstract class Entity<
    ValueObjectType extends string,
    Type,
> extends ValueObject<ValueObjectType, Type> {
    //
}
