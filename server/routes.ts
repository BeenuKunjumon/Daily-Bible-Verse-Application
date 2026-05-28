import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import { whatsappClient, getWhatsAppStatus, getWhatsAppGroups, startWhatsAppClient } from "./whatsapp";
import { setupCronJobs } from "./cron";
import { generateVerseImage, generatePreviewPng } from "./image-generator";

async function seedVerses() {
  const existingVerses = await storage.getVerses();
  if (existingVerses.length > 0) {
    return; // Already seeded
  }

  const versesToSeed = [
    { reference: "Revelation 22:13", text: "I am the Alpha and the Omega, the first and the last, the beginning and the end." },
    { reference: "2 Corinthians 13:13", text: "The grace of the Lord Jesus Christ, the love of God, and the communion of the Holy Spirit be with all of you." },
    { reference: "Hebrews 3:4", text: "For every house is built by someone, but the builder of all things is God." },
    { reference: "1 John 2:23", text: "No one who denies the Son has the Father; everyone who confesses the Son has the Father also." },
    { reference: "Colossians 1:17", text: "He himself is before all things, and in him all things hold together." },
    { reference: "1 Corinthians 15:14", text: "And if Christ has not been raised, then our proclamation has been in vain and your faith has been in vain." },
    { reference: "John 5:21", text: "Indeed, just as the Father raises the dead and gives them life, so also the Son gives life to whomever he wishes." },
    { reference: "John 6:48", text: "I am the bread of life." },
    { reference: "John 6:56", text: "Those who eat my flesh and drink my blood abide in me, and I in them." },
    { reference: "John 6:57", text: "Just as the living Father sent me, and I live because of the Father, so whoever eats me will live because of me." },
    { reference: "John 14:6", text: "Jesus said to him, \"I am the way, and the truth, and the life. No one comes to the Father except through me.\"" },
    { reference: "Acts 10:43", text: "All the prophets testify about him that everyone who believes in him receives forgiveness of sins through his name." },
    { reference: "John 1:1", text: "In the beginning was the Word, and the Word was with God, and the Word was God." },
    { reference: "John 1:17", text: "The law indeed was given through Moses; grace and truth came through Jesus Christ." },
    { reference: "Matthew 10:40", text: "Whoever welcomes you welcomes me, and whoever welcomes me welcomes the one who sent me." },
    { reference: "John 1:3", text: "All things came into being through him, and without him not one thing came into being." },
    { reference: "Jude 1:20", text: "But you, beloved, build yourselves up on your most holy faith; pray in the Holy Spirit;" },
    { reference: "2 Timothy 1:7", text: "For God did not give us a spirit of cowardice, but rather a spirit of power and of love and of self-discipline." },
    { reference: "Galatians 5:22", text: "By contrast, the fruit of the Spirit is love, joy, peace, patience, kindness, generosity, faithfulness," },
    { reference: "Ephesians 4:30", text: "And do not grieve the Holy Spirit of God, with which you were marked with a seal for the day of redemption." },
    { reference: "Philippians 2:13", text: "For it is God who is at work in you, enabling you both to will and to work for his good pleasure." },
    { reference: "1 Corinthians 3:16", text: "Do you not know that you are God's temple and that God's Spirit dwells in you?" },
    { reference: "1 Corinthians 2:12", text: "Now we have received not the spirit of the world, but the Spirit that is from God, so that we may understand the gifts bestowed on us by God." },
    { reference: "Romans 8:9", text: "But you are not in the flesh; you are in the Spirit, since the Spirit of God dwells in you. Anyone who does not have the Spirit of Christ does not belong to him." },
    { reference: "John 16:8", text: "And when he comes, he will prove the world wrong about sin and righteousness and judgment:" },
    { reference: "Luke 12:10", text: "And everyone who speaks a word against the Son of Man will be forgiven; but whoever blasphemes against the Holy Spirit will not be forgiven." },
    { reference: "1 Corinthians 3:7", text: "So neither the one who plants nor the one who waters is anything, but only God who gives the growth." },
    { reference: "Lamentations 5:19", text: "But you, O LORD, reign forever; your throne endures to all generations." },
    { reference: "Wisdom of Solomon 1:7", text: "Because the spirit of the Lord has filled the world, and that which holds all things together knows what is said," },
    { reference: "Jeremiah 10:6", text: "There is none like you, O LORD; you are great, and your name is great in might." },
    { reference: "Habakkuk 2:14", text: "But the earth will be filled with the knowledge of the glory of the LORD, as the waters cover the sea." },
    { reference: "Psalm 135:6", text: "Whatever the LORD pleases he does, in heaven and on earth, in the seas and all deeps." },
    { reference: "Psalm 102:25", text: "Long ago you laid the foundation of the earth, and the heavens are the work of your hands." },
    { reference: "Psalm 89:11", text: "The heavens are yours, the earth also is yours; the world and all that is in it — you have founded them." },
    { reference: "Psalm 24:1", text: "The earth is the LORD's and all that is in it, the world, and those who live in it;" },
    { reference: "Psalm 19:1", text: "The heavens are telling the glory of God; and the firmament proclaims his handiwork." },
    { reference: "Psalm 19:7", text: "The law of the LORD is perfect, reviving the soul; the decrees of the LORD are sure, making wise the simple;" },
    { reference: "Luke 16:17", text: "But it is easier for heaven and earth to pass away, than for one stroke of a letter in the law to be dropped." },
    { reference: "Psalm 32:8", text: "I will instruct you and teach you the way you should go; I will counsel you with my eye upon you." },
    { reference: "2 Peter 1:21", text: "Because no prophecy ever came by human will, but men and women moved by the Holy Spirit spoke from God." },
    { reference: "Psalm 18:30", text: "This God - his way is perfect; the promise of the LORD proves true; he is a shield for all who take refuge in him." },
    { reference: "Proverbs 28:4", text: "Those who forsake the law praise the wicked, but those who keep the law struggle against them." },
    { reference: "Deuteronomy 28:13", text: "The LORD will make you the head, and not the tail; you shall be only at the top, and not at the bottom if you obey the commandments of the LORD your God." },
    { reference: "Proverbs 6:23", text: "For the commandment is a lamp and the teaching a light, and the reproofs of discipline are the way of life," },
    { reference: "Psalm 27:11", text: "Teach me your way, O LORD, and lead me on a level path because of my enemies." },
    { reference: "Psalm 12:6", text: "The promises of the LORD are promises that are pure, silver refined in a furnace on the ground, purified seven times." },
    { reference: "Proverbs 21:2", text: "All deeds are right in the sight of the doer, but the LORD weighs the heart." },
    { reference: "Psalm 119:165", text: "Great peace have those who love your law; nothing can make them stumble." },
    { reference: "Psalm 119:105", text: "Your word is a lamp to my feet and a light to my path." },
    { reference: "Psalm 119:9", text: "How can young people keep their way pure? By guarding it according to your word." },
    { reference: "Psalm 119:1", text: "Happy are those whose way is blameless, who walk in the law of the LORD." },
    { reference: "Luke 10:2", text: "He said to them, \"The harvest is plentiful, but the laborers are few; therefore ask the Lord of the harvest to send out laborers into his harvest.\"" },
    { reference: "Mark 13:31", text: "Heaven and earth will pass away, but my words will not pass away." },
    { reference: "1 Corinthians 1:18", text: "For the message about the cross is foolishness to those who are perishing, but to us who are being saved it is the power of God." },
    { reference: "Galatians 1:8", text: "But even if we or an angel from heaven should proclaim to you a gospel contrary to what we proclaimed to you, let that one be accursed!" },
    { reference: "Amos 8:11", text: "The time is surely coming, says the Lord GOD, when I will send a famine on the land; not a famine of bread, or a thirst for water, but of hearing the words of the LORD." },
    { reference: "Sirach 3:20", text: "For great is the might of the Lord; but by the humble he is glorified." },
    { reference: "Isaiah 53:6", text: "All we like sheep have gone astray; we have all turned to our own way, and the LORD has laid on him the iniquity of us all." },
    { reference: "Isaiah 53:5", text: "But he was wounded for our transgressions, crushed for our iniquities; upon him was the punishment that made us whole, and by his bruises we are healed." },
    { reference: "Deuteronomy 4:31", text: "Because the LORD your God is a merciful God, he will neither abandon you nor destroy you; he will not forget the covenant with your ancestors that he swore to them." },
    { reference: "Colossians 1:13", text: "He has rescued us from the power of darkness and transferred us into the kingdom of his beloved Son," },
    { reference: "John 3:17", text: "Indeed, God did not send the Son into the world to condemn the world, but in order that the world might be saved through him." },
    { reference: "Romans 5:8", text: "But God proves his love for us in that while we still were sinners Christ died for us." },
    { reference: "Psalm 130:3", text: "If you, O LORD, should mark iniquities, Lord, who could stand?" },
    { reference: "Isaiah 55:7", text: "Let the wicked forsake their way, and the unrighteous their thoughts; let them return to the LORD, that he may have mercy on them, and to our God, for he will abundantly pardon." },
    { reference: "1 John 1:9", text: "If we confess our sins, he who is faithful and just will forgive us our sins and cleanse us from all unrighteousness." },
    { reference: "Psalm 103:14", text: "For he knows how we were made; he remembers that we are dust." },
    { reference: "Romans 9:16", text: "So it depends not on human will or exertion, but on God who shows mercy." },
    { reference: "Psalm 103:13", text: "As a father has compassion for his children, so the LORD has compassion for those who fear him." },
    { reference: "Lamentations 3:22", text: "The steadfast love of the LORD never ceases, his mercies never come to an end;" },
    { reference: "Psalm 103:10", text: "He does not deal with us according to our sins, nor repay us according to our iniquities." },
    { reference: "Psalm 100:5", text: "For the LORD is good; his steadfast love endures forever, and his faithfulness to all generations." },
    { reference: "Wisdom of Solomon 15:1", text: "But you, our God, are kind and true, patient, and ruling all things in mercy." },
    { reference: "2 Corinthians 5:21", text: "For our sake he made him to be sin who knew no sin, so that in him we might become the righteousness of God." },
    { reference: "Psalm 25:8", text: "Good and upright is the LORD; therefore he instructs sinners in the way." },
    { reference: "Tobit 13:5", text: "He will afflict you for your iniquities, but he will again show mercy on all of you. He will gather you from all the nations among whom you have been scattered." },
  ];

  for (const verse of versesToSeed) {
    await storage.createVerse(verse);
  }

  console.log(`Seeded ${versesToSeed.length} Bible verses`);
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Seed verses on startup
  await seedVerses().catch(console.error);

  // start whatsapp client in background
  startWhatsAppClient().catch(console.error);

  // setup cron jobs for posting
  setupCronJobs().catch(console.error);

  app.get(api.verses.list.path, async (req, res) => {
    const verses = await storage.getVerses();
    res.json(verses);
  });

  app.post(api.verses.create.path, async (req, res) => {
    try {
      const input = api.verses.create.input.parse(req.body);
      const verse = await storage.createVerse(input);
      res.status(201).json(verse);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      throw err;
    }
  });

  app.delete(api.verses.delete.path, async (req, res) => {
    try {
      await storage.deleteVerse(Number(req.params.id));
      res.status(204).send();
    } catch (err) {
      res.status(500).json({ message: "Failed to delete verse" });
    }
  });

  app.put(api.verses.update.path, async (req, res) => {
    try {
      const input = api.verses.update.input.parse(req.body);
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ message: "Invalid verse id" });
      }

      const updates: Partial<{ reference: string; text: string; usedAt: Date | null }> = {};
      if (input.reference !== undefined) updates.reference = input.reference;
      if (input.text !== undefined) updates.text = input.text;
      if (input.usedAt !== undefined) {
        updates.usedAt = input.usedAt === null ? null : new Date(input.usedAt);
      }

      const updatedVerse = await storage.updateVerse(id, updates);
      if (!updatedVerse) {
        return res.status(404).json({ message: "Verse not found" });
      }

      res.json(updatedVerse);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      console.error("Error updating verse:", err);
      res.status(500).json({ message: "Failed to update verse" });
    }
  });

  app.get(api.settings.get.path, async (req, res) => {
    const currentSettings = await storage.getSettings();
    res.json(currentSettings);
  });

  app.put(api.settings.update.path, async (req, res) => {
    try {
      const input = api.settings.update.input.parse(req.body);
      const updated = await storage.updateSettings(input);
      res.json(updated);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      throw err;
    }
  });

  app.get(api.whatsapp.status.path, async (req, res) => {
    const status = getWhatsAppStatus();
    res.json(status);
  });

  app.get(api.whatsapp.groups.path, async (req, res) => {
    try {
      const groups = await getWhatsAppGroups();
      res.json(groups);
    } catch (err) {
      res.status(500).json({ message: "Failed to get groups or client not connected" });
    }
  });

  app.post(api.send.sendVerse.path, async (req, res) => {
    try {
      const input = api.send.sendVerse.input.parse(req.body);
      let verses = input.verses?.slice(0, 2) ?? [];

      if (verses.length === 0) {
        const unused = await storage.getUnusedVerses(2);
        if (unused.length === 0) {
          return res.status(400).json({
            success: false,
            message: "No unused verses available. All verses have been sent.",
          });
        }
        verses = unused.map((verse, index) => ({
          id: verse.id,
          text: verse.text,
          reference: verse.reference,
          label: index === 0 ? 'Juniors' : 'Seniors',
        }));
      }

      const media = await generateVerseImage(verses);
      await whatsappClient.sendMessage(input.groupId, media);

      const idsToMark = verses
        .map((verse) => Number(verse.id))
        .filter((id) => Number.isInteger(id));

      if (idsToMark.length > 0) {
        // Archive the sent verses by marking them as used so the active queue count updates correctly.
        await storage.markVersesUsed(idsToMark);
      }

      res.json({
        success: true,
        message: "Verse sent successfully",
        verseReferences: verses.map((verse) => verse.reference),
      });
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      console.error("Error sending verse:", err);
      res.status(500).json({
        success: false,
        message: "Failed to send verse",
      });
    }
  });

  app.post(api.send.preview.path, async (req, res) => {
    try {
      const input = api.send.preview.input.parse(req.body ?? {});
      let verses = input?.verses?.slice(0, 2) ?? [];

      if (verses.length === 0) {
        const unused = await storage.getUnusedVerses(2);
        if (unused.length === 0) {
          return res.status(400).json({ message: "No unused verses available." });
        }
        verses = unused.map((verse, index) => ({
          id: verse.id,
          text: verse.text,
          reference: verse.reference,
          label: index === 0 ? 'Juniors' : 'Seniors',
        }));
      } else if (verses.length === 2) {
        verses = verses.map((verse, index) => ({
          ...verse,
          label: verse.label ?? (index === 0 ? 'Juniors' : 'Seniors'),
        }));
      }

      const imageDataUrl = await generatePreviewPng(verses);
      // ensure JSON response for preview
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.json({ verses, imageDataUrl });
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      console.error("Error generating preview:", err);
      res.status(500).json({ message: "Failed to generate preview" });
    }
  });

  // Fallback for any unmatched API routes — return JSON 404 instead of HTML
  app.use('/api', (_req, res) => {
    res.status(404).json({ message: 'API route not found' });
  });

  return httpServer;
}
