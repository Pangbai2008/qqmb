import { z } from 'zod';

export const toggleFollowSchema = z.object({
  userId: z.string().min(1),
});
