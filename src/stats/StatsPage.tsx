/**
 * The statistics page (/stats/): how many games are played, from where, and
 * with which names. The page is public like all of the site; the figures come
 * from the server (server/) only with the statistics token, its STATS_TOKEN
 * secret. The token is typed in here and kept in this tab, or on this device
 * when asked; never in the address.
 */
import React from "react";
import type { StatsSummary } from "../../server/src/stats";
import { setLanguage, t, useLanguage } from "../app/language";
import { Report } from "./Report";
import { date } from "./format";
import "./stats.css";

const SERVER = (process.env.REACT_APP_STATS_SERVER ?? "").replace(/\/+$/, "");
const TOKEN_KEY = "yasat:stats-token";

function storedToken(): string {
  try {
    return sessionStorage.getItem(TOKEN_KEY) ?? localStorage.getItem(TOKEN_KEY) ?? "";
  } catch {
    return "";
  }
}

function keepToken(token: string, remember: boolean) {
  try {
    sessionStorage.setItem(TOKEN_KEY, token);
    if (remember) localStorage.setItem(TOKEN_KEY, token);
  } catch {
    /* kept in memory only */
  }
}

function forgetToken() {
  try {
    sessionStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* nothing stored */
  }
}

/** What went wrong; the page words it, in the language of the moment. */
type Problem = "offline" | "token" | "closed" | "server";
type Load =
  | { state: "loading" }
  | { state: "ok"; data: StatsSummary }
  | { state: "error"; problem: Problem };

async function fetchStats(token: string): Promise<Load> {
  const error = (problem: Problem): Load => ({ state: "error", problem });
  try {
    const res = await fetch(`${SERVER}/stats`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    if (res.status === 401) return error("token");
    if (res.status === 404) return error("closed");
    if (!res.ok) return error("server");
    return { state: "ok", data: await res.json() };
  } catch {
    return error("offline");
  }
}

function problemText(problem: Problem): string {
  switch (problem) {
    case "offline":
      return t("Could not reach the server. Check your connection and try again.");
    case "token":
      return t("That is not the statistics token.");
    case "closed":
      return t("The server has no statistics token yet: add the secret STATS_TOKEN (see the README).");
    case "server":
      return t("Something went wrong on the server. Try again later.");
  }
}

export function StatsPage() {
  const language = useLanguage();
  const [token, setToken] = React.useState(storedToken);
  const [load, setLoad] = React.useState<Load>({ state: "loading" });

  const refresh = React.useCallback(async (withToken: string) => {
    setLoad((old) => (old.state === "ok" ? old : { state: "loading" }));
    const next = await fetchStats(withToken);
    if (next.state === "error" && next.problem === "token") {
      forgetToken();
      setToken("");
    }
    setLoad(next);
  }, []);

  React.useEffect(() => {
    if (token && SERVER) void refresh(token);
  }, [token, refresh]);

  return (
    <div className="st st-page">
      <div className="st-body">
        <header className="st-head">
          <div>
            <h1>{t("Statistics")}</h1>
            <p className="st-sub">
              <a href="/">Yasat</a>
              {load.state === "ok" &&
                load.data.since !== null &&
                ` · ${t("counted since {date}", { date: date(load.data.since) })}`}
            </p>
          </div>
          <div className="st-acts">
            <button className="st-btn st-btn-alt" onClick={() => setLanguage(language === "nl" ? "en" : "nl")}>
              {language === "nl" ? "English" : "Nederlands"}
            </button>
            {token && (
              <>
                <button className="st-btn st-btn-alt" onClick={() => void refresh(token)}>
                  {t("Refresh")}
                </button>
                <button
                  className="st-btn st-btn-alt"
                  onClick={() => {
                    forgetToken();
                    setToken("");
                    setLoad({ state: "loading" });
                  }}
                >
                  {t("Sign out")}
                </button>
              </>
            )}
          </div>
        </header>

        {!SERVER ? (
          <p className="st-msg">{t("The statistics server is not connected yet (see the README).")}</p>
        ) : !token ? (
          <SignIn
            error={load.state === "error" ? problemText(load.problem) : null}
            onSignIn={(given, remember) => {
              keepToken(given, remember);
              setToken(given);
            }}
          />
        ) : load.state === "ok" ? (
          <Report data={load.data} />
        ) : load.state === "error" ? (
          <p className="st-msg st-error" role="alert">
            {problemText(load.problem)}
          </p>
        ) : (
          <p className="st-msg">{t("Loading…")}</p>
        )}
      </div>
    </div>
  );
}

function SignIn({
  error,
  onSignIn,
}: {
  error: string | null;
  onSignIn: (token: string, remember: boolean) => void;
}) {
  const [value, setValue] = React.useState("");
  const [remember, setRemember] = React.useState(false);
  return (
    <form
      className="st-card st-signin"
      onSubmit={(e) => {
        e.preventDefault();
        if (value.trim()) onSignIn(value.trim(), remember);
      }}
    >
      <h2>{t("Sign in")}</h2>
      <p>{t("These figures are only for the maker of Yasat. Enter the statistics token.")}</p>
      {/* A fixed user name, so a password manager can keep the token. */}
      <input type="text" name="username" autoComplete="username" value="yasat-stats" readOnly hidden />
      <label className="st-field">
        <span>{t("Statistics token")}</span>
        <input
          type="password"
          name="password"
          autoComplete="current-password"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          required
        />
      </label>
      <label className="st-check">
        <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
        {t("Remember on this device")}
      </label>
      {error && (
        <p className="st-error" role="alert">
          {error}
        </p>
      )}
      <button className="st-btn" type="submit">
        {t("Show the statistics")}
      </button>
    </form>
  );
}
