import * as React from "react";
import Drawer from "@mui/material/Drawer";
import List from "@mui/material/List";
import ListItemIcon from "@mui/material/ListItemIcon";
import ListItemText from "@mui/material/ListItemText";
import { IconButton, ListItemButton } from "@mui/material";
import SettingsIcon from "@mui/icons-material/Settings";
import MenuIcon from "@mui/icons-material/Menu";
import HomeIcon from "@mui/icons-material/Home";
import InfoIcon from "@mui/icons-material/Info";
import HelpOutlineIcon from "@mui/icons-material/HelpOutline";
import ReplayIcon from "@mui/icons-material/Replay";
import ExitToAppIcon from "@mui/icons-material/ExitToApp";
import SwapHorizIcon from "@mui/icons-material/SwapHoriz";
import DevicesIcon from "@mui/icons-material/Devices";
import { closeSnackbar } from "notistack";
import { ActionCreators } from "redux-undo";
import { useAppDispatch, useAppSelector } from "../../app/hooks";
import { t } from "../../app/language";
import { ConfirmDialog } from "../../components/ConfirmDialog";
import { goHome } from "../game/gameSlice";
import { RulesDialog } from "../game/RulesDialog";
import { resetScores, setStartScores } from "../game/scoreSlice";
import { endGame } from "../play/playSlice";
import { resetPlayers, selectPlayers } from "../players/playersSlice";
import { savePlayers } from "../settings/settingsSlice";
import { SettingsDialog } from "../settings/SettingsDialog";
import {
  GAMES,
  useGameSelection,
} from "../gameSelection/gameSelectionContext";
import { GameSwitcherDialog } from "../gameSelection/GameSwitcherDialog";
import { ShareDialog } from "../share/ShareDialog";
import { canShare, leaveShare, restartShared } from "../share/shareSession";
import { isGuest, rightsOf, selectShare } from "../share/shareSlice";
import { AboutDialog } from "./AboutDialog";

type OpenDialog = "settings" | "switcher" | "rules" | "about" | "leave" | "again" | "share";

export default function Menu() {
  const dispatch = useAppDispatch();
  const game = useAppSelector((state) => state.game);
  const players = useAppSelector(selectPlayers);
  const share = useAppSelector(selectShare);
  const guest = isGuest(share);
  const { manage } = rightsOf(share);
  const { label } = GAMES[useGameSelection().activeGame];
  const [open, setOpen] = React.useState(false);
  const [dialog, setDialog] = React.useState<OpenDialog | null>(null);
  const closeDialog = () => setDialog(null);

  const playing = game.status === "started";
  /** At the table against the bots the buttons of your turn are here; home is at the top there. */
  const showHome = game.status === "new" || (playing && game.view !== "play");
  const inTrackerGame = playing && game.type !== "play";

  /** End the game and return to the home screen. Settings and weights stay. */
  const leaveGame = () => {
    if (inTrackerGame && !guest) dispatch(savePlayers(players));
    dispatch(leaveShare());
    dispatch(goHome());
    dispatch(endGame());
    dispatch(resetPlayers());
    dispatch(resetScores());
    dispatch(ActionCreators.clearHistory());
  };

  const playAgain = async () => {
    if (share && !(await restartShared())) return;
    dispatch(resetScores());
    dispatch(ActionCreators.clearHistory());
    dispatch(setStartScores(players));
  };

  const item = (icon: React.ReactNode, text: string, action: () => void) => (
    <ListItemButton onClick={action}>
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
      {showHome && (
        <IconButton
          color="inherit"
          aria-label={t("Back to home")}
          onClick={() => (playing ? setDialog("leave") : dispatch(goHome()))}
        >
          <HomeIcon />
        </IconButton>
      )}

      <Drawer anchor="bottom" open={open} onClose={() => setOpen(false)}>
        <List onClick={() => setOpen(false)}>
          {inTrackerGame &&
            manage &&
            canShare() &&
            item(<DevicesIcon />, t("Share this game"), () => setDialog("share"))}
          {inTrackerGame &&
            manage &&
            item(<ReplayIcon />, t("Again with the same players"), () => setDialog("again"))}
          {playing && item(<ExitToAppIcon />, guest ? t("Leave game") : t("End Game"), () => setDialog("leave"))}
          {item(<SettingsIcon />, t("Settings"), () => setDialog("settings"))}
          {item(<SwapHorizIcon />, t("Switch game ({game})", { game: label }), () =>
            setDialog("switcher")
          )}
          {item(<HelpOutlineIcon />, t("Rules"), () => setDialog("rules"))}
          {item(<InfoIcon />, t("About {game}", { game: label }), () => setDialog("about"))}
        </List>
      </Drawer>

      <SettingsDialog open={dialog === "settings"} onClose={closeDialog} />
      {inTrackerGame && manage && (
        <ShareDialog open={dialog === "share"} onClose={closeDialog} />
      )}
      <RulesDialog open={dialog === "rules"} onClose={closeDialog} />
      <GameSwitcherDialog open={dialog === "switcher"} onClose={closeDialog} />
      <AboutDialog open={dialog === "about"} onClose={closeDialog} game={label} />
      <ConfirmDialog
        open={dialog === "leave"}
        onClose={closeDialog}
        onConfirm={leaveGame}
        title={guest ? t("Leave this game?") : t("End this game?")}
        text={
          !share
            ? t("The scores of this game are deleted.")
            : guest
              ? t("The game goes on without this device. You can join again with the code.")
              : t("The scores are deleted, and the sharing stops for everyone.")
        }
        action={guest ? t("Leave game") : t("End Game")}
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
