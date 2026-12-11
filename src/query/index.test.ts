import { describe, expect, it, vi } from 'vitest';

import { Query, QueryHandler } from './index.js';

type ExecutionContext = {
    actor: null;
    requestStartedAt: string;
    traceId: string;
};

const executionContext: ExecutionContext = {
    actor: null,
    requestStartedAt: '2026-07-22T00:00:00Z',
    traceId: 'query-handler-test',
};

class TestQuery extends Query<'TestQuery'> {}

class TestQueryHandler<Response> extends QueryHandler<
    TestQuery,
    Response,
    Record<string, never>,
    ExecutionContext
> {
    public constructor(
        private readonly response: () => Response,
        hooks: ConstructorParameters<
            typeof QueryHandler<
                TestQuery,
                Response,
                Record<string, never>,
                ExecutionContext
            >
        >[1]
    ) {
        super({}, hooks);
    }

    protected async handle(): Promise<Response> {
        return this.response();
    }
}

describe('QueryHandler', () => {
    it('passes the resolved result to the success hook', async () => {
        const failure = vi.fn();
        const success = vi.fn();
        const handler = new TestQueryHandler(() => 'projection', {
            failure,
            success,
        });
        const query = new TestQuery();

        await expect(handler.execute(query, executionContext)).resolves.toBe(
            'projection'
        );
        expect(success).toHaveBeenCalledWith(
            query,
            'projection',
            executionContext
        );
        expect(failure).not.toHaveBeenCalled();
    });

    it('calls the failure hook and rethrows when handle throws', async () => {
        const failure = vi.fn();
        const success = vi.fn();
        const expectedError = new Error('Expected failure');
        const handler = new TestQueryHandler(
            () => {
                throw expectedError;
            },
            { failure, success }
        );
        const query = new TestQuery();

        await expect(handler.execute(query, executionContext)).rejects.toBe(
            expectedError
        );
        expect(failure).toHaveBeenCalledWith(
            expectedError,
            query,
            executionContext
        );
        expect(success).not.toHaveBeenCalled();
    });
});
