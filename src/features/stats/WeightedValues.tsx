import * as React from "react";
import IconButton from "@mui/material/IconButton";
import { LiaBalanceScaleRightSolid } from "react-icons/lia";
import { FullScreenDialog } from "../../components/FullScreenDialog";
import { t } from "../../app/language";
import { WeightTable } from "./WeightTable";

export function WeightedValuesScreen({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <FullScreenDialog open={open} onClose={onClose} title={t("Weighted values")}>
      <WeightTable />
    </FullScreenDialog>
  );
}

export function WeightedValuesDialog() {
  const [open, setOpen] = React.useState(false);
  return (
    <>
      <IconButton
        onClick={() => setOpen(true)}
        aria-label={t("Weighted values")}
        color="inherit"
        size="large"
      >
        <LiaBalanceScaleRightSolid />
      </IconButton>
      <WeightedValuesScreen open={open} onClose={() => setOpen(false)} />
    </>
  );
}
