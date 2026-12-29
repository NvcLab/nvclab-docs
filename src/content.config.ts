import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const docs = defineCollection({
  loader: glob({
    pattern: '**/*.md',
    base: './src/content/docs',
    generateId: ({ entry }) => entry.replace(/\.md$/, ''),
  }),
  schema: z.object({
    title: z.string().min(1),
    description: z.string().min(1),
    section: z.string().min(1).default('General'),
    order: z.number().int().nonnegative().default(100),
    draft: z.boolean().default(false),
  }),
});

export const collections = { docs };
