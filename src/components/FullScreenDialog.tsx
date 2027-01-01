import React from "react";
import {
  AppBar,
  Dialog,
  IconButton,
  Toolbar,
  Typography,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import { barColor } from "../app/design";
import { t } from "../app/language";
import { useVisibleArea } from "./useVisibleArea";

interface Props {
  open: boolean;
  onClose: () => void;
  title: string;
  /** At the end of the title bar. */
  action?: React.ReactNode;
  children: React.ReactNode;
}

/**
 * A page over the app, with a title and a button to close it.
 *
 * It fades in and must not slide: an iPhone scrolls to a field that gets the
 * focus right away, and would scroll to where the page still is, off screen.
 */
export function FullScreenDialog({ open, onClose, title, action, children }: Props) {
  const titleId = React.useId();
  const visibleArea = useVisibleArea(open);
  return (
    <Dialog
      fullScreen
      open={open}
      onClose={onClose}
      style={visibleArea}
      // Fields scroll clear of the title bar.
      PaperProps={{ sx: { scrollPaddingTop: 72, scrollPaddingBottom: 16 } }}
      aria-labelledby={titleId}
    >
      <AppBar sx={{ background: barColor, color: "primary.light", position: "sticky" }}>
        <Toolbar>
          <IconButton edge="start" color="inherit" onClick={onClose} aria-label={t("Close")}>
            <CloseIcon />
          </IconButton>
          <Typography id={titleId} sx={{ ml: 2, flex: 1 }} variant="h6" component="h1">
            {title}
          </Typography>
          {action}
        </Toolbar>
      </AppBar>
      {children}
    </Dialog>
  );
}
