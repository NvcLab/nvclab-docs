import { defineCollection } from 'astro:content';
import { docsLoader } from '@astrojs/starlight/loaders';
import { docsSchema } from '@astrojs/starlight/schema';
import { z } from 'astro/zod';

export const collections = {
  docs: defineCollection({
    loader: docsLoader({
      generateId: ({ entry }) => entry.replace(/\.mdx?$/, ''),
    }),
    schema: docsSchema({
      extend: z.object({
        section: z.string().min(1).optional(),
        order: z.number().int().nonnegative().optional(),
      }),
    }),
  }),
};
