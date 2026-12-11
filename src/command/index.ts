export abstract class Command<CommandName extends string, ResultShape = void> {
    protected CommandName!: CommandName;
    ResultShape!: ResultShape;

    // Real runtime identifier for logging; CommandName above only exists for type discrimination.
    public get name(): string {
        return this.constructor.name;
    }
}

export interface ICommandHandlerHooks<
    TCommand extends Command<string, unknown> = Command<string, unknown>,
    TExecutionContext = void,
> {
    init(
        command: TCommand,
        executionContext: TExecutionContext
    ): void | Promise<void>;
    success(
        command: TCommand,
        result: TCommand['ResultShape'],
        executionContext: TExecutionContext
    ): void | Promise<void>;
    failure(
        error: unknown,
        command: TCommand,
        executionContext: TExecutionContext
    ): void | Promise<void>;
}

export abstract class CommandHandler<
    TCommand extends Command<string, unknown>,
    Dependencies extends Record<string, unknown>,
    TExecutionContext = void,
> {
    protected TCommand!: TCommand;
    protected readonly hooks: ICommandHandlerHooks<TCommand, TExecutionContext>;
    constructor(
        protected readonly dependencies: Dependencies,
        hooks?: Partial<ICommandHandlerHooks<TCommand, TExecutionContext>>
    ) {
        const defaultHook = () => {};
        this.hooks = {
            init: hooks?.init || defaultHook,
            success: hooks?.success || defaultHook,
            failure: hooks?.failure || defaultHook,
        };
    }
    protected abstract handle(
        command: TCommand,
        executionContext: TExecutionContext
    ): Promise<TCommand['ResultShape']>;

    public async execute(
        command: TCommand,
        executionContext: TExecutionContext
    ): Promise<TCommand['ResultShape']> {
        await this.hooks.init(command, executionContext);

        try {
            const result = await this.handle(command, executionContext);
            await this.hooks.success(command, result, executionContext);
            return result;
        } catch (error) {
            await this.hooks.failure(error, command, executionContext);
            throw error;
        }
    }
}
