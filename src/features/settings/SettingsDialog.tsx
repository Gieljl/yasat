import React from "react";
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  FormControlLabel,
  FormHelperText,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  Switch,
} from "@mui/material";
import ScienceIcon from "@mui/icons-material/Science";
import { useAppDispatch, useAppSelector } from "../../app/hooks";
import { getLanguage, setLanguage, t, type Language } from "../../app/language";
import { APP_URL, TEST_URL, isTestMode } from "../../app/testMode";
import { setGameView } from "../game/gameSlice";
import { WeightedValuesScreen } from "../stats/WeightedValues";
import {
  changeSettings,
  selectSettings,
  type ThemeChoice,
  type TrackerView,
} from "./settingsSlice";

export function SettingsDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const dispatch = useAppDispatch();
  const settings = useAppSelector(selectSettings);
  const game = useAppSelector((state) => state.game);
  const [weightsOpen, setWeightsOpen] = React.useState(false);
  const playing = game.status === "started";
  const trackerView = playing && game.view !== "play" ? game.view : settings.tracker.view;

  const changeView = (view: TrackerView) => {
    dispatch(changeSettings({ tracker: { ...settings.tracker, view } }));
    if (playing) dispatch(setGameView(view));
  };

  return (
    <>
      <Dialog open={open} onClose={onClose} fullWidth aria-labelledby="settings-title">
        <DialogTitle id="settings-title" sx={{ color: "primary.main" }}>
          {t("Settings")}
        </DialogTitle>
        <DialogContent>
          <Stack spacing={3} mt={1}>
            <FormControl>
              {/* In both languages, to find it in the wrong one. */}
              <InputLabel id="language-label">Taal / Language</InputLabel>
              <Select
                labelId="language-label"
                value={getLanguage()}
                label="Taal / Language"
                onChange={(event) => setLanguage(event.target.value as Language)}
              >
                <MenuItem value="nl">Nederlands</MenuItem>
                <MenuItem value="en">English</MenuItem>
              </Select>
            </FormControl>
            <FormControl>
              <InputLabel id="theme-label">{t("Theme")}</InputLabel>
              <Select
                labelId="theme-label"
                value={settings.theme}
                label={t("Theme")}
                onChange={(event) =>
                  dispatch(changeSettings({ theme: event.target.value as ThemeChoice }))
                }
              >
                <MenuItem value="system">{t("System")}</MenuItem>
                <MenuItem value="light">{t("Light")}</MenuItem>
                <MenuItem value="dark">{t("Dark")}</MenuItem>
              </Select>
            </FormControl>
            <FormControl disabled={playing && game.type === "play"}>
              <InputLabel id="view-label">{t("Game View")}</InputLabel>
              <Select
                labelId="view-label"
                value={trackerView}
                label={t("Game View")}
                onChange={(event) => changeView(event.target.value as TrackerView)}
              >
                <MenuItem value="classic">{t("Points per round")}</MenuItem>
                <MenuItem value="new">{t("Weighted score")}</MenuItem>
              </Select>
              {playing && game.type === "play" && (
                <FormHelperText>
                  {t("Only for the score tracker, not for a game against bots.")}
                </FormHelperText>
              )}
            </FormControl>
            <Stack>
              <FormControlLabel
                control={
                  <Switch
                    checked={settings.sound}
                    onChange={(_, sound) => dispatch(changeSettings({ sound }))}
                  />
                }
                label={t("Sound")}
              />
              <FormControlLabel
                control={
                  <Switch
                    checked={settings.lessMotion}
                    onChange={(_, lessMotion) => dispatch(changeSettings({ lessMotion }))}
                  />
                }
                label={t("Fewer animations")}
              />
            </Stack>
            <Button variant="outlined" onClick={() => setWeightsOpen(true)}>
              {t("Weighted values")}
            </Button>
            <Button
              variant="outlined"
              startIcon={<ScienceIcon />}
              href={isTestMode ? APP_URL : TEST_URL}
            >
              {isTestMode ? t("Leave test mode") : t("Test scenarios")}
            </Button>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose}>{t("Close")}</Button>
        </DialogActions>
      </Dialog>
      <WeightedValuesScreen open={weightsOpen} onClose={() => setWeightsOpen(false)} />
    </>
  );
}
