import { z } from "zod";
import { isValidKey } from "@/lib/dates";
import { deriveNote } from "@/lib/note-title";

export const recordId = z.string().min(1).max(100);
const day = z.string().refine(isValidKey, "Use a valid YYYY-MM-DD Madrid calendar date.");
const hm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use HH:MM Madrid time.");
export const readShape = { id: recordId.optional().describe("Read one record by ID; omit to list summaries."), limit: z.number().int().min(1).max(50).default(20), offset: z.number().int().min(0).max(10000).default(0) };
export const createNoteShape = { id: z.string().uuid().optional().describe("Optional retry-safe UUID for a new note."), text: z.string().trim().min(1).max(20000), title: z.string().trim().min(1).max(120).optional(), pinned: z.boolean().default(false) };
export const updateNoteShape = { id: recordId, text: z.string().trim().min(1).max(20000).optional(), title: z.string().trim().min(1).max(120).nullable().optional().describe("Null derives a new title from text."), pinned: z.boolean().optional() };
export const createEventShape = { id: z.string().uuid().optional().describe("Optional retry-safe UUID for a new event."), title: z.string().trim().min(1).max(500), date: day, start: hm.optional(), end: hm.optional(), place: z.string().trim().max(500).optional(), note: z.string().trim().max(20000).optional() };
export const updateEventShape = { id: recordId, title: createEventShape.title.optional(), date: day.optional(), start: hm.nullable().optional(), end: hm.nullable().optional(), place: createEventShape.place.unwrap().nullable().optional(), note: createEventShape.note.unwrap().nullable().optional() };
export const deleteShape = { id: recordId, confirm: z.literal(true).describe("Must be true only after the user explicitly confirms deletion of this record.") };

const storedNote = z.object({ id: recordId, title: z.string(), body: z.string(), pinned: z.boolean(), updatedAt: z.number() });
const storedEvent = z.object({ id: recordId, title: z.string(), date: day, start: hm.optional(), end: hm.optional(), place: z.string().optional(), note: z.string().optional() });
export function eventData(input: unknown) {
  return storedEvent.refine(e => !e.end || !!e.start, "An end time requires a start time.").refine(e => !e.end || !e.start || e.end >= e.start, "End cannot be before start.").parse(input);
}
export function noteData(input: unknown) { return storedNote.parse(input); }
export function newNote(input: z.infer<z.ZodObject<typeof createNoteShape>>, id: string) {
  return { id, ...deriveNote(input.text, input.title), pinned: input.pinned, updatedAt: Date.now() };
}
export function patchNote(previous: unknown, input: z.infer<z.ZodObject<typeof updateNoteShape>>) {
  const note = noteData(previous);
  if (input.text === undefined && input.title === undefined && input.pinned === undefined) throw new Error("Provide at least one note change.");
  return { ...note, ...deriveNote(input.text ?? note.body, input.title === null ? undefined : input.title ?? note.title), pinned: input.pinned ?? note.pinned, updatedAt: Date.now() };
}
export function patchEvent(previous: unknown, input: z.infer<z.ZodObject<typeof updateEventShape>>) {
  const event = eventData(previous);
  const patch = Object.entries(input).filter(([key, value]) => key !== "id" && value !== undefined);
  if (!patch.length) throw new Error("Provide at least one event change.");
  const next: Record<string, unknown> = { ...event };
  for (const [key, value] of patch) { if (value === null) delete next[key]; else next[key] = value; }
  return eventData(next);
}