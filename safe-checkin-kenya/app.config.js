const path = require('path');
const appJson = require('./app.json');

// Load .env so Vonage vars are in process.env when this config is evaluated
// `override: true` is important here because Expo may have already loaded/expanded env vars
// (dotenv-expand can treat `$FOO` inside secrets as a variable reference).
require('dotenv').config({ path: path.join(__dirname, '.env'), override: true });

module.exports = {
  expo: {
    ...appJson.expo,
    extra: {
      VONAGE_API_KEY: process.env.VONAGE_API_KEY ?? '',
      VONAGE_API_SECRET: process.env.VONAGE_API_SECRET ?? '',
      SUPABASE_URL: process.env.SUPABASE_URL ?? 'https://uixdgeszjjzpbxkjrwwg.supabase.co',
      SUPABASE_ANON_KEY: process.env.SUPABASE_ANON_KEY ?? '',
    },
    plugins: [
      [
        'expo-notifications',
        {
          icon: './assets/icon.png',
          color: '#0D9488',
          sounds: [],
          defaultChannelId: 'default',
        },
      ],
    ],
  },
};
