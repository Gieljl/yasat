import React from "react";
import { Box, Button, IconButton, Paper, Typography } from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import PaletteIcon from "@mui/icons-material/PaletteOutlined";
import { t, type Text } from "../../app/language";
import { tryCardLook, useCardLook, type CardLook } from "../players/cardLook";

const FILLS: [CardLook["fill"], Text][] = [
  ["white", "White"],
  ["ivory", "Light yellow"],
  ["cream", "Yellow"],
  ["light", "Light player's color"],
  ["soft", "More player's color"],
  ["fade", "Fading"],
];
const LINES: [CardLook["line"], Text][] = [
  ["player", "Player's color"],
  ["white", "White"],
];

/** Trying out colors for the cards of the ranking, which stays in view above it. */
export function CardColorPanel() {
  const look = useCardLook();
  const [open, setOpen] = React.useState(false);

  if (!open) {
    return (
      <Button
        size="small"
        variant="contained"
        startIcon={<PaletteIcon />}
        onClick={() => setOpen(true)}
        sx={{ position: "fixed", right: 12, bottom: 76, zIndex: 1100 }}
      >
        {t("Card color")}
      </Button>
    );
  }

  const choices = <K extends keyof CardLook>(key: K, label: Text, options: [CardLook[K], Text][]) => (
    <Box role="group" aria-label={t(label)}>
      <Typography variant="body2" sx={{ mb: 0.5 }}>
        {t(label)}
      </Typography>
      <Box sx={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 0.75 }}>
        {options.map(([value, text]) => (
          <Button
            key={value}
            size="small"
            variant={look[key] === value ? "contained" : "outlined"}
            disableElevation
            aria-pressed={look[key] === value}
            onClick={() => tryCardLook({ ...look, [key]: value })}
            sx={{ minHeight: 44, px: 0.5, fontSize: 13, lineHeight: 1.15 }}
          >
            {t(text)}
          </Button>
        ))}
      </Box>
    </Box>
  );

  return (
    <Paper
      elevation={8}
      role="region"
      aria-label={t("Card color")}
      sx={{
        position: "fixed",
        left: 0,
        right: 0,
        bottom: 0,
        // Over the bar and the Test button.
        zIndex: (theme) => theme.zIndex.modal + 2,
        maxWidth: 560,
        mx: "auto",
        boxSizing: "border-box",
        px: 1.5,
        pb: "calc(12px + env(safe-area-inset-bottom))",
        borderRadius: "16px 16px 0 0",
        display: "grid",
        gap: 1,
      }}
    >
      <Box sx={{ display: "flex", alignItems: "center" }}>
        <Typography sx={{ flex: 1, fontWeight: 900 }}>{t("Card color")}</Typography>
        <IconButton aria-label={t("Close")} onClick={() => setOpen(false)}>
          <CloseIcon />
        </IconButton>
      </Box>
      {choices("fill", "Card", FILLS)}
      {choices("line", "Line", LINES)}
    </Paper>
  );
}
