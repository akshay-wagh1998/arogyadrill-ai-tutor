// The hybrid AI tutor. This is where Firebase AI Logic's hybrid inference is called:
// prompts run on the on-device model (Gemini Nano in Chrome) when it is available,
// and fall back to a cloud-hosted Gemini model when it is not.
// If no Firebase project is configured and the browser has no on-device model,
// the tutor answers from a small built-in offline reference instead, with every
// answer clearly marked, so the app stays useful in the field.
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

// Built-in offline reference for a handful of core ASHA/ANM protocol questions.
// These are general government-guidance summaries, not medical advice; the app
// always tells the worker to follow their supervisor for anything urgent.
const OFFLINE_ANSWERS = [
  {
    keys: ["hpv"],
    a: "Under the 2-dose HPV schedule, the second dose is given 6 months after the first, with girls aged 9-14 years as the priority group. Record both doses in the register and remind the family before the second visit.",
  },
  {
    keys: ["immunisation", "immunization", "vaccine schedule", "bcg", "opv", "pentavalent", "mr vaccine", "rotavirus"],
    a: "Key routine schedule (India): BCG and OPV-0 at birth; OPV 1-3, Pentavalent, rotavirus and fIPV at 6, 10 and 14 weeks; MR at 9-12 months with a second dose at 16-24 months; DPT boosters at 5 and 10 years. Follow the latest immunisation card for State-level updates.",
  },
  {
    keys: ["anc", "antenatal", "pregnancy visit", "pregnancy check"],
    a: "Register the pregnancy within 12 weeks. Ensure at least four ANC check-ups: first within 12 weeks, second 14-26 weeks, third 28-34 weeks, fourth 36 weeks onwards. Give IFA and calcium as advised and track every visit in the MCP card.",
  },
  {
    keys: ["danger sign", "bleeding", "emergency", "refer", "convulsion"],
    a: "Any of these needs immediate referral: bleeding, severe headache with blurred vision, convulsions, high fever, severe abdominal pain, swelling of face and hands, or reduced fetal movement. Arrange transport and inform your ANM or medical officer at once.",
  },
  {
    keys: ["tb", "cough"],
    a: "A cough lasting 2 weeks or more, fever, night sweats or weight loss should be screened for TB. Send the person to the nearest designated TB centre for sputum testing. TB diagnosis and treatment are free at government facilities.",
  },
  {
    keys: ["breastfeed", "feeding", "nutrition", "complementary"],
    a: "Start breastfeeding within one hour of birth, give only breast milk for the first 6 months, then start complementary feeding at 6 months while continuing breastfeeding up to 2 years. Watch growth at every visit and refer severe undernutrition.",
  },
  {
    keys: ["diarrhoea", "diarrhea", "ors", "dehydration"],
    a: "For diarrhoea, give low-osmolarity ORS after every loose stool and zinc for 14 days. Keep feeding. Refer at once if there are sunken eyes, the child cannot drink, there is blood in the stool, or the child is lethargic.",
  },
  {
    keys: ["contraception", "family planning", "spacing"],
    a: "Counselling covers spacing methods (condoms, OCPs, Cu-IUD, injectables) and limiting methods, always respecting informed choice and confidentiality. Referral services are available at the nearest PHC or CHC.",
  },
  {
    keys: ["malaria", "fever"],
    a: "For fever, test for malaria with an RDT in endemic areas. Treat positive cases per the national drug policy and refer severe cases. Advise sleeping under a bed net, especially during transmission season.",
  },
  {
    keys: ["anaemia", "anemia", "ifa"],
    a: "Screen for anaemia: check haemoglobin where available and look for pallor. Give IFA tablets per protocol, counsel on iron-rich foods, and refer haemoglobin below 7 g/dL.",
  },
];

const OFFLINE_FALLBACK =
  "I don't have this in the built-in offline reference. With a Firebase project configured, the AI tutor answers it through Firebase AI Logic's hybrid inference; otherwise please check with your ANM or supervisor.";

export function offlineAnswer(question) {
  const q = question.toLowerCase();
  const hit = OFFLINE_ANSWERS.find((e) => e.keys.some((k) => q.includes(k)));
  return hit ? "[Offline reference] " + hit.a : "[Offline reference] " + OFFLINE_FALLBACK;
}

export function createTutor() {
  // PREFER_ON_DEVICE: run on the on-device model when the browser has Gemini Nano,
  // otherwise fall back to the cloud-hosted Gemini model automatically.
  // Without a Firebase project configured (and no on-device model), return the
  // clearly-labelled built-in offline reference instead of failing.
  try {
    const ai = initFirebase();
    const model = getGenerativeModel(ai, {
      mode: InferenceMode.PREFER_ON_DEVICE,
      inCloudParams: { model: CLOUD_MODEL },
      systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
    });
    return { kind: "firebase", model };
  } catch {
    return { kind: "offline" };
  }
}

export function isOfflineTutor(tutor) {
  return tutor && tutor.kind === "offline";
}

export async function askTutor(tutor, question, history = []) {
  if (isOfflineTutor(tutor)) return offlineAnswer(question);
  const contents = [
    ...history.map((turn) => ({
      role: turn.role,
      parts: [{ text: turn.text }],
    })),
    { role: "user", parts: [{ text: question }] },
  ];
  const result = await tutor.model.generateContent({ contents });
  return result.response.text();
}
