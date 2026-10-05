import { assertExchangeTransition } from './exchange.service.js';
describe('exchange transitions', () => {
  it('allows owner acceptance and completion and requester cancellation', () => {
    expect(() => assertExchangeTransition('PENDING', 'ACCEPTED', 'owner', 'requester', 'owner')).not.toThrow();
    expect(() => assertExchangeTransition('ACCEPTED', 'COMPLETED', 'owner', 'requester', 'owner')).not.toThrow();
    expect(() => assertExchangeTransition('PENDING', 'CANCELLED', 'requester', 'requester', 'owner')).not.toThrow();
  });
  it('rejects unauthorized transitions and final-state changes', () => {
    expect(() => assertExchangeTransition('PENDING', 'ACCEPTED', 'requester', 'requester', 'owner')).toThrow();
    expect(() => assertExchangeTransition('PENDING', 'CANCELLED', 'owner', 'requester', 'owner')).toThrow();
    expect(() => assertExchangeTransition('PENDING', 'COMPLETED', 'owner', 'requester', 'owner')).toThrow();
    expect(() => assertExchangeTransition('COMPLETED', 'ACCEPTED', 'owner', 'requester', 'owner')).toThrow();
  });
});
