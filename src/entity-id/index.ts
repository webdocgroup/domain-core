import { ValueObject } from '../value-object/index.js';

export abstract class EntityId<
    ValueObjectType extends string,
    Type = string,
> extends ValueObject<ValueObjectType, Type> {
    equals(compare: EntityId<ValueObjectType, Type>): boolean {
        return this.value === compare.value;
    }

    toString(): string {
        return String(this.props);
    }

    public get value(): Type {
        return this.props;
    }
}
