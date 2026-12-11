export abstract class Query<QueryName extends string> {
    protected QueryName!: QueryName;

    // Real runtime identifier for logging; QueryName above only exists for type discrimination.
    public get name(): string {
        return this.constructor.name;
    }
}

export interface IQueryHandlerHooks<
    TQuery extends Query<string> = Query<string>,
    Response = unknown,
    TExecutionContext = void,
> {
    init(
        query: TQuery,
        executionContext: TExecutionContext
    ): void | Promise<void>;
    success(
        query: TQuery,
        result: Response,
        executionContext: TExecutionContext
    ): void | Promise<void>;
    failure(
        error: unknown,
        query: TQuery,
        executionContext: TExecutionContext
    ): void | Promise<void>;
}

export abstract class QueryHandler<
    TQuery extends Query<string>,
    Response,
    Dependencies extends Record<string, unknown>,
    TExecutionContext = void,
> {
    protected TQuery!: TQuery;
    protected readonly hooks: IQueryHandlerHooks<
        TQuery,
        Response,
        TExecutionContext
    >;

    constructor(
        protected readonly dependencies: Dependencies,
        hooks?: Partial<IQueryHandlerHooks<TQuery, Response, TExecutionContext>>
    ) {
        const defaultHook = () => {};
        this.hooks = {
            init: hooks?.init || defaultHook,
            success: hooks?.success || defaultHook,
            failure: hooks?.failure || defaultHook,
        };
    }

    protected abstract handle(
        query: TQuery,
        executionContext: TExecutionContext
    ): Promise<Response>;

    public async execute(
        query: TQuery,
        executionContext: TExecutionContext
    ): Promise<Response> {
        await this.hooks.init(query, executionContext);

        try {
            const result = await this.handle(query, executionContext);
            await this.hooks.success(query, result, executionContext);
            return result;
        } catch (error) {
            await this.hooks.failure(error, query, executionContext);
            throw error;
        }
    }
}
