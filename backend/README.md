# Backend Setup

1. **Deploy to Render.com**:
   - Create a new "Web Service".
   - Connect your repo.
   - Set Build Command: `npm install`
   - Set Start Command: `node index.js`
   - Add Environment Variables:
     - `TELEGRAM_TOKEN`: (Get from @BotFather)
     - `SUPABASE_URL`: (Get from Supabase Settings)
     - `SUPABASE_KEY`: (Get from Supabase Settings -> Service Role / Anon)

2. **Telegram Webhook**:
   - Once deployed, you must tell Telegram where to send messages.
   - Run this in your browser: `https://api.telegram.org/bot<YOUR_TOKEN>/setWebhook?url=https://<YOUR-RENDER-APP>.onrender.com/webhook/<YOUR_TOKEN>`

3. **Supabase Setup**:
   - Go to SQL Editor in Supabase and run:
   ```sql
   create table photos (
     id uuid default gen_random_uuid() primary key,
     telegram_file_id text not null,
     caption text,
     created_at timestamp with time zone default timezone('utc'::text, now()) not null
   );
   ```
