import type { Reaction } from './replay';

export const defenders = { CB: 'Flat corner', S: 'Deep safety' } as const;
export type Defender = keyof typeof defenders;

// The flat corner is the first read. On a late drive the safety decides
// whether the second window is still available.
export function evidenceFeedback(mark: Defender, reaction: Reaction, late: boolean) {
  if (reaction === 'Drive' && late) {
    return mark === 'S'
      ? 'Your mark matches the closing defender. The deep safety reached the corner after the flat corner took away the hitch.'
      : 'You marked the first key. The flat corner took away the hitch. Look next at the deep safety closing on the corner.';
  }
  if (reaction === 'Sink') {
    return mark === 'CB'
      ? 'Your mark matches the key. The flat corner gained depth and left room for the hitch.'
      : 'You marked the deep safety. Look underneath at the flat corner gaining depth above the hitch.';
  }
  return mark === 'CB'
    ? 'Your mark matches the first key. The flat corner drove toward the hitch, leaving space behind him.'
    : 'You marked the deep safety, who sets the deadline. The flat corner moving downhill is the first clue to the corner throw.';
}
