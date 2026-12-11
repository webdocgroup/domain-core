export abstract class Event<EventName = string, OccurredAt = Temporal.Instant> {
    public readonly eventName: EventName;
    public readonly id: string;
    public readonly occurredAt: OccurredAt;

    constructor({
        name,
        id,
        occurredAt,
    }: {
        name: EventName;
        id: string;
        occurredAt: OccurredAt;
    }) {
        this.eventName = name;
        this.id = id;
        this.occurredAt = occurredAt;
    }
}

export interface IEventHandlerHooks<
    TEvent extends Event<unknown, unknown> = Event<unknown, unknown>,
> {
    init(event: TEvent): void | Promise<void>;
    success(event: TEvent): void | Promise<void>;
    failure(error: unknown, event: TEvent): void | Promise<void>;
}

export abstract class EventHandler<
    TEvent extends Event<unknown, unknown>,
    Dependencies extends Record<string, unknown>,
> {
    protected TEvent!: TEvent;
    protected readonly hooks: IEventHandlerHooks<TEvent>;

    constructor(
        protected readonly dependencies: Dependencies,
        hooks?: Partial<IEventHandlerHooks<TEvent>>
    ) {
        const defaultHook = () => {};
        this.hooks = {
            init: hooks?.init || defaultHook,
            success: hooks?.success || defaultHook,
            failure: hooks?.failure || defaultHook,
        };
    }
    protected abstract handle(event: TEvent): Promise<void>;

    public async execute(event: TEvent): Promise<void> {
        await this.hooks.init(event);
        try {
            const result = await this.handle(event);
            await this.hooks.success(event);
            return result;
        } catch (error) {
            await this.hooks.failure(error, event);
            throw error;
        }
    }
}
