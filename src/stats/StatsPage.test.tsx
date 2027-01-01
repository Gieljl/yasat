import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { setLanguage } from "../app/language";
import { exampleStats } from "./ExampleStats";

const NOW = Date.parse("2027-01-15T12:00:00Z");

async function open(answer: () => Response) {
  vi.resetModules();
  vi.stubEnv("REACT_APP_STATS_SERVER", "https://stats.example");
  const fetch = vi.fn(async (_url: string, _init: RequestInit) => answer());
  vi.stubGlobal("fetch", fetch);
  const { StatsPage } = await import("./StatsPage");
  render(<StatsPage />);
  return fetch;
}

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  setLanguage("en");
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

test("the token opens the figures, with names and countries", async () => {
  const fetch = await open(() => Response.json(exampleStats(NOW)));
  expect(fetch).not.toHaveBeenCalled();
  await userEvent.type(screen.getByLabelText("Statistics token"), "secret");
  await userEvent.click(screen.getByRole("button", { name: "Show the statistics" }));

  expect(await screen.findByText("Games begun")).toBeInTheDocument();
  expect(screen.getByText("Anna")).toBeInTheDocument();
  expect(screen.getByLabelText(/^Netherlands: Score Tracker \d+/)).toBeInTheDocument();
  const [url, init] = fetch.mock.calls[0];
  expect(url).toBe("https://stats.example/stats");
  expect(init.headers).toEqual({ Authorization: "Bearer secret" });
  // Not ticked: only for this tab.
  expect(JSON.stringify({ ...localStorage })).not.toContain("secret");
});

test("a wrong token is forgotten", async () => {
  sessionStorage.setItem("yasat:stats-token", "wrong");
  await open(() => new Response("{}", { status: 401 }));
  expect(await screen.findByText("That is not the statistics token.")).toBeInTheDocument();
  expect(screen.getByLabelText("Statistics token")).toBeInTheDocument();
  expect(sessionStorage.getItem("yasat:stats-token")).toBeNull();
});
