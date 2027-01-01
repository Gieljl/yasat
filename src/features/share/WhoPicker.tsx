import { Box, Button, ButtonBase, Stack, Typography } from "@mui/material";
import { useAppDispatch, useAppSelector } from "../../app/hooks";
import { t } from "../../app/language";
import { PlayerAvatar } from "../players/PlayerAvatar";
import { selectPlayers } from "../players/playersSlice";
import { chooseYou } from "./shareSession";
import { selectShare } from "./shareSlice";

/** Which player is on this device? */
export function WhoPicker({ onChosen }: { onChosen: () => void }) {
  const dispatch = useAppDispatch();
  const players = useAppSelector(selectPlayers);
  const share = useAppSelector(selectShare);
  if (!share) return null;
  const choose = (you: number | "nobody") => {
    dispatch(chooseYou(you));
    onChosen();
  };
  return (
    <Stack alignItems="center" spacing={2} sx={{ width: "100%" }}>
      <Box sx={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 1.5 }}>
        {players.map((player) => (
          <ButtonBase
            key={player.id}
            aria-pressed={share.you === player.id}
            onClick={() => choose(player.id)}
            sx={{
              width: 104,
              p: 1.5,
              flexDirection: "column",
              justifyContent: "flex-start",
              borderRadius: 2,
              border: 2,
              borderColor: share.you === player.id ? "primary.main" : "divider",
            }}
          >
            <PlayerAvatar name={player.name} color={player.color} size={56} />
            {share.taken.includes(player.id) && (
              <Typography variant="caption" color="text.secondary" lineHeight={1.2} sx={{ mt: 1 }}>
                {t("has a device already")}
              </Typography>
            )}
          </ButtonBase>
        ))}
      </Box>
      <Button color="inherit" onClick={() => choose("nobody")}>
        {t("I only watch")}
      </Button>
    </Stack>
  );
}
