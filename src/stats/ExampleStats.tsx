/** The statistics page with made-up figures, to look at in test mode. */
import { Dialog } from "@mui/material";
import { useTheme } from "@mui/material/styles";
import { summarize, type GameRecord, type NameCount } from "../../server/src/stats";
import { t } from "../app/language";
import { Report } from "./Report";
import "./stats.css";

const DAY = 24 * 60 * 60 * 1000;
/** Each as often as players come from there. */
const FROM = "NL NL NL NL NL NL NL NL NL NL NL NL BE BE BE DE DE GB US ES FR PT ID".split(" ");
const NAMES =
  "Anna Bram Christina Daan Emma Fleur Gijs Hanna Iris Jan Kees Lotte Mo Noor Otto Pien Ruben Sanne Tess Wilhelmina".split(" ");

export function exampleStats(now: number) {
  let seed = 7;
  /** A whole number below `max`, the same ones every time (mulberry32). */
  const pick = (max: number) => {
    seed = (seed + 0x6d2b79f5) | 0;
    let x = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return Math.floor((((x ^ (x >>> 14)) >>> 0) / 4294967296) * max);
  };
  const games: GameRecord[] = [];
  for (let day = 0; day < 45; day++) {
    for (let i = pick(8) + (day % 7 < 2 ? 5 : 0); i >= 0; i--) {
      const ai = pick(5) < 2;
      const startedAt = Math.max(now - (day + 1) * DAY, now - day * DAY - pick(DAY));
      const rounds = 4 + pick(12);
      const playMs = rounds * (ai ? 1 + pick(2) : 3 + pick(4)) * 60_000;
      const over = pick(4) > 0;
      games.push({
        id: `example-${day}-${i}`,
        mode: ai ? "ai" : "tracker",
        level: ai ? ["easy", "normal", "normal", "godlike"][pick(4)] : null,
        length: ["bo10", "firstTo10", "classic", "classic"][pick(4)],
        players: ai ? 2 + pick(3) : 3 + pick(4),
        startedAt,
        endedAt: over ? startedAt + playMs : null,
        rounds: over ? rounds : null,
        playMs: over ? playMs : null,
        won: ai && over ? Number(pick(5) < 2) : null,
        country: pick(20) ? FROM[pick(FROM.length)] : null,
      });
    }
  }
  const names: NameCount[] = NAMES.map((name, i) => ({
    name,
    games: 1 + Math.round(60 / (i + 1)) + pick(6),
    last: now - pick(20) * DAY,
  }));
  return summarize(games, names, now);
}

export default function ExampleStats({ onClose }: { onClose: () => void }) {
  const { mode } = useTheme().palette;
  return (
    <Dialog fullScreen open onClose={onClose} aria-labelledby="example-stats-title">
      <div className="st st-page" style={{ colorScheme: mode }}>
        <div className="st-body">
          <header className="st-head">
            <div>
              <h1 id="example-stats-title">{t("Statistics")}</h1>
              <p className="st-sub">{t("Made-up figures, to see what the page looks like.")}</p>
            </div>
            <button className="st-btn" onClick={onClose}>
              {t("Close")}
            </button>
          </header>
          <Report data={exampleStats(Date.now())} />
        </div>
      </div>
    </Dialog>
  );
}
