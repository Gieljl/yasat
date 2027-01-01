import React from "react";
import {
  Box,
  Button,
  Stack,
  Typography,
} from "@mui/material";
import SmartToyIcon from "@mui/icons-material/SmartToy";
import HelpOutlineIcon from "@mui/icons-material/HelpOutline";
import ScoreboardIcon from "@mui/icons-material/Scoreboard";
import SwapHorizIcon from "@mui/icons-material/SwapHoriz";
import { useAppDispatch } from "../../app/hooks";
import { setGameType, startNewGame } from "./gameSlice";
import "../../App.css";
import { RulesDialog } from "./RulesDialog";
import { GameSwitcherDialog } from "../gameSelection/GameSwitcherDialog";
import {
  GAMES,
  useGameSelection,
} from "../gameSelection/gameSelectionContext";
import { Logo } from "../../components/Logo";
import { INK, barColor, useIsNewDesign } from "../../app/design";
import { DesignSwitch } from "../settings/DesignSwitch";
import { t } from "../../app/language";
import { JoinButton } from "../share/JoinDialog";

export const HomePage: React.FC = () => {
  const isNew = useIsNewDesign();
  const dispatch = useAppDispatch();
  const [rulesOpen, setRulesOpen] = React.useState(false);
  const [switcherOpen, setSwitcherOpen] = React.useState(false);
  const { activeGame } = useGameSelection();
  const activeGameDef = GAMES[activeGame];

  const choose = (mode: "unranked" | "play") => {
    dispatch(setGameType(mode));
    dispatch(startNewGame());
  };

  const dialogs = (
    <>
      <GameSwitcherDialog open={switcherOpen} onClose={() => setSwitcherOpen(false)} />
      <RulesDialog open={rulesOpen} onClose={() => setRulesOpen(false)} />
    </>
  );

  if (isNew) {
    const mode = (title: string, text: string, onClick: () => void, colors: object) => (
      <Button
        onClick={onClick}
        sx={{
          ...colors,
          "&:hover": colors,
          display: "block",
          textAlign: "left",
          px: 2.5,
          py: 1.5,
          lineHeight: 1.35,
        }}
      >
        <Box component="span" sx={{ display: "block", fontSize: 21 }}>
          {title}
        </Box>
        <Box component="span" sx={{ display: "block", fontSize: 15, fontWeight: 400 }}>
          {text}
        </Box>
      </Button>
    );
    return (
      <Stack
        sx={{
          flex: "1 0 auto",
          width: "100%",
          maxWidth: 460,
          boxSizing: "border-box",
          px: 2,
          // Clear of the bar at the bottom.
          pb: "80px",
        }}
      >
        <Box sx={{ flex: 1, display: "grid", placeItems: "center", minHeight: 210 }}>
          <Logo size="big" />
        </Box>
        <Box sx={{ mb: 1.5 }}>
          <DesignSwitch />
        </Box>
        <Stack spacing={1.25}>
          {mode(
            t("Score Tracker"),
            t("For in-person games. Tap scores as you play."),
            () => choose("unranked"),
            { bgcolor: "#fff", color: INK }
          )}
          {mode(t("Play vs. AI"), t("Live card game against bots."), () => choose("play"), {
            bgcolor: barColor,
            color: "primary.light",
          })}
          <JoinButton />
          <Stack direction="row" spacing={1.25} sx={{ "& > *": { flex: 1, minHeight: 50 } }}>
            <Button variant="outlined" onClick={() => setRulesOpen(true)}>
              {t("Rules")}
            </Button>
            <Button variant="outlined" onClick={() => setSwitcherOpen(true)}>
              {t("Switch game")}
            </Button>
          </Stack>
        </Stack>
        {dialogs}
      </Stack>
    );
  }

  return (
    <Stack
      direction="column"
      alignItems="center"
      spacing={4}
      sx={{ width: "100%", pt: 5, pb: 10 }}
    >
      <Box mt={2}>
        <Logo size="big" />
      </Box>

      <DesignSwitch />

      <Typography variant="h5" sx={{ color: "primary.main" }}>
        {t("Choose a game mode")}
      </Typography>

      <Stack direction="column" spacing={3} alignItems="center">
        <Button
          variant="contained"
          size="large"
          startIcon={<ScoreboardIcon />}
          onClick={() => choose("unranked")}
          sx={{ width: 260, height: 60, fontSize: 18 }}
        >
          {t("Score Tracker")}
        </Button>
        <Typography variant="caption" color="text.secondary" sx={{ mt: -2, mb: -2, maxWidth: 280, textAlign: "center" }}>
          {t("For in-person games. Tap scores as you play.")}
        </Typography>

        <Button
          variant="outlined"
          size="large"
          startIcon={<SmartToyIcon />}
          onClick={() => choose("play")}
          sx={{ width: 260, height: 60, fontSize: 18 }}
        >
          {t("Play vs. AI")}
        </Button>
        <Typography variant="caption" color="text.secondary" sx={{ mt: -2, mb: -2, maxWidth: 280, textAlign: "center" }}>
          {t("Live card game against bots.")}
        </Typography>

        <Button
          variant="text"
          size="large"
          startIcon={<HelpOutlineIcon />}
          onClick={() => setRulesOpen(true)}
          sx={{ width: 260, height: 60, fontSize: 18 }}
        >
          {t("Rules")}
        </Button>
      </Stack>

      <Stack spacing={2} alignItems="center" sx={{ width: "100%", pt: 2 }}>
        <JoinButton />
        <Button
          aria-label={t("Switch game")}
          variant="outlined"
          size="medium"
          startIcon={<SwapHorizIcon />}
          onClick={() => setSwitcherOpen(true)}
        >
          {t("Switch game ({game})", { game: activeGameDef.label })}
        </Button>
      </Stack>

      {dialogs}
    </Stack>
  );
};

export default HomePage;
