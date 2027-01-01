import * as React from "react";
import Drawer from "@mui/material/Drawer";
import List from "@mui/material/List";
import ListItemIcon from "@mui/material/ListItemIcon";
import ListItemText from "@mui/material/ListItemText";
import { IconButton, ListItemButton, useTheme } from "@mui/material";
import SettingsIcon from "@mui/icons-material/Settings";
import MenuIcon from "@mui/icons-material/Menu";
import InfoIcon from "@mui/icons-material/Info";
import Brightness4Icon from "@mui/icons-material/Brightness4";
import Brightness7Icon from "@mui/icons-material/Brightness7";
import RefreshIcon from "@mui/icons-material/Refresh";
import HelpOutlineIcon from "@mui/icons-material/HelpOutline";
import ReplayIcon from "@mui/icons-material/Replay";
import ExitToAppIcon from "@mui/icons-material/ExitToApp";
import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";
import ScienceIcon from "@mui/icons-material/Science";
import SwapHorizIcon from "@mui/icons-material/SwapHoriz";
import { closeSnackbar } from "notistack";
import { ActionCreators } from "redux-undo";
import { useAppDispatch, useAppSelector } from "../../app/hooks";
import { APP_URL, TEST_URL, isTestMode } from "../../app/testMode";
import { t } from "../../app/language";
import { ConfirmDialog } from "../../components/ConfirmDialog";
import { goHome } from "../game/gameSlice";
import { RulesDialog } from "../game/RulesDialog";
import { resetScores, setStartScores } from "../game/scoreSlice";
import { endGame } from "../play/playSlice";
import { resetPlayers, selectPlayers } from "../players/playersSlice";
import { changeSettings, savePlayers } from "../settings/settingsSlice";
import { SettingsDialog } from "../settings/SettingsDialog";
import {
  GAMES,
  NEW_YASAT_URL,
  useGameSelection,
} from "../gameSelection/gameSelectionContext";
import { GameSwitcherDialog } from "../gameSelection/GameSwitcherDialog";
import { AboutDialog } from "./AboutDialog";

type OpenDialog = "settings" | "switcher" | "rules" | "about" | "leave" | "again";

export default function Menu() {
  const theme = useTheme();
  const dispatch = useAppDispatch();
  const game = useAppSelector((state) => state.game);
  const players = useAppSelector(selectPlayers);
  const { label } = GAMES[useGameSelection().activeGame];
  const [open, setOpen] = React.useState(false);
  const [dialog, setDialog] = React.useState<OpenDialog | null>(null);
  const closeDialog = () => setDialog(null);

  const playing = game.status === "started";
  const inTrackerGame = playing && game.type !== "play";
  const isDark = theme.palette.mode === "dark";

  /** End the game and return to the home screen. Settings and weights stay. */
  const leaveGame = () => {
    if (inTrackerGame) dispatch(savePlayers(players));
    dispatch(goHome());
    dispatch(endGame());
    dispatch(resetPlayers());
    dispatch(resetScores());
    dispatch(ActionCreators.clearHistory());
  };

  const playAgain = () => {
    dispatch(resetScores());
    dispatch(ActionCreators.clearHistory());
    dispatch(setStartScores(players));
  };

  const item = (icon: React.ReactNode, text: string, action: (() => void) | string) => (
    <ListItemButton
      {...(typeof action === "string" ? { component: "a", href: action } : { onClick: action })}
    >
      <ListItemIcon>{icon}</ListItemIcon>
      <ListItemText primary={text} />
    </ListItemButton>
  );

  return (
    <>
      <IconButton
        color="inherit"
        aria-label={t("Menu")}
        onClick={() => {
          // A message would cover part of the menu.
          closeSnackbar();
          setOpen(true);
        }}
      >
        <MenuIcon />
      </IconButton>

      <Drawer anchor="bottom" open={open} onClose={() => setOpen(false)}>
        <List onClick={() => setOpen(false)}>
          {inTrackerGame &&
            item(<ReplayIcon />, t("Again with the same players"), () => setDialog("again"))}
          {playing && item(<ExitToAppIcon />, t("End Game"), () => setDialog("leave"))}
          {item(<SettingsIcon />, t("Settings"), () => setDialog("settings"))}
          {item(
            isDark ? <Brightness7Icon /> : <Brightness4Icon />,
            isDark ? t("Light Mode") : t("Dark Mode"),
            () => dispatch(changeSettings({ theme: isDark ? "light" : "dark" }))
          )}
          {item(<RefreshIcon />, t("Refresh"), () => window.location.reload())}
          {item(<SwapHorizIcon />, t("Switch game ({game})", { game: label }), () =>
            setDialog("switcher")
          )}
          {item(<AutoAwesomeIcon />, t("Try the new Yasat"), NEW_YASAT_URL)}
          {item(
            <ScienceIcon />,
            isTestMode ? t("Leave test mode") : t("Test scenarios"),
            isTestMode ? APP_URL : TEST_URL
          )}
          {item(<HelpOutlineIcon />, t("Rules"), () => setDialog("rules"))}
          {item(<InfoIcon />, t("About {game}", { game: label }), () => setDialog("about"))}
        </List>
      </Drawer>

      <SettingsDialog open={dialog === "settings"} onClose={closeDialog} />
      <RulesDialog open={dialog === "rules"} onClose={closeDialog} />
      <GameSwitcherDialog open={dialog === "switcher"} onClose={closeDialog} />
      <AboutDialog open={dialog === "about"} onClose={closeDialog} game={label} />
      <ConfirmDialog
        open={dialog === "leave"}
        onClose={closeDialog}
        onConfirm={leaveGame}
        title={t("End this game?")}
        text={t("The scores of this game are deleted.")}
        action={t("End Game")}
      />
      <ConfirmDialog
        open={dialog === "again"}
        onClose={closeDialog}
        onConfirm={playAgain}
        title={t("Start again with the same players?")}
        text={t("The scores of this game are deleted.")}
        action={t("Start again")}
      />
    </>
  );
}
