"use client";

import { useState } from "react";
import Link from "next/link";

type Stage = {
  title: string;
  features: readonly (readonly [string, string])[];
};

const tabs = [
  { label: "Exam Hub", src: "/exam-hub-doodle.webp", alt: "CampusConnect study notebook with an exam calendar" },
  { label: "Campus AI", src: "/campus-ai-doodle.webp", alt: "A campus study assistant reading a book" },
  { label: "Navigation", src: "/campus-map-doodle.webp", alt: "A campus map with a marked route" },
];

export function FeatureShowcase({ stages }: { stages: readonly Stage[] }) {
  const [expanded, setExpanded] = useState<number | null>(null);
  const [active, setActive] = useState(0);

  return (
    <section className="roadmapShowcase" aria-labelledby="roadmap-title">
      <div className="roadmapCopy">
        <span className="roadmapBadge">Product roadmap</span>
        <h1 id="roadmap-title">Upcoming features</h1>
        <p className="roadmapIntro">
          From planning your revision to finding your next class, see
          what’s coming to CampusConnect Pro.
        </p>
        <ul className="roadmapStats">
          {stages.map(stage => (
            <li key={stage.title}>{stage.features.length} {stage.title.toLowerCase()}</li>
          ))}
        </ul>
        <div className="roadmapAccordion">
          {stages.map(({ title, features }, index) => (
            <div key={title}>
              <h2>
                <button type="button" aria-expanded={expanded === index}
                  aria-controls={`stage-${index}`}
                  onClick={() => setExpanded(expanded === index ? null : index)}>
                  {title}
                  <svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true">
                    <path d="m5 8 5 5 5-5" fill="none" stroke="currentColor" strokeWidth="1.7" />
                  </svg>
                </button>
              </h2>
              <dl id={`stage-${index}`} hidden={expanded !== index}>
                {features.map(([name, description]) => (
                  <div key={name}><dt>{name}</dt><dd>{description}</dd></div>
                ))}
              </dl>
            </div>
          ))}
        </div>
        <div className="roadmapLinks">
          <Link href="/features">Explore current features</Link>
          <Link href="/about">About CampusConnect</Link>
        </div>
        <p className="roadmapNote">Plans may change. Release dates haven’t been confirmed.</p>
      </div>
      <div className="roadmapMedia">
        <div className="roadmapTabs" role="tablist" aria-label="Planned feature illustrations">
          {tabs.map(({ label }, index) => (
            <button key={label} type="button" role="tab" id={`preview-tab-${index}`}
              aria-selected={active === index} aria-controls={`preview-${index}`}
              tabIndex={active === index ? 0 : -1}
              onClick={() => setActive(index)}
              onKeyDown={event => {
                const next = ({
                  ArrowRight: (index + 1) % tabs.length,
                  ArrowLeft: (index + tabs.length - 1) % tabs.length,
                  Home: 0, End: tabs.length - 1,
                } as Record<string, number>)[event.key];
                if (typeof next !== "number") return;
                event.preventDefault();
                setActive(next);
                document.getElementById(`preview-tab-${next}`)?.focus();
              }}>
              {label}
            </button>
          ))}
        </div>
        {tabs.map(({ label, src, alt }, index) => (
          <div key={label} role="tabpanel" tabIndex={0} id={`preview-${index}`}
            aria-labelledby={`preview-tab-${index}`} hidden={index !== active}>
            <img src={src} alt={alt} loading={index === 0 ? "eager" : "lazy"} />
          </div>
        ))}
      </div>
    </section>
  );
}
