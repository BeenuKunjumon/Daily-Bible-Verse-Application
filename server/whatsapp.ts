import pkg from 'whatsapp-web.js';
const { Client, LocalAuth, MessageMedia } = pkg;
import qrcode from 'qrcode';
import { execSync } from 'child_process';
import * as fs from 'fs';

function findSystemChromium(): string | undefined {
    const candidates = [
        '/run/current-system/sw/bin/chromium',
        '/usr/bin/chromium',
        '/usr/bin/chromium-browser',
        '/usr/bin/google-chrome',
        '/usr/bin/google-chrome-stable',
    ];
    for (const p of candidates) {
        try {
            execSync(`test -x "${p}"`, { stdio: 'ignore' });
            console.log(`Using system Chromium at: ${p}`);
            return p;
        } catch {}
    }
    try {
        const which = execSync('which chromium || which chromium-browser || which google-chrome', {
            encoding: 'utf-8',
            stdio: ['ignore', 'pipe', 'ignore']
        }).trim();
        if (which) {
            console.log(`Found Chromium via which: ${which}`);
            return which;
        }
    } catch {}
    console.log('No system Chromium found — puppeteer will try its bundled version.');
    return undefined;
}

const executablePath = findSystemChromium();

function clearChromiumLocks(authPath: string = '.wwebjs_auth') {
    // Remove stale lock files from previous runs to prevent "profile in use" errors
    const lockPatterns = [
        `${authPath}/session/SingletonLock`,
        `${authPath}/session/SingletonCookie`,
        `${authPath}/session/SingletonSocket`,
        `${authPath}/session/Default/SingletonLock`,
        `${authPath}/session-*/SingletonLock`,
    ];
    for (const lockFile of lockPatterns) {
        try {
            if (fs.existsSync(lockFile)) {
                fs.unlinkSync(lockFile);
                console.log(`Removed stale lock file: ${lockFile}`);
            }
        } catch {}
    }
    // Also glob for any session subdirectories
    try {
        const sessionDirs = fs.readdirSync(authPath);
        for (const dir of sessionDirs) {
            const singleton = `${authPath}/${dir}/SingletonLock`;
            if (fs.existsSync(singleton)) {
                fs.unlinkSync(singleton);
                console.log(`Removed stale lock: ${singleton}`);
            }
        }
    } catch {}
}

clearChromiumLocks();

export const whatsappClient = new Client({
    authStrategy: new LocalAuth({ dataPath: '.wwebjs_auth' }),
    puppeteer: {
        executablePath,
        args: [
            '--no-sandbox',
            '--disable-setuid-sandbox',
            '--disable-dev-shm-usage',
            '--disable-accelerated-2d-canvas',
            '--no-first-run',
            '--disable-gpu',
            '--disable-software-rasterizer',
            '--disable-extensions',
            '--disable-background-networking',
            '--disable-default-apps',
            '--mute-audio',
        ]
    }
});

let currentStatus: 'disconnected' | 'qr' | 'connected' = 'disconnected';
let currentQrCode: string | undefined = undefined;

export async function startWhatsAppClient() {
    whatsappClient.on('qr', async (qr) => {
        currentStatus = 'qr';
        try {
            currentQrCode = await qrcode.toDataURL(qr);
            console.log('QR Code received, please scan it to connect.');
        } catch (err) {
            console.error('Failed to generate QR code data URL', err);
        }
    });

    whatsappClient.on('ready', () => {
        currentStatus = 'connected';
        currentQrCode = undefined;
        console.log('WhatsApp Client is ready!');
    });

    whatsappClient.on('disconnected', () => {
        currentStatus = 'disconnected';
        currentQrCode = undefined;
        console.log('WhatsApp Client disconnected!');
    });

    whatsappClient.on('authenticated', () => {
        console.log('WhatsApp Client authenticated!');
    });

    try {
        console.log("Initializing WhatsApp client...");
        await whatsappClient.initialize();
    } catch (error) {
        console.error("Failed to initialize WhatsApp client", error);
    }
}

export function getWhatsAppStatus() {
    return {
        status: currentStatus,
        qrCode: currentQrCode
    };
}

export async function getWhatsAppGroups() {
    if (currentStatus !== 'connected') {
        throw new Error('WhatsApp client not connected');
    }
    
    try {
        const timeoutMs = 15000;
        const timeoutPromise = new Promise((_, reject) => 
            setTimeout(() => reject(new Error(`Timeout fetching groups after ${timeoutMs}ms`)), timeoutMs)
        );
        const chatsPromise = whatsappClient.getChats();
        const chats = await Promise.race([chatsPromise, timeoutPromise]) as any[];
        const groups = chats.filter((chat: any) => chat.isGroup);

        console.log(`WhatsApp getChats returned ${chats.length} chats, ${groups.length} groups`);
        if (groups.length > 0) {
            console.log(`WhatsApp groups: ${groups.slice(0, 5).map((group: any) => group.name).join(', ')}`);
        }

        return groups.map((group: any) => ({
            id: group.id._serialized,
            name: group.name
        }));
    } catch (error) {
        console.error('Error fetching groups:', error);
        return [];
    }
}
