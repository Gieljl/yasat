import * as React from "react";
import { Box, Button, ButtonBase, Typography } from "@mui/material";
import BackspaceIcon from "@mui/icons-material/BackspaceOutlined";
import { tableCloth } from "../../app/design";
import { t } from "../../app/language";
import { PlayerAvatar } from "../players/PlayerAvatar";
import type { player } from "../players/playersSlice";
import { isComplete, isWrong, type Inputs } from "./roundEntry";

interface Props {
  players: player[];
  totals: Map<number, number>;
  inputs: Inputs;
  /** Whose points the keys fill in. */
  active: number;
  onActivate: (playerId: number) => void;
  onChange: (index: number, raw: string) => void;
  caller: number | null;
  onCaller: (playerId: number) => void;
  message: string | null;
  isError: boolean;
  onSave: () => void;
}

/** Entering a round in the new design: a card per player, and keys of its own. */
export function ScorePad(props: Props) {
  const { players, totals, inputs, active, onActivate, onChange, caller, onCaller } = props;
  const { message, isError, onSave } = props;
  const index = Math.max(0, players.findIndex((p) => p.id === active));
  const current = inputs[active] ?? "";
  const activeRow = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    activeRow.current?.scrollIntoView?.({ block: "nearest" });
  }, [active]);

  // A number that can't get any longer starts again.
  const type = (digit: string) =>
    onChange(index, isComplete(current) || current.length > 1 ? digit : current + digit);
  const erase = () => onChange(index, current.slice(0, -1));

  // The keys of a computer do the same.
  const onKey = React.useRef<(event: KeyboardEvent) => void>(() => {});
  onKey.current = (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (/^\d$/.test(event.key)) type(event.key);
    else if (event.key === "Backspace") erase();
    else if (event.key === "Enter" && !(event.target instanceof HTMLButtonElement)) {
      const next = players[index + 1];
      if (next) onActivate(next.id);
      else onSave();
    }
  };
  React.useEffect(() => {
    const listen = (event: KeyboardEvent) => onKey.current(event);
    window.addEventListener("keydown", listen);
    return () => window.removeEventListener("keydown", listen);
  }, []);

  const key = (label: React.ReactNode, onClick: () => void, name?: string) => (
    <Button
      key={name ?? String(label)}
      aria-label={name}
      onClick={onClick}
      sx={{
        minWidth: 0,
        height: 50,
        fontSize: 23,
        fontWeight: 900,
        bgcolor: "background.paper",
        color: "text.primary",
        border: 1,
        borderColor: "divider",
        "&:hover": { bgcolor: "background.paper" },
      }}
    >
      {label}
    </Button>
  );

  return (
    <Box
      sx={[
        { flex: 1, minHeight: 0, display: "flex", flexDirection: "column", color: "text.primary" },
        tableCloth,
      ]}
    >
      <Box sx={{ flex: 1, minHeight: 0, overflowY: "auto" }}>
        <Box sx={{ maxWidth: 560, mx: "auto", p: 1.5, display: "grid", gap: 1 }}>
          {players.map((player) => {
            const isCaller = caller === player.id;
            const isActive = active === player.id;
            const raw = inputs[player.id] ?? "";
            return (
              <Box
                key={player.id}
                ref={isActive ? activeRow : undefined}
                sx={{
                  display: "flex",
                  scrollMargin: 12,
                  overflow: "hidden",
                  borderRadius: 1,
                  bgcolor: "background.paper",
                  outline: (theme) =>
                    isActive
                      ? `4px solid ${theme.palette.primary.main}`
                      : `1px solid ${theme.palette.divider}`,
                }}
              >
                <ButtonBase
                  onClick={() => onActivate(player.id)}
                  aria-pressed={isActive}
                  aria-label={
                    raw
                      ? t("{name}, {points} points", { name: player.name, points: raw })
                      : `${player.name}, ${t("no points yet")}`
                  }
                  sx={{ flex: 1, minWidth: 0, px: 1, py: 0.75, gap: 1.5, fontFamily: "inherit" }}
                >
                  <PlayerAvatar name={player.name} color={player.color} size={46} />
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{ flex: 1, textAlign: "left" }}
                  >
                    {t("total {points}", { points: totals.get(player.id) ?? 0 })}
                  </Typography>
                  <Box
                    sx={{
                      minWidth: 52,
                      pr: 1,
                      fontSize: 32,
                      fontWeight: 900,
                      lineHeight: 1,
                      textAlign: "center",
                      color: isWrong(raw, isCaller) ? "error.main" : undefined,
                    }}
                  >
                    {raw || "–"}
                  </Box>
                </ButtonBase>
                <Button
                  variant={isCaller ? "contained" : "text"}
                  color={isCaller ? "secondary" : "primary"}
                  disableElevation
                  aria-pressed={isCaller}
                  aria-label={t("{name} called Yasat", { name: player.name })}
                  onClick={() => onCaller(player.id)}
                  sx={{ width: 84, borderRadius: 0, borderLeft: 1, borderColor: "divider" }}
                >
                  Yasat
                </Button>
              </Box>
            );
          })}
        </Box>
      </Box>
      <Box
        sx={{
          flexShrink: 0,
          width: "100%",
          maxWidth: 560,
          mx: "auto",
          px: 1.5,
          pb: "calc(12px + env(safe-area-inset-bottom))",
          boxSizing: "border-box",
        }}
      >
        <Typography
          role="status"
          variant="body2"
          sx={{
            minHeight: 40,
            display: "grid",
            placeItems: "center",
            textAlign: "center",
            fontWeight: isError ? 700 : 400,
          }}
        >
          {message}
        </Typography>
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
            gap: 0.75,
          }}
        >
          {["1", "2", "3"].map((d) => key(d, () => type(d)))}
          {key(<BackspaceIcon />, erase, t("Delete the last digit"))}
          {["4", "5", "6"].map((d) => key(d, () => type(d)))}
          <Button
            variant="contained"
            disableElevation
            onClick={onSave}
            sx={{ gridColumn: 4, gridRow: "2 / 5", minWidth: 0, px: 0.5 }}
          >
            {t("Save")}
          </Button>
          {["7", "8", "9"].map((d) => key(d, () => type(d)))}
          <span />
          {key("0", () => type("0"))}
        </Box>
      </Box>
    </Box>
  );
}
