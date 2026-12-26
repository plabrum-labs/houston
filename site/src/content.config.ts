import { glob } from "astro/loaders";
import { z } from "astro/zod";
import { defineCollection } from "astro:content";

const products = defineCollection({
  loader: glob({ pattern: "*.md", base: "./src/content/products" }),
  schema: z.object({
    // Also picks the object's look: 1 Kiln, 2 Sema, 3 Gloss, 4 Ouro.
    order: z.number().int().min(1).max(4),
    name: z.string(),
    line: z.string(),
    summary: z.string(),
    backdrop: z.enum(["dark", "light"]),
  }),
});

const articles = defineCollection({
  loader: glob({ pattern: "*.md", base: "./src/content/articles" }),
  schema: ({ image }) =>
    z.object({
      order: z.number().int(),
      title: z.string(),
      summary: z.string(),
      cover: image(),
      ground: z.string(),
      ink: z.string(),
    }),
});

const jobs = defineCollection({
  loader: glob({ pattern: "*.md", base: "./src/content/jobs" }),
  schema: z.object({
    order: z.number().int(),
    title: z.string(),
    location: z.string(),
    type: z.enum(["Full-time", "Internship"]),
    summary: z.string(),
  }),
});

export const collections = { products, articles, jobs };
