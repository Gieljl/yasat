import * as React from "react";
import Box from "@mui/material/Box";
import Drawer from "@mui/material/Drawer";
import List from "@mui/material/List";
import ListItemIcon from "@mui/material/ListItemIcon";
import ListItemText from "@mui/material/ListItemText";
import SettingsIcon from "@mui/icons-material/Settings";
import {
  AppBar,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  FormControl,
  FormHelperText,
  IconButton,
  InputLabel,
  ListItemButton,
  MenuItem,
  Select,
  SelectChangeEvent,
  Slide,
  Stack,
  Toolbar,
  Typography,
  useTheme,
} from "@mui/material";
import MenuIcon from "@mui/icons-material/Menu";
import AddCircleIcon from "@mui/icons-material/AddCircle";
import InfoIcon from "@mui/icons-material/Info";
import { useAppDispatch } from "../../app/hooks";
import { APP_URL, TEST_URL, isTestMode } from "../../app/testMode";
import { goHome } from "../game/gameSlice";
import { endGame } from "../play/playSlice";
import { resetPlayers } from "../players/playersSlice";
import { resetScores } from "../game/scoreSlice";
import { ActionCreators } from "redux-undo";
import Brightness4Icon from "@mui/icons-material/Brightness4";
import Brightness7Icon from "@mui/icons-material/Brightness7";
import RefreshIcon from "@mui/icons-material/Refresh";
import { useSelector } from "react-redux";
import { RootState } from "../../app/store";
import { setGameView } from "../game/gameSlice";
import { TransitionProps, closeSnackbar, enqueueSnackbar } from "notistack";
import { resetStats } from "../stats/statsSlice";
import HelpOutlineIcon from "@mui/icons-material/HelpOutline";
import logo from "../../yasa7.png";
import logolight from "../../yasa7_light.png";
import CloseIcon from "@mui/icons-material/Close";
import RulesPopUp from "../game/RulesText";
import ExitToAppIcon from "@mui/icons-material/ExitToApp";
import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";
import ScienceIcon from "@mui/icons-material/Science";
import SwapHorizIcon from "@mui/icons-material/SwapHoriz";
import {
  GAMES,
  NEW_YASAT_URL,
  useGameSelection,
} from "../gameSelection/gameSelectionContext";
import { GameSwitcherDialog } from "../gameSelection/GameSwitcherDialog";
import { getLanguage, setLanguage, t, type Language } from "../../app/language";

type Anchor = "top" | "left" | "bottom" | "right";

export default function Menu({
  toggleColorMode,
}: {
  toggleColorMode: () => void;
}) {
  const [state, setState] = React.useState({
    top: false,
    left: false,
    bottom: false,
    right: false,
  });
  const theme = useTheme();
  const dispatch = useAppDispatch();
  const gameStatus = useSelector((state: RootState) => state.game.status);
  const gameType = useSelector((state: RootState) => state.game.type);
  const gameView = useSelector((state: RootState) => state.game.view);
  const isPlayingBots = gameStatus === "started" && gameType === "play";

  const toggleDrawer =
    (anchor: Anchor, open: boolean) =>
    (event: React.KeyboardEvent | React.MouseEvent) => {
      if (
        event.type === "keydown" &&
        ((event as React.KeyboardEvent).key === "Tab" ||
          (event as React.KeyboardEvent).key === "Shift")
      ) {
        return;
      }

      setState({ ...state, [anchor]: open });
    };

  const refreshApp = async () => {
    window.location.reload();
  };

  /** Clear all local game state and return to the home screen. */
  const clearAllLocalState = () => {
    dispatch(goHome());
    dispatch(endGame());
    dispatch(resetPlayers());
    dispatch(resetScores());
    dispatch(resetStats());
    dispatch(ActionCreators.clearHistory());
  };

  const onClickNewGame = () => {
    enqueueSnackbar(
      t("This will delete all data of the game in progress. Are you sure you want to proceed?"),
      {
        variant: "warning",
        persist: true,
        action: (key) => (
          <>
            <Button
              color="inherit"
              onClick={() => {
                clearAllLocalState();
                closeSnackbar(key);
              }}
            >
              {t("Yes")}
            </Button>
            <Button
              color="inherit"
              onClick={() => {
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
  };

  const onClickLeaveGame = () => {
    enqueueSnackbar(t("Leave the current game and return to the start screen?"), {
      variant: "warning",
      persist: true,
      action: (key) => (
        <>
          <Button
            color="inherit"
            onClick={() => {
              clearAllLocalState();
              closeSnackbar(key);
            }}
          >
            {t("Yes")}
          </Button>
          <Button
            color="inherit"
            onClick={() => {
              closeSnackbar(key);
            }}
          >
            {t("No")}
          </Button>
        </>
      ),
    });
  };

  const list = (anchor: Anchor) => (
    <Box
      sx={{ width: anchor === "top" || anchor === "bottom" ? "auto" : 220 }}
      onClick={toggleDrawer(anchor, false)}
      onKeyDown={toggleDrawer(anchor, false)}
    >
      <List>
        <ListItemButton key="NewGame">
          <ListItemIcon>
            <AddCircleIcon />
          </ListItemIcon>
          <ListItemText primary={t("New Game")} onClick={onClickNewGame} />
        </ListItemButton>
        {gameStatus === "started" && (
          <ListItemButton key="leaveGame" onClick={onClickLeaveGame}>
            <ListItemIcon>
              <ExitToAppIcon />
            </ListItemIcon>
            <ListItemText primary={t("Leave Game")} />
          </ListItemButton>
        )}
        <ListItemButton key="settings" onClick={handleClickOpenSettings}>
          <ListItemIcon>
            <SettingsIcon />
          </ListItemIcon>
          <ListItemText primary={t("Settings")} onClick={handleClickOpenSettings} />
        </ListItemButton>
        <ListItemButton key="Theme">
          <ListItemIcon onClick={toggleColorMode}>
            {theme.palette.mode === "dark" ? (
              <Brightness7Icon />
            ) : (
              <Brightness4Icon />
            )}
          </ListItemIcon>
          <ListItemText
            primary={theme.palette.mode === "dark" ? t("Light Mode") : t("Dark Mode")}
            onClick={toggleColorMode}
          />
        </ListItemButton>
        <ListItemButton key="refresh">
          <ListItemIcon>
            <RefreshIcon />
          </ListItemIcon>
          <ListItemText primary={t("Refresh")} onClick={refreshApp} />
        </ListItemButton>
        <ListItemButton key="switchGame" onClick={() => setOpenSwitcher(true)}>
          <ListItemIcon>
            <SwapHorizIcon />
          </ListItemIcon>
          <ListItemText primary={t("Switch game ({game})", { game: activeGameDef.label })} />
        </ListItemButton>
        <ListItemButton key="newYasat" component="a" href={NEW_YASAT_URL}>
          <ListItemIcon>
            <AutoAwesomeIcon />
          </ListItemIcon>
          <ListItemText primary={t("Try the new Yasat")} />
        </ListItemButton>
        <ListItemButton
          key="testMode"
          component="a"
          href={isTestMode ? APP_URL : TEST_URL}
        >
          <ListItemIcon>
            <ScienceIcon />
          </ListItemIcon>
          <ListItemText
            primary={isTestMode ? t("Leave test mode") : t("Test scenarios")}
          />
        </ListItemButton>
        <ListItemButton key="rules">
          <ListItemIcon>
            <HelpOutlineIcon />
          </ListItemIcon>
          <ListItemText primary={t("Rules")} onClick={handleClickOpenRules} />
        </ListItemButton>
        <ListItemButton key="about">
          <ListItemIcon>
            <InfoIcon />
          </ListItemIcon>
          <ListItemText primary={t("About {game}", { game: activeGameDef.label })} onClick={handleClickOpen} />
        </ListItemButton>
      </List>
    </Box>
  );

  const [open, setOpen] = React.useState(false);
  const [openSettings, setOpenSettings] = React.useState(false);
  const [openRules, setOpenRules] = React.useState(false);
  const [openSwitcher, setOpenSwitcher] = React.useState(false);
  const { activeGame } = useGameSelection();
  const activeGameDef = GAMES[activeGame];

  const handleChange = (event: SelectChangeEvent) => {
    dispatch(setGameView(event.target.value as "classic" | "new"));
  };

  const handleClickOpenRules = () => {
    setOpenRules(true);
  };

  const handleCloseRules = () => {
    setOpenRules(false);
  };

  const handleClickOpenSettings = () => {
    setOpenSettings(true);
  };

  const handleCloseSettings = () => {
    setOpenSettings(false);
  };

  const handleClickOpen = () => {
    setOpen(true);
  };

  const handleClose = () => {
    setOpen(false);
  };

  const Transition = React.forwardRef(function Transition(
    props: TransitionProps & {
      children: React.ReactElement;
    },
    ref: React.Ref<unknown>
  ) {
    return <Slide direction="up" ref={ref} {...props} />;
  });

  const RulesDialogContent: React.FC = () => (
    <Dialog
      fullScreen
      open={openRules}
      onClose={handleCloseRules}
      TransitionComponent={Transition}
    >
      <AppBar
        sx={{ background: "#424242", color: "primary.main", position: "relative" }}
      >
        <Toolbar>
          <IconButton
            edge="start"
            color="primary"
            onClick={handleCloseRules}
            aria-label={t("close")}
          >
            <CloseIcon />
          </IconButton>
          <Typography sx={{ ml: 2, flex: 1 }} variant="h6" component="div">
            {t("{game} rules explained", { game: activeGameDef.label })}
          </Typography>
        </Toolbar>
      </AppBar>
      <DialogContent>
        <DialogContentText id="alert-dialog-description">
          <Stack direction={"row"} alignContent={"center"}>
            <img
              src={theme.palette.mode === "light" ? logolight : logo}
              className="App-logo-big"
              alt="logo"
            />
          </Stack>
          <RulesPopUp/>
        </DialogContentText>
      </DialogContent>
      <DialogActions>
        <Button
          sx={{ margin: 1 }}
          onClick={handleCloseRules}
          variant="contained"
        >
          {t("Close")}
        </Button>
      </DialogActions>
    </Dialog>
  );

  const SettingsDialogContent: React.FC = () => (
    <Dialog open={openSettings} onClose={handleCloseSettings} fullWidth>
      <DialogTitle id="settings-dialog" sx={{ color: 'primary.main' }}>{t("Settings")}</DialogTitle>
      <DialogContent>
        <Stack direction="column" alignItems="left" spacing={5} mt={5}>
          <FormControl required disabled={isPlayingBots}>
            <InputLabel id="demo-simple-select-required-label">
              {t("Game View")}
            </InputLabel>
            <Select
              labelId="demo-simple-select-required-label"
              id="demo-simple-select-required"
              value={gameView === "classic" ? "classic" : "new"}
              label={t("Game View")}
              onChange={handleChange}
              variant="outlined"
            >
              <MenuItem value={"classic"}>{t("Classic (Points and stats)")}</MenuItem>
              <MenuItem value={"new"}>{t("New (Weighted stats score)")}</MenuItem>
            </Select>
            {isPlayingBots && (
              <FormHelperText>
                {t("Only for the score tracker, not for a game against bots.")}
              </FormHelperText>
            )}
          </FormControl>
          <FormControl>
            {/* In both languages, to find it in the wrong one. */}
            <InputLabel id="language-label">Taal / Language</InputLabel>
            <Select
              labelId="language-label"
              id="language-select"
              value={getLanguage()}
              label="Taal / Language"
              onChange={(event) => setLanguage(event.target.value as Language)}
              variant="outlined"
            >
              <MenuItem value="nl">Nederlands</MenuItem>
              <MenuItem value="en">English</MenuItem>
            </Select>
          </FormControl>
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={handleCloseSettings} autoFocus>
          {t("Close")}
        </Button>
      </DialogActions>
    </Dialog>
  );

  const AboutDialogContent: React.FC = () => (
    <Dialog
      open={open}
      onClose={handleClose}
      aria-labelledby="alert-dialog-title"
      aria-describedby="alert-dialog-description"
    >
      <DialogTitle id="alert-dialog-title">{t("About {game}", { game: activeGameDef.label })}</DialogTitle>
      <DialogContent>
        <DialogContentText id="alert-dialog-description">
          {t("One of the most significant outfits in the card gaming scene!")}
        </DialogContentText>
        <DialogContentText sx={{ mt: 2, fontSize: '0.75rem', color: 'text.secondary' }}>
          {process.env.REACT_APP_BUILD_DATE
            ? t("Built: {date}", { date: process.env.REACT_APP_BUILD_DATE })
            : t("Build: {version}", { version: process.env.REACT_APP_BUILD_VERSION || "dev" })}
        </DialogContentText>
      </DialogContent>
      <DialogActions>
        <Button onClick={handleClose} autoFocus>
          {t("Agree")}
        </Button>
      </DialogActions>
    </Dialog>
  );

  return (
    <div>
      {(["bottom"] as const).map((anchor) => (
        <React.Fragment key={anchor}>
          <IconButton color="primary" onClick={toggleDrawer(anchor, true)}>
            <MenuIcon />
          </IconButton>
          <AboutDialogContent />
          {/* Called, not mounted: a change in it must not reopen the dialog. */}
          {SettingsDialogContent({})}
          <RulesDialogContent />
          <GameSwitcherDialog
            open={openSwitcher}
            onClose={() => setOpenSwitcher(false)}
          />
          <Drawer
            ModalProps={{
              keepMounted: false,
            }}
            anchor={anchor}
            open={state[anchor]}
            onClose={toggleDrawer(anchor, false)}
          >
            {list(anchor)}
          </Drawer>
        </React.Fragment>
      ))}
    </div>
  );
}
