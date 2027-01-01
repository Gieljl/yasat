import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { RootState} from '../../app/store';
import { gameReceived } from '../share/shareSlice';

export type player = {
  id: number;
  name: string;
  color: string;
}

const initialState = [] as player[] 


export const playerSlice = createSlice({
  name: 'players',
  initialState,
  // The `reducers` field lets us define reducers and generate associated actions
  reducers: {
    addPlayer: {
      // The id follows from the players in the (persisted) state: a counter
      // outside it would restart after a reload and hand out ids twice.
      reducer: (state, action: PayloadAction<Omit<player, 'id'>>) => {
        const id = Math.max(0, ...state.map((p) => p.id)) + 1;
        state.push({ id, ...action.payload });
      },
      prepare: (name: string, color: string) => ({
        payload: { name, color },
      })
    },
    removePlayer(state, action: PayloadAction<number>) {
      const index = state.findIndex((player) => player.id === action.payload);
      if (index !== -1) state.splice(index, 1);
    },
    resetPlayers() {
      return initialState;
    }
  },
  extraReducers: (builder) => {
    builder.addCase(gameReceived, (_, { payload }) => payload.game.players);
  },
});

export const { addPlayer, removePlayer, resetPlayers } = playerSlice.actions;

// The function below is called a selector and allows us to select a value from
// the state. Selectors can also be defined inline where they're used instead of
// in the slice file. For example: `useSelector((state: RootState) => state.counter.value)`
export const selectPlayers = (state: RootState) => state.players;

// export const selectPlayersWithHistory = (state: RootState) => state.players;

// We can also write thunks by hand, which may contain both sync and async logic.
// Here's an example of conditionally dispatching actions based on current state.


export default playerSlice.reducer;
