import { DomainError } from './domain-error/index.js';

export const isDomainErrorClass = (value: unknown): boolean => {
    if (typeof value !== 'function') {
        return false;
    }

    return value.prototype instanceof DomainError;
};
