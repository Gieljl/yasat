/** The figures of the statistics page. */
import React from "react";
import type { Mode, StatsDay, StatsSummary } from "../../server/src/stats";
import { t, type Text } from "../app/language";
import { GAME_LENGTH_OPTIONS } from "../features/game/gameLength";
import { countryName, date, dateTime, dayLabel, duration, flag, monthLabel, n, oneDecimal, pct } from "./format";

const MODE_NAMES: Record<Mode, Text> = { tracker: "Score Tracker", ai: "Play vs. AI" };
const LEVEL_NAMES: Record<string, Text> = { easy: "Easy", normal: "Normal", godlike: "Godlike" };
const COLORS: Record<Mode, string> = { tracker: "var(--chart-tracker)", ai: "var(--chart-ai)" };
const MODES: Mode[] = ["tracker", "ai"];
type PerMode = Record<Mode, number>;

const modeName = (mode: Mode) => t(MODE_NAMES[mode]);
const bothModes = (v: PerMode) => MODES.map((mode) => `${modeName(mode)} ${n(v[mode])}`).join(", ");

export function Report({ data }: { data: StatsSummary }) {
  const { totals } = data;
  if (!totals.games) {
    return (
      <p className="st-msg">
        {t("No games counted yet. Games count from the moment this version is live.")}
      </p>
    );
  }
  return (
    <>
      <section className="st-kpis" aria-label={t("Totals")}>
        <Tile label={t("Games begun")} value={n(totals.games)} />
        <Tile label={t("Finished")} value={n(totals.finished)} note={pct(totals.finished, totals.games)} />
        <Tile label={t("Last 7 days")} value={n(totals.last7Days)} />
        <Tile label={t("Last 30 days")} value={n(totals.last30Days)} />
      </section>

      <section className="st-card">
        <h2>{t("Games played")}</h2>
        <Split value={totals} />
        <Daily days={data.daily} />
      </section>

      <Countries data={data} />
      <Names names={data.names} />

      <section className="st-card">
        <h2>{t("Length of a game")}</h2>
        <div className="st-table-wrap">
          <table className="st-table">
            <thead>
              <tr>
                <th scope="col">{t("Kind")}</th>
                <th scope="col">{t("Finished")}</th>
                <th scope="col">{t("Players (avg)")}</th>
                <th scope="col">{t("Rounds (avg)")}</th>
                <th scope="col">{t("Time (avg)")}</th>
                <th scope="col">{t("Time (median)")}</th>
              </tr>
            </thead>
            <tbody>
              {data.modes.map((m) => (
                <tr key={m.mode}>
                  <th scope="row">{modeName(m.mode)}</th>
                  <td>
                    {n(m.finished)} <span className="st-faded">({pct(m.finished, m.games)})</span>
                  </td>
                  <td>{oneDecimal(m.avgPlayers)}</td>
                  <td>{oneDecimal(m.avgRounds)}</td>
                  <td>{duration(m.avgMs)}</td>
                  <td>{duration(m.medianMs)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="st-note">
          {t("Rounds and time are those of finished games. A pause of over 15 minutes counts as 15. An endless game is finished when it is ended from the menu after at least one round.")}
        </p>
      </section>

      <div className="st-two">
        <section className="st-card">
          <h2>{t("Play vs. AI")}</h2>
          {data.levels.length ? (
            <table className="st-table">
              <thead>
                <tr>
                  <th scope="col">{t("Level")}</th>
                  <th scope="col">{t("Games")}</th>
                  <th scope="col">{t("Player won")}</th>
                </tr>
              </thead>
              <tbody>
                {data.levels.map((l) => (
                  <tr key={l.level}>
                    <th scope="row">{t(LEVEL_NAMES[l.level])}</th>
                    <td>{n(l.games)}</td>
                    <td>
                      {t("{wins} of {games}", { wins: n(l.playerWins), games: n(l.finished) })}{" "}
                      <span className="st-faded">({pct(l.playerWins, l.finished)})</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="st-faded">{t("No games against the bots yet.")}</p>
          )}
        </section>
        <section className="st-card">
          <h2>{t("Game Length")}</h2>
          <dl className="st-facts">
            {GAME_LENGTH_OPTIONS.map(({ value, label }) => {
              const games = data.lengths.find((l) => l.length === value)?.games ?? 0;
              return (
                <React.Fragment key={value}>
                  <dt>{t(label)}</dt>
                  <dd>
                    {n(games)} <span className="st-faded">({pct(games, totals.games)})</span>
                  </dd>
                </React.Fragment>
              );
            })}
          </dl>
        </section>
      </div>

      <p className="st-note">{t("Updated {time}.", { time: dateTime(data.generatedAt) })}</p>
    </>
  );
}

function Tile({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="st-tile">
      <div className="st-tile-label">{label}</div>
      <div className="st-tile-value">
        {value}
        {note && <span className="st-tile-note"> {note}</span>}
      </div>
    </div>
  );
}

function Legend({ value }: { value?: PerMode }) {
  return (
    <ul className="st-legend">
      {MODES.map((mode) => (
        <li key={mode}>
          <i style={{ background: COLORS[mode] }} />
          {modeName(mode)} {value && <b>{n(value[mode])}</b>}
        </li>
      ))}
    </ul>
  );
}

function Tip({ title, value, ...rest }: { title: string; value: PerMode } & React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div role="status" {...rest} className={`st-tip ${rest.className ?? ""}`}>
      <div className="st-faded">{title}</div>
      {MODES.map((mode) => (
        <div key={mode}>
          <i style={{ background: COLORS[mode] }} />
          <b>{n(value[mode])}</b> {modeName(mode)}
        </div>
      ))}
    </div>
  );
}

/** The whole, split in the two kinds of game. */
function Split({ value }: { value: PerMode }) {
  const total = value.tracker + value.ai;
  return (
    <div>
      <div className="st-split-bar" role="img" aria-label={bothModes(value)}>
        {MODES.filter((mode) => value[mode] > 0).map((mode) => (
          <div key={mode} className="st-split-part" style={{ flexGrow: value[mode], background: COLORS[mode] }}>
            {value[mode] / total >= 0.15 && <span>{pct(value[mode], total)}</span>}
          </div>
        ))}
      </div>
      <Legend value={value} />
    </div>
  );
}

function TableSwitch({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = React.useState(false);
  return (
    <>
      <button className="st-link" onClick={() => setOpen(!open)} aria-expanded={open}>
        {open ? t("Hide the table") : t("Show as a table")}
      </button>
      {open && <div className="st-table-wrap">{children}</div>}
    </>
  );
}

// ------------------------------------------------------------------ per day

const H = 220;
const PAD = { top: 12, right: 8, bottom: 26, left: 34 };
const GAP = 2;

function niceMax(max: number): { top: number; step: number } {
  if (max <= 4) return { top: Math.max(max, 1), step: 1 };
  const rough = max / 4;
  const mag = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 5, 10].map((m) => m * mag).find((s) => s >= rough)!;
  return { top: Math.ceil(max / step) * step, step };
}

/** A column with round top corners, square at the baseline. */
function topRounded(x: number, y: number, w: number, h: number): string {
  const r = Math.min(4, h, w / 2);
  return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`;
}

/** The width of an element in pixels: the chart is drawn at its real size, so its text stays legible. */
function useWidth(): [React.RefObject<HTMLDivElement>, number] {
  const ref = React.useRef<HTMLDivElement>(null);
  const [width, setWidth] = React.useState(720);
  React.useLayoutEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const update = () => setWidth(Math.max(260, Math.round(el.clientWidth)));
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return [ref, width];
}

function Daily({ days }: { days: StatsDay[] }) {
  const [hover, setHover] = React.useState<number | null>(null);
  const [box, width] = useWidth();
  const { top, step } = niceMax(Math.max(0, ...days.map((d) => d.tracker + d.ai)));
  const plotH = H - PAD.top - PAD.bottom;
  const base = PAD.top + plotH;
  const slot = (width - PAD.left - PAD.right) / days.length;
  const barW = Math.max(3, Math.min(16, slot - (slot > 14 ? 6 : 3)));
  const height = (v: number) => (v / top) * plotH;
  const center = (i: number) => PAD.left + slot * i + slot / 2;
  const ticks = Array.from({ length: Math.floor(top / step) + 1 }, (_, i) => i * step);

  return (
    <div className="st-daily">
      <h3>{t("Games begun per day")}</h3>
      <div className="st-chart" ref={box}>
        <svg
          width={width}
          height={H}
          role="group"
          aria-label={t("Games begun per day")}
          onMouseLeave={() => setHover(null)}
        >
          {ticks.map((v) => (
            <g key={v}>
              <line x1={PAD.left} x2={width - PAD.right} y1={base - height(v)} y2={base - height(v)} className="st-grid" />
              <text x={PAD.left - 8} y={base - height(v)} className="st-axis" textAnchor="end" dominantBaseline="middle">
                {n(v)}
              </text>
            </g>
          ))}
          {days.map((d, i) => {
            const x = center(i) - barW / 2;
            const low = height(d.tracker);
            const high = height(d.ai);
            // The score tracker below, the bots on top, with a gap between them.
            const gap = d.tracker > 0 && d.ai > 0 ? GAP : 0;
            return (
              <g
                key={d.day}
                className={hover === i ? "st-col st-on" : "st-col"}
                tabIndex={0}
                role="img"
                aria-label={`${dayLabel(d.day)}: ${bothModes(d)}`}
                onMouseEnter={() => setHover(i)}
                onFocus={() => setHover(i)}
                onBlur={() => setHover(null)}
              >
                <rect x={PAD.left + slot * i} y={PAD.top} width={slot} height={plotH} fill="transparent" />
                {d.tracker > 0 &&
                  (d.ai > 0 ? (
                    <rect x={x} y={base - low} width={barW} height={low} fill={COLORS.tracker} />
                  ) : (
                    <path d={topRounded(x, base - low, barW, low)} fill={COLORS.tracker} />
                  ))}
                {d.ai > 0 && (
                  <path d={topRounded(x, base - low - high, barW, Math.max(0, high - gap))} fill={COLORS.ai} />
                )}
                {(days.length - 1 - i) % 7 === 0 && (
                  <text x={Math.min(center(i), width - 20)} y={H - 8} className="st-axis" textAnchor="middle">
                    {dayLabel(d.day)}
                  </text>
                )}
              </g>
            );
          })}
          <line x1={PAD.left} x2={width - PAD.right} y1={base} y2={base} className="st-baseline" />
        </svg>
        {hover !== null && (
          <Tip
            title={dayLabel(days[hover].day)}
            value={days[hover]}
            style={{ left: Math.min(width - 80, Math.max(80, center(hover))), transform: "translateX(-50%)" }}
          />
        )}
      </div>
      <TableSwitch>
        <table className="st-table">
          <thead>
            <tr>
              <th scope="col">{t("Day (UTC)")}</th>
              {MODES.map((mode) => (
                <th key={mode} scope="col">
                  {modeName(mode)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {[...days].reverse().map((d) => (
              <tr key={d.day}>
                <th scope="row">{dayLabel(d.day)}</th>
                <td>{n(d.tracker)}</td>
                <td>{n(d.ai)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableSwitch>
    </div>
  );
}

// ------------------------------------------------------------------ countries

/** Shown one by one; the rest are added up in one row. */
const TOP_COUNTRIES = 12;

function Countries({ data }: { data: StatsSummary }) {
  const [hover, setHover] = React.useState<string | null>(null);
  const all = data.countries.map((c) => ({ ...c, name: countryName(c.country) }));
  const rest = all.slice(TOP_COUNTRIES);
  const rows = all.slice(0, TOP_COUNTRIES);
  if (rest.length) {
    rows.push({
      country: "other",
      name: t("Other countries ({count})", { count: rest.length }),
      tracker: rest.reduce((sum, c) => sum + c.tracker, 0),
      ai: rest.reduce((sum, c) => sum + c.ai, 0),
    });
  }
  const max = Math.max(1, ...rows.map((r) => r.tracker + r.ai));

  return (
    <section className="st-card">
      <h2>{t("Where players are from")}</h2>
      {rows.length === 0 ? (
        <p className="st-faded">{t("No countries known yet.")}</p>
      ) : (
        <>
          <Legend />
          <ol className="st-bars" onMouseLeave={() => setHover(null)}>
            {rows.map((r) => (
              <li
                key={r.country}
                className={hover === r.country ? "st-on" : undefined}
                tabIndex={0}
                aria-label={`${r.name}: ${bothModes(r)}`}
                onMouseEnter={() => setHover(r.country)}
                onFocus={() => setHover(r.country)}
                onBlur={() => setHover(null)}
              >
                <span className="st-bar-name">
                  {flag(r.country)} {r.name}
                </span>
                <span className="st-bar">
                  <span className="st-bar-fill" style={{ width: `calc((100% - 3.5em) * ${(r.tracker + r.ai) / max})` }}>
                    {MODES.filter((mode) => r[mode] > 0).map((mode) => (
                      <span key={mode} style={{ flexGrow: r[mode], background: COLORS[mode] }} />
                    ))}
                  </span>
                  <span>{n(r.tracker + r.ai)}</span>
                </span>
                {hover === r.country && <Tip className="st-bar-tip" title={r.name} value={r} />}
              </li>
            ))}
          </ol>
          <TableSwitch>
            <table className="st-table">
              <thead>
                <tr>
                  <th scope="col">{t("Country")}</th>
                  {MODES.map((mode) => (
                    <th key={mode} scope="col">
                      {modeName(mode)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {all.map((r) => (
                  <tr key={r.country}>
                    <th scope="row">{r.name}</th>
                    <td>{n(r.tracker)}</td>
                    <td>{n(r.ai)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableSwitch>
          <CountryDays daily={data.daily} />
        </>
      )}
      <p className="st-note">
        {t("Games per country, as the connection tells it: a VPN counts where it comes out. These are games, not people.")}
        {data.unknownCountry > 0 &&
          ` ${t("No country known: {count}.", { count: n(data.unknownCountry) })}`}
      </p>
    </section>
  );
}

/** The strongest tint of a day, in percent: the number on it stays legible. */
const TINT = 50;

/** A row for each country and a column for each day, darker for more games. */
function CountryDays({ daily }: { daily: StatsDay[] }) {
  const scroller = React.useRef<HTMLDivElement>(null);
  // On a phone the table is wider than the screen: begin at the newest day.
  React.useLayoutEffect(() => {
    if (scroller.current) scroller.current.scrollLeft = scroller.current.scrollWidth;
  }, []);

  const countries = [...new Set(daily.flatMap((d) => Object.keys(d.countries)))]
    .map((country) => {
      const days = daily.map((d) => d.countries[country] ?? 0);
      return { country, days, total: days.reduce((a, b) => a + b, 0) };
    })
    .sort((a, b) => b.total - a.total || a.country.localeCompare(b.country));
  if (!countries.length) return null;
  const shown = countries.slice(0, TOP_COUNTRIES);
  const max = Math.max(1, ...shown.flatMap((c) => c.days));
  const months: Array<{ name: string; days: number }> = [];
  for (const { day } of daily) {
    const name = monthLabel(day);
    const last = months[months.length - 1];
    if (last?.name === name) last.days += 1;
    else months.push({ name, days: 1 });
  }

  return (
    <div className="st-daily">
      <h3>{t("Per day")}</h3>
      <div className="st-table-wrap" ref={scroller} tabIndex={0} role="region" aria-label={t("Per day")}>
        <table className="st-days">
          <thead>
            <tr>
              <td />
              {months.map((m) => (
                <th key={m.name} scope="colgroup" colSpan={m.days}>
                  <span>{m.name}</span>
                </th>
              ))}
            </tr>
            <tr>
              <td />
              {daily.map((d) => (
                <th key={d.day} scope="col" aria-label={dayLabel(d.day)}>
                  {Number(d.day.slice(8))}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {shown.map((c) => (
              <tr key={c.country}>
                <th scope="row">
                  {flag(c.country)} {countryName(c.country)}
                </th>
                {c.days.map((v, i) => (
                  <td
                    key={daily[i].day}
                    style={
                      v > 0
                        ? {
                            background: `color-mix(in srgb, var(--chart-tracker) ${Math.round(8 + (TINT - 8) * (v / max))}%, var(--card))`,
                          }
                        : undefined
                    }
                  >
                    {v > 0 && n(v)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="st-note">
        {t("Games begun on each of the last 30 days (UTC), the newest on the right.")}
      </p>
    </div>
  );
}

// ------------------------------------------------------------------ names

const TOP_NAMES = 15;

function Names({ names }: { names: StatsSummary["names"] }) {
  const [all, setAll] = React.useState(false);
  const shown = all ? names : names.slice(0, TOP_NAMES);
  const max = Math.max(1, ...names.map((x) => x.games));
  return (
    <section className="st-card">
      <h2>
        {t("Names of players")} {names.length > 0 && <span className="st-tile-note">{n(names.length)}</span>}
      </h2>
      {names.length === 0 ? (
        <p className="st-faded">{t("No names counted yet.")}</p>
      ) : (
        <ol className="st-bars">
          {shown.map((x) => (
            <li key={x.name} title={t("Last played on {date}", { date: date(x.last) })}>
              <span className="st-bar-name">{x.name}</span>
              <span className="st-bar">
                <span className="st-bar-fill" style={{ width: `calc((100% - 3.5em) * ${x.games / max})` }}>
                  <span style={{ flexGrow: 1, background: COLORS.tracker }} />
                </span>
                <span>{n(x.games)}</span>
              </span>
            </li>
          ))}
        </ol>
      )}
      {names.length > TOP_NAMES && (
        <button className="st-link" onClick={() => setAll(!all)} aria-expanded={all}>
          {all ? t("Show fewer names") : t("Show all {count} names", { count: n(names.length) })}
        </button>
      )}
      <p className="st-note">
        {t("The number of games in the score tracker with that name. Two people with the same name count as one. The names are kept apart from the games and the countries.")}
      </p>
    </section>
  );
}
