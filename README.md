# ArogyaDrill AI Tutor

An offline-first study companion for community health workers (ASHA and ANM) in India:
spaced-repetition drills that work with no network, and an AI tutor that answers training
questions using **Firebase AI Logic hybrid inference**.

## How the hybrid inference works

The tutor uses [Firebase AI Logic](https://firebase.google.com/docs/ai-logic) with the
`PREFER_ON_DEVICE` inference mode:

- On Chrome desktop (v139+) the prompt runs on the **on-device model (Gemini Nano)**, so the
  tutor keeps working when the connection is poor or absent.
- When an on-device model is not available, the SDK **falls back automatically to a
  cloud-hosted Gemini model** (`gemini-2.5-flash-lite` by default).

The app shows which path is live in the header badge, so a field worker always knows whether
they are on-device or in the cloud. The core code path lives in
[`src/tutor.js`](src/tutor.js):

```js
import { getAI, getGenerativeModel, GoogleAIBackend, InferenceMode } from "firebase/ai";

const ai = getAI(app, { backend: new GoogleAIBackend() });
const model = getGenerativeModel(ai, {
  mode: InferenceMode.PREFER_ON_DEVICE,
  inCloudParams: { model: "gemini-2.5-flash-lite" },
  systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
});

const result = await model.generateContent({ contents });
```

## Features

- **Daily drills**: small spaced-repetition deck (immunisation, ANC, nutrition) with
  progress saved in `localStorage`. Works fully offline.
- **Ask the tutor**: hybrid-inference chat tuned with a system prompt for health-worker
  training questions, with short, simple answers.
- **Mobile-first UI** with large tap targets, built for low-end phones and field conditions.

## Project setup

```bash
npm install
cp .env.example .env
# Fill .env from Firebase console > Project settings > Your apps > Web app
npm run dev
```

## Firebase project setup

1. Create a Firebase project in the [Firebase console](https://console.firebase.google.com).
2. Register a Web app and copy the config into `.env` (see `.env.example`).
3. In **AI Services > AI Logic**, run the Get started workflow to enable the required APIs
   (Gemini Developer API backend recommended).
4. Add **App Check** and enable token generation; register your web app's debug token while
   developing.
5. Optional: deploy the production build with Firebase Hosting (`npm run build`, then
   `firebase deploy --only hosting`).

## License

[Apache License 2.0](LICENSE)

## Offline reference mode

When no Firebase project is configured (no `.env`) and the browser has no on-device model, the tutor answers a small set of core ASHA/ANM protocol questions from a built-in reference instead of failing. Every answer is marked `[Offline reference]` and the header badge shows `Offline reference mode (built-in answers)`. With a Firebase project configured, the real Firebase AI Logic hybrid inference path is used and the badge shows which path is live.