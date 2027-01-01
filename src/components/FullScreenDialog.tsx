import React from "react";
import {
  AppBar,
  Dialog,
  IconButton,
  Slide,
  Toolbar,
  Typography,
} from "@mui/material";
import type { TransitionProps } from "@mui/material/transitions";
import CloseIcon from "@mui/icons-material/Close";
import { t } from "../app/language";

const SlideUp = React.forwardRef(function SlideUp(
  props: TransitionProps & { children: React.ReactElement },
  ref: React.Ref<unknown>
) {
  return <Slide direction="up" ref={ref} {...props} />;
});

interface Props {
  open: boolean;
  onClose: () => void;
  title: string;
  /** At the end of the title bar. */
  action?: React.ReactNode;
  children: React.ReactNode;
}

/** A page over the app, with a title and a button to close it. */
export function FullScreenDialog({ open, onClose, title, action, children }: Props) {
  const titleId = React.useId();
  return (
    <Dialog
      fullScreen
      open={open}
      onClose={onClose}
      TransitionComponent={SlideUp}
      aria-labelledby={titleId}
    >
      <AppBar sx={{ background: "#424242", color: "primary.light", position: "sticky" }}>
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
