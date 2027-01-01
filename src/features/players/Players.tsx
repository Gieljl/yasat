import { Stack, Badge, IconButton } from "@mui/material";
import CancelIcon from "@mui/icons-material/Cancel";
import { useAppDispatch, useAppSelector } from "../../app/hooks";
import { removePlayer, selectPlayers } from "./playersSlice";
import { PlayerAvatar } from "./PlayerAvatar";
import { t } from "../../app/language";

interface PlayerListProps {
  /** When true, each avatar shows a small delete badge. */
  editable?: boolean;
}

export function PlayerList({ editable = false }: PlayerListProps = {}) {
  const players = useAppSelector(selectPlayers);
  const dispatch = useAppDispatch();

  if (editable) {
    return (
      <Stack direction="row" flexWrap="wrap" justifyContent="center" gap={1.5}>
        {players.map((player) => (
          <Badge
            key={player.id}
            overlap="circular"
            anchorOrigin={{ vertical: "top", horizontal: "right" }}
            badgeContent={
              <IconButton
                size="small"
                aria-label={t("remove {name}", { name: player.name })}
                onClick={() => dispatch(removePlayer(player.id))}
                sx={{
                  p: 0,
                  color: "error.main",
                  bgcolor: "background.paper",
                  "&:hover": { bgcolor: "background.paper" },
                }}
              >
                <CancelIcon fontSize="small" />
              </IconButton>
            }
          >
            <PlayerAvatar name={player.name} color={player.color} size={60} />
          </Badge>
        ))}
      </Stack>
    );
  }

  return (
    <Stack direction="row" flexWrap="wrap" gap={1}>
      {players.map((player) => (
        <PlayerAvatar key={player.id} name={player.name} color={player.color} size={56} />
      ))}
    </Stack>
  );
}
