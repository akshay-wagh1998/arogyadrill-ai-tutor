// The hybrid AI tutor. This is where Firebase AI Logic's hybrid inference is called:
// prompts run on the on-device model (Gemini Nano in Chrome) when it is available,
// and fall back to a cloud-hosted Gemini model when it is not.
import {
  getGenerativeModel,
  InferenceMode,
} from "firebase/ai";
import { initFirebase } from "./firebase.js";

const CLOUD_MODEL = "gemini-2.5-flash-lite";

const SYSTEM_PROMPT =
  "You are a patient tutor for community health workers (ASHA and ANM) in India. " +
  "Answer in simple English, short sentences, at most 120 words. Use everyday examples. " +
  "When the question is about a health protocol, stay close to standard government guidance and " +
  "advise the worker to follow their supervisor's instructions for anything urgent.";

export function isOnDeviceAvailable() {
  // Chrome exposes the Prompt API that backs on-device Gemini Nano.
  return typeof window !== "undefined" &&
    typeof window.LanguageModel !== "undefined" &&
    typeof window.LanguageModel.availability === "function";
}

export async function onDeviceStatus() {
  if (!isOnDeviceAvailable()) return "unavailable";
  try {
    const availability = await window.LanguageModel.availability();
    return availability || "unknown";
  } catch {
    return "unknown";
  }
}

export function createTutor() {
  const ai = initFirebase();
  // PREFER_ON_DEVICE: run on the on-device model when the browser has Gemini Nano,
  // otherwise fall back to the cloud-hosted Gemini model automatically.
  return getGenerativeModel(ai, {
    mode: InferenceMode.PREFER_ON_DEVICE,
    inCloudParams: { model: CLOUD_MODEL },
    systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
  });
}

export async function askTutor(model, question, history = []) {
  const contents = [
    ...history.map((turn) => ({
      role: turn.role,
      parts: [{ text: turn.text }],
    })),
    { role: "user", parts: [{ text: question }] },
  ];
  const result = await model.generateContent({ contents });
  return result.response.text();
}
