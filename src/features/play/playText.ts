/** What the game against the bots says, in the language of the moment. */
import { t } from '../../app/language';
import { suitSymbol, type Card } from './engine/cards';
import type { PlayerId, RoundEvent } from './engine/round';

/** Your name as the game stores it; `shownName` translates it. */
export const HUMAN_NAME = 'You';

export const shownName = (name: string): string => (name === HUMAN_NAME ? t('You') : name);

const cardText = (card: Card) => `${card.rank}${suitSymbol(card.suit)}`;

/** The events that have a line in the log. */
export type LoggedEvent = Exclude<RoundEvent, { type: 'turnAdvanced' }>;

export function eventText(event: LoggedEvent, names: Record<PlayerId, string>): string {
  if (event.type === 'deckReshuffled') return t('Deck was reshuffled');
  const name = shownName(names[event.playerId] ?? event.playerId);
  switch (event.type) {
    case 'discarded':
      return t('{name} discarded {cards}', { name, cards: event.cards.map(cardText).join(' ') });
    case 'drewFromDeck':
      return t('{name} drew from deck', { name });
    case 'drewFromDiscard':
      return t('{name} took {card}', { name, card: cardText(event.card) });
    case 'yasatDeclared':
      return t('{name} declared YASAT!', { name });
  }
}
