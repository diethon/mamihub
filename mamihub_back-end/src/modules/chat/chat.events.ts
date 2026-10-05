import { Injectable } from '@nestjs/common';
import { EventEmitter } from 'node:events';
@Injectable()
export class ChatEvents {
  readonly emitter = new EventEmitter();
  publish(users: string[], event: string, payload: unknown) { this.emitter.emit('delivery', { users, event, payload }); }
}
