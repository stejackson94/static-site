import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const blog = defineCollection({
  loader: glob({
    pattern: ['**/index.md', '_fixtures/*.md'],
    base: './src/content/blog',
    // Folder name is the slug: llm-security-work/index.md -> /blog/llm-security-work/
    generateId: ({ entry }) => entry.replace(/\/index\.md$/, '').replace(/\.md$/, ''),
  }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      description: z.string(),
      date: z.coerce.date(),
      updated: z.coerce.date().optional(),
      tags: z.array(z.string()),
      draft: z.boolean().default(false),
      mediumUrl: z.url().optional(),
      heroImage: image().optional(),
    }),
});

export const collections = { blog };
