import React from "react";
import {
  Box,
  Button,
  Chip,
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

const white: CardLook = { card: "white", number: "ink", icon: "player", name: "ink", bigSuit: false };
const PRESETS: { name: Text; look: CardLook }[] = [
  { name: "Icon", look: white },
  { name: "Large icon", look: { ...white, bigSuit: true } },
  { name: "Icon and name", look: { ...white, name: "player" } },
  { name: "All in color", look: { ...white, number: "player", name: "player" } },
  { name: "Colored edge", look: { ...white, card: "edge" } },
  { name: "Soft color", look: { ...white, card: "tint" } },
  { name: "Full color", look: { ...white, card: "full", bigSuit: true } },
  { name: "Red and black", look: { ...white, number: "suit", icon: "suit", name: "player" } },
];

const INKS = [
  ["ink", "Black"],
  ["suit", "Red/black"],
  ["player", "Player"],
] as const;

const same = (a: CardLook, b: CardLook) =>
  (Object.keys(a) as (keyof CardLook)[]).every((key) => a[key] === b[key]);

/** Trying out the cards of the ranking, which stay in view above it. */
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
      <Typography variant="body2" sx={{ width: 52, flexShrink: 0 }}>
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

  const full = look.card === "full";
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
      <Box sx={{ display: "flex", gap: 0.75, overflowX: "auto", pb: 0.5, flexShrink: 0 }}>
        {PRESETS.map((preset) => {
          const on = same(preset.look, look);
          return (
            <Chip
              key={preset.name}
              label={t(preset.name)}
              color={on ? "primary" : "default"}
              aria-pressed={on}
              onClick={() => tryCardLook(preset.look)}
              sx={{ flexShrink: 0 }}
            />
          );
        })}
      </Box>
      {row("card", "Card", [
        ["white", "White"],
        ["edge", "Edge"],
        ["tint", "Soft"],
        ["full", "Full"],
      ])}
      {row("number", "Number", INKS, full)}
      {row("icon", "Icon", INKS, full)}
      {row("name", "Name", INKS, full)}
      {row("bigSuit", "Large icon", [
        [false, "Off"],
        [true, "On"],
      ])}
      {full && (
        <Typography variant="caption" color="text.secondary">
          {t("On a full color the text is black or white, so that it stays readable.")}
        </Typography>
      )}
    </Paper>
  );
}
