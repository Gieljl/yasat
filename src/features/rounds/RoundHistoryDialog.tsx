import * as React from "react";
import IconButton from "@mui/material/IconButton";
import HistoryIcon from "@mui/icons-material/History";
import { FullScreenDialog } from "../../components/FullScreenDialog";
import { t } from "../../app/language";
import ScoreHistoryNew from "./ScoresHistoryNew";

export function RoundHistoryDialog() {
  const [open, setOpen] = React.useState(false);
  return (
    <>
      <IconButton
        onClick={() => setOpen(true)}
        size="large"
        aria-label={t("Rounds history")}
        color="inherit"
      >
        <HistoryIcon />
      </IconButton>
      <FullScreenDialog open={open} onClose={() => setOpen(false)} title={t("Rounds history")}>
        <ScoreHistoryNew />
      </FullScreenDialog>
    </>
  );
}
