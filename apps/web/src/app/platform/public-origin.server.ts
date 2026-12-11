import { Provider } from '@angular/core';

import { requireEnv } from '../../env';
import { PUBLIC_ORIGIN } from './public-origin';

/** On the server, the configured one: the request may have come through a
 * proxy under another name. */
export function provideServerPublicOrigin(): Provider {
  return {
    provide: PUBLIC_ORIGIN,
    useFactory: () => requireEnv('APP_ORIGIN').replace(/\/+$/, ''),
  };
}
