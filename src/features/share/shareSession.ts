/** Keeps a shared game and the store the same, and sends the changes of this device. */
import React from 'react';
import { enqueueSnackbar } from 'notistack';
import { ActionCreators } from 'redux-undo';
import type { Access, Op, SharedGame } from '../../../server/src/sharedGame';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { t, type Text } from '../../app/language';
import { STATS_SERVER } from '../../app/server';
import type { AppDispatch, AppThunk, RootState } from '../../app/store';
import { isTestMode } from '../../app/testMode';
import { goHome, setGameView } from '../game/gameSlice';
import { endGame } from '../play/playSlice';
import {
  connectToServer,
  createOnServer,
  SendError,
  type Connection,
  type SendProblem,
} from './connection';
import { connectToDemo, createDemoRoom } from './demoRoom';
import {
  gameReceived,
  isGuest,
  onlineChanged,
  selectShare,
  shareGone,
  shareLeft,
  shareStarted,
  youChosen,
  type Share,
} from './shareSlice';

/** Without a server there is nothing to share with. Test mode has one of its own. */
export const canShare = () => isTestMode || STATS_SERVER !== '';
const isDemo = () => isTestMode || STATS_SERVER === '';

let connection: Connection | null = null;
/** A round of this device is on its way: it says so itself when it is saved. */
let sendingRound = false;

const PROBLEMS: Record<SendProblem, Text> = {
  offline: 'No connection. Try again in a moment.',
  changed: 'Someone else was just before you. Check the scores.',
  denied: 'Whoever shared the game does not allow this.',
  invalid: 'These scores cannot be right.',
};
export const problemText = (error: unknown): Text =>
  PROBLEMS[error instanceof SendError ? error.problem : 'offline'];
const showProblem = (error: unknown) =>
  enqueueSnackbar(t(problemText(error)), { variant: 'error', autoHideDuration: 4000 });

/** Throws a SendError when the change is not made. */
export async function sendOp(op: Op): Promise<void> {
  if (!connection) throw new SendError('offline');
  if (op.type === 'round') sendingRound = true;
  try {
    await connection.send(op);
  } finally {
    if (op.type === 'round') sendingRound = false;
  }
}

/** The number of rounds the server has too, counting the start. */
export const roundsOf = (state: RootState) => state.scores.past.length;

export function gameOf(state: RootState, access: Access): SharedGame {
  const { past, present, future } = state.scores;
  return {
    access,
    players: state.players.map(({ id, name, color }) => ({ id, name: name.slice(0, 60), color })),
    length: state.game.length,
    weights: state.stats.weightedStats,
    // The first state is from before the game had players.
    rounds: [...past.slice(1), present].map((s) => s.playerscores),
    undone: future.map((s) => s.playerscores),
    draft: { hands: {}, caller: null },
  };
}

export const startSharing =
  (access: Access): AppThunk<Promise<void>> =>
  async (dispatch, getState) => {
    const game = gameOf(getState(), access);
    dispatch(shareStarted(isDemo() ? createDemoRoom(game) : await createOnServer(game)));
  };

export const joinGame =
  (code: string): AppThunk =>
  (dispatch) => {
    dispatch(shareStarted({ code, key: null }));
  };

export const stopSharing = (): AppThunk<Promise<void>> => async (dispatch) => {
  try {
    await sendOp({ type: 'end' });
  } catch {
    // The others keep the last scores until the server deletes the game.
  }
  dispatch(shareLeft());
};

/** This device leaves. If it is the one that shared the game, the game stops for everyone. */
export const leaveShare = (): AppThunk => (dispatch, getState) => {
  const share = selectShare(getState());
  if (!share) return;
  if (!isGuest(share)) void sendOp({ type: 'end' }).catch(() => undefined);
  dispatch(shareLeft());
};

export const chooseYou =
  (you: Share['you']): AppThunk =>
  (dispatch) => {
    dispatch(youChosen(you));
    connection?.setYou(typeof you === 'number' ? you : null);
  };

export const changeAccess = (access: Access) => sendOp({ type: 'access', access }).catch(showProblem);

const step =
  (type: 'undo' | 'redo'): AppThunk =>
  (dispatch, getState) => {
    if (selectShare(getState())) {
      void sendOp({ type, at: roundsOf(getState()) }).catch(showProblem);
    } else {
      dispatch(ActionCreators[type]());
    }
  };
export const undoRound = () => step('undo');
export const redoRound = () => step('redo');

/** Starts a shared game again. False when that did not work. */
export async function restartShared(): Promise<boolean> {
  try {
    await sendOp({ type: 'restart' });
    return true;
  } catch (error) {
    showProblem(error);
    return false;
  }
}

function connect(share: Share, dispatch: AppDispatch, getState: () => RootState): Connection {
  const hello = { code: share.code, key: share.key, you: typeof share.you === 'number' ? share.you : null };
  return (isDemo() ? connectToDemo : connectToServer)(hello, {
    onGame(received) {
      const now = selectShare(getState());
      if (!now) return;
      const before = roundsOf(getState());
      if (!now.joined && isGuest(now)) {
        // The game this device had makes way.
        dispatch(goHome());
        dispatch(endGame());
        dispatch(setGameView(getState().settings.tracker.view));
      }
      dispatch(gameReceived(received));
      if (now.joined && !sendingRound && received.game.rounds.length > before) {
        enqueueSnackbar(t('Scores updated!'), { variant: 'success', autoHideDuration: 2000 });
      }
    },
    onOnline: (online) => dispatch(onlineChanged(online)),
    onGone() {
      const now = selectShare(getState());
      if (now && !isGuest(now)) {
        enqueueSnackbar(t('The game is no longer shared.'), { variant: 'info', autoHideDuration: 4000 });
      }
      dispatch(shareGone());
    },
  });
}

const withState =
  (run: (getState: () => RootState) => void): AppThunk =>
  (_, getState) =>
    run(getState);

/** For App: connects while a game is shared. */
export function useShareSession(): void {
  const dispatch = useAppDispatch();
  const share = useAppSelector(selectShare);
  const ownWeights = useAppSelector((state) => state.stats.weightedStats);

  // A game that was being joined when the app closed.
  const unfinished = React.useRef(share !== null && !share.joined && isGuest(share));
  React.useEffect(() => {
    if (unfinished.current) dispatch(shareLeft());
    unfinished.current = false;
  }, [dispatch]);

  const code = share && !share.ended ? share.code : null;
  React.useEffect(() => {
    if (!code) return;
    let mine: Connection | undefined;
    dispatch(
      withState((getState) => {
        const now = selectShare(getState());
        if (!now) return;
        dispatch(onlineChanged(false));
        mine = connection = connect(now, dispatch, getState);
      }),
    );
    return () => {
      mine?.close();
      if (connection === mine) connection = null;
    };
  }, [code, dispatch]);

  // Whoever shares the game sets what the statistics are worth, for everyone.
  const sent = share && !isGuest(share) && share.online ? share.weights : null;
  React.useEffect(() => {
    if (sent && JSON.stringify(sent) !== JSON.stringify(ownWeights)) {
      void sendOp({ type: 'weights', weights: ownWeights }).catch(() => undefined);
    }
  }, [sent, ownWeights]);
}
