import React from "react";
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  FormControlLabel,
  FormLabel,
  Radio,
  RadioGroup,
  Stack,
  Typography,
} from "@mui/material";
import IosShareIcon from "@mui/icons-material/IosShare";
import { enqueueSnackbar } from "notistack";
import type { Access } from "../../../server/src/sharedGame";
import { useAppDispatch, useAppSelector } from "../../app/hooks";
import { t, type Text } from "../../app/language";
import { isTestMode } from "../../app/testMode";
import { QrCode } from "./QrCode";
import { linkTo, spaced } from "./shareLink";
import { changeAccess, problemText, startSharing, stopSharing } from "./shareSession";
import { selectShare } from "./shareSlice";

const CHOICES: readonly { access: Access; label: Text; text: Text }[] = [
  { access: "view", label: "Only watch", text: "Others see the scores, you enter them." },
  {
    access: "own",
    label: "Enter their own score",
    text: "Everyone enters their own points. Once all are in, the round is saved.",
  },
  { access: "all", label: "Enter everything", text: "Others enter whole rounds too, and can undo them." },
];

/** For the device that has the game: share it, and choose what others may do. */
export function ShareDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const dispatch = useAppDispatch();
  const share = useAppSelector(selectShare);
  const [chosen, setChosen] = React.useState<Access>("own");
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<Text | null>(null);
  const titleId = React.useId();

  const start = async () => {
    setBusy(true);
    setError(null);
    try {
      await dispatch(startSharing(chosen));
    } catch (problem) {
      setError(problemText(problem));
    }
    setBusy(false);
  };

  const sendLink = async (code: string) => {
    const url = linkTo(code);
    try {
      if (navigator.share) await navigator.share({ title: "Yasat", url });
      else {
        await navigator.clipboard.writeText(url);
        enqueueSnackbar(t("Link copied."), { variant: "success", autoHideDuration: 2000 });
      }
    } catch (problem) {
      // Closing the share sheet is not a problem.
      if ((problem as Error).name !== "AbortError") setError("That did not work. Use the code.");
    }
  };

  const access = share ? share.access : chosen;
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs" aria-labelledby={titleId}>
      <DialogTitle id={titleId} sx={{ color: "primary.main" }}>
        {t("Share this game")}
      </DialogTitle>
      <DialogContent>
        <Stack spacing={2.5}>
          {share && (
            <Stack alignItems="center" spacing={1}>
              <QrCode text={linkTo(share.code)} label={t("QR code to join this game")} />
              <Typography variant="h4" component="p" sx={{ fontWeight: 700, letterSpacing: "0.08em" }}>
                {spaced(share.code)}
              </Typography>
              <Typography variant="body2" color="text.secondary" textAlign="center">
                {t("Scan this with the camera of another phone, or enter the code there under “Join a game”.")}
              </Typography>
              <Button startIcon={<IosShareIcon />} onClick={() => sendLink(share.code)}>
                {t("Send link")}
              </Button>
              <Typography variant="body2" role="status">
                {share.online
                  ? t("Other devices: {count}", { count: share.devices - 1 })
                  : t("No connection. Connecting again…")}
              </Typography>
            </Stack>
          )}
          <FormControl disabled={busy || (share !== null && !share.online)}>
            <FormLabel id={`${titleId}-access`}>{t("What may others do?")}</FormLabel>
            <RadioGroup
              aria-labelledby={`${titleId}-access`}
              value={access}
              onChange={(_, value) => {
                setChosen(value as Access);
                if (share) void changeAccess(value as Access);
              }}
            >
              {CHOICES.map((choice) => (
                <FormControlLabel
                  key={choice.access}
                  value={choice.access}
                  control={<Radio />}
                  sx={{ alignItems: "flex-start", mt: 1 }}
                  label={
                    <>
                      <Typography sx={{ pt: 1 }}>{t(choice.label)}</Typography>
                      <Typography variant="body2" color="text.secondary">
                        {t(choice.text)}
                      </Typography>
                    </>
                  }
                />
              ))}
            </RadioGroup>
          </FormControl>
          {error && <Alert severity="error">{t(error)}</Alert>}
          <Typography variant="caption" color="text.secondary">
            {isTestMode
              ? t("In test mode the code only works in this browser.")
              : t("While you share, the names and scores are on the server of Yasat. They are deleted when you stop, or after 7 days without changes.")}
          </Typography>
        </Stack>
      </DialogContent>
      <DialogActions>
        {share && (
          <Button color="error" onClick={() => void dispatch(stopSharing())} sx={{ mr: "auto" }}>
            {t("Stop sharing")}
          </Button>
        )}
        <Button color={share ? "primary" : "inherit"} onClick={onClose}>
          {t("Close")}
        </Button>
        {!share && (
          <Button variant="contained" disabled={busy} onClick={start}>
            {t("Share")}
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
}
