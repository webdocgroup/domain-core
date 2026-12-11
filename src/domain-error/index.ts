export abstract class DomainError extends Error {
    public readonly type: string;
    public readonly title: string;

    constructor(protected props: { type: Lowercase<string>; title: string }) {
        super(props.title);
        this.props = props;
        this.name = props.title;
        this.title = props.title;
        this.type = props.type;
    }
}
