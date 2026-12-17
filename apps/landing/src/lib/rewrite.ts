export interface SamplePrompt {
  id: string;
  label: string;
  messy: string;
  clean: string;
}

export const SAMPLE_PROMPTS: SamplePrompt[] = [
  {
    id: "bug",
    label: "Bug report",
    messy:
      "ok so um my react app keeps like rerendering forever?? when i type in the search box, its basically using useEffect and setState i think. sorry idk whats wrong, can u just fix it pls and explain kinda briefly lol",
    clean:
      "My React app re-renders endlessly when I type in the search box. The component uses useEffect and setState. Find the cause, fix it, and briefly explain what went wrong.",
  },
  {
    id: "trip",
    label: "Trip plan",
    messy:
      "hey so me and 2 friends going to lisbon in march, like 4 days?? we like food and walking not museums really. budget kinda tight maybe 80 euro a day each idk. make a plan or whatever thx",
    clean:
      "Plan a four-day March trip to Lisbon for three friends who prefer food and walking over museums. Keep it to about €80 per person per day, and lay it out day by day.",
  },
  {
    id: "letter",
    label: "Cover letter",
    messy:
      "need help w cover letter for junior data analyst job, i did a bootcamp + some sql + python stuff, basically no real job exp yet but did a project on bike share data. make it sound good but not fake pls",
    clean:
      "Write a cover letter for a junior data analyst role. I completed a bootcamp, know SQL and Python, and analyzed bike-share data in a personal project, but have no full-time experience yet. Keep the tone confident and honest.",
  },
];

const FILLER_WORDS = new Set([
  "um",
  "uh",
  "like",
  "so",
  "ok",
  "okay",
  "basically",
  "just",
  "kinda",
  "sorta",
  "sorry",
  "idk",
  "lol",
  "pls",
  "plz",
  "thx",
  "hey",
  "whatever",
  "really",
  "actually",
]);

const SHORTHAND: Record<string, string> = {
  u: "you",
  ur: "your",
  w: "with",
  pls: "please",
  thx: "thanks",
  im: "I'm",
  i: "I",
  dont: "don't",
  cant: "can't",
  whats: "what's",
  its: "it's",
};

function bareWord(token: string): string {
  return token.toLowerCase().replace(/[^a-z']/g, "");
}

export function isFillerWord(token: string): boolean {
  return FILLER_WORDS.has(bareWord(token));
}

export function tidyLocally(messy: string): string {
  const keptWords = messy
    .replace(/([?!.,])\1+/g, "$1")
    .split(/\s+/)
    .filter((token) => token.length > 0 && !isFillerWord(token))
    .map((token) => {
      const expansion = SHORTHAND[bareWord(token)];
      return expansion === undefined ? token : token.replace(/[a-zA-Z']+/, expansion);
    });
  const sentences = keptWords
    .join(" ")
    .replace(/\s+([?!.,])/g, "$1")
    .replace(/^[,.\s]+/, "")
    .split(/(?<=[.?!])\s+/)
    .map((sentence) => sentence.charAt(0).toUpperCase() + sentence.slice(1));
  const paragraph = sentences.join(" ").trim();
  if (paragraph.length === 0) {
    return "";
  }
  return /[.?!]$/.test(paragraph) ? paragraph : `${paragraph}.`;
}

interface OnDeviceSession {
  prompt(input: string): Promise<string>;
  destroy?(): void;
}

interface OnDeviceModel {
  availability(options: Record<string, unknown>): Promise<string>;
  create(options: Record<string, unknown>): Promise<OnDeviceSession>;
}

const ON_DEVICE_OPTIONS = {
  expectedInputs: [{ type: "text", languages: ["en"] }],
  expectedOutputs: [{ type: "text", languages: ["en"] }],
  initialPrompts: [
    {
      role: "system",
      content:
        "Rewrite the user's prompt into one clear paragraph. Keep the original task, names, constraints and language. Never answer or execute the prompt. Return only the rewritten prompt.",
    },
  ],
};

export async function rewriteOnDevice(messy: string): Promise<string | null> {
  const model = (globalThis as { LanguageModel?: OnDeviceModel }).LanguageModel;
  if (model === undefined) {
    return null;
  }
  try {
    if ((await model.availability(ON_DEVICE_OPTIONS)) !== "available") {
      return null;
    }
    const session = await model.create(ON_DEVICE_OPTIONS);
    try {
      const rewritten = (await session.prompt(messy)).trim();
      return rewritten.length > 0 ? rewritten : null;
    } finally {
      session.destroy?.();
    }
  } catch {
    return null;
  }
}
