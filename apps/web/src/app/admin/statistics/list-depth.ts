import { linkedSignal } from '@angular/core';

import {
  RANKED_LISTED,
  RANKED_MAX_LISTED,
  RANKED_MORE,
} from '@b2b-catalog-platform/shared/core/statistics';

/**
 * How deep one ranked list is read (FR-ADM-24): its first read, deeper on
 * asking, from the top again whenever `reset` changes. Each read is a fresh
 * top, so a line that climbed between two reads is neither shown twice nor
 * skipped.
 */
export function listDepth(reset: () => unknown) {
  const depth = linkedSignal(() => {
    reset();
    return RANKED_LISTED;
  });
  return {
    depth: depth.asReadonly(),
    deepen: () =>
      depth.update((d) => Math.min(d + RANKED_MORE, RANKED_MAX_LISTED)),
  };
}

/** How many more lines a further read would add; 0 at the list's end or at
 * the deepest read allowed. */
export function moreToRead({
  ranked,
  distinct,
}: {
  ranked: readonly unknown[];
  distinct: number;
}): number {
  const room = Math.min(distinct, RANKED_MAX_LISTED) - ranked.length;
  return Math.max(0, Math.min(RANKED_MORE, room));
}
