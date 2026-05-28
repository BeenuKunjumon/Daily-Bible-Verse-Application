import { db } from "./db";
import {
  verses,
  settings,
  type CreateVerseRequest,
  type UpdateSettingsRequest,
  type Verse,
  type Settings
} from "@shared/schema";
import { eq, isNull, isNotNull, gte, like } from "drizzle-orm";

export interface IStorage {
  getVerses(): Promise<Verse[]>;
  createVerse(verse: CreateVerseRequest): Promise<Verse>;
  deleteVerse(id: number): Promise<void>;
  getUnusedVerse(): Promise<Verse | undefined>;
  getUnusedVerses(count?: number): Promise<Verse[]>;
  updateVerse(id: number, updates: Partial<{ reference: string; text: string; usedAt: Date | null }>): Promise<Verse | undefined>;
  markVerseUsed(id: number): Promise<void>;
  markVersesUsed(ids: number[]): Promise<void>;
  getVersesSince(since: Date): Promise<Verse[]>;
  getVerseByReference(reference: string): Promise<Verse | undefined>;

  getSettings(): Promise<Settings>;
  updateSettings(updates: UpdateSettingsRequest): Promise<Settings>;
}

export class DatabaseStorage implements IStorage {
  async getVerses(): Promise<Verse[]> {
    return await db.select().from(verses);
  }

  async createVerse(verse: CreateVerseRequest): Promise<Verse> {
    const [created] = await db.insert(verses).values(verse).returning();
    return created;
  }

  async deleteVerse(id: number): Promise<void> {
    await db.delete(verses).where(eq(verses.id, id));
  }

  async getUnusedVerse(): Promise<Verse | undefined> {
    const [verse] = await db.select().from(verses).where(isNull(verses.usedAt)).limit(1);
    return verse;
  }

  async getUnusedVerses(count = 1): Promise<Verse[]> {
    return await db.select().from(verses).where(isNull(verses.usedAt)).limit(count);
  }

  async updateVerse(id: number, updates: Partial<{ reference: string; text: string; usedAt: Date | null }>): Promise<Verse | undefined> {
    const updatePayload: Partial<{
      reference: string;
      text: string;
      usedAt: Date | null;
    }> = {};

    if (updates.reference !== undefined) {
      updatePayload.reference = updates.reference;
    }
    if (updates.text !== undefined) {
      updatePayload.text = updates.text;
    }
    if (updates.usedAt !== undefined) {
      updatePayload.usedAt = updates.usedAt;
    }

    const [updated] = await db.update(verses)
      .set(updatePayload)
      .where(eq(verses.id, id))
      .returning();

    return updated;
  }

  async markVerseUsed(id: number): Promise<void> {
    await db.update(verses).set({ usedAt: new Date() }).where(eq(verses.id, id));
  }

  async markVersesUsed(ids: number[]): Promise<void> {
    for (const id of ids) {
      await db.update(verses).set({ usedAt: new Date() }).where(eq(verses.id, id));
    }
  }

  async getVersesSince(since: Date): Promise<Verse[]> {
    return await db.select().from(verses)
      .where(gte(verses.usedAt, since));
  }

  async getVerseByReference(reference: string): Promise<Verse | undefined> {
    const [verse] = await db.select().from(verses).where(like(verses.reference, `%${reference}%`)).limit(1);
    return verse;
  }

  async getSettings(): Promise<Settings> {
    const [setting] = await db.select().from(settings).limit(1);
    if (!setting) {
      const [newSetting] = await db.insert(settings).values({
        postTime: "09:00",
        isActive: false
      }).returning();
      return newSetting;
    }
    return setting;
  }

  async updateSettings(updates: UpdateSettingsRequest): Promise<Settings> {
    const current = await this.getSettings();
    const [updated] = await db.update(settings)
      .set(updates)
      .where(eq(settings.id, current.id))
      .returning();
    return updated;
  }
}

export const storage = new DatabaseStorage();
