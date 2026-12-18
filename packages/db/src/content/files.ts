import { readFile } from "node:fs/promises";
import { validateCurriculum } from "@ead/core";
import { parse } from "yaml";
import { z } from "zod";

const dataFile = (name: string) =>
  readFile(new URL(`../../../../data/${name}`, import.meta.url), "utf-8");

const sourceSchema = z.object({
  originalUrl: z.url(),
  provider: z.string(),
  youtube: z
    .object({ playlistId: z.string().nullable(), videoId: z.string().nullable() })
    .nullable(),
  author: z.string().nullable(),
  institution: z.string().nullable(),
  license: z.string().nullable(),
});

const curriculumSchema = z.object({
  stages: z.array(z.object({ number: z.int(), name: z.string() })),
  disciplines: z.array(
    z.object({
      slug: z.string(),
      name: z.string(),
      stage: z.int(),
      order: z.int(),
      prerequisites: z.array(z.string()),
      readingListUrl: z.url(),
      source: sourceSchema.extend({
        youtube: z.object({ playlistId: z.string(), videoId: z.string().nullable() }),
      }),
    }),
  ),
  specializations: z.array(
    z.object({
      slug: z.string(),
      name: z.string(),
      areas: z.array(z.string()),
      status: z.enum(["available", "under_construction", "planned"]),
      courses: z.array(
        z.object({
          name: z.string(),
          topics: z.array(z.string()),
          note: z.string().nullable(),
          duration: z.string().nullable(),
          workload: z.string().nullable(),
          source: sourceSchema,
        }),
      ),
    }),
  ),
});

const curationSchema = z.record(
  z.string(),
  z.strictObject({
    institution: z.string().optional(),
    evidence: z.string().optional(),
    author: z.string().optional(),
    lessons: z.object({ from: z.int().min(1), to: z.int().min(1).optional() }).optional(),
  }),
);

const booksSchema = z.record(
  z.string(),
  z.array(
    z.strictObject({
      title: z.string().min(1),
      authors: z.string().nullable(),
      year: z.string().nullable(),
      edition: z.string().nullable(),
      isbn: z.string().nullable(),
      description: z.string().nullable(),
      onlineUrl: z.url({ protocol: /^https$/ }).nullable(),
      cover: z.string().nullable(),
    }),
  ),
);

export type Curriculum = z.infer<typeof curriculumSchema>;
/** Reading list of each discipline, by slug. */
export type Books = z.infer<typeof booksSchema>;
export type Curation = z.infer<typeof curationSchema>;

export async function readCurriculum() {
  const curriculum = curriculumSchema.parse(JSON.parse(await dataFile("curriculum.json")));
  validateCurriculum(curriculum.disciplines);
  return curriculum;
}

export async function readBooks() {
  return booksSchema.parse(JSON.parse(await dataFile("books.json")));
}

export async function readCuration() {
  return curationSchema.parse(parse(await dataFile("curation.yaml")));
}
