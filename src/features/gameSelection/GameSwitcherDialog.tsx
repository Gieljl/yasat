import * as React from "react";
import {
  Box,
  Button,
  Dialog,
  DialogContent,
  DialogTitle,
  IconButton,
  Stack,
  Typography,
  useTheme,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import StyleIcon from "@mui/icons-material/Style";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import {
  ActiveGame,
  GAMES,
  type GameDefinition,
  useGameSelection,
} from "./gameSelectionContext";
import { useRegicide } from "../regicide/RegicideContext";
import { useFlip7 } from "../flip7/Flip7Context";
import { RegicideLogo } from "../regicide/RegicideLogo";
import { Flip7Logo } from "../flip7/Flip7Logo";
import { t } from "../../app/language";

interface Props {
  open: boolean;
  onClose: () => void;
}

const ICONS: Record<ActiveGame, React.ReactNode> = {
  yasat: <StyleIcon sx={{ fontSize: 40 }} />,
  regicide: <RegicideLogo size={40} />,
  flip7: <Flip7Logo size={40} />,
};

export const GameSwitcherDialog: React.FC<Props> = ({ open, onClose }) => {
  const { activeGame, setActiveGame } = useGameSelection();
  const regicide = useRegicide();
  const flip7 = useFlip7();

  const isLight = useTheme().palette.mode === "light";
  const accent = (def: GameDefinition) => (isLight ? def.lightColor : def.darkColor);
  const onAccent = isLight ? "#fff" : "#222";

  const pick = (game: ActiveGame) => {
    setActiveGame(game);
    regicide.setOpen(game === "regicide");
    flip7.setOpen(game === "flip7");
    onClose();
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
      <DialogTitle sx={{ pr: 6 }}>
        {t("Switch game")}
        <IconButton
          aria-label={t("close")}
          onClick={onClose}
          sx={{ position: "absolute", right: 8, top: 8 }}
        >
          <CloseIcon />
        </IconButton>
      </DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ mt: 1 }}>
          {(Object.values(GAMES) as Array<typeof GAMES[ActiveGame]>).map(
            (def) => {
              const selected = def.id === activeGame;
              return (
                <Button
                  key={def.id}
                  variant={selected ? "contained" : "outlined"}
                  onClick={() => pick(def.id)}
                  sx={{
                    justifyContent: "flex-start",
                    textTransform: "none",
                    p: 2,
                    borderColor: accent(def),
                    color: selected ? undefined : accent(def),
                    bgcolor: selected ? accent(def) : undefined,
                    "&:hover": {
                      bgcolor: selected ? accent(def) : undefined,
                      borderColor: accent(def),
                      opacity: 0.9,
                    },
                  }}
                >
                  <Stack
                    direction="row"
                    spacing={2}
                    alignItems="center"
                    sx={{ width: "100%" }}
                  >
                    <Box
                      sx={{
                        color: selected ? onAccent : accent(def),
                        display: "flex",
                        alignItems: "center",
                      }}
                    >
                      {ICONS[def.id]}
                    </Box>
                    <Stack sx={{ flexGrow: 1, textAlign: "left" }}>
                      <Typography
                        variant="h6"
                        sx={{ color: selected ? onAccent : accent(def) }}
                      >
                        {def.label}
                      </Typography>
                      <Typography
                        variant="caption"
                        sx={{
                          color: selected ? onAccent : "text.secondary",
                        }}
                      >
                        {t(def.tagline)}
                      </Typography>
                    </Stack>
                    {selected && (
                      <CheckCircleIcon sx={{ color: onAccent }} />
                    )}
                  </Stack>
                </Button>
              );
            },
          )}
        </Stack>
      </DialogContent>
    </Dialog>
  );
};

export default GameSwitcherDialog;
