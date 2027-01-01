import { Avatar, Chip, Stack, Typography } from "@mui/material";
import { useAppDispatch, useAppSelector } from "../../app/hooks";
import { t } from "../../app/language";
import { forgetPlayer, selectSettings, type SavedPlayer } from "../settings/settingsSlice";
import { PLAYER_COLORS } from "./playerColors";
import { addPlayer, selectPlayers } from "./playersSlice";

/** Everyone who played before and is not in this game yet: tap to add. */
export function SavedPlayers() {
  const dispatch = useAppDispatch();
  const players = useAppSelector(selectPlayers);
  const { savedPlayers } = useAppSelector(selectSettings);
  const absent = savedPlayers.filter((s) => !players.some((p) => p.name === s.name));
  if (absent.length === 0) return null;

  const add = ({ name, color }: SavedPlayer) => {
    // Colors are unique within a game. The picker gives them in lower case.
    const taken = (c: string) =>
      players.some((p) => p.color.toLowerCase() === c.toLowerCase());
    const free = taken(color) ? PLAYER_COLORS.find((c) => !taken(c)) : color;
    dispatch(addPlayer(name, free ?? color));
  };

  return (
    <Stack alignItems="center" spacing={1} sx={{ width: "min(340px, 90vw)" }}>
      <Typography variant="caption" color="text.secondary">
        {t("Played before: tap to add")}
      </Typography>
      <Stack direction="row" flexWrap="wrap" justifyContent="center" gap={1}>
        {absent.map((saved) => (
          <Chip
            key={saved.name}
            avatar={<Avatar sx={{ bgcolor: saved.color }}>{saved.name.slice(0, 1)}</Avatar>}
            label={saved.name}
            onClick={() => add(saved)}
            onDelete={() => dispatch(forgetPlayer(saved.name))}
          />
        ))}
      </Stack>
    </Stack>
  );
}
