import * as React from "react";
import { useEffect, useState } from "react";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import AppBar from "@mui/material/AppBar";
import Toolbar from "@mui/material/Toolbar";
import IconButton from "@mui/material/IconButton";
import Typography from "@mui/material/Typography";
import CloseIcon from "@mui/icons-material/Close";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import Slide from "@mui/material/Slide";
import { TransitionProps } from "@mui/material/transitions";
import TextField from "@mui/material/TextField";
import { styled } from "@mui/material/styles";
import Fab from "@mui/material/Fab";
import AddIcon from "@mui/icons-material/Add";
import kill from "../../assets/audio/kill.mp3";
import kill2 from "../../assets/audio/kill2.mp3";
import doublekill from "../../assets/audio/doublekill.mp3";
import multikill from "../../assets/audio/multikill.mp3";
import megakill from "../../assets/audio/megakill.mp3";
import monsterkill from "../../assets/audio/monsterkill.mp3";
import {
  Avatar,
  Box,
  Chip,
  Divider,
  List,
  ListItem,
  ListItemAvatar,
  Stack,
  useTheme,
} from "@mui/material";
import ConfettiExplosion, { ConfettiProps } from "react-confetti-explosion";

import { useSelector } from "react-redux";
import { RootState } from "../../app/store";
import { selectPlayers } from "../players/playersSlice";
import { useAppSelector, useAppDispatch } from "../../app/hooks";
import { selectSettings } from "../settings/settingsSlice";
import { PlayerAvatar } from "../players/PlayerAvatarScore";
import { closeSnackbar, useSnackbar } from "notistack";
import {
  addScores,
  playerScore,
  selectScoreState,
  selectScores,
} from "../game/scoreSlice";
import { scoreRoundPoints, type RoundStatEvent } from "../game/roundScoring";
import { EVENT_TO_STAT_NAME } from "../play/eventLabels";
import { t } from "../../app/language";

const KILL_SOUNDS: Partial<Record<RoundStatEvent, string>> = {
  kill: kill2,
  "double-kill": doublekill,
  "multi-kill": multikill,
  "mega-kill": megakill,
  "monster-kill": monsterkill,
};

const Transition = React.forwardRef(function Transition(
  props: TransitionProps & {
    children: React.ReactElement;
  },
  ref: React.Ref<unknown>
) {
  return <Slide direction="up" ref={ref} {...props} />;
});

export function ScoreEntryDialog({ disabled = false }: { disabled?: boolean } = {}) {
  const theme = useTheme();
  const fabColor = theme.palette.mode === "light" ? "#4BCDB9" : "#7df3e1";
  const StyledFab = styled(Fab)({
    background: fabColor,
    position: "absolute",
    zIndex: 5,
    top: -30,
    left: 0,
    right: 0,
    margin: "0 auto",
  });

  const { enqueueSnackbar } = useSnackbar();
  const settings = useAppSelector(selectSettings);
  const playSound = (src: string) => {
    if (settings.sound) void new Audio(src).play();
  };
  const [open, setOpen] = React.useState(false);
  const [newScores, setNewScores] = useState<playerScore[]>([]);
  const [errorStates, setErrorStates] = useState<{ [key: string]: boolean }>(
    {}
  );
  // String values for controlled text fields (separate from numeric newScores)
  const [inputValues, setInputValues] = useState<Record<number, string>>({});

  const resetState = () => {
    setYasatPlayer(null);
    setNewScores([]);
    setErrorStates({});
    setManualYasat(false);
    setAutoYasat(true);
    setIsSmallExploding(false);
    setInputValues({});
  };

  const handleClickOpen = () => {
    setOpen(true);
  };

  const handleClose = () => {
    setOpen(false);
    resetState();
  };

  const gameStatus = useSelector((state: RootState) => state.game.status);
  const gameView = useSelector((state: RootState) => state.game.view);

  const players = useAppSelector(selectPlayers);
  const currentScores = useAppSelector(selectScores);
  const scoreState = useAppSelector(selectScoreState);

  const dispatch = useAppDispatch();
  const [yasatPlayer, setYasatPlayer] = useState<number | null>(null);
  const [autoYasat, setAutoYasat] = useState<boolean>(true);
  const [manualYasat, setManualYasat] = useState<boolean>(false);

  const [isSmallExploding, setIsSmallExploding] = React.useState(false);
  const smallProps: ConfettiProps = {
    force: 0.5,
    duration: 3000,
    particleCount: 40,
    width: 300,
    zIndex: 2000,
    colors: ["#7df3e1", "#f50057", "#FFC700"],
  };

  useEffect(() => {
    if (manualYasat) {
      setAutoYasat(false);
      return;
    }

    // Check if all player scores are entered
    const allScoresEntered = newScores.length === players.length;

    // Count the number of players with a score of 7 or less
    const lowScorePlayers = newScores.filter((player) => player.score <= 7);

    if (lowScorePlayers.length > 1) {
      // If there are more than one player with a score of 7 or less
      // Reset yasatPlayer state
      setYasatPlayer(null);
      setAutoYasat(false);
    } else if (allScoresEntered && lowScorePlayers.length === 1) {
      // Set the yasatPlayer state to the ID of the player with a score of 7 or less
      setIsSmallExploding(true);
      setYasatPlayer(lowScorePlayers[0].id);
      setAutoYasat(true);
    } else if (allScoresEntered && lowScorePlayers.length > 1) {
      // If there are more than one player with a score of 7 or less
      // Reset yasatPlayer state
      setYasatPlayer(null);
      setAutoYasat(false);
    } else {
      // Reset yasatPlayer state if conditions are not met
      setYasatPlayer(null);
    }
  }, [newScores, players, manualYasat]);

  const handleYasat = (id: number) => {
    // set yasat manually
    setManualYasat(true);

    // if the player is already selected remove the selection
    if (yasatPlayer === id) {
      setYasatPlayer(null);
      setManualYasat(false);
      setAutoYasat(true);
      setIsSmallExploding(false)
      return;
    }

    //check if score entered for the player is above 7
    if (newScores.some((player) => player.id === id && player.score > 7)) {
      enqueueSnackbar(t("Yasat score should be 7 or less"), {
        variant: "error",
      });
      return;
    }

    //check for own so no confetti is shown
    const lowScorePlayers = newScores.filter((player) => player.score <= 7 && player.score > 0);
    const yasatPlayerIndex = newScores.findIndex(
      (player) => player.id === id
    );

    if (lowScorePlayers.length > 1) {
      // check if other players have a lower score than the selected player
      if (lowScorePlayers.some((player) => player.score < newScores[yasatPlayerIndex].score) ){
        setIsSmallExploding(false);
        playSound(kill);
      } else {
        setIsSmallExploding(true);
      }
    }

    const allScoresEntered = newScores.length === players.length;

    // if no scores are entered yet and yasaty is selected show confetti
    if (newScores.length === 0 || !allScoresEntered) {
      setIsSmallExploding(true);
    }

    // set the yasatPlayer state to the id of the player who called Yasat
    setYasatPlayer(id);
  };

  const validateScores = () => {
    if (newScores.length < players.length) {
      return t("Enter all scores");
    }

    if (newScores.some((player) => !Number.isInteger(player.score))) {
      return t("Scores must be whole numbers");
    }

    if (newScores.some((player) => player.score > 44 || player.score < 1)) {
      return t("Scores must be at least 1 and cannot be higher than 44");
    }

    if (yasatPlayer === null) {
      return t("Select the player who called Yasat 🎉");
    }

    if (
      newScores.some((player) => player.id === yasatPlayer && player.score > 7)
    ) {
      return t("Yasat player score should be 7 or less");
    }

    return null;
  };

  const handleScores = () => {
    const validationError = validateScores();

    if (validationError) {
      enqueueSnackbar(validationError, { variant: "error" });
      return;
    }

    // Score in the order of the player ids, as the score history is stored.
    const entries = [...newScores].sort((a, b) => a.id - b.id);
    const before = entries.map(
      (entry) => currentScores.find((score) => score.id === entry.id)
    );
    const { results } = scoreRoundPoints(
      entries.map((entry) => entry.score),
      entries.findIndex((entry) => entry.id === yasatPlayer),
      before.map((score) => score?.score ?? 0)
    );
    const roundScores: playerScore[] = entries.map((entry, i) => ({
      id: entry.id,
      score: results[i].total,
      stats: results[i].events.map((event) => ({
        name: EVENT_TO_STAT_NAME[event],
      })),
      yasatStreak:
        entry.id === yasatPlayer ? (before[i]?.yasatStreak ?? 0) + 1 : 0,
    }));

    for (const event of results.flatMap((result) => result.events)) {
      const sound = KILL_SOUNDS[event];
      if (sound) playSound(sound);
    }

    // check if there is a score future in undo history
    if (scoreState.future.length > 0) {
      // give a message with the numer of rounds that is going to be deleted with an optopn to proceed or cancel
      enqueueSnackbar(
        t(
          'This will delete {count} rounds of redo "future". Are you sure you want to proceed?',
          { count: scoreState.future.length }
        ),
        {
          variant: "warning",
          persist: true,
          action: (key) => (
            <>
              <Button
                color="inherit"
                onClick={() => {
                  dispatch(addScores(roundScores));
                  handleClose();
                  enqueueSnackbar(t("Scores updated!"), { variant: "success" });
                  closeSnackbar(key);
                }}
              >
                {t("Yes")}
              </Button>
              <Button
                color="inherit"
                onClick={() => {
                  enqueueSnackbar(t("Scores not updated"), { variant: "info" });
                  closeSnackbar(key);
                  handleClose();
                }}
              >
                {t("No")}
              </Button>
            </>
          ),
        }
      );
      return;
    }

    // Add the new score to state
    dispatch(addScores(roundScores));

    // Close the dialog
    handleClose();

    enqueueSnackbar(t("Scores updated!"), { variant: "success" });
  };

  // add the scores entered in text fields to the roundScores state
  const handleTextFieldChange = (id: number, score: number) => {
    // if the score entered is greater than 7 and the player is the yasat player give an error

    // if the roundScores array already contains a score for the player update the score without change the position in the array
    if (newScores.some((player) => player.id === id)) {
      setNewScores((prevValues) =>
        prevValues.map((player) =>
          player.id === id ? { ...player, score: score } : player
        )
      );
      return;
    }

    setNewScores((prevValues) => [
      ...prevValues,
      { id: id, score: score, stats: [], yasatStreak: 0 },
    ]);

    if (score > 7 && id === yasatPlayer) {
      enqueueSnackbar(t("Yasat score should be 7 or less"), {
        variant: "error",
      });
      return;
    }
  };

  function stringAvatar(name: string) {
    return {
      children: `${name.slice(0, 2)}`,
    };
  }

  const getBadgecolor = (score: number) => {
    let badgecolor:
      | "default"
      | "primary"
      | "secondary"
      | "error"
      | "success"
      | "warning"
      | "info" = "primary";

    if (score === 15 || score === 65 || score === 69 || score === 0) {
      badgecolor = "success";
    } else if (score > 60) {
      badgecolor = "secondary";
    } else {
      badgecolor = "default";
    }

    return badgecolor;
  };

  return (
    <div>
      {gameStatus === "started" && !disabled && (
        <StyledFab color="primary" aria-label={t("Add round scores")} onClick={handleClickOpen}>
          <AddIcon />
        </StyledFab>
      )}
      <Dialog
        fullScreen
        open={open}
        onClose={handleClose}
        TransitionComponent={Transition}
      >
        <AppBar
          sx={{ background: "#424242", color: "primary.main", position: "relative" }}
        >
          <Toolbar>
            <IconButton
              edge="start"
              color="primary"
              onClick={handleClose}
              aria-label={t("close")}
            >
              <CloseIcon />
            </IconButton>
            <Typography sx={{ ml: 2, flex: 1 }} variant="h6" component="div">
              {t("Enter round scores")}
            </Typography>
          </Toolbar>
        </AppBar>

        <List>
          {players.map((player) => (
            <Box key={player.id}>
              <ListItem
                secondaryAction={
                  yasatPlayer === player.id ? (
                    <>
                      <Avatar sx={{ mr: 2 }} src="../../logo192.png" />
                      {isSmallExploding && !settings.lessMotion && <ConfettiExplosion {...smallProps} />}
                    </>
                  ) : (
                    <></>
                  )
                }
              >
                <Stack direction={"row"} maxWidth={"80px"}>
                  <Button
                    onClick={() => {
                      handleYasat(player.id);
                    }}
                  >
                    <ListItemAvatar>
                      {gameView === "new" ? (
                        <Avatar
                          {...stringAvatar(player.name)}
                          sx={{ bgcolor: player.color }}
                          key={player.id}
                          variant="rounded"
                        />
                      ) : (
                        <PlayerAvatar
                          name={player.name}
                          score={
                            currentScores.find(
                              (score) => score.id === player.id
                            )?.score || 0
                          }
                          id={player.id}
                          color={player.color}
                        />
                      )}
                    </ListItemAvatar>
                  </Button>

                  {gameView === "new" && (
                    <Stack alignItems={"center"} spacing={1} direction="column">
                      <Typography
                        sx={{ fontSize: 11 }}
                        color="text.secondary"
                        gutterBottom
                      >
                        {t("Points")}
                      </Typography>
                      <Chip
                        label={
                          currentScores.find((score) => score.id === player.id)
                            ?.score || 0
                        }
                        variant="filled"
                        color={getBadgecolor(
                          currentScores.find((score) => score.id === player.id)
                            ?.score || 0
                        )}
                      />
                    </Stack>
                  )}
                </Stack>

                <TextField
                  value={inputValues[player.id] ?? ""}
                  onChange={(e) => {
                    const raw = e.target.value;
                    setInputValues((prev) => ({ ...prev, [player.id]: raw }));
                    const value = Number(raw);
                    if (raw.trim() === "" || isNaN(value)) {
                      // No score: don't keep what was typed before.
                      setNewScores((prev) =>
                        prev.filter((score) => score.id !== player.id)
                      );
                    } else {
                      handleTextFieldChange(player.id, value);
                    }
                    setErrorStates((prevStates) => ({
                      ...prevStates,
                      [player.id]:
                        raw !== "" && (
                          value > 44 ||
                          value < 1 ||
                          !Number.isInteger(value) ||
                          (player.id === yasatPlayer && value > 7)
                        ),
                    }));
                  }}
                  required
                  error={errorStates[player.id] || false}
                  label={t("Score")}
                  variant="outlined"
                  inputProps={{ inputMode: "numeric" }}
                  sx={{ ml: 6, mr: 2, width: "77px" }}
                />
              </ListItem>
              <Divider sx={{ margin: 1 }} />
            </Box>
          ))}
        </List>
        <Stack
          direction={"row"}
          spacing={1}
          alignItems={"center"}
          alignSelf={"center"}
        >
          

          {autoYasat ? (
            <><Typography sx={{ fontSize: 14 }} color="text.secondary" gutterBottom>
              {t("Auto Yasat")}
            </Typography><CheckCircleOutlineIcon sx={{ fontSize: 25 }} color="success" /></>
          ) : (
            <Typography sx={{ fontSize: 14 }} color="text.secondary" gutterBottom>
              {t("Select Yasat player 🎉")}
            </Typography>
          )}
        </Stack>
        <Button
          autoFocus
          variant="contained"
          sx={{ alignSelf: "center", height: 50, width: 100, mt: 2 }}
          color="primary"
          onClick={handleScores}
        >
          {t("Save")}
        </Button>
      </Dialog>
    </div>
  );
}
