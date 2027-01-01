import * as React from "react";
import IconButton from "@mui/material/IconButton";
import QueryStatsIcon from "@mui/icons-material/QueryStats";
import { FullScreenDialog } from "../../components/FullScreenDialog";
import { t } from "../../app/language";
import { StatsTable } from "./Stats";

export function StatsFullScreenDialog() {
  const [open, setOpen] = React.useState(false);
  return (
    <>
      <IconButton
        onClick={() => setOpen(true)}
        size="large"
        aria-label={t("Statistics")}
        color="inherit"
      >
        <QueryStatsIcon />
      </IconButton>
      <FullScreenDialog open={open} onClose={() => setOpen(false)} title={t("Statistics")}>
        <StatsTable />
      </FullScreenDialog>
    </>
  );
}
