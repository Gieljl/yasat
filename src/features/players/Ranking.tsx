import { useAppSelector } from "../../app/hooks";
import { selectGameLength } from "../game/gameSlice";
import { selectScoreState } from "../game/scoreSlice";
import { RoundHistoryDialog } from "../rounds/RoundHistoryDialog";
import { ShareBar } from "../share/ShareBar";
import { StatsFullScreenDialog } from "../stats/StatsDialog";
import { WeightedValuesDialog } from "../stats/WeightedValues";
import { selectPlayers } from "./playersSlice";
import { RankingView } from "./RankingView";

/** The ranking of the score tracker. */
export function PlayerRanking() {
  const players = useAppSelector(selectPlayers);
  const { past, present } = useAppSelector(selectScoreState);
  const length = useAppSelector(selectGameLength);

  return (
    <RankingView
      players={players}
      // The first state in the past is empty: the game had no players yet.
      rounds={[...past.slice(1), present]}
      length={length}
      bottom={<ShareBar />}
      actions={
        <>
          <RoundHistoryDialog />
          <StatsFullScreenDialog />
          <WeightedValuesDialog />
        </>
      }
    />
  );
}
