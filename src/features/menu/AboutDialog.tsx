import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
} from "@mui/material";
import { t } from "../../app/language";

interface Props {
  open: boolean;
  onClose: () => void;
  game: string;
}

export function AboutDialog({ open, onClose, game }: Props) {
  return (
    <Dialog open={open} onClose={onClose} aria-labelledby="about-title">
      <DialogTitle id="about-title">{t("About {game}", { game })}</DialogTitle>
      <DialogContent>
        <DialogContentText>
          {t("One of the most significant outfits in the card gaming scene!")}
        </DialogContentText>
        <DialogContentText sx={{ mt: 2, fontSize: "0.75rem" }}>
          {process.env.REACT_APP_BUILD_DATE
            ? t("Built: {date}", { date: process.env.REACT_APP_BUILD_DATE })
            : t("Build: {version}", { version: process.env.REACT_APP_BUILD_VERSION || "dev" })}
        </DialogContentText>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>{t("Close")}</Button>
      </DialogActions>
    </Dialog>
  );
}
