import { expect, it } from '@jest/globals';
import { reconcile } from '../diff';

it('reconcilia claves y contenido de notificaciones', () => {
  expect(
    reconcile(
      [
        { key: 'a', content: 'x' },
        { key: 'b', content: 'y' },
      ],
      [
        { key: 'a', notificationId: 'a', content: 'x' },
        { key: 'b', notificationId: 'b', content: 'viejo' },
        { key: 'c', notificationId: 'c', content: 'z' },
      ],
    ),
  ).toEqual({ toAdd: ['b'], toCancel: ['b', 'c'] });
});
