import type { CSSProperties } from "react";

export type SceneName = "rewrite" | "tone" | "translate" | "control";

const TONES = ["Casual", "Formal", "Friendly"];

const TONE_SENTENCES = [
  [
    "hey can ",
    <b key="hl" className="b-tone-hl">
      u
    </b>,
    " fix this bug ",
    <b key="hl2" className="b-tone-hl">
      pls
    </b>,
  ],
  [
    <b key="hl" className="b-tone-hl">
      Could you please
    </b>,
    " resolve this ",
    <b key="hl2" className="b-tone-hl">
      defect
    </b>,
    "?",
  ],
  [
    <b key="hl" className="b-tone-hl">
      Hey! Mind
    </b>,
    " fixing this ",
    <b key="hl2" className="b-tone-hl">
      little
    </b>,
    " bug?",
  ],
];

function BentoRewrite() {
  return (
    <div className="b-scene b-rewrite">
      <p className="b-rewrite-messy">
        <span style={{ "--i": 0 } as CSSProperties}>ok so um my app keeps</span>
        <span style={{ "--i": 1 } as CSSProperties}>like rerendering forever??</span>
        <span style={{ "--i": 2 } as CSSProperties}>can u just fix it pls</span>
      </p>
      <p className="b-rewrite-clean">My React app re-renders endlessly when I type. Find the cause and fix it.</p>
    </div>
  );
}

function BentoTone() {
  return (
    <div className="b-scene b-tone">
      <div className="b-tone-pill">
        {TONES.map((tone, variant) => (
          <span key={tone} className="b-tone-pill-label" style={{ "--v": variant } as CSSProperties}>
            {tone}
          </span>
        ))}
      </div>
      <p className="b-tone-line">
        {TONE_SENTENCES.map((sentence, variant) => (
          <span key={variant} className="b-tone-sentence" style={{ "--v": variant } as CSSProperties}>
            {sentence}
          </span>
        ))}
      </p>
    </div>
  );
}

function BentoTranslate() {
  return (
    <div className="b-scene b-translate">
      <div className="b-translate-slot">
        <span className="b-translate-src">
          Plan a four-day trip to Lisbon
          <em>EN</em>
        </span>
        <span className="b-translate-dst">
          Lập kế hoạch bốn ngày ở Lisbon
          <em>VI</em>
        </span>
      </div>
    </div>
  );
}

function BentoControl() {
  return (
    <div className="b-scene b-control">
      <div className="b-control-card">
        <div className="b-control-head">
          <img src="/logo.svg" alt="" width={14} height={14} />
          <span>Promptizer</span>
          <span className="b-control-badge">preview</span>
        </div>
        <p className="b-control-text">
          …fix it, and explain briefly.
          <span className="b-control-type"> in one paragraph.</span>
          <span className="b-control-caret" />
        </p>
        <div className="b-control-foot">
          <span className="b-control-send">Send</span>
          <span className="b-control-note">Promptizer never presses this</span>
        </div>
      </div>
    </div>
  );
}

export function BentoScene({ scene }: { scene: SceneName }) {
  if (scene === "rewrite") return <BentoRewrite />;
  if (scene === "tone") return <BentoTone />;
  if (scene === "translate") return <BentoTranslate />;
  return <BentoControl />;
}
