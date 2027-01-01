import * as React from "react";
import { Box, ButtonBase, IconButton } from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import CloseIcon from "@mui/icons-material/Close";
import { useAppDispatch, useAppSelector } from "../../app/hooks";
import { INK } from "../../app/design";
import { t } from "../../app/language";
import { PlayerMaker } from "./PlayerMaker";
import { textOn } from "./playerColors";
import { removePlayer, selectPlayers } from "./playersSlice";
import { shortName } from "./shortName";

const SIZE = { width: 84, height: 116, borderRadius: "12px" };

/** The players of a new game in the new design: a card each, and a place for the next one. */
export function PlayerHand() {
  const players = useAppSelector(selectPlayers);
  const dispatch = useAppDispatch();
  const [making, setMaking] = React.useState(false);
  return (
    <>
      <Box sx={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 1.25 }}>
        {players.map(({ id, name, color }) => {
          const text = shortName(name);
          return (
            <Box
              key={id}
              sx={{
                ...SIZE,
                position: "relative",
                display: "grid",
                placeItems: "center",
                boxSizing: "border-box",
                border: `1px solid ${INK}`,
                bgcolor: color,
                color: textOn(color),
              }}
            >
              <Box
                role="img"
                aria-label={name}
                title={name}
                sx={{ fontSize: Math.min(28, 82 / Math.max(1, text.length)), fontWeight: 900 }}
              >
                {text}
              </Box>
              <IconButton
                aria-label={t("remove {name}", { name })}
                onClick={() => dispatch(removePlayer(id))}
                color="inherit"
                sx={{ position: "absolute", top: 0, right: 0, p: 1 }}
              >
                <CloseIcon sx={{ fontSize: 18 }} />
              </IconButton>
            </Box>
          );
        })}
        <ButtonBase
          onClick={() => setMaking(true)}
          sx={{
            ...SIZE,
            flexDirection: "column",
            gap: 0.5,
            px: 0.5,
            fontFamily: "inherit",
            fontSize: 14,
            fontWeight: 700,
            color: "primary.main",
            border: "2px dashed",
            borderColor: "currentColor",
          }}
        >
          <AddIcon />
          {t("Add player")}
        </ButtonBase>
      </Box>
      <PlayerMaker open={making} onClose={() => setMaking(false)} />
    </>
  );
}
