import { ButtonBase } from "@mui/material";
import { useTheme } from "@mui/material/styles";
import AddIcon from "@mui/icons-material/Add";
import { INK, SERIF } from "../../app/design";
import { t } from "../../app/language";
import { PokerChip } from "../../components/PokerChip";
import { useCardLook } from "../players/cardLook";

/** The button for the next round in the new design, in the middle of the bar. */
export function AddRoundButton({ onClick }: { onClick: () => void }) {
  const { addButton } = useCardLook();
  const theme = useTheme();
  const accent = theme.palette.primary.light;
  const plus = (size: number) => (
    <AddIcon sx={{ fontSize: size, stroke: "currentColor", strokeWidth: 1.6 }} />
  );
  const shape = {
    chip: { top: -20, width: 76, height: 76, borderRadius: "50%" },
    card: {
      top: -18,
      width: 54,
      height: 74,
      borderRadius: "8px",
      bgcolor: "#fff",
      border: `1px solid ${INK}`,
      transform: "rotate(-6deg)",
    },
    text: {
      top: 9,
      width: 92,
      height: 46,
      borderRadius: "23px",
      bgcolor: accent,
      fontFamily: SERIF,
      fontSize: 15,
      fontWeight: 900,
      gap: "2px",
    },
  }[addButton];
  return (
    <ButtonBase
      aria-label={t("Add round scores")}
      onClick={onClick}
      sx={{
        position: "absolute",
        zIndex: 5,
        left: 0,
        right: 0,
        mx: "auto",
        color: INK,
        "&:focus-visible": { outline: `3px solid ${accent}`, outlineOffset: 3 },
        ...shape,
      }}
    >
      {addButton === "chip" && (
        <PokerChip size={76} color={accent} notch={theme.scheme?.notch ?? INK}>
          {plus(36)}
        </PokerChip>
      )}
      {addButton === "card" && plus(36)}
      {addButton === "text" && (
        <>
          {plus(19)}
          {t("Round")}
        </>
      )}
    </ButtonBase>
  );
}
