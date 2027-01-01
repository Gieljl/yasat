package yasat

// Event is something a round gave a player, counted in the weighted score.
type Event string

const (
	EvYasat       Event = "yasat"
	EvOwn         Event = "own"
	EvOwned       Event = "owned"
	EvMultiOwned  Event = "multi-owned"
	EvKill        Event = "kill"
	EvDoubleKill  Event = "double-kill"
	EvMultiKill   Event = "multi-kill"
	EvMegaKill    Event = "mega-kill"
	EvMonsterKill Event = "monster-kill"
	EvDeath       Event = "death"
	EvNullify50   Event = "nullify-50"
	EvNullify100  Event = "nullify-100"
	EvEnable50    Event = "enable-50"
	EvEnable100   Event = "enable-100"
	EvLullify     Event = "lullify"
	EvEnable69    Event = "enable-69"
	EvContra50    Event = "contra-own-50"
	EvContra100   Event = "contra-own-100"
)

// Penalty is what an owned caller gets instead of their hand.
const Penalty = 35

// Result is one player's part of a scored round.
type Result struct {
	Hand   int     `json:"hand"`   // the hand's points (aces as chosen)
	Added  int     `json:"added"`  // what went onto the total before the 50/100 rules
	Total  int     `json:"total"`  // the total after the round
	Events []Event `json:"events"` // never nil
}

// Score scores a round that ended with caller's call: hands are the
// hands' points (aces as chosen), before the totals before the round. The
// rules are the score tracker's in the Yasat app
// (src/features/game/roundScoring.ts), which is leading; its scenarios are
// tested here too.
//
// A call is always a yasat. The caller wins when nobody has fewer points:
// they add nothing. Otherwise they add 35 and are owned once by everyone
// who had fewer (multi-owned for more than one), who add nothing (own).
// Everyone else adds their hand. A total over 100 goes back to 0 (death)
// and is a kill for the caller, also an owned one, also their own death;
// several in one round are one double, multi, mega or monster kill. A total
// that lands on exactly 50 or 100 goes back to 0 (nullify), from 69 to 100
// also (lullify), each with an enable for the caller; an owned caller who
// lands there with the penalty gets a contra-own too.
func Score(hands []int, caller int, before []int) (results []Result, callerWon bool) {
	results = make([]Result, len(hands))
	for i, p := range hands {
		results[i] = Result{Hand: p, Added: p, Events: []Event{}}
	}
	call := &results[caller]
	add := func(r *Result, evs ...Event) { r.Events = append(r.Events, evs...) }
	add(call, EvYasat)
	owners := 0
	for i, p := range hands {
		if p < hands[caller] {
			owners++
			results[i].Added = 0
			add(&results[i], EvOwn)
			add(call, EvOwned)
		}
	}
	call.Added = 0
	if owners > 0 {
		call.Added = Penalty
	}
	if owners > 1 {
		add(call, EvMultiOwned)
	}
	kills := 0
	for i := range results {
		r := &results[i]
		r.Total = before[i] + r.Added
		if r.Total > 100 {
			r.Total = 0
			add(r, EvDeath)
			kills++
		}
	}
	if kills > 0 {
		add(call, []Event{EvKill, EvDoubleKill, EvMultiKill, EvMegaKill, EvMonsterKill}[min(kills, 5)-1])
	}
	for i := range results {
		r := &results[i]
		switch {
		case r.Total == 50:
			add(r, EvNullify50)
			add(call, EvEnable50)
			if i == caller && owners > 0 {
				add(r, EvContra50)
			}
		case r.Total == 100 && before[i] == 69:
			add(r, EvLullify)
			add(call, EvEnable69)
		case r.Total == 100:
			add(r, EvNullify100)
			add(call, EvEnable100)
			if i == caller && owners > 0 {
				add(r, EvContra100)
			}
		default:
			continue
		}
		r.Total = 0
	}
	return results, owners == 0
}

func hasEvent(evs []Event, e Event) bool {
	for _, x := range evs {
		if x == e {
			return true
		}
	}
	return false
}

// HasEvent reports whether evs has e.
func HasEvent(evs []Event, e Event) bool { return hasEvent(evs, e) }

// Weights are the weighted score of every event, and LongestStreak's bonus
// for the longest run of yasats (above one) reached first; the defaults of
// the Yasat app.
var Weights = map[Event]int{
	EvYasat: 1, EvDeath: -5, EvKill: 2, EvOwn: 3, EvOwned: -2, EvMultiOwned: -1, EvLullify: 2, EvEnable69: 0,
	EvContra50: 2, EvContra100: 2, EvNullify50: 1, EvNullify100: 2, EvEnable50: -1, EvEnable100: -1,
	EvDoubleKill: 5, EvMultiKill: 8, EvMegaKill: 11, EvMonsterKill: 14,
}

// LongestStreak is the bonus of whoever first reached the longest run of
// yasats in a row, when it is longer than one.
const LongestStreak = 2

// Weighted is everyone's weighted score after the rounds' events
// (rounds[k][i]: seat i's in round k), and the seat holding the longest
// streak (-1: nobody).
func Weighted(rounds [][][]Event, n int) (scores []int, streakOwner int) {
	scores = make([]int, n)
	run := make([]int, n)
	best, owner := 1, -1
	for _, round := range rounds {
		for i := range n {
			if hasEvent(round[i], EvYasat) {
				run[i]++
			} else {
				run[i] = 0
			}
			if run[i] > best {
				best, owner = run[i], i
			}
			for _, e := range round[i] {
				scores[i] += Weights[e]
			}
		}
	}
	if owner >= 0 {
		scores[owner] += LongestStreak
	}
	return scores, owner
}
