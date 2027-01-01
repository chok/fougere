import { Transports, type TransportType } from '@fougere/core';
import { createHttpTransport } from './client.js';
import { WorkerBindings } from './WorkerBindings.js';

const http: TransportType = {
  open: ({ href }, { sign }) => createHttpTransport(href, { sign }),
};

Transports.register('http', http);
Transports.register('https', http);
Transports.register('binding', new WorkerBindings());
