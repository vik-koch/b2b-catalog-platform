import * as z from 'zod';

/** A file in the assets mount, painted as a mask so every mark takes the
 * theme's colours. A mask has no size of its own, so the box is sized before
 * the file arrives; left out, the mark is square. */
export const assetMarkShape = {
  icon: z.string().min(1),
  width: z.number().int().positive().optional(),
  height: z.number().int().positive().optional(),
};

export const sizedTogether = [
  (mark: { width?: number; height?: number }) =>
    (mark.width === undefined) === (mark.height === undefined),
  { message: 'width and height go together' },
] as const;
