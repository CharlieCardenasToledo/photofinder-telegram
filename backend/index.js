require('dotenv').config();
const express = require('express');
const cors = require('cors');
const TelegramBot = require('node-telegram-bot-api');
const { createClient } = require('@supabase/supabase-js');
const axios = require('axios');

// Config
const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 3000;
const TELEGRAM_TOKEN = process.env.TELEGRAM_TOKEN;
const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_KEY = process.env.SUPABASE_KEY;

// Init Clients
// Use Polling for local dev (simpler), Webhook for Prod
const isProduction = process.env.NODE_ENV === 'production';
const bot = new TelegramBot(TELEGRAM_TOKEN, { polling: !isProduction });
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

// Shared Logic to Save Photo
async function handleNewPhoto(message) {
    try {
        if (message && message.photo) {
            const largestPhoto = message.photo[message.photo.length - 1]; // Best quality
            const fileId = largestPhoto.file_id;
            const caption = message.caption || '';

            console.log(`📸 New Photo received: ${fileId}`);

            // Save to Supabase
            const { data, error } = await supabase
                .from('photos')
                .insert([
                    { telegram_file_id: fileId, caption: caption }
                ]);

            if (error) {
                console.error('Supabase Error:', error);
            } else {
                console.log('✅ Saved to DB');
            }
        }
    } catch (err) {
        console.error('Handler Error:', err);
    }
}

// Routes

/**
 * GET /health
 */
app.get('/health', (req, res) => {
    res.json({ status: 'ok', mode: isProduction ? 'webhook' : 'polling' });
});

/**
 * POST /webhook (Production)
 */
app.post(`/webhook/${TELEGRAM_TOKEN}`, async (req, res) => {
    await handleNewPhoto(req.body.message);
    res.sendStatus(200);
});

// Polling Handler (Local Development)
if (!isProduction) {
    bot.on('photo', (msg) => {
        handleNewPhoto(msg);
    });
    console.log('🤖 Bot started in Polling mode (Local Dev)');
}

/**
 * GET /api/photos
 * Returns list of photos from Supabase
 */
app.get('/api/photos', async (req, res) => {
    const { data, error } = await supabase
        .from('photos')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50); // Limit for demo

    if (error) return res.status(500).json({ error: error.message });
    res.json(data);
});

/**
 * GET /api/image/:file_id
 * Proxies the real image DATA from Telegram (bypasses CORS)
 */
app.get('/api/image/:file_id', async (req, res) => {
    try {
        const fileId = req.params.file_id;
        // Ask Telegram for the direct download link
        const fileLink = await bot.getFileLink(fileId);

        // Stream the image data to the client
        const response = await axios({
            url: fileLink,
            method: 'GET',
            responseType: 'stream'
        });

        res.setHeader('Content-Type', 'image/jpeg');
        response.data.pipe(res);

    } catch (err) {
        console.error('Image Proxy Error:', err);
        res.status(500).send('Error fetching image');
    }
});

// Start Server
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
