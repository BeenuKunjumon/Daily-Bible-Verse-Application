import cron from 'node-cron';
import { storage } from './storage';
import { whatsappClient, getWhatsAppStatus } from './whatsapp';
import { generateVerseGif } from './image-generator';

function getMondayOfCurrentWeek(): Date {
    const now = new Date();
    const day = now.getDay(); // 0=Sun,1=Mon,...,6=Sat
    const diff = (day === 0 ? -6 : 1 - day); // days since Monday
    const monday = new Date(now);
    monday.setDate(now.getDate() + diff);
    monday.setHours(0, 0, 0, 0);
    return monday;
}

async function buildWeeklySummary(): Promise<string> {
    const monday = getMondayOfCurrentWeek();
    const weekVerses = await storage.getVersesSince(monday);
    const weekdayVerses = weekVerses.filter(v => {
        if (!v.usedAt) return false;
        const d = new Date(v.usedAt).getDay();
        return d >= 1 && d <= 5; // Mon-Fri only
    });

    if (weekdayVerses.length === 0) {
        return '📖 *Weekly Bible Verse Summary*\n\nNo verses were shared this week yet. Stay tuned!\n\n_Blessings to all!_';
    }

    const lines = weekdayVerses.map((v, i) => `${i + 1}. *${v.reference}*\n_"${v.text.slice(0, 100)}${v.text.length > 100 ? '...' : ''}"_`);
    return `📖 *Weekly Bible Verse Summary*\n\nThis week we reflected on these powerful words:\n\n${lines.join('\n\n')}\n\n_May these verses guide and strengthen you in the week ahead. God bless you all!_ 🙏`;
}

async function buildSaturdayActivity(): Promise<string> {
    const monday = getMondayOfCurrentWeek();
    const weekVerses = await storage.getVersesSince(monday);
    const weekdayVerses = weekVerses.filter(v => {
        if (!v.usedAt) return false;
        const d = new Date(v.usedAt).getDay();
        return d >= 1 && d <= 5;
    });

    if (weekdayVerses.length === 0) {
        return '🎯 *Saturday Bible Activity!*\n\nChallenge yourself this week:\n\n📝 *Reflection Question:* What Bible verse has most impacted your life and why? Share it with us!\n\n_We would love to hear from you!_ 🙏';
    }

    const picked = weekdayVerses[Math.floor(Math.random() * weekdayVerses.length)];
    const wordsInVerse = picked.text.split(' ');
    const blankIdx = Math.floor(wordsInVerse.length / 3);
    const blankWord = wordsInVerse[blankIdx];
    const blankVerse = wordsInVerse.map((w, i) => i === blankIdx ? '______' : w).join(' ');
    const refs = weekdayVerses.map(v => `• ${v.reference}`).join('\n');

    return `🎯 *Saturday Bible Activity!*\n\nThis week we shared:\n${refs}\n\n*Fill in the Blank:*\n_"${blankVerse}"_\n\n👉 *What is the missing word?* Reply with your answer!\n\n_Hint: It's from ${picked.reference}_\n\n🙏 Have a blessed Saturday!`;
}

export async function setupCronJobs() {
    // Run every minute to check if it's time to post
    cron.schedule('* * * * *', async () => {
        try {
            const settings = await storage.getSettings();
            if (!settings.isActive || !settings.groupId || !settings.postTime) return;

            const now = new Date();
            const currentHour = now.getHours().toString().padStart(2, '0');
            const currentMinute = now.getMinutes().toString().padStart(2, '0');
            const currentTimeStr = `${currentHour}:${currentMinute}`;

            if (currentTimeStr !== settings.postTime) return;

            const status = getWhatsAppStatus();
            if (status.status !== 'connected') {
                console.log("Scheduled time reached but WhatsApp is not connected.");
                return;
            }

            const dayOfWeek = now.getDay(); // 0=Sun, 1=Mon, ..., 6=Sat

            if (dayOfWeek === 0) {
                // Sunday: Send weekly summary
                console.log("Sunday: Sending weekly summary...");
                const summary = await buildWeeklySummary();
                await whatsappClient.sendMessage(settings.groupId, summary);
                console.log("Weekly summary sent!");

            } else if (dayOfWeek === 6) {
                // Saturday: Send creative quiz activity
                console.log("Saturday: Sending creative activity...");
                const activity = await buildSaturdayActivity();
                await whatsappClient.sendMessage(settings.groupId, activity);
                console.log("Saturday activity sent!");

            } else {
                // Monday-Friday: Send verses as a combined image file
                const verses = await storage.getUnusedVerses(2);
                if (verses.length === 0) {
                    console.log("No unused verses available to post.");
                    await whatsappClient.sendMessage(settings.groupId, "📖 We have shared all our verses! More coming soon. God bless you! 🙏");
                    return;
                }

                console.log(`Generating GIF for verses ${verses.map((v) => v.reference).join(' and ')}...`);
                const media = await generateVerseGif(verses.map((verse, index) => ({
                    text: verse.text,
                    reference: verse.reference,
                    label: index === 0 ? 'Junior' : 'Senior',
                })));

                console.log(`Sending to group ${settings.groupId}...`);
                await whatsappClient.sendMessage(settings.groupId, media);

                await storage.markVersesUsed(verses.map((verse) => verse.id));
                console.log(`Successfully posted verses ${verses.map((v) => v.reference).join(' and ')}`);
            }
        } catch (error) {
            console.error("Error in cron job:", error);
        }
    });
}
