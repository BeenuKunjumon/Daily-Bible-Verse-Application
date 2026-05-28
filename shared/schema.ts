import { pgTable, text, serial, timestamp, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const verses = pgTable("verses", {
  id: serial("id").primaryKey(),
  reference: text("reference").notNull(),
  text: text("text").notNull(),
  usedAt: timestamp("used_at"),
});

export const settings = pgTable("settings", {
  id: serial("id").primaryKey(),
  groupId: text("group_id"),
  postTime: text("post_time").notNull().default("09:00"),
  isActive: boolean("is_active").notNull().default(false),
  lastSentDate: text("last_sent_date"),
});

export const insertVerseSchema = createInsertSchema(verses).omit({ id: true, usedAt: true });
export type InsertVerse = z.infer<typeof insertVerseSchema>;

export const updateVerseSchema = z.object({
  reference: z.string().min(1).optional(),
  text: z.string().min(1).optional(),
  usedAt: z.string().nullable().optional(),
});
export type UpdateVerseRequest = z.infer<typeof updateVerseSchema>;

export type Verse = typeof verses.$inferSelect;

export const insertSettingsSchema = createInsertSchema(settings).omit({ id: true });
export type InsertSettings = z.infer<typeof insertSettingsSchema>;
export type Settings = typeof settings.$inferSelect;

export type CreateVerseRequest = InsertVerse;
export type UpdateSettingsRequest = Partial<InsertSettings>;
