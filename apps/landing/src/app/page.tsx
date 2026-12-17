import { PrivacyLoop } from "@/components/privacy-loop";
import { RewriteStage } from "@/components/rewrite-stage";

const INSTALL_URL = "https://github.com/PhongLee1210/promptizer#use-the-extension";
const SOURCE_URL = "https://github.com/PhongLee1210/promptizer";

const STEPS = [
  { title: "Type the way you think", body: "Ramble, misspell, paste half a stack trace. Write it in any chat box." },
  {
    title: "Press the Promptizer chip",
    body: "It sits next to the text box. Pick Refine, Shorten, a tone, or a translation.",
  },
  { title: "Edit the preview", body: "The rewrite appears as one paragraph you can change before it goes anywhere." },
  { title: "Send it yourself", body: "Promptizer never submits. You stay the one who presses send." },
];

const ACTION_GROUPS = [
  { name: "Rewrite", actions: ["Refine prompt", "Improve writing", "Fix grammar", "Shorten"] },
  { name: "Change the tone", actions: ["Professional", "Friendly", "Direct"] },
  { name: "Translate", actions: ["English", "Vietnamese"] },
];

const STRUCTURED_DATA = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "Promptizer",
  applicationCategory: "BrowserApplication",
  operatingSystem: "Chrome",
  description:
    "A Chrome extension that rewrites a messy prompt into one clear paragraph on your device with Gemini Nano.",
  offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
};

const QUESTIONS = [
  {
    question: "Which browsers does it work in?",
    answer:
      "Chrome on desktop with the built-in Gemini Nano model. The first rewrite may wait while Chrome downloads the model once.",
  },
  {
    question: "Does my prompt leave my computer?",
    answer: "No. The rewrite runs in Chrome's on-device model. Promptizer has no server, no account and no API key.",
  },
  {
    question: "Will it answer my prompt?",
    answer:
      "No. It only rewrites what you wrote. It keeps your task, names and constraints, and it does not add facts or new requirements.",
  },
  {
    question: "Does it send the message for me?",
    answer: "Never. The rewrite is a preview. You decide whether to use it and when to press send.",
  },
];

export default function LandingPage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(STRUCTURED_DATA) }} />
      <header className="site-header">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <a href="#top" className="flex items-center gap-2 text-lg font-semibold text-ink">
            <img src="/logo.svg" alt="" width={28} height={28} />
            Promptizer
          </a>
          <a href={INSTALL_URL} className="chip-button chip-button-quiet">
            Get the extension
          </a>
        </div>
      </header>

      <main id="top">
        <section className="mx-auto grid max-w-6xl gap-12 px-6 pt-10 pb-24 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:items-center lg:pt-16">
          <div className="hero-copy">
            <h1 className="headline">
              <span className="headline-messy">say it messy.</span>
              <span className="headline-clean">Send it clear.</span>
            </h1>
            <p className="mt-6 max-w-[44ch] text-lg text-graphite">
              Promptizer rewrites a rambling prompt into one clean paragraph, right inside the chat box. It runs on
              Chrome&apos;s built-in Gemini Nano, so your words stay on your computer.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href={INSTALL_URL} className="chip-button">
                Get the extension
              </a>
              <a href="#private" className="chip-button chip-button-quiet">
                How it stays private
              </a>
            </div>
          </div>
          <RewriteStage />
        </section>

        <section className="band">
          <div className="mx-auto max-w-6xl px-6 py-20">
            <h2 className="section-title">Four steps, and the last one is yours</h2>
            <div className="art-frame mt-10 aspect-[8/3]">
              <img
                src="/art/messy-to-clear.webp"
                alt="Scribbled sticky notes straightening into one tidy paragraph card"
                width={1536}
                height={576}
                loading="lazy"
                decoding="async"
              />
            </div>
            <ol className="mt-12 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
              {STEPS.map((step, index) => (
                <li key={step.title}>
                  <span className="step-number">{index + 1}</span>
                  <h3 className="mt-3 text-lg font-semibold text-ink">{step.title}</h3>
                  <p className="mt-2 text-graphite">{step.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="private" className="mx-auto max-w-6xl px-6 py-24">
          <div className="grid gap-10 lg:grid-cols-2 lg:items-center">
            <div className="max-w-[48ch]">
              <h2 className="section-title">The whole trip happens on your machine</h2>
              <p className="mt-4 text-lg text-graphite">
                Gemini Nano ships inside Chrome, so the rewrite never needs a server. Run one below and watch where it
                goes. Then switch the Wi‑Fi off and run it again.
              </p>
            </div>
            <div className="art-frame aspect-[3/2]">
              <img
                src="/art/on-device.webp"
                alt="A laptop rewriting a chat message locally, with a crossed-out cloud behind it"
                width={1200}
                height={800}
                loading="lazy"
                decoding="async"
              />
            </div>
          </div>
          <div className="mt-10">
            <PrivacyLoop />
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-6 pb-24">
          <h2 className="section-title">Nine ways to rewrite</h2>
          <p className="mt-4 max-w-[60ch] text-lg text-graphite">
            Every action returns one paragraph and keeps your task, names and limits intact.
          </p>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {ACTION_GROUPS.map((group) => (
              <div key={group.name} className="action-group">
                <h3 className="font-semibold text-ink">{group.name}</h3>
                <ul className="mt-4 flex flex-wrap gap-2">
                  {group.actions.map((action) => (
                    <li key={action} className="action-tag">
                      {action}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        <section className="band">
          <div className="mx-auto grid max-w-6xl gap-10 px-6 py-20 lg:grid-cols-[1fr_2fr]">
            <h2 className="section-title">Questions people ask first</h2>
            <div className="divide-y divide-line border-y border-line">
              {QUESTIONS.map((item) => (
                <details key={item.question} className="faq-item">
                  <summary>{item.question}</summary>
                  <p className="pb-5 text-graphite">{item.answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-6 py-24 text-center">
          <h2 className="headline mx-auto max-w-[16ch] text-balance">
            <span className="headline-clean">Your next prompt, minus the mess.</span>
          </h2>
          <a href={INSTALL_URL} className="chip-button mt-8">
            Get the extension
          </a>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-8 text-sm text-graphite">
          <span>Promptizer runs on your device. No accounts, no tracking.</span>
          <a href={SOURCE_URL} className="underline-offset-4 hover:underline">
            Source on GitHub
          </a>
        </div>
      </footer>
    </>
  );
}
