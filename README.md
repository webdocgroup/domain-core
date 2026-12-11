# Domain Core

<img width="1280" height="640" alt="Webdoc DDD Core" src="https://github.com/user-attachments/assets/29262ae6-30d8-49be-a9c9-17fb18f817d5" />

Domain Core is a small set of domain-driven design primitives for TypeScript. It provides the base classes you extend when modelling a domain: aggregates, entities, value objects, commands, queries, domain events and domain errors.

## Installation

The package has no runtime dependencies and calls no platform APIs, so it runs on any supported Node.js release (22+) or in the browser. Event timestamps are typed as `Temporal.Instant` by default, which needs TypeScript's `ESNext` lib; environments without Temporal can supply their own timestamp type.

```bash
npm install @webdocgroup/domain-core
# or
pnpm add @webdocgroup/domain-core
```

## Building Blocks

| Export                       | Purpose                                                                                 |
| ---------------------------- | --------------------------------------------------------------------------------------- |
| `AggregateRoot`              | Base class for domain aggregates. Owns invariant enforcement and records domain events. |
| `Entity`                     | Base class for domain entities referenced inside aggregates.                            |
| `EntityId`                   | Typed value object for entity identifiers.                                              |
| `ValueObject`                | Base class for immutable value objects. Compared by value, not reference.               |
| `Command` / `CommandHandler` | Base classes for application commands and their handlers, with lifecycle hooks.         |
| `Query` / `QueryHandler`     | Base classes for application queries and their handlers, with lifecycle hooks.          |
| `Event` / `EventHandler`     | Base classes for domain events and their handlers, with lifecycle hooks.                |
| `DomainError`                | Base class for domain errors raised while enforcing invariants.                         |
| `isDomainErrorClass`         | Type guard that checks whether a value is a `DomainError` subclass.                     |

## Usage

### Value objects and identifiers

```ts
import { EntityId, ValueObject } from '@webdocgroup/domain-core';

class OrderId extends EntityId<'OrderId'> {
    public static from(value: string): OrderId {
        return new OrderId(value);
    }
}

class Money extends ValueObject<'Money', { amount: number; currency: string }> {
    public static of(amount: number, currency: string): Money {
        return new Money({ amount, currency });
    }

    public equals(compare: Money): boolean {
        return (
            this.props.amount === compare.props.amount &&
            this.props.currency === compare.props.currency
        );
    }
}
```

### Aggregates and domain events

```ts
import { AggregateRoot, Event } from '@webdocgroup/domain-core';

class OrderPlaced extends Event<'OrderPlaced'> {
    constructor(
        public readonly orderId: OrderId,
        id: string,
        occurredAt: Temporal.Instant
    ) {
        super({ name: 'OrderPlaced', id, occurredAt });
    }
}

type OrderProps = { id: OrderId; total: Money };

class Order extends AggregateRoot<'Order', OrderProps, OrderPlaced> {
    public static place(id: OrderId, total: Money): Order {
        const order = new Order({ id, total });
        order.addDomainEvent(
            new OrderPlaced(id, crypto.randomUUID(), Temporal.Now.instant())
        );
        return order;
    }

    public get id(): OrderId {
        return this.props.id;
    }

    public equals(compare: Order): boolean {
        return this.props.id.equals(compare.props.id);
    }
}

const order = Order.place(OrderId.from('01J...'), Money.of(100, 'GBP'));
order.getDomainEvents(); // [OrderPlaced]
```

### Commands and handlers

Handlers can optionally receive an execution context of your choosing (trace ids, the acting user, request metadata). Supply its type as the final generic parameter and it becomes a required second argument to `execute`, passed through to `handle` and every hook. Leave the generic off and the argument disappears entirely:

```ts
class PingHandler extends CommandHandler<Ping, Record<string, never>> {
    protected async handle(command: Ping) {
        return 'pong';
    }
}

await new PingHandler({}).execute(new Ping());
```

With a context:

```ts
import { Command, CommandHandler } from '@webdocgroup/domain-core';

type ExecutionContext = { traceId: string };

class PlaceOrder extends Command<'PlaceOrder', { orderId: string }> {
    constructor(public readonly total: number) {
        super();
    }
}

class PlaceOrderHandler extends CommandHandler<
    PlaceOrder,
    { orders: OrderRepository },
    ExecutionContext
> {
    protected async handle(command: PlaceOrder, context: ExecutionContext) {
        const order = Order.place(
            OrderId.from(ulid()),
            Money.of(command.total, 'GBP')
        );
        await this.dependencies.orders.save(order);
        return { orderId: order.id.toString() };
    }
}

const handler = new PlaceOrderHandler(
    { orders },
    {
        init: (command, context) => log.info(context.traceId, command.name),
        success: (command, result, context) =>
            log.info(context.traceId, result),
        failure: (error, command, context) => log.error(context.traceId, error),
    }
);

await handler.execute(new PlaceOrder(100), { traceId: 'abc' });
```

Hooks run in the order `init` → `handle` → `success`. If `handle` or `success` throws, the `failure` hook runs and the error is rethrown. The `success` hook receives the resolved result, so if you model expected failures as values (for example a `Result` type) you can inspect them there — the library takes no position on how results are shaped.

`QueryHandler` and `EventHandler` follow the same pattern.

### Domain errors

```ts
import { DomainError } from '@webdocgroup/domain-core';

class InsufficientFunds extends DomainError {
    constructor() {
        super({ type: 'insufficient_funds', title: 'Insufficient funds' });
    }
}
```

## Conventions

- **Aggregates** extend `AggregateRoot`. They are the only entry point for state changes and own all invariant enforcement.
- **Entities** extend `Entity`. They have identity via `EntityId` and mutable state, but only within an aggregate.
- **Value objects** extend `ValueObject`. They are immutable and compared by value. Use them for anything with validation rules — identifiers, monetary values, email addresses.
- **Commands** and **queries** extend `Command` and `Query`. Handlers orchestrate domain behaviour and return typed results.
- **Domain errors** extend `DomainError` and remain internal to the owning domain. Expose expected failures as typed result values at the application boundary.
- **Events** extend `Event`. You supply the `id` and `occurredAt`, so identifier scheme (UUID, ULID, …) and clock are yours to choose. `occurredAt` is a `Temporal.Instant` by default; pass a second generic (`Event<'Name', Date>`) if your runtime lacks Temporal.

## Development

```bash
pnpm install
pnpm test
pnpm check-types
pnpm lint
pnpm build
```

## License

MIT
