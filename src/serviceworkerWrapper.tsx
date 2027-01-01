import React, { FC, useEffect } from 'react';
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
} from '@mui/material';
import * as serviceWorkerRegistration from './serviceWorkerRegistration';
import { useFlip7 } from './features/flip7/Flip7Context';
import { useRegicide } from './features/regicide/RegicideContext';
import { t } from './app/language';

/** After "Later", the same version is not offered again for this long. */
export const SNOOZE_TIME = 60 * 60 * 1000;

/** Shows a pop-up as soon as a new version of the app is ready. */
const ServiceWorkerWrapper: FC = () => {
  const [open, setOpen] = React.useState(false);
  const [updating, setUpdating] = React.useState(false);
  const registrationRef = React.useRef<ServiceWorkerRegistration | null>(null);
  const snoozed = React.useRef<{ worker: ServiceWorker | null; until: number } | null>(null);
  const regicide = useRegicide();
  const flip7 = useFlip7();
  // These games live in memory only, so a reload ends them.
  const unsavedGame = regicide.open ? 'Regicide' : flip7.open ? 'Flip 7' : null;

  useEffect(
    () =>
      serviceWorkerRegistration.register({
        onUpdate: (registration) => {
          registrationRef.current = registration;
          const snooze = snoozed.current;
          if (snooze && snooze.worker === registration.waiting && Date.now() < snooze.until) {
            return;
          }
          setOpen(true);
        },
      }),
    []
  );

  const later = () => {
    snoozed.current = {
      worker: registrationRef.current?.waiting ?? null,
      until: Date.now() + SNOOZE_TIME,
    };
    setOpen(false);
  };

  const update = () => {
    if (!registrationRef.current) return;
    setUpdating(true);
    serviceWorkerRegistration.applyUpdate(registrationRef.current);
  };

  return (
    <Dialog
      open={open}
      // A stray tap next to the pop-up should not dismiss it.
      onClose={(_event, reason) => {
        if (reason !== 'backdropClick' && !updating) later();
      }}
      aria-labelledby="update-dialog-title"
      aria-describedby="update-dialog-description"
      // Above the other dialogs and the score entry buttons (2000).
      sx={{ zIndex: 2100 }}
    >
      <DialogTitle id="update-dialog-title">{t('New version available')}</DialogTitle>
      <DialogContent>
        <DialogContentText id="update-dialog-description">
          {unsavedGame
            ? t('Updating restarts the app and ends your current {game} game. Choose Later to finish it first.', {
                game: unsavedGame,
              })
            : t('Update now to get the latest version. Your Yasat game is saved.')}
        </DialogContentText>
      </DialogContent>
      <DialogActions>
        <Button color="inherit" onClick={later} disabled={updating}>
          {t('Later')}
        </Button>
        <Button variant="contained" onClick={update} disabled={updating} autoFocus>
          {updating ? t('Updating…') : t('Update now')}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default ServiceWorkerWrapper;
