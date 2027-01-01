import { ButtonBase } from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import { GOLD, INK } from "../../app/design";
import { t } from "../../app/language";

/** The button for the next round in the new design: a card that sticks out of the bar. */
export function AddRoundButton({ onClick }: { onClick: () => void }) {
  return (
    <ButtonBase
      aria-label={t("Add round scores")}
      onClick={onClick}
      sx={{
        position: "absolute",
        zIndex: 5,
        top: -18,
        left: 0,
        right: 0,
        mx: "auto",
        width: 54,
        height: 74,
        borderRadius: "8px",
        border: `1px solid ${INK}`,
        bgcolor: "#fff",
        color: INK,
        transform: "rotate(-6deg)",
        "&:focus-visible": { outline: `3px solid ${GOLD}`, outlineOffset: 3 },
      }}
    >
      <AddIcon sx={{ fontSize: 36, stroke: "currentColor", strokeWidth: 1.6 }} />
    </ButtonBase>
  );
}
