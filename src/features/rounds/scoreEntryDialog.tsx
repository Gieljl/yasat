import * as React from "react";
import {
  Box,
  Button,
  Divider,
  Fab,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import ConfettiExplosion from "react-confetti-explosion";
import { closeSnackbar, enqueueSnackbar } from "notistack";
import killed from "../../assets/audio/kill.mp3";
import kill from "../../assets/audio/kill2.mp3";
import doublekill from "../../assets/audio/doublekill.mp3";
import multikill from "../../assets/audio/multikill.mp3";
import megakill from "../../assets/audio/megakill.mp3";
import monsterkill from "../../assets/audio/monsterkill.mp3";
import { useAppDispatch, useAppSelector } from "../../app/hooks";
import { useIsNewDesign } from "../../app/design";
import { t, type Text } from "../../app/language";
import { ConfirmDialog } from "../../components/ConfirmDialog";
import { FullScreenDialog } from "../../components/FullScreenDialog";
import type { RoundStatEvent } from "../game/roundScoring";
import { addScores, selectScoreState } from "../game/scoreSlice";
import { PlayerAvatar } from "../players/PlayerAvatar";
import { selectPlayers } from "../players/playersSlice";
import { selectSettings } from "../settings/settingsSlice";
import { OwnScoreDialog } from "../share/OwnScoreDialog";
import { problemText, sendOp } from "../share/shareSession";
import { rightsOf, selectShare } from "../share/shareSlice";
import { AddRoundButton } from "./AddRoundButton";
import { ScorePad } from "./ScorePad";
import {
  entryError,
  handsOf,
  isComplete,
  isWrong,
  onlyCaller,
  points,
  scoreEntry,
  type Inputs,
} from "./roundEntry";

const KILL_SOUNDS: Partial<Record<RoundStatEvent, string>> = {
  kill,
  "double-kill": doublekill,
  "multi-kill": multikill,
  "mega-kill": megakill,
  "monster-kill": monsterkill,
};

/** The + button of the score tracker, and the page to enter a round. */
export function ScoreEntryDialog({ disabled = false }: { disabled?: boolean }) {
  const dispatch = useAppDispatch();
  const players = useAppSelector(selectPlayers);
  const { past, present, future } = useAppSelector(selectScoreState);
  const share = useAppSelector(selectShare);
  const rights = rightsOf(share);
  const mayEnter = rights.enterAll || (rights.enterOwn && share?.you !== "nobody");
  const gameStatus = useAppSelector((state) => state.game.status);
  const settings = useAppSelector(selectSettings);

  const [open, setOpen] = React.useState(false);
  const [confirming, setConfirming] = React.useState(false);
  const [typed, setInputs] = React.useState<Inputs>({});
  /** The chosen Yasat caller; without one, the only possible caller counts. */
  const [chosen, setChosen] = React.useState<number | null>(null);
  /** Why the round could not be saved, until something changes. */
  const [error, setError] = React.useState<Text | null>(null);
  const [celebrating, setCelebrating] = React.useState(false);
  /** Whose points the keys of the new design fill in. The first one to begin with. */
  const [active, setActive] = React.useState<number | null>(null);
  const isNew = useIsNewDesign();
  const fields = React.useRef<Record<number, HTMLInputElement | null>>({});

  const ids = players.map((p) => p.id);
  // In a shared game: with what others have entered on their own device.
  const inputs: Inputs = {
    ...Object.fromEntries(
      Object.entries(share?.draft.hands ?? {}).map(([id, hand]) => [id, String(hand)])
    ),
    ...typed,
  };
  const caller = chosen ?? share?.draft.caller ?? onlyCaller(ids, inputs);
  const allEntered = ids.every((id) => points(inputs[id]) !== null);
  const message =
    error ?? (allEntered && caller === null ? "Select the player who called Yasat 🎉" : null);

  // The round is saved, here or on another device.
  React.useEffect(() => {
    setOpen(false);
    setConfirming(false);
  }, [past.length]);

  const status = message
    ? t(message)
    : caller !== null
      ? t("Caller: {name}", { name: players.find((p) => p.id === caller)?.name ?? "" })
      : null;

  const choose = (id: number) => {
    setChosen(chosen === id ? null : id);
    setError(null);
  };

  const goTo = (id: number) => {
    setActive(id);
    const field = fields.current[id];
    // Only as far as needed: by itself an iPhone also moves the whole page.
    field?.focus({ preventScroll: true });
    field?.scrollIntoView?.({ block: "nearest" });
  };

  const start = () => {
    setInputs({});
    setActive(null);
    setChosen(null);
    setError(null);
    setCelebrating(false);
    // A message from before would cover the Save button.
    closeSnackbar();
    setOpen(true);
  };

  const change = (index: number, raw: string) => {
    setInputs({ ...typed, [ids[index]]: raw });
    setError(null);
    // The number keys of a phone have no Enter: go on by itself.
    const next = ids[index + 1];
    if (isComplete(raw) && next !== undefined && !inputs[next]) goTo(next);
  };

  const save = async () => {
    if (caller === null) return;
    const round = scoreEntry(ids, inputs, caller, present.playerscores);
    if (share) {
      try {
        const hands = handsOf(ids, inputs);
        await sendOp({ type: "round", at: past.length, hands, caller });
      } catch (problem) {
        setError(problemText(problem));
        return;
      }
    } else {
      dispatch(addScores(round.scores));
    }
    setOpen(false);
    setCelebrating(round.callerWon && !settings.lessMotion);
    enqueueSnackbar(t("Scores updated!"), { variant: "success", autoHideDuration: 2000 });
    if (!settings.sound) return;
    const sounds = round.events.flatMap((event) => KILL_SOUNDS[event] ?? []);
    for (const sound of round.callerWon ? sounds : [killed, ...sounds]) {
      void new Audio(sound).play();
    }
  };

  const trySave = () => {
    const problem = entryError(ids, inputs, caller);
    setError(problem);
    if (problem) return;
    if (future.length > 0) setConfirming(true);
    else void save();
  };

  return (
    <>
      {gameStatus === "started" && !disabled && mayEnter && isNew && <AddRoundButton onClick={start} />}
      {gameStatus === "started" && !disabled && mayEnter && !isNew && (
        <Fab
          aria-label={t("Add round scores")}
          onClick={start}
          sx={{
            position: "absolute",
            zIndex: 5,
            top: -30,
            left: 0,
            right: 0,
            mx: "auto",
            bgcolor: "primary.light",
            color: "#212121",
            "&:hover": { bgcolor: "primary.light" },
          }}
        >
          <AddIcon />
        </Fab>
      )}
      {celebrating && (
        <Box sx={{ position: "fixed", top: "35%", left: "50%", zIndex: 2000 }}>
          <ConfettiExplosion
            force={0.5}
            duration={3000}
            particleCount={40}
            width={300}
            colors={[isNew ? "#4f8cff" : "#7df3e1", "#f50057", "#FFC700"]}
            onComplete={() => setCelebrating(false)}
          />
        </Box>
      )}

      <OwnScoreDialog open={open && !rights.enterAll && mayEnter} onClose={() => setOpen(false)} />
      <FullScreenDialog open={open && rights.enterAll} onClose={() => setOpen(false)} title={t("Enter round scores")}>
        {isNew ? (
          <ScorePad
            players={players}
            totals={new Map(present.playerscores.map((s) => [s.id, s.score]))}
            inputs={inputs}
            active={active ?? ids[0]}
            onActivate={goTo}
            onChange={change}
            caller={caller}
            onCaller={choose}
            message={status}
            isError={message !== null}
            onSave={trySave}
          />
        ) : (
          <Stack
            component="form"
            noValidate
            onSubmit={(e: React.FormEvent) => {
              e.preventDefault();
              trySave();
            }}
            sx={{ width: "100%", maxWidth: 560, mx: "auto", p: 2, boxSizing: "border-box" }}
          >
            <Typography color="text.secondary" sx={{ mb: 1 }}>
              {t("Enter everyone's points and tap Yasat for the player who called it.")}
            </Typography>
            <Stack divider={<Divider />}>
              {players.map((player, index) => {
                const isCaller = caller === player.id;
                const total = present.playerscores.find((s) => s.id === player.id)?.score ?? 0;
                return (
                  <Stack
                    key={player.id}
                    direction="row"
                    alignItems="center"
                    spacing={1.5}
                    sx={{ py: 1.5 }}
                  >
                    <PlayerAvatar name={player.name} color={player.color} size={52} />
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Typography variant="body2" color="text.secondary">
                        {t("total {points}", { points: total })}
                      </Typography>
                    </Box>
                    <TextField
                      value={inputs[player.id] ?? ""}
                      onChange={(e) => change(index, e.target.value)}
                      onKeyDown={(e) => {
                        const next = ids[index + 1];
                        if (e.key !== "Enter" || next === undefined) return;
                        e.preventDefault();
                        goTo(next);
                      }}
                      autoFocus={index === 0}
                      autoComplete="off"
                      error={isWrong(inputs[player.id], isCaller)}
                      label={t("Points")}
                      inputRef={(el: HTMLInputElement | null) => {
                        fields.current[player.id] = el;
                      }}
                      inputProps={{
                        inputMode: "numeric",
                        "aria-label": t("Points of {name}", { name: player.name }),
                      }}
                      sx={{ width: 84, flexShrink: 0 }}
                    />
                    <Button
                      variant={isCaller ? "contained" : "outlined"}
                      aria-pressed={isCaller}
                      aria-label={t("{name} called Yasat", { name: player.name })}
                      onClick={() => choose(player.id)}
                      sx={{ flexShrink: 0, height: 48 }}
                    >
                      Yasat
                    </Button>
                  </Stack>
                );
              })}
            </Stack>
            <Typography
              color={message ? "error" : "text.secondary"}
              sx={{ mt: 2, minHeight: 24, textAlign: "center" }}
              role="status"
            >
              {status}
            </Typography>
            <Button type="submit" variant="contained" size="large" sx={{ mt: 2, alignSelf: "center" }}>
              {t("Save")}
            </Button>
          </Stack>
        )}
      </FullScreenDialog>

      <ConfirmDialog
        open={confirming}
        onClose={() => setConfirming(false)}
        onConfirm={() => void save()}
        title={t("Save this round?")}
        text={t("You undid {count} rounds. After saving you cannot bring them back.", {
          count: future.length,
        })}
        action={t("Save")}
      />
    </>
  );
}
