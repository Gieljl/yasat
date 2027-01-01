import * as React from "react";
import Typography from "@mui/material/Typography";

import {
  Avatar,
  Button,
  DialogActions,
  DialogContent,
  Stack,
  TextField,
} from "@mui/material";
import { addPlayer } from "./playersSlice";
import { useAppDispatch, useAppSelector } from "../../app/hooks";
import { useState } from "react";
import Circle from "@uiw/react-color-circle";
import Wheel from "@uiw/react-color-wheel";
import { hsvaToHex } from "@uiw/color-convert";
import { FullScreenDialog } from "../../components/FullScreenDialog";
import { PlayerList } from "./Players";
import { PLAYER_COLORS } from "./playerColors";
import { selectPlayers } from "./playersSlice";
import { enqueueSnackbar } from "notistack";
import { t } from "../../app/language";

export function AddPlayerDialog() {
  const dispatch = useAppDispatch();
  const players = useAppSelector(selectPlayers);
  const [playerName, setPlayerName] = useState("");
  const [open, setOpen] = React.useState(false);
  const [hex, setHex] = useState("");
  const [hsva, setHsva] = useState({ h: 214, s: 43, v: 90, a: 1 });

  const handleClickOpen = () => {
    setOpen(true);
  };

  const handleClose = () => {
    setHex("");
    setPlayerName("");
    setOpen(false);
  };

  function stringAvatar(name: string) {
    return {
      children: `${name.slice(0, 2)}`,
    };
  }
  function changeColor(color: any) {
    setHsva(color.hsva);
    setHex(hsvaToHex(color.hsva));
  }

  const handleAdd = () => () => {
    const trimmedName = playerName.trim();
    if (players.some((player) => player.name === trimmedName)) {
      enqueueSnackbar(t("Name has to be unique. Please enter a different name."), { variant: "error" });
      return;
    }
    if (players.some((player) => player.color === hex)) {
      enqueueSnackbar(t("Color has to be unique! Use another color."), { variant: "error" });
      return;
    }
    dispatch(addPlayer(trimmedName, hex));
    handleClose();
  };

  return (
    <div>
      <Button
        onClick={handleClickOpen}
        variant="contained"
        sx={{
          height: "50px",
          width: "200px",
        }}
      >
        {t("Add player")}
      </Button>

      <FullScreenDialog open={open} onClose={handleClose} title={t("Player editor")}>
        <DialogContent >
          <Stack direction={"column"} spacing={2} alignItems={"center"}   >
            <Stack direction={"row"} spacing={2}   >
              <Stack direction={"column"} alignItems={"center"} >
                <Typography
                  sx={{ fontSize: 13 }}
                  color="text.secondary"
                  gutterBottom
                >
                  {t("Preview")}
                </Typography>
                <Avatar
                  {...stringAvatar(playerName)}
                  variant="circular"
                  sx={{
                    width: 55,
                    height: 55,
                    fontSize: "26px",
                    bgcolor: hex,
                  }}
                />
              </Stack>

              <Stack direction={"column"} maxWidth={250}>
                {players.length !== 0 && (
                  <>
                    <Typography
                      sx={{ fontSize: 13 }}
                      color="text.secondary"
                      gutterBottom
                    >
                      {t("Others")}
                    </Typography>
                    <PlayerList />
                  </>
                )}
              </Stack>
            </Stack>

            <TextField
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value)}
              required
              placeholder={t("Enter player name")}
              label={t("Name")}
              type="text"
              variant="outlined"
              inputProps={{ inputMode: "text" }}
              sx={{ width: "250px"}}
              
            />
            <Stack width={"250px"}>
              <Typography
                sx={{ mb: 2, fontSize: 13 }}
                color="text.secondary"
                gutterBottom
              >
                {t("Select a Color")}
              </Typography>
              <Stack direction={"row"}>
                <Stack width={150}>
                  <Circle
                    colors={PLAYER_COLORS}
                    color={hex}
                    onChange={(color) => {
                      setHex(color.hex);
                    }}
                  />
                </Stack>

                <Wheel
                  color={hsva}
                  onChange={(color) => changeColor(color)}
                  width={110}
                  height={110}
                />
              </Stack>
            </Stack>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button
            sx={{ margin: 1 }}
            disabled={hex === "" || playerName.trim() === ""}
            onClick={handleAdd()}
            variant="contained"
          >
            {t("Add")}
          </Button>
        </DialogActions>
      </FullScreenDialog>
    </div>
  );
}
