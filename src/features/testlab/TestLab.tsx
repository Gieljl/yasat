import React from "react";
import {
  Alert,
  AppBar,
  Box,
  Button,
  Chip,
  Dialog,
  IconButton,
  List,
  ListItemButton,
  ListItemText,
  ListSubheader,
  MenuItem,
  Paper,
  Radio,
  Stack,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Tabs,
  TextField,
  Toolbar,
  Typography,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import ScienceIcon from "@mui/icons-material/Science";
import { closeSnackbar } from "notistack";
import { useAppDispatch, useAppSelector } from "../../app/hooks";
import { APP_URL } from "../../app/testMode";
import { scoreRoundPoints } from "../game/roundScoring";
import { EVENT_TO_STAT_NAME } from "../play/eventLabels";
import { selectStatsWeight } from "../stats/statsSlice";
import {
  MAX_PLAYERS,
  MIN_PLAYERS,
  SCENARIOS,
  instructions,
  openAgainstBots,
  openInTracker,
  playerName,
  scenarioError,
  scenarioText,
  type Scenario,
} from "./scenario";
import { START_STATES, openState, stateText } from "./states";
import { barColor, useIsNewDesign } from "../../app/design";
import { CardColorPanel } from "./CardColorPanel";
import { DesignSwitch } from "../settings/DesignSwitch";
import { t } from "../../app/language";

const ExampleStats = React.lazy(() => import("../../stats/ExampleStats"));

const OWN = "eigen";

/** The panel of test mode: open a game under way, or make a round and play it. */
export function TestLab() {
  const dispatch = useAppDispatch();
  const isNew = useIsNewDesign();
  const weights = useAppSelector(selectStatsWeight);
  const gameStatus = useAppSelector((state) => state.game.status);
  const gameType = useAppSelector((state) => state.game.type);
  const gameView = useAppSelector((state) => state.game.view);
  const playing = gameStatus === "started";
  // Where this button covers nothing: the new design has more in its bar.
  const place = !isNew
    ? { bottom: gameType === "play" ? 6 : 96, right: 8 }
    : playing && gameView === "play"
      ? { top: 8, right: 56 }
      : { bottom: playing && gameView === "classic" ? 72 : 8, right: 8 };
  const [open, setOpen] = React.useState(gameStatus !== "started");
  const [tab, setTab] = React.useState<"states" | "round">("states");
  const [id, setId] = React.useState(SCENARIOS[0].id);
  const [scenario, setScenario] = React.useState<Scenario>(SCENARIOS[0]);
  const [hint, setHint] = React.useState<string | null>(null);
  const [failed, setFailed] = React.useState(false);
  const [statsOpen, setStatsOpen] = React.useState(false);

  const preset = SCENARIOS.find((s) => s.id === id);
  const { hands, caller, before, streak } = scenario;
  const error = scenarioError(scenario);

  const change = (patch: Partial<Scenario>) => {
    setId(OWN);
    setFailed(false);
    setScenario({ hands, caller, before, streak, ...patch });
  };
  const replaceAt = (list: number[], i: number, value: number) =>
    list.map((old, k) => (k === i ? value : old));

  const resize = (by: 1 | -1) => {
    if (by === 1) {
      change({ hands: [...hands, 20], before: [...before, 0] });
      return;
    }
    const last = hands.length - 1;
    change({
      hands: hands.slice(0, last),
      before: before.slice(0, last),
      caller: caller === last ? 0 : caller,
      streak: streak?.player === last ? undefined : streak,
    });
  };

  const weightOf = (statName: string) =>
    weights.find((w) => w.statName === statName)?.weight ?? 0;
  const results = error ? null : scoreRoundPoints(hands, caller, before).results;

  const start = (text: string | null) => {
    closeSnackbar();
    setHint(text);
    setOpen(false);
  };

  const numberField = (
    label: string,
    value: number,
    onChange: (value: number) => void
  ) => (
    <TextField
      size="small"
      value={Number.isNaN(value) ? "" : value}
      onChange={(e) =>
        onChange(e.target.value.trim() === "" ? NaN : Number(e.target.value))
      }
      inputProps={{ inputMode: "numeric", "aria-label": label, maxLength: 2 }}
      sx={{ width: 64 }}
    />
  );

  return (
    <>
      {/* On the ranking of the score tracker, where the cards are. */}
      {!open && isNew && playing && gameType !== "play" && gameView === "new" && <CardColorPanel />}
      {!open && (
        <Paper
          elevation={6}
          sx={{
            position: "fixed",
            // Clear of the score button, or of the round's result against bots.
            ...place,
            maxWidth: "calc(100vw - 16px)",
            boxSizing: "border-box",
            // Also within reach while a dialog of the game is open.
            zIndex: (theme) => theme.zIndex.modal + 1,
            p: isNew ? 0.5 : 1,
            display: "flex",
            alignItems: "center",
            gap: 1,
          }}
        >
          {hint && <Typography variant="body2">{hint}</Typography>}
          <Button
            size="small"
            variant="contained"
            startIcon={<ScienceIcon />}
            onClick={() => setOpen(true)}
            sx={{ flexShrink: 0 }}
          >
            {t("Test")}
          </Button>
          {hint && (
            <IconButton
              size="small"
              aria-label={t("Hide the explanation")}
              onClick={() => setHint(null)}
            >
              <CloseIcon fontSize="small" />
            </IconButton>
          )}
        </Paper>
      )}

      {statsOpen && (
        <React.Suspense fallback={null}>
          <ExampleStats onClose={() => setStatsOpen(false)} />
        </React.Suspense>
      )}

      <Dialog fullScreen open={open} onClose={() => setOpen(false)}>
        <AppBar sx={{ position: "relative", background: barColor, color: "primary.light" }}>
          <Toolbar>
            <IconButton
              edge="start"
              color="inherit"
              aria-label={t("Close")}
              onClick={() => setOpen(false)}
            >
              <CloseIcon />
            </IconButton>
            <Typography sx={{ ml: 2, flex: 1 }} variant="h6" component="h1">
              {t("Test mode")}
            </Typography>
            <Button color="inherit" href={APP_URL}>
              {t("Normal app")}
            </Button>
          </Toolbar>
        </AppBar>

        <Tabs value={tab} onChange={(_, next) => setTab(next)} variant="fullWidth">
          <Tab value="states" label={t("Games under way")} />
          <Tab value="round" label={t("One round")} />
        </Tabs>

        {tab === "states" && (
          <Box sx={{ width: "100%", maxWidth: 560, mx: "auto", pb: 2 }}>
            <Typography variant="body2" color="text.secondary" sx={{ px: 2, pt: 2 }}>
              {t("Tap a situation to open the app there. Your real games are left alone.")}
            </Typography>
            <DesignSwitch />
            {(["tracker", "bots"] as const).map((kind) => (
              <List
                key={kind}
                subheader={
                  <ListSubheader disableSticky sx={{ bgcolor: "transparent" }}>
                    {kind === "tracker" ? t("Score Tracker") : t("Play vs. AI")}
                  </ListSubheader>
                }
                disablePadding
              >
                {START_STATES.filter((s) => s.kind === kind).map((s) => (
                  <ListItemButton
                    key={s.id}
                    divider
                    onClick={() => {
                      dispatch(openState(s));
                      start(null);
                    }}
                  >
                    <ListItemText
                      primary={stateText(s).title}
                      secondary={stateText(s).description}
                    />
                  </ListItemButton>
                ))}
              </List>
            ))}
            <List disablePadding sx={{ mt: 2 }}>
              <ListItemButton divider onClick={() => setStatsOpen(true)}>
                <ListItemText
                  primary={t("Statistics")}
                  secondary={t("Statistics page with made-up figures")}
                />
              </ListItemButton>
            </List>
          </Box>
        )}

        {tab === "round" && (
        <Stack spacing={2} sx={{ p: 2, width: "100%", maxWidth: 560, mx: "auto", boxSizing: "border-box" }}>
          <Typography variant="body2" color="text.secondary">
            {t("Pick a situation or change the numbers, and play that round. Your real games are left alone.")}
          </Typography>

          <TextField
            select
            label={t("Situation")}
            value={id}
            helperText={preset ? scenarioText(preset).description : t("Made by yourself.")}
            onChange={(e) => {
              const next = SCENARIOS.find((s) => s.id === e.target.value);
              if (!next) return;
              setId(next.id);
              setFailed(false);
              setScenario(next);
            }}
          >
            {SCENARIOS.map((s) => (
              <MenuItem key={s.id} value={s.id}>
                {scenarioText(s).title}
              </MenuItem>
            ))}
            {id === OWN && <MenuItem value={OWN}>{t("Your own situation")}</MenuItem>}
          </TextField>

          <Table size="small" sx={{ "& td, & th": { px: 0.75 } }}>
            <TableHead>
              <TableRow>
                <TableCell>{t("Player")}</TableCell>
                <TableCell>{t("Total")}</TableCell>
                <TableCell>{t("Hand")}</TableCell>
                <TableCell>{t("Called Yasat")}</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {hands.map((points, i) => (
                <TableRow key={i}>
                  <TableCell component="th" scope="row">
                    {playerName(i)}
                  </TableCell>
                  <TableCell>
                    {numberField(t("Total of {name}", { name: playerName(i) }), before[i], (n) =>
                      change({ before: replaceAt(before, i, n) })
                    )}
                  </TableCell>
                  <TableCell>
                    {numberField(t("Hand of {name}", { name: playerName(i) }), points, (n) =>
                      change({ hands: replaceAt(hands, i, n) })
                    )}
                  </TableCell>
                  <TableCell>
                    <Radio
                      checked={caller === i}
                      onChange={() => change({ caller: i })}
                      inputProps={{ "aria-label": t("{name} called Yasat", { name: playerName(i) }) }}
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          <Stack direction="row" spacing={1}>
            <Button
              size="small"
              disabled={hands.length >= MAX_PLAYERS}
              onClick={() => resize(1)}
            >
              {t("Add player")}
            </Button>
            <Button
              size="small"
              disabled={hands.length <= MIN_PLAYERS}
              onClick={() => resize(-1)}
            >
              {t("Remove player")}
            </Button>
          </Stack>

          <Stack direction="row" spacing={1}>
            <TextField
              select
              size="small"
              label={t("Running streak of")}
              value={streak ? streak.player : ""}
              onChange={(e) =>
                change({
                  streak:
                    e.target.value === ""
                      ? undefined
                      : { player: Number(e.target.value), length: streak?.length ?? 1 },
                })
              }
              InputLabelProps={{ shrink: true }}
              SelectProps={{ displayEmpty: true }}
              sx={{ flex: 1 }}
            >
              <MenuItem value="">{t("Nobody")}</MenuItem>
              {hands.map((_, i) => (
                <MenuItem key={i} value={i}>
                  {playerName(i)}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              select
              size="small"
              label={t("Number of rounds")}
              disabled={!streak}
              value={streak?.length ?? 1}
              onChange={(e) =>
                streak &&
                change({ streak: { ...streak, length: Number(e.target.value) } })
              }
              sx={{ flex: 1 }}
            >
              {[1, 2, 3, 4, 5].map((n) => (
                <MenuItem key={n} value={n}>
                  {n}
                </MenuItem>
              ))}
            </TextField>
          </Stack>

          {error && <Alert severity="warning">{error}</Alert>}
          {failed && (
            <Alert severity="warning">
              {t("One deck of cards cannot deal these hands. Lower a hand.")}
            </Alert>
          )}

          {results && (
            <Box>
              <Typography variant="subtitle1" component="h2">
                {t("Expected result")}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {t("Weighted points of this round, without the bonus for the longest streak.")}
              </Typography>
              {results.map((r, i) => {
                const stats = r.events.map((e) => EVENT_TO_STAT_NAME[e]);
                const sum = stats.reduce((total, s) => total + weightOf(s), 0);
                const streakNow =
                  i === caller ? (streak?.player === i ? streak.length : 0) + 1 : 0;
                return (
                  <Box key={i} sx={{ py: 1, borderBottom: 1, borderColor: "divider" }}>
                    <Typography variant="body2">
                      <b>{playerName(i)}</b>:{" "}
                      {t("total {before} → {after} · weighted {weighted} · streak {streak}", {
                        before: before[i],
                        after: r.total,
                        weighted: sum > 0 ? `+${sum}` : sum,
                        streak: streakNow,
                      })}
                    </Typography>
                    <Stack direction="row" gap={0.5} flexWrap="wrap" sx={{ mt: 0.5 }}>
                      {stats.map((s, k) => (
                        <Chip
                          key={k}
                          size="small"
                          label={`${s} ${weightOf(s) > 0 ? "+" : ""}${weightOf(s)}`}
                        />
                      ))}
                    </Stack>
                  </Box>
                );
              })}
            </Box>
          )}

          <Typography variant="subtitle1" component="h2">
            {t("Play it in")}
          </Typography>
          <Button
            variant="contained"
            disabled={!!error}
            onClick={() => {
              dispatch(openInTracker(scenario));
              start(t("Tap +, {instructions}", { instructions: instructions(scenario) }));
            }}
          >
            {t("Score Tracker")}
          </Button>
          <Button
            variant="outlined"
            disabled={!!error}
            onClick={() => {
              if (dispatch(openAgainstBots(scenario))) {
                start(t("You are {name}. Choose Declare Yasat.", { name: playerName(caller) }));
              } else {
                setFailed(true);
              }
            }}
          >
            {t("Play vs. AI")}
          </Button>
        </Stack>
        )}
      </Dialog>
    </>
  );
}

export default TestLab;
