import { BentoScene } from "./bento-scenes";
import type { SceneName } from "./bento-scenes";

interface FeatureRowLink {
  label: string;
  href: string;
}

export interface FeatureRowProps {
  eyebrow: string;
  title: string;
  body: string;
  points: string[];
  link?: FeatureRowLink;
  reverse?: boolean;
  scene: SceneName;
}

function CheckMark() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="16"
      height="16"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M4.5 12.5l4.5 4.5L19.5 7" />
    </svg>
  );
}

export function FeatureRow({ eyebrow, title, body, points, link, reverse, scene }: FeatureRowProps) {
  return (
    <section className="feature-row">
      <div className={`wrap feature-row-grid${reverse ? " feature-row-reverse" : ""}`}>
        <div className="feature-row-text">
          <p className="eyebrow">{eyebrow}</p>
          <h2 className="feature-row-title">{title}</h2>
          <p className="feature-row-body">{body}</p>
          <ul className="feature-row-points">
            {points.map((point) => (
              <li key={point}>
                <CheckMark />
                {point}
              </li>
            ))}
          </ul>
          {link ? (
            <a href={link.href} className="feature-row-link">
              {link.label}
            </a>
          ) : null}
        </div>
        <div className="bento">
          <BentoScene scene={scene} />
        </div>
      </div>
    </section>
  );
}
