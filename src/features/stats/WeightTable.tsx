import * as React from "react";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import IconButton from "@mui/material/IconButton";
import AddIcon from "@mui/icons-material/Add";
import RemoveIcon from "@mui/icons-material/Remove";
import InfoIcon from "@mui/icons-material/Info";
import {
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  SelectChangeEvent,
  Typography,
  Stack,
  Button,
} from "@mui/material";

import { useAppSelector } from "../../app/hooks";
import { useAppDispatch } from "../../app/hooks";

import {
  selectStatsWeight,
  resetStats,
  updateStatWeight,
  updateGameType,
  selectStatsGameType,
} from "./statsSlice";
import { SnackbarKey, closeSnackbar, enqueueSnackbar } from "notistack";
import { t } from "../../app/language";
import { isGuest, selectShare } from "../share/shareSlice";

export function WeightTable() {
  const dispatch = useAppDispatch();
  const statsGameType = useAppSelector(selectStatsGameType);
  const statsWeights = useAppSelector(selectStatsWeight);
  // In the game of another device that one sets them.
  const readOnly = isGuest(useAppSelector(selectShare));
  const [gameType, setGameTypeState] = React.useState(statsGameType);

  React.useEffect(() => {
    // Update the Redux store when local state changes
    dispatch(updateGameType(gameType));
  }, [gameType, dispatch]);

  const handleChange = (event: SelectChangeEvent) => {
    const newGameType = event.target.value;

    setGameTypeState(newGameType);

    // If gameType is default, set statsWeights to default
    if (newGameType === "default") {
      dispatch(resetStats());
    }
  };

  const handleIncrement = (statName: string) => {
    const statToUpdate = statsWeights.find(
      (stat) => stat.statName === statName
    );
    if (statToUpdate !== undefined) {
      const updatedWeight = statToUpdate.weight + 1;
      dispatch(updateStatWeight({ statName, weight: updatedWeight }));
    }
  };

  const handleDecrement = (statName: string) => {
    const statToUpdate = statsWeights.find(
      (stat) => stat.statName === statName
    );
    if (statToUpdate !== undefined) {
      const updatedWeight = statToUpdate.weight - 1;
      dispatch(updateStatWeight({ statName, weight: updatedWeight }));
    }
  };

  const handleStreakInfo = () => {
    const action = (snackbarId: SnackbarKey | undefined) => (
      <Button
        onClick={() => {
          closeSnackbar(snackbarId);
        }}
        color="inherit"
      >
        {t("close")}
      </Button>
    );
    enqueueSnackbar(
      t("Player(s) with the highest streak of the game will get 1 * weighted value as a Bonus."),
      {
        variant: "info",
        action,
      }
    );
  };

  return (
    <>
      <FormControl sx={{ margin: 3, ...(readOnly && { display: "none" }) }} required>
        <InputLabel id="weights-label">
          {t("Game Type")}
        </InputLabel>
        <Select
          labelId="weights-label"
          id="simple-select-required"
          value={gameType}
          label={t("Game Type")}
          onChange={handleChange}
          variant="outlined"
        >
          <MenuItem value={"default"}>{t("Default")}</MenuItem>
          <MenuItem value={"custom"}>{t("Custom")}</MenuItem>
        </Select>
      </FormControl>
      <TableContainer>
        <Table stickyHeader sx={{ minWidth: "100%" }}>
          <TableHead>
            <TableRow
              sx={{ "&:last-child td, &:last-child th": { border: 0 } }}
            >
              <TableCell>{t("Stat")}</TableCell>
              <TableCell align="center">{t("Weighted Value")}</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {statsWeights.map((row) => (
              <TableRow
                key={row.statName}
                sx={{ "&:last-child td, &:last-child th": { border: 0 } }}
              >
                <TableCell component="th" scope="row">
                  <Stack direction="row" alignItems="center">
                    <Typography>
                      {row.statName === "Longest Streak"
                        ? t("Longest Streak")
                        : row.statName}
                    </Typography>
                    {row.statName === "Longest Streak" ? (
                      <IconButton
                        size="small"
                        aria-label={t("About {game}", { game: t("Longest Streak") })}
                        onClick={handleStreakInfo}
                        sx={{ ml: 1 }}
                      >
                        <InfoIcon fontSize="small" />
                      </IconButton>
                    ) : null}
                  </Stack>
                </TableCell>
                <TableCell align="center">
                  {gameType === "custom" && !readOnly ? (
                    <Stack
                      direction="row"
                      alignItems="center"
                      justifyContent="center"
                      spacing={1}
                    >
                      <IconButton
                        color="primary"
                        aria-label={`${row.statName} -1`}
                        onClick={() => handleDecrement(row.statName)}
                      >
                        <RemoveIcon />
                      </IconButton>
                      <Typography>{row.weight}</Typography>
                      <IconButton
                        color="primary"
                        aria-label={`${row.statName} +1`}
                        onClick={() => handleIncrement(row.statName)}
                      >
                        <AddIcon />
                      </IconButton>
                    </Stack>
                  ) : (
                    row.weight
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </>
  );
}
