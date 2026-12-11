export abstract class ValueObject<ValueObjectType extends string, Props> {
    protected ValueObjectType!: ValueObjectType;
    protected props: Props;
    protected constructor(props: Props) {
        this.props = props;
    }
    abstract equals(compare: ValueObject<ValueObjectType, Props>): boolean;
    notEquals(compare: ValueObject<ValueObjectType, Props>): boolean {
        return compare.equals(this) === false;
    }
}
