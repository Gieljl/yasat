/** On a computer the artifact shows the app in two iPhones, side by side. */
import React from "react";
import { t } from "../app/language";
import "./desktop.css";

/** Sizes in points. The app gets the screen without the status bar and the home bar. */
const PHONES = [
  { id: "13-mini", name: "iPhone 13 mini", width: 375, height: 812, top: 50 },
  { id: "17", name: "iPhone 17", width: 402, height: 874, top: 62 },
];
const HOME_BAR = 34;
const BEZEL = 12;
const GAP = 32;
const HEADER = 64;
const NAME = 36;
const CHOICE_KEY = "artifact-phone";

function readChoice(): string {
  try {
    return localStorage.getItem(CHOICE_KEY) ?? "both";
  } catch {
    return "both";
  }
}

export function Desktop() {
  const [choice, setChoice] = React.useState(readChoice);
  const [size, setSize] = React.useState({ width: innerWidth, height: innerHeight });
  React.useEffect(() => {
    const onResize = () => setSize({ width: innerWidth, height: innerHeight });
    addEventListener("resize", onResize);
    return () => removeEventListener("resize", onResize);
  }, []);

  const choose = (id: string) => {
    setChoice(id);
    try {
      localStorage.setItem(CHOICE_KEY, id);
    } catch {
      /* no storage: the choice lasts until a reload */
    }
  };

  const found = PHONES.filter((p) => p.id === choice);
  const shown = found.length ? found : PHONES;
  const wide =
    shown.reduce((sum, p) => sum + p.width + 2 * BEZEL, 0) + GAP * (shown.length + 1);
  const high = Math.max(...shown.map((p) => p.height)) + 2 * BEZEL;
  // One scale for both, so their sizes can be compared. Never larger than real.
  const scale = Math.min(
    1,
    size.width / wide,
    Math.max(0.4, (size.height - HEADER - NAME - 16) / high)
  );

  return (
    <div className="desktop">
      <div className="desktop-choice" role="group" aria-label="iPhone">
        {[{ id: "both", name: t("Both") }, ...PHONES].map(({ id, name }) => (
          <button
            key={id}
            type="button"
            aria-pressed={id === "both" ? shown.length > 1 : shown.length === 1 && choice === id}
            onClick={() => choose(id)}
          >
            {name}
          </button>
        ))}
      </div>
      <div className="desktop-phones" style={{ gap: GAP * scale }}>
        {PHONES.map((p) => (
          // Hidden, not removed: a game against the bots or Flip 7 goes on.
          <figure key={p.id} hidden={!shown.includes(p)}>
            <div
              style={{
                width: (p.width + 2 * BEZEL) * scale,
                height: (p.height + 2 * BEZEL) * scale,
              }}
            >
              <div
                className="desktop-phone"
                style={{ padding: BEZEL, transform: `scale(${scale})` }}
              >
                <div className="desktop-screen" style={{ width: p.width, height: p.height }}>
                  <div className="desktop-status" style={{ height: p.top }} aria-hidden>
                    <span>9:41</span>
                    <i className={p.id === "17" ? "island" : "notch"} />
                    <span>100%</span>
                  </div>
                  <iframe
                    title={p.name}
                    name={`phone-${p.id}`}
                    src="phone.html"
                    allow="autoplay"
                    style={{ width: p.width, height: p.height - p.top - HOME_BAR }}
                  />
                  <div className="desktop-home" style={{ height: HOME_BAR }} aria-hidden />
                </div>
              </div>
            </div>
            <figcaption>
              {p.name} · {p.width} × {p.height}
              {scale < 1 && ` · ${Math.round(scale * 100)}%`}
            </figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}
