import { describe, expect, it } from 'vitest';

import { Event } from './index.js';

describe('Event', () => {
    it('stores the consumer supplied id and timestamp', () => {
        class TestEvent extends Event<'TestEvent'> {}
        // Typed as Temporal.Instant but kept opaque so the test runs on Node versions without Temporal.
        const occurredAt = {
            epochMilliseconds: 0,
        } as unknown as Temporal.Instant;

        const event = new TestEvent({
            name: 'TestEvent',
            id: 'evt-1',
            occurredAt,
        });

        expect(event).toMatchObject({
            eventName: 'TestEvent',
            id: 'evt-1',
            occurredAt,
        });
    });

    it('accepts an alternative timestamp type', () => {
        class TestEvent extends Event<'TestEvent', string> {}

        const event = new TestEvent({
            name: 'TestEvent',
            id: 'evt-1',
            occurredAt: '2026-01-01T00:00:00Z',
        });

        expect(event.occurredAt).toBe('2026-01-01T00:00:00Z');
    });
});
