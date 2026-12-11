import { Entity } from '../entity/index.js';
import { Event } from '../event/index.js';

export abstract class AggregateRoot<
    ValueObjectType extends string,
    Type,
    TDomainEvent extends Event<unknown, unknown> = never,
> extends Entity<ValueObjectType, Type> {
    private _domainEvents: Array<TDomainEvent> = [];

    protected constructor(props: Type, events: Array<TDomainEvent> = []) {
        super(props);
        this._domainEvents = events;
    }

    protected addDomainEvent(event: TDomainEvent) {
        this._domainEvents.push(event);
    }
    public getDomainEvents() {
        return [...this._domainEvents];
    }
}
