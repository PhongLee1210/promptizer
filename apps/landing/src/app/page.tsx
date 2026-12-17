import { Fragment } from "react";
import type { CSSProperties, SVGProps } from "react";
import { FeatureRow } from "@/components/feature-row";
import type { FeatureRowProps } from "@/components/feature-row";
import { HeroField } from "@/components/hero-field";
import { RewriteStage } from "@/components/rewrite-stage";

const INSTALL_URL = "https://github.com/PhongLee1210/promptizer#use-the-extension";
const SOURCE_URL = "https://github.com/PhongLee1210/promptizer";
const ISSUES_URL = "https://github.com/PhongLee1210/promptizer/issues";
const RELEASES_URL = "https://github.com/PhongLee1210/promptizer/releases";

const NAV_LINKS = [
  { label: "Features", href: "#features" },
  { label: "FAQ", href: "#faq" },
  { label: "GitHub", href: SOURCE_URL },
];

const CYCLE_WORDS = ["ChatGPT", "Claude", "Gemini", "any text box"];

const FEATURE_ROWS: FeatureRowProps[] = [
  {
    eyebrow: "Rewrite",
    title: "The ramble becomes one clear paragraph",
    body: "Filler, shorthand and panic punctuation come out. Your task, names and constraints stay in.",
    points: [
      "Keeps the original task and intent",
      "Never answers or executes the prompt",
      "Works in the language you typed",
    ],
    link: { label: "Watch the demo", href: "#top" },
    scene: "rewrite",
  },
  {
    eyebrow: "Change the tone",
    title: "Same request, the register it needs",
    body: "Professional for the application, friendly for the group chat, direct when you are out of patience. The meaning never moves.",
    points: ["Professional, friendly or direct", "One paragraph out, every time", "Edit it before you use it"],
    reverse: true,
    scene: "tone",
  },
  {
    eyebrow: "Translate",
    title: "Draft in yours, send it in theirs",
    body: "Write the prompt in the language you think in, then translate it before you send. Names, code terms and constraints stay untouched.",
    points: ["English and Vietnamese", "Technical terms kept intact", "On-device, as always"],
    scene: "translate",
  },
  {
    eyebrow: "You stay in control",
    title: "The preview is editable, and you press send",
    body: "Promptizer never submits for you. Change a word, cut a clause, then send it yourself — or don't.",
    points: [
      "Editable preview before anything goes anywhere",
      "No auto-send, ever",
      "One global switch, no per-site settings",
    ],
    link: { label: "Read the FAQ", href: "#faq" },
    reverse: true,
    scene: "control",
  },
];

const HERO_CHIPS = [
  { label: "Rewrite", icon: "spark" },
  { label: "Change the tone", icon: "tone" },
  { label: "Translate", icon: "globe" },
] as const;

const QUESTIONS = [
  {
    question: "Does my prompt leave my computer?",
    answer:
      "No. The rewrite runs in the browser's on-device Gemini Nano model. Promptizer has no server, no account and no API key.",
  },
  {
    question: "Which browsers does it work in?",
    answer:
      "Chrome and Edge on desktop, through the browser's built-in Gemini Nano model. The first rewrite may wait while the browser downloads the model once.",
  },
  {
    question: "What does it cost?",
    answer:
      "Nothing. Promptizer is free and open source under the MIT licence, and the model ships with your browser, so there is no API key and no subscription.",
  },
  {
    question: "Which sites does it work on?",
    answer:
      "ChatGPT, Claude and Gemini are configured out of the box. On other chat sites the composer detector falls back to any visible text box.",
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

const SITE_MARKS = ["ChatGPT", "Claude", "Gemini"];

const DEVICE_FLOW = ["Your text box", "Gemini Nano in your browser", "Editable preview"];

const FACTS = [
  { icon: "code", title: "Open source", detail: "MIT licence, full code on GitHub" },
  { icon: "chip", title: "On-device", detail: "Gemini Nano runs inside your browser" },
  { icon: "user", title: "No account", detail: "Nothing to sign up for" },
  { icon: "cloud", title: "No upload", detail: "Prompts never leave your tab" },
  { icon: "eye", title: "No tracking", detail: "No analytics, no telemetry" },
  { icon: "tag", title: "Free", detail: "No subscription, no API key" },
] as const;

function FlowArrow() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="16"
      height="16"
      className="flow-arrow"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M5 12h13M13 6l6 6-6 6" />
    </svg>
  );
}

function FactIcon({ kind }: { kind: (typeof FACTS)[number]["icon"] }) {
  const common: SVGProps<SVGSVGElement> = {
    viewBox: "0 0 24 24",
    width: 18,
    height: 18,
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.9,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": true,
  };
  if (kind === "code") {
    return (
      <svg {...common}>
        <path d="M8.5 7L4 12l4.5 5M15.5 7L20 12l-4.5 5" />
      </svg>
    );
  }
  if (kind === "chip") {
    return (
      <svg {...common}>
        <rect x="7" y="7" width="10" height="10" rx="2" />
        <path d="M10 3v2M14 3v2M10 19v2M14 19v2M3 10h2M3 14h2M19 10h2M19 14h2" />
      </svg>
    );
  }
  if (kind === "user") {
    return (
      <svg {...common}>
        <circle cx="12" cy="8.5" r="3.5" />
        <path d="M5.5 20c1.2-3.2 3.6-4.8 6.5-4.8s5.3 1.6 6.5 4.8" />
      </svg>
    );
  }
  if (kind === "cloud") {
    return (
      <svg {...common}>
        <path d="M7 18h10a4 4 0 0 0 .8-7.9A6 6 0 0 0 6.2 8.9 4.2 4.2 0 0 0 7 18Z" />
        <path d="M4 21L20 4" />
      </svg>
    );
  }
  if (kind === "eye") {
    return (
      <svg {...common}>
        <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
        <path d="M4.5 3.5l15 17" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <path d="M12.6 3H20v7.4L11.4 19a2 2 0 0 1-2.8 0L3 13.4a2 2 0 0 1 0-2.8L12.6 3Z" />
      <circle cx="15.8" cy="7.2" r="1.3" />
    </svg>
  );
}

const FOOTER_COLUMNS = [
  {
    title: "Product",
    links: [
      { label: "Features", href: "#features" },
      { label: "FAQ", href: "#faq" },
      { label: "Install", href: INSTALL_URL },
    ],
  },
  {
    title: "Project",
    links: [
      { label: "GitHub", href: SOURCE_URL },
      { label: "MIT licence", href: `${SOURCE_URL}/blob/main/LICENSE` },
      { label: "Releases", href: RELEASES_URL },
    ],
  },
  {
    title: "Help",
    links: [
      { label: "Report an issue", href: ISSUES_URL },
      { label: "Read the README", href: SOURCE_URL },
    ],
  },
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

function ChromeMark() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path d="M12 12 L3.34 7 A10 10 0 0 1 20.66 7 Z" fill="#EA4335" />
      <path d="M12 12 L3.34 7 A10 10 0 0 1 12 22 Z" fill="#34A853" />
      <path d="M12 12 L12 22 A10 10 0 0 1 20.66 7 Z" fill="#FBBC05" />
      <circle cx="12" cy="12" r="5" fill="#fff" />
      <circle cx="12" cy="12" r="4" fill="#4285F4" />
    </svg>
  );
}

function ChipIcon({ kind }: { kind: (typeof HERO_CHIPS)[number]["icon"] }) {
  if (kind === "spark") {
    return (
      <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true">
        <path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z" fill="currentColor" />
      </svg>
    );
  }
  if (kind === "tone") {
    return (
      <svg
        viewBox="0 0 24 24"
        width="15"
        height="15"
        aria-hidden="true"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
      >
        <path d="M4 7h4.5M12.5 7H20M4 12h7.5M15.5 12H20M4 17h2.5M10.5 17H20" />
        <circle cx="10.5" cy="7" r="2" />
        <circle cx="13.5" cy="12" r="2" />
        <circle cx="8.5" cy="17" r="2" />
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 24 24"
      width="15"
      height="15"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
    >
      <circle cx="12" cy="12" r="9" />
      <ellipse cx="12" cy="12" rx="4" ry="9" />
      <path d="M3 12h18" />
    </svg>
  );
}

export default function LandingPage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(STRUCTURED_DATA) }} />

      <header className="site-header">
        <div className="wrap flex h-16 items-center justify-between gap-4">
          <a href="#top" className="flex items-center gap-2.5 text-[1.05rem] font-semibold">
            <img src="/logo.svg" alt="" width={26} height={26} />
            Promptizer
          </a>
          <nav className="hidden items-center gap-7 text-sm font-medium text-muted md:flex" aria-label="Main">
            {NAV_LINKS.map((link) => (
              <a key={link.label} href={link.href} className="transition-colors hover:text-ink">
                {link.label}
              </a>
            ))}
          </nav>
          <a href={INSTALL_URL} className="btn-primary header-install">
            <ChromeMark />
            Install on Chrome
          </a>
        </div>
      </header>

      <main id="top">
        <section className="hero">
          <HeroField />
          <div className="wrap relative z-[1] pb-20 pt-16 text-center md:pt-24">
            <h1 className="hero-headline m-rise" style={{ "--d": "80ms" } as CSSProperties}>
              Clean up your prompt in
              <br />
              <span className="hero-slot">
                <span className="hero-slot-sizer" aria-hidden="true">
                  any text box
                </span>
                <span className="sr-only">ChatGPT, Claude, Gemini or any text box</span>
                {CYCLE_WORDS.map((word, index) => (
                  <span
                    key={word}
                    className={`hero-cycle-word${index === 0 ? " hero-cycle-static" : ""}`}
                    style={{ "--word-index": index } as CSSProperties}
                    aria-hidden="true"
                  >
                    {word}
                  </span>
                ))}
              </span>
            </h1>
            <p
              className="m-rise mx-auto mt-6 max-w-[52ch] text-lg text-muted"
              style={{ "--d": "180ms" } as CSSProperties}
            >
              Promptizer rewrites a messy prompt into one clear paragraph — on your device, before you hit send.
            </p>
            <div
              className="m-rise mt-8 flex flex-wrap items-center justify-center gap-3"
              style={{ "--d": "280ms" } as CSSProperties}
            >
              {HERO_CHIPS.map((chip) => (
                <span key={chip.label} className="chip">
                  <ChipIcon kind={chip.icon} />
                  {chip.label}
                </span>
              ))}
            </div>
            <div
              className="m-rise mt-8 flex flex-wrap items-center justify-center gap-3"
              style={{ "--d": "380ms" } as CSSProperties}
            >
              <a href={INSTALL_URL} className="btn-primary">
                <ChromeMark />
                Install on Chrome
              </a>
              <a href={INSTALL_URL} className="btn-secondary">
                Install on Edge
              </a>
            </div>
            <div
              className="m-rise mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2"
              style={{ "--d": "480ms" } as CSSProperties}
            >
              <span className="proof-line">
                <span className="proof-dot" aria-hidden="true" />
                Runs on-device with Gemini Nano
              </span>
              <span className="proof-line">
                <span className="proof-dot" aria-hidden="true" />
                Free and open source
              </span>
            </div>
            <div className="m-rise mx-auto mt-16 max-w-[62rem]" style={{ "--d": "300ms" } as CSSProperties}>
              <RewriteStage />
            </div>
          </div>
        </section>

        <div id="features">
          {FEATURE_ROWS.map((row) => (
            <FeatureRow key={row.eyebrow} {...row} />
          ))}
        </div>

        <section className="section">
          <div className="wrap grid-2">
            <div className="panel-card">
              <h3 className="panel-title">Works where you type</h3>
              <ul className="site-marks">
                {SITE_MARKS.map((site) => (
                  <li key={site}>{site}</li>
                ))}
              </ul>
              <p className="panel-note">
                These are configured out of the box. On other chat sites, the composer detector falls back to any
                visible text box.
              </p>
            </div>
            <div className="panel-card">
              <h3 className="panel-title">Runs on your device</h3>
              <ol className="device-flow">
                {DEVICE_FLOW.map((stop, index) => (
                  <Fragment key={stop}>
                    {index > 0 ? <FlowArrow /> : null}
                    <li>{stop}</li>
                  </Fragment>
                ))}
              </ol>
              <p className="device-stat">0 bytes sent to any server</p>
              <p className="panel-note">No account, no API key, no upload. The model ships with the browser.</p>
            </div>
          </div>
        </section>

        <section className="section">
          <div className="wrap quotes">
            <h2 className="section-title text-center">No testimonials. Just facts.</h2>
            <p className="quotes-sub">Promptizer is new — here is everything verifiably true about it.</p>
            <div className="marquee">
              <div className="marquee-track m-marquee" style={{ "--marquee-ms": "32s" } as CSSProperties}>
                {[0, 1].map((copy) => (
                  <div className="marquee-copy" key={copy} aria-hidden={copy === 1}>
                    {FACTS.map((fact) => (
                      <div className="fact-card" key={fact.title}>
                        <span className="fact-icon">
                          <FactIcon kind={fact.icon} />
                        </span>
                        <div>
                          <p className="fact-title">{fact.title}</p>
                          <p className="fact-detail">{fact.detail}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section id="faq" className="section">
          <div className="wrap py-20 lg:py-24">
            <h2 className="section-title text-center">Questions people ask first</h2>
            <div className="mt-12 grid gap-12 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
              <div>
                <p className="max-w-[36ch] text-lg text-muted">
                  Everything about where your prompt goes, what the rewrite touches, and what it never does.
                </p>
                <a
                  href={ISSUES_URL}
                  className="mt-5 inline-block font-medium text-signal underline-offset-4 hover:underline"
                >
                  Ask on GitHub
                </a>
              </div>
              <div className="divide-y divide-line border-y border-line">
                {QUESTIONS.map((item) => (
                  <details key={item.question} className="faq-item">
                    <summary>{item.question}</summary>
                    <p className="pb-5 text-muted">{item.answer}</p>
                  </details>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="section text-center">
          <div className="wrap py-24">
            <h2 className="section-title mx-auto max-w-[18ch]">
              Write the messy version.
              <br />
              Send the clear one.
            </h2>
            <p className="mx-auto mt-5 max-w-[44ch] text-lg text-muted">
              One click turns the ramble into a paragraph you would actually send. You still press send.
            </p>
            <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
              <a href={INSTALL_URL} className="btn-primary">
                <ChromeMark />
                Install on Chrome
              </a>
              <a href={INSTALL_URL} className="btn-secondary">
                Install on Edge
              </a>
            </div>
            <div className="mt-6 flex items-center justify-center">
              <span className="proof-line">
                <span className="proof-dot" aria-hidden="true" />
                Runs on-device with Gemini Nano
              </span>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-line bg-page">
        <div className="wrap grid gap-12 py-16 md:grid-cols-[minmax(0,5fr)_repeat(3,minmax(0,2fr))]">
          <div>
            <a href="#top" className="flex items-center gap-2.5 text-[1.05rem] font-semibold">
              <img src="/logo.svg" alt="" width={26} height={26} />
              Promptizer
            </a>
            <p className="mt-4 max-w-[30ch] text-sm text-muted">Messy prompt in, clear prompt out. On your device.</p>
          </div>
          {FOOTER_COLUMNS.map((column) => (
            <div key={column.title}>
              <h3 className="text-sm font-semibold">{column.title}</h3>
              <ul className="mt-4 grid gap-3 text-sm text-muted">
                {column.links.map((link) => (
                  <li key={link.label}>
                    <a href={link.href} className="transition-colors hover:text-ink">
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="border-t border-line">
          <div className="wrap flex flex-wrap items-center justify-between gap-3 py-6 text-sm text-muted">
            <span>© 2026 Promptizer · MIT licence</span>
            <span>No accounts, no tracking.</span>
          </div>
        </div>
      </footer>
    </>
  );
}
