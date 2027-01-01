import React from "react";
import { Badge, Box, Button, Stack, TextField, Typography } from "@mui/material";
import CheckIcon from "@mui/icons-material/Check";
import { useAppSelector } from "../../app/hooks";
import { t, type Text } from "../../app/language";
import { FullScreenDialog } from "../../components/FullScreenDialog";
import { MAX_HAND, MAX_YASAT } from "../game/scoreHands";
import { PlayerAvatar } from "../players/PlayerAvatar";
import { selectPlayers } from "../players/playersSlice";
import { isWrong, points } from "../rounds/roundEntry";
import { problemText, roundsOf, sendOp } from "./shareSession";
import { selectShare } from "./shareSlice";
import { WhoPicker } from "./WhoPicker";

/** On the device of one player: only their own points. */
export function OwnScoreDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const players = useAppSelector(selectPlayers);
  const share = useAppSelector(selectShare);
  const at = useAppSelector(roundsOf);
  const draft = share?.draft ?? { hands: {}, caller: null };
  const me = players.find((p) => p.id === share?.you);
  const sent = me ? draft.hands[me.id] : undefined;

  const [raw, setRaw] = React.useState<string | null>(null);
  const [called, setCalled] = React.useState<boolean | null>(null);
  const [error, setError] = React.useState<Text | null>(null);
  const [busy, setBusy] = React.useState(false);

  const value = raw ?? (sent === undefined ? "" : String(sent));
  const yasat = called ?? (me !== undefined && draft.caller === me.id);
  const changed = raw !== null || called !== null;
  const allIn = players.every((p) => p.id in draft.hands);

  // Another player, or a new round: start with an empty field.
  const meId = me?.id;
  React.useEffect(() => {
    setRaw(null);
    setCalled(null);
    setError(null);
  }, [open, at, meId]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const hand = points(value);
    if (!me) return;
    if (hand === null || !Number.isInteger(hand) || hand < 1 || hand > MAX_HAND) {
      setError("Enter your points: a whole number from 1 to 44");
      return;
    }
    if (yasat && hand > MAX_YASAT) {
      setError("Yasat player score should be 7 or less");
      return;
    }
    setBusy(true);
    try {
      await sendOp({ type: "hand", at, player: me.id, points: hand, yasat });
      setRaw(null);
      setCalled(null);
      setError(null);
    } catch (problem) {
      setError(problemText(problem));
    }
    setBusy(false);
  };

  return (
    <FullScreenDialog open={open} onClose={onClose} title={t("Your points")}>
      <Stack spacing={3} alignItems="center" sx={{ width: "100%", maxWidth: 420, mx: "auto", p: 2, boxSizing: "border-box" }}>
        {!me ? (
          <>
            <Typography variant="h6" component="h2">
              {t("Who are you?")}
            </Typography>
            <WhoPicker onChosen={() => undefined} />
          </>
        ) : (
          <>
            <Stack
              component="form"
              noValidate
              onSubmit={submit}
              alignItems="center"
              spacing={2}
              sx={{ width: "100%" }}
            >
              <PlayerAvatar name={me.name} color={me.color} size={72} />
              <Stack direction="row" spacing={1.5} alignItems="stretch">
                <TextField
                  value={value}
                  onChange={(event) => {
                    setRaw(event.target.value);
                    setError(null);
                  }}
                  autoFocus
                  autoComplete="off"
                  error={isWrong(value, yasat)}
                  label={t("Points")}
                  inputProps={{
                    inputMode: "numeric",
                    "aria-label": t("Points of {name}", { name: me.name }),
                    style: { fontSize: 32, textAlign: "center" },
                  }}
                  sx={{ width: 120 }}
                />
                <Button
                  variant={yasat ? "contained" : "outlined"}
                  aria-pressed={yasat}
                  aria-label={t("I called Yasat")}
                  onClick={() => {
                    setCalled(!yasat);
                    setError(null);
                  }}
                  sx={{ width: 120, fontSize: 18 }}
                >
                  Yasat
                </Button>
              </Stack>
              <Typography
                role="status"
                color={error ? "error" : "text.secondary"}
                textAlign="center"
                sx={{ minHeight: 48 }}
              >
                {error
                  ? t(error)
                  : changed || sent === undefined
                    ? t("Enter the points in your hand, and tap Yasat if you called it.")
                    : allIn
                      ? t("Everyone is in, but it is not clear who called Yasat. Was it you? Tap Yasat and Done.")
                      : t("Your points are in. You can change them until everyone is in.")}
              </Typography>
              <Button
                type="submit"
                variant="contained"
                size="large"
                disabled={busy || (!changed && sent !== undefined)}
                sx={{ minWidth: 160 }}
              >
                {t("Done")}
              </Button>
            </Stack>
            <Box sx={{ textAlign: "center" }}>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
                {t("{count} of {total} are in", {
                  count: Object.keys(draft.hands).length,
                  total: players.length,
                })}
              </Typography>
              <Box sx={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 1.5 }}>
                {players.map((player) => {
                  const isIn = player.id in draft.hands;
                  return (
                    <Badge
                      key={player.id}
                      overlap="circular"
                      color="success"
                      invisible={!isIn}
                      badgeContent={<CheckIcon titleAccess={t("is in")} sx={{ fontSize: 14 }} />}
                    >
                      <Box sx={{ opacity: isIn ? 1 : 0.45 }}>
                        <PlayerAvatar name={player.name} color={player.color} size={44} />
                      </Box>
                    </Badge>
                  );
                })}
              </Box>
            </Box>
          </>
        )}
      </Stack>
    </FullScreenDialog>
  );
}
