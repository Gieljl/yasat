import {
  Stack,
  Button,
  FormControl,
  IconButton,
  InputLabel,
  MenuItem,
  Select,
  SelectChangeEvent,
  Box,
  Typography,
} from "@mui/material";
import React, { useState } from "react";
import { useAppSelector, useAppDispatch } from "../../app/hooks";
import { ActionCreators } from "redux-undo";
import { setStartScores } from "../game/scoreSlice";
import { selectPlayers } from "../players/playersSlice";
import { PlayerHand } from "../players/PlayerHand";
import { PlayerList } from "../players/Players";
import { startGame, setGameView, goHome, setGameLength } from "./gameSlice";
import { GAME_LENGTH_OPTIONS, GAME_LENGTH_DESCRIPTION, type GameLength } from "./gameLength";
import HomeIcon from "@mui/icons-material/Home";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import "../../App.css";
import { Logo } from "../../components/Logo";
import { useIsNewDesign } from "../../app/design";
import { SavedPlayers } from "../players/SavedPlayers";
import {
  changeSettings,
  savePlayers,
  selectSettings,
  type TrackerView,
} from "../settings/settingsSlice";
import { AddPlayerDialog } from "../players/AddPlayerDialog";
import { t } from "../../app/language";

export const GameCreator = () => {
  const isNew = useIsNewDesign();
  const dispatch = useAppDispatch();
  const players = useAppSelector(selectPlayers);
  const { tracker } = useAppSelector(selectSettings);
  const [gameView, setGameViewState] = useState<TrackerView>(tracker.view);
  const [length, setLength] = useState<GameLength>(tracker.length);

  const handleChange = (event: SelectChangeEvent) => {
    setGameViewState(event.target.value as TrackerView);
  };

  return (
    <>
      <IconButton
        aria-label={t("Back to home")}
        color="primary"
        onClick={() => dispatch(goHome())}
        sx={{ position: "absolute", top: 8, left: 8 }}
      >
        <ArrowBackIcon />
      </IconButton>
      <Box mt={2.5} mb={-2}>
        <Logo size="small" />
      </Box>

      <Stack
        direction="column"
        alignItems="center"
        spacing={5}
        mt={4}
        sx={{
          width: "200px",
          // Clear of the bar at the bottom.
          pb: 12,
          // On one big card.
          ...(isNew && {
            width: "min(340px, 90vw)",
            boxSizing: "border-box",
            flexShrink: 0,
            bgcolor: "background.paper",
            borderRadius: 2,
            py: 4,
            mb: 13,
          }),
        }}
      >
        <Typography variant="h6" color="primary">
          {t("Score Tracker")}
        </Typography>
        {isNew ? <PlayerHand /> : <PlayerList editable />}
        {players.length < 1 && (
          <Stack direction={"column"} alignItems={"center"} textAlign="center">
            <Typography
              sx={{ fontSize: 15 }}
              color="text.secondary"
              gutterBottom
            >
              {t("Add at least 2 players")}
            </Typography>
            <Typography
              sx={{ fontSize: 15 }}
              color="text.secondary"
              gutterBottom
            >
              {t("to start the game...")}
            </Typography>
          </Stack>
        )}

        {!isNew && <AddPlayerDialog />}
        <SavedPlayers />
        <FormControl required>
          <InputLabel id="demo-simple-select-required-label">
            {t("Game View")}
          </InputLabel>
          <Select
            labelId="demo-simple-select-required-label"
            id="demo-simple-select-required"
            value={gameView}
            label={t("Game View")}
            onChange={handleChange}
            variant="outlined"
            sx={{
              height: "50px",
              width: "200px",
            }}
          >
            <MenuItem value={"classic"}>{t("Points per round")}</MenuItem>
            <MenuItem value={"new"}>{t("Weighted score")}</MenuItem>
          </Select>
        </FormControl>
        <Typography
          variant="caption"
          color="text.secondary"
          sx={{ maxWidth: 220, textAlign: "center", mt: -4 }}
        >
          {gameView === "classic"
            ? t("Track points per round and round-by-round stats.")
            : t("Score by weighted stats.")}
        </Typography>

        <FormControl required>
          <InputLabel id="game-length-label">{t("Game Length")}</InputLabel>
          <Select
            labelId="game-length-label"
            id="game-length-select"
            value={length}
            label={t("Game Length")}
            onChange={(e) => setLength(e.target.value as GameLength)}
            variant="outlined"
            sx={{ height: "50px", width: "200px" }}
          >
            {GAME_LENGTH_OPTIONS.map((opt) => (
              <MenuItem key={opt.value} value={opt.value}>
                {t(opt.label)}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
        <Typography
          variant="caption"
          color="text.secondary"
          sx={{ maxWidth: 220, textAlign: "center", mt: -4 }}
        >
          {t(GAME_LENGTH_DESCRIPTION[length])}
        </Typography>

        <Button
          disabled={players.length < 2}
          variant="contained"
          onClick={() => {
            dispatch(savePlayers(players));
            dispatch(changeSettings({ tracker: { view: gameView, length } }));
            dispatch(ActionCreators.clearHistory());
            dispatch(startGame());
            dispatch(setStartScores(players));
            dispatch(setGameView(gameView));
            dispatch(setGameLength(length));
          }}
          sx={{
            height: "50px",
            width: "200px",
          }}
        >
          {t("Start game")}
        </Button>

        <Button
          variant="text"
          startIcon={<HomeIcon />}
          onClick={() => dispatch(goHome())}
          sx={{
            height: "50px",
            width: "200px",
          }}
        >
          {t("Home")}
        </Button>
      </Stack>
    </>
  );
};
