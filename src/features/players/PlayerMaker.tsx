import * as React from "react";
import { Box, Button, ButtonBase, Typography } from "@mui/material";
import CheckIcon from "@mui/icons-material/Check";
import PaletteIcon from "@mui/icons-material/PaletteOutlined";
import Wheel from "@uiw/react-color-wheel";
import { hexToHsva, hsvaToHex } from "@uiw/color-convert";
import { useAppDispatch, useAppSelector } from "../../app/hooks";
import { INK, tableCloth } from "../../app/design";
import { t } from "../../app/language";
import { FullScreenDialog } from "../../components/FullScreenDialog";
import { PLAYER_COLORS, isColorTaken, textOn } from "./playerColors";
import { addPlayer, selectPlayers } from "./playersSlice";

/** Making a player in the new design: you write the name on a card of their color. */
export function PlayerMaker({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <FullScreenDialog open={open} onClose={onClose} title={t("Player editor")}>
      <Form onDone={onClose} />
    </FullScreenDialog>
  );
}

/** Inside the dialog, so that it starts empty each time. */
function Form({ onDone }: { onDone: () => void }) {
  const dispatch = useAppDispatch();
  const players = useAppSelector(selectPlayers);
  const [name, setName] = React.useState("");
  const [chosen, setChosen] = React.useState<string | null>(null);
  const [mixing, setMixing] = React.useState(false);
  const field = React.useRef<HTMLInputElement>(null);

  // Until you choose: the first color that is free.
  const color =
    chosen ?? PLAYER_COLORS.find((c) => !isColorTaken(players, c)) ?? "#9aa5a3";
  const trimmed = name.trim();
  const problem = players.some((p) => p.name === trimmed)
    ? t("This name is taken.")
    : isColorTaken(players, color)
      ? t("This color is taken.")
      : null;
  const ready = trimmed !== "" && !problem;

  const add = (another: boolean) => {
    if (!ready) return;
    dispatch(addPlayer(trimmed, color));
    if (!another) return onDone();
    setName("");
    setChosen(null);
    setMixing(false);
    field.current?.focus();
  };

  const swatch = {
    height: 48,
    borderRadius: "10px",
    border: `1px solid ${INK}`,
  };

  return (
    <Box
      component="form"
      onSubmit={(event: React.FormEvent) => {
        event.preventDefault();
        add(false);
      }}
      sx={[{ flex: 1, display: "flex", flexDirection: "column", color: "text.primary" }, tableCloth]}
    >
      <Box sx={{ width: "100%", maxWidth: 420, mx: "auto", p: 2, boxSizing: "border-box" }}>
        <Box
          sx={{
            height: 150,
            px: 2,
            display: "grid",
            placeItems: "center",
            borderRadius: "16px",
            border: `1px solid ${INK}`,
            bgcolor: color,
            color: textOn(color),
            transition: "background-color .15s",
            "&:focus-within": { outline: "3px solid", outlineColor: "text.primary", outlineOffset: 3 },
          }}
        >
          <Box
            component="input"
            ref={field}
            value={name}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setName(e.target.value)}
            autoFocus
            autoComplete="off"
            autoCapitalize="words"
            enterKeyHint="done"
            aria-label={t("Name")}
            placeholder={t("Name")}
            sx={{
              width: "100%",
              p: 1,
              border: 0,
              outline: 0,
              background: "none",
              color: "inherit",
              textAlign: "center",
              fontFamily: "inherit",
              fontSize: name.length > 11 ? 26 : 40,
              fontWeight: 900,
              "&::placeholder": { color: "inherit", opacity: 0.65 },
            }}
          />
        </Box>
        <Typography role="status" color="error" sx={{ minHeight: 28, pt: 0.5, textAlign: "center" }}>
          {problem}
        </Typography>

        <Typography sx={{ mb: 1, fontWeight: 700 }}>{t("Your color")}</Typography>
        <Box sx={{ display: "grid", gridTemplateColumns: "repeat(5, minmax(0, 1fr))", gap: 1 }}>
          {PLAYER_COLORS.map((c) => {
            const taken = isColorTaken(players, c);
            const selected = !mixing && c === color;
            return (
              <ButtonBase
                key={c}
                disabled={taken}
                aria-pressed={selected}
                aria-label={t(taken ? "color {color}, taken" : "color {color}", { color: c })}
                onClick={() => {
                  setChosen(c);
                  setMixing(false);
                }}
                sx={{
                  ...swatch,
                  bgcolor: c,
                  color: textOn(c),
                  opacity: taken ? 0.25 : 1,
                  ...(selected && { outline: "3px solid", outlineColor: (theme) => theme.palette.text.primary, outlineOffset: 2 }),
                }}
              >
                {selected && <CheckIcon />}
              </ButtonBase>
            );
          })}
          <ButtonBase
            aria-label={t("Own color")}
            aria-expanded={mixing}
            onClick={() => {
              setChosen(color);
              setMixing(!mixing);
            }}
            sx={{
              ...swatch,
              bgcolor: "background.paper",
              borderColor: "text.secondary",
              ...(mixing && { outline: "3px solid", outlineColor: (theme) => theme.palette.text.primary, outlineOffset: 2 }),
            }}
          >
            <PaletteIcon />
          </ButtonBase>
        </Box>
        {mixing && (
          <Box sx={{ mt: 2, display: "grid", placeItems: "center" }}>
            <Wheel
              color={hexToHsva(color)}
              onChange={({ hsva }) => setChosen(hsvaToHex({ ...hsva, v: 95 }))}
              width={180}
              height={180}
            />
          </Box>
        )}
      </Box>

      {/* Under the colors, and in view above the keyboard of the phone. */}
      <Box
        sx={{
          position: "sticky",
          bottom: 0,
          px: 2,
          pt: 1,
          pb: "calc(16px + env(safe-area-inset-bottom))",
        }}
      >
        <Box sx={{ maxWidth: 420, mx: "auto", display: "flex", gap: 1 }}>
          <Button
            variant="outlined"
            disabled={!ready}
            onClick={() => add(true)}
            sx={{
              flex: 1,
              minHeight: 50,
              lineHeight: 1.2,
              "&, &:hover": { bgcolor: "background.paper" },
            }}
          >
            {t("Add and make another")}
          </Button>
          <Button type="submit" variant="contained" disableElevation disabled={!ready} sx={{ flex: 1, minHeight: 50 }}>
            {t("Add")}
          </Button>
        </Box>
      </Box>
    </Box>
  );
}
