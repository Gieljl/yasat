import React from "react";
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import GroupAddIcon from "@mui/icons-material/GroupAdd";
import { CODE_LENGTH, readCode } from "../../../server/src/sharedGame";
import { useAppDispatch, useAppSelector } from "../../app/hooks";
import { t } from "../../app/language";
import { takeCodeFromAddress } from "./shareLink";
import { canShare, joinGame, leaveShare } from "./shareSession";
import { selectShare, shareLeft } from "./shareSlice";

/** The game in the link this page was opened with. */
const linkedCode = takeCodeFromAddress();

/** Joins the game of another device with its code. */
export function JoinDialog({
  open,
  onClose,
  code = "",
}: {
  open: boolean;
  onClose: () => void;
  code?: string;
}) {
  const dispatch = useAppDispatch();
  const share = useAppSelector(selectShare);
  const playing = useAppSelector((state) => state.game.status === "started");
  const [typed, setTyped] = React.useState(code);
  const titleId = React.useId();

  const connecting = share !== null && !share.joined && !share.ended;
  const notFound = share !== null && !share.joined && share.ended;
  const ready = readCode(typed);

  const cancel = () => {
    if (share && !share.joined) dispatch(shareLeft());
    onClose();
  };

  // Once it is in, the app shows the game.
  const joined = share?.joined && share.code === ready;
  React.useEffect(() => {
    if (open && joined) onClose();
  }, [open, joined, onClose]);

  return (
    <Dialog open={open} onClose={cancel} fullWidth maxWidth="xs" aria-labelledby={titleId}>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (!ready) return;
          dispatch(leaveShare());
          dispatch(joinGame(ready));
        }}
      >
        <DialogTitle id={titleId} sx={{ color: "primary.main" }}>
          {t("Join a game")}
        </DialogTitle>
        <DialogContent>
          <Stack spacing={2}>
            <Typography color="text.secondary">
              {t("The code is on the device of whoever keeps the score: menu → Share this game.")}
            </Typography>
            <TextField
              value={typed}
              onChange={(event) => {
                setTyped(event.target.value.toUpperCase());
                if (notFound) dispatch(shareLeft());
              }}
              disabled={connecting}
              label={t("Code")}
              autoFocus={!code}
              autoComplete="off"
              inputProps={{
                autoCapitalize: "characters",
                autoCorrect: "off",
                spellCheck: false,
                // With room for a space.
                maxLength: CODE_LENGTH + 1,
                style: { fontSize: 26, letterSpacing: "0.12em", textAlign: "center" },
              }}
            />
            {playing && (
              <Alert severity="warning">
                {t("There is a game on this device. If you join, its scores are deleted here.")}
              </Alert>
            )}
            {notFound && (
              <Alert severity="error">{t("There is no shared game with this code.")}</Alert>
            )}
            {connecting && <Typography role="status">{t("Connecting…")}</Typography>}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button color="inherit" onClick={cancel}>
            {t("Cancel")}
          </Button>
          <Button type="submit" variant="contained" disabled={!ready || connecting}>
            {t("Join")}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}

/** For the home page. */
export function JoinButton() {
  const [open, setOpen] = React.useState(false);
  const close = React.useCallback(() => setOpen(false), []);
  if (!canShare()) return null;
  return (
    <>
      <Button variant="outlined" startIcon={<GroupAddIcon />} onClick={() => setOpen(true)}>
        {t("Join a game")}
      </Button>
      {open && <JoinDialog open onClose={close} />}
    </>
  );
}

/** Opens by itself when the app was opened with the link of a shared game. */
export function JoinFromLink() {
  const current = useAppSelector(selectShare)?.code;
  const [open, setOpen] = React.useState(
    () => canShare() && linkedCode !== null && linkedCode !== current,
  );
  const close = React.useCallback(() => setOpen(false), []);
  return open ? <JoinDialog open onClose={close} code={linkedCode!} /> : null;
}
