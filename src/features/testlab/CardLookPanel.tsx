import React from "react";
import {
  Box,
  Button,
  IconButton,
  Paper,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import TuneIcon from "@mui/icons-material/Tune";
import { t, type Text } from "../../app/language";
import { tryCardLook, useCardLook, type CardLook } from "../players/cardLook";

/** Trying out the cards of the ranking, which stays in view above it. */
export function CardLookPanel() {
  const look = useCardLook();
  const [open, setOpen] = React.useState(false);

  if (!open) {
    return (
      <Button
        size="small"
        variant="contained"
        startIcon={<TuneIcon />}
        onClick={() => setOpen(true)}
        sx={{ position: "fixed", right: 12, bottom: 76, zIndex: 1100 }}
      >
        {t("Card style")}
      </Button>
    );
  }

  const row = <K extends keyof CardLook>(
    key: K,
    label: Text,
    options: readonly (readonly [CardLook[K], Text])[],
    disabled = false
  ) => (
    <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
      <Typography variant="body2" sx={{ width: 68, flexShrink: 0 }}>
        {t(label)}
      </Typography>
      <ToggleButtonGroup
        exclusive
        fullWidth
        size="small"
        disabled={disabled}
        aria-label={t(label)}
        value={look[key]}
        onChange={(_, value) => value !== null && tryCardLook({ ...look, [key]: value })}
      >
        {options.map(([value, text]) => (
          <ToggleButton
            key={String(value)}
            value={value as string | boolean}
            sx={{
              height: 38,
              px: 0.5,
              fontSize: 13,
              lineHeight: 1.1,
              "&.Mui-selected, &.Mui-selected:hover": {
                bgcolor: "primary.main",
                color: "primary.contrastText",
              },
              "&.Mui-selected.Mui-disabled": { opacity: 0.4 },
            }}
          >
            {t(text)}
          </ToggleButton>
        ))}
      </ToggleButtonGroup>
    </Box>
  );

  return (
    <Paper
      elevation={8}
      role="region"
      aria-label={t("Card style")}
      sx={{
        position: "fixed",
        left: 0,
        right: 0,
        bottom: 0,
        // Over the bar and the Test button.
        zIndex: (theme) => theme.zIndex.modal + 2,
        maxWidth: 560,
        maxHeight: "55vh",
        overflowY: "auto",
        mx: "auto",
        boxSizing: "border-box",
        px: 1.5,
        pb: "calc(12px + env(safe-area-inset-bottom))",
        borderRadius: "16px 16px 0 0",
        display: "grid",
        gridTemplateColumns: "minmax(0, 1fr)",
        gap: 0.75,
      }}
    >
      <Box sx={{ display: "flex", alignItems: "center" }}>
        <Typography sx={{ flex: 1, fontWeight: 900 }}>{t("Card style")}</Typography>
        <IconButton aria-label={t("Close")} onClick={() => setOpen(false)}>
          <CloseIcon />
        </IconButton>
      </Box>
      {row("layout", "Layout", [
        ["left", "Chip left"],
        ["right", "Chip right"],
        ["out", "Chip on edge"],
        ["grid", "Two by two"],
      ])}
      {row("border", "Edge", [
        ["none", "None"],
        ["band", "Thick"],
        ["line", "Line"],
        ["double", "Double"],
      ])}
      {row("fill", "Card", [
        ["white", "White"],
        ["soft", "Soft"],
        ["fade", "Fade"],
        ["full", "Full"],
        ["dark", "Dark"],
      ])}
      {row(
        "loose",
        "Pile",
        [
          [false, "Overlapping"],
          [true, "Apart"],
        ],
        look.layout === "grid"
      )}
      {row(
        "coloredName",
        "Name",
        [
          [false, "Black or white"],
          [true, "Player's color"],
        ],
        look.fill === "full"
      )}
    </Paper>
  );
}
