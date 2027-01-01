import React from "react";
import { Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle } from "@mui/material";
import CloudOffIcon from "@mui/icons-material/CloudOff";
import DevicesIcon from "@mui/icons-material/Devices";
import VisibilityIcon from "@mui/icons-material/Visibility";
import EditIcon from "@mui/icons-material/Edit";
import { useAppSelector } from "../../app/hooks";
import { t } from "../../app/language";
import { selectPlayers } from "../players/playersSlice";
import { ShareDialog } from "./ShareDialog";
import { WhoPicker } from "./WhoPicker";
import { isGuest, rightsOf, selectShare } from "./shareSlice";

/**
 * Under the scores of a shared game: that it is shared, and what this device may do. A quiet
 * line, that only stands out when something is wrong.
 */
export function ShareBar() {
  const share = useAppSelector(selectShare);
  const players = useAppSelector(selectPlayers);
  const [open, setOpen] = React.useState(false);
  const titleId = React.useId();
  if (!share) return null;

  const guest = isGuest(share);
  const { enterOwn, enterAll } = rightsOf(share);
  const me = players.find((p) => p.id === share.you);
  const count = Object.keys(share.draft.hands).length;

  let icon = <DevicesIcon />;
  let text: string;
  if (share.ended) {
    icon = <VisibilityIcon />;
    text = t("Sharing has stopped. These are the last scores.");
  } else if (!share.online) {
    icon = <CloudOffIcon />;
    text = t("No connection. Connecting again…");
  } else if (count > 0 && share.access === "own") {
    text = t("{count} of {total} are in", { count, total: players.length });
  } else if (!guest) {
    text = t("Shared");
  } else if (enterAll) {
    icon = <EditIcon />;
    text = t("You can enter scores");
  } else if (enterOwn && me) {
    icon = <EditIcon />;
    text = t("You play as {name}", { name: me.name });
  } else {
    icon = <VisibilityIcon />;
    text = t("You are watching");
  }

  const asks = enterOwn && share.you === null;
  const alert = share.ended || !share.online;
  const tappable = !guest || enterOwn;
  return (
    <>
      <Chip
        icon={icon}
        label={text}
        size="small"
        variant={alert ? "outlined" : "filled"}
        onClick={tappable ? () => setOpen(true) : undefined}
        role={tappable ? "button" : "status"}
        sx={{
          alignSelf: "center",
          flexShrink: 0,
          maxWidth: "calc(100% - 16px)",
          ...(!alert && {
            position: "relative",
            bgcolor: "transparent",
            color: "text.secondary",
            fontWeight: 400,
            // Small to see, large enough to tap.
            "&::after": { content: '""', position: "absolute", inset: "-10px 0" },
          }),
        }}
      />
      {!guest && <ShareDialog open={open} onClose={() => setOpen(false)} />}
      {enterOwn && (
        <Dialog open={open || asks} onClose={() => setOpen(false)} aria-labelledby={titleId}>
          <DialogTitle id={titleId} sx={{ color: "primary.main", textAlign: "center" }}>
            {t("Who are you?")}
          </DialogTitle>
          <DialogContent>
            <WhoPicker onChosen={() => setOpen(false)} />
          </DialogContent>
          {!asks && (
            <DialogActions>
              <Button onClick={() => setOpen(false)}>{t("Close")}</Button>
            </DialogActions>
          )}
        </Dialog>
      )}
    </>
  );
}
