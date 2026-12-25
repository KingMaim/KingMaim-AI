# KingMaim AI · NDY-OS

KingMaim AI is the preinstalled AI assistant inside NDY-OS, a browser-based virtual desktop built with Next.js. The assistant uses Puter.js for AI access and Supabase for optional accounts and private chat history.

## What is included

- NDY-OS desktop interface with a Start menu, taskbar, movable app windows, and responsive mobile layout
- KingMaim AI chat powered by Puter.js and the Perplexity Sonar model
- Optional Supabase email/password accounts and private conversation history
- Virtual File Explorer, NDY Browser launcher, Settings, Notepad, Photos, Media Player, and Recycle Bin interface

**Important:** NDY-OS is a web app that simulates a desktop environment. It is not a replacement for Windows/macOS and cannot run native PC programs or freely access the computer's physical files. Some included system apps are currently interface prototypes.

## Requirements

- Node.js 20.9 or newer
- npm
- A modern browser
- A Supabase project (only needed for sign-in and saved chat history)

Puter.js does not require you to create or store a Perplexity API key. When you first send a message, Puter may ask you to sign in and may apply its user-pays usage model.

## Start it on your computer

1. Install Node.js from https://nodejs.org/ (choose the LTS release).
2. Open a terminal (PowerShell on Windows, Terminal on macOS, or your Linux terminal).
3. Clone the repository and enter its folder:

   ```bash
   git clone https://github.com/KingMaim/KingMaim-AI.git
   cd KingMaim-AI
   ```

4. Install the app packages:

   ```bash
   npm install
   ```

5. Configure Supabase. Copy `.env.example` to `.env.local` and fill in your Supabase project URL and anon/publishable key:

   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_OR_PUBLISHABLE_KEY
   ```

   You can find these in your Supabase project's API settings. These are browser-side public values; **never** put a Supabase service-role key in this file.

6. In the Supabase Dashboard, open **SQL Editor** and run the SQL in `supabase/schema.sql`. This creates the chat tables and user-only security policies.
7. In Supabase **Authentication → URL Configuration**, set your local site URL to `http://localhost:3000`. Adjust email confirmation settings to your preference.
8. Start NDY-OS:

   ```bash
   npm run dev
   ```

9. Open http://localhost:3000 in your browser. The NDY-OS desktop loads; open **KingMaim-AI** from the desktop or Start menu.

### If you are using Android only

The development server needs to run on a computer or hosted development environment. For a simple phone-only setup, deploy the repository to a hosting service such as Vercel (see below), then open the deployed website in Chrome. You can use Chrome's **Add to Home screen** option to make it feel app-like.

## Production deployment on Render

The connected production service is deployed from the `main` branch at:

https://kingmaim-ai.onrender.com

Render is configured to build with `npm install && npm run build` and start with `npm start`. The service uses these public browser environment variables:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

In Supabase **Authentication → URL Configuration**, set the Site URL to `https://kingmaim-ai.onrender.com` and add that URL to the allowed Redirect URLs. For local development, add `http://localhost:3000` as an additional redirect URL.

Render's free web-service plan can spin down after inactivity; the first request after sleep may take longer while the service wakes.

Do not add a Perplexity API key or a Supabase service-role key to the frontend environment.

## Useful commands

- `npm run dev` — start the local development server
- `npm run lint` — run ESLint
- `npm run build` — create a production build
- `npm start` — serve the production build (after `npm run build`)

## NICK'OTINE-SYNTH

The NDY-OS launcher includes a browser-based Web Audio sound lab with dual detuned oscillators, selectable basic waveforms, filter controls, ADSR amplitude controls, convolution reverb, QWERTY/touch keyboard input, and JSON preset export.

A separate native JUCE project lives in `native/NICKOTINE-SYNTH` and targets VST3 plus a standalone desktop app. The current native engine is an early playable foundation with 16-voice MIDI input, two detuned oscillators, waveform selection, filter controls, ADSR-style amplitude shaping, and host state serialization. It is not yet a full Vital-style wavetable instrument; wavetable frame editing, modulation routing, mature effects, oversampling, and preset management remain future engineering work.

The native GitHub Actions workflow builds Windows, macOS, and Linux artifacts. Only distribute a platform build after its workflow job completes successfully and the artifact has been tested on that platform.

## Android package

The Android project is a WebView wrapper that loads the hosted NDY-OS web application. It is not a fully native implementation of the desktop environment. The APK workflow creates a debug APK artifact; a signed release APK/AAB and Play Store release process are separate steps.

## Current limitations / next milestones

The virtual desktop and app windows are implemented, but File Explorer, Photos, Media Player, Recycle Bin, and parts of Settings are still front-end prototypes rather than full operating-system services. Notepad content is currently temporary and does not persist after its window is closed or the page reloads. The browser launcher opens a site in a new browser tab rather than embedding a full browser.

Next work: persistent virtual files and settings, richer app functionality, research citations, voice and file workflows, end-to-end browser testing, and signed Android distribution.
