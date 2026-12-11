import { describe, expect, it, vi } from 'vitest';

import { Command, CommandHandler } from './index.js';

type ExecutionContext = {
    actor: null;
    requestStartedAt: string;
    traceId: string;
};

const executionContext: ExecutionContext = {
    actor: null,
    requestStartedAt: '2026-07-22T00:00:00Z',
    traceId: 'command-handler-test',
};

class TestCommand<ResultShape> extends Command<'TestCommand', ResultShape> {}

class TestCommandHandler<ResultShape> extends CommandHandler<
    TestCommand<ResultShape>,
    Record<string, never>,
    ExecutionContext
> {
    public constructor(
        private readonly result: () => ResultShape,
        hooks: ConstructorParameters<
            typeof CommandHandler<
                TestCommand<ResultShape>,
                Record<string, never>,
                ExecutionContext
            >
        >[1]
    ) {
        super({}, hooks);
    }

    protected async handle(): Promise<ResultShape> {
        return this.result();
    }
}

describe('CommandHandler', () => {
    it('passes the resolved result to the success hook', async () => {
        const failure = vi.fn();
        const success = vi.fn();
        const handler = new TestCommandHandler(() => 'projection', {
            failure,
            success,
        });
        const command = new TestCommand();

        await expect(handler.execute(command, executionContext)).resolves.toBe(
            'projection'
        );
        expect(success).toHaveBeenCalledWith(
            command,
            'projection',
            executionContext
        );
        expect(failure).not.toHaveBeenCalled();
    });

    it('calls the failure hook and rethrows when handle throws', async () => {
        const failure = vi.fn();
        const success = vi.fn();
        const expectedError = new Error('Expected failure');
        const handler = new TestCommandHandler(
            () => {
                throw expectedError;
            },
            { failure, success }
        );
        const command = new TestCommand();

        await expect(handler.execute(command, executionContext)).rejects.toBe(
            expectedError
        );
        expect(failure).toHaveBeenCalledWith(
            expectedError,
            command,
            executionContext
        );
        expect(success).not.toHaveBeenCalled();
    });

    it('allows the execution context to be omitted when none is declared', async () => {
        class Ping extends Command<'Ping', 'pong'> {}
        class PingHandler extends CommandHandler<Ping, Record<string, never>> {
            protected async handle(): Promise<'pong'> {
                return 'pong';
            }
        }
        const init = vi.fn();
        const handler = new PingHandler({}, { init });
        const command = new Ping();

        await expect(handler.execute(command)).resolves.toBe('pong');
        expect(init).toHaveBeenCalledWith(command, undefined);
    });
});
