/**
 * Lets one video play at a time across the whole page.
 *
 * Decoding several screen recordings at once is what makes scrolling stutter. Players ask for
 * the slot when they become visible; the newest request wins, and when it lets go the slot
 * returns to whoever was waiting.
 */
interface Holder {
  play: () => void;
  pause: () => void;
}

const waiting: Holder[] = [];

export const requestPlayback = (holder: Holder) => {
  const current = waiting[waiting.length - 1];
  if (current === holder) return;
  const index = waiting.indexOf(holder);
  if (index !== -1) waiting.splice(index, 1);
  current?.pause();
  waiting.push(holder);
  holder.play();
};

export const releasePlayback = (holder: Holder) => {
  const index = waiting.indexOf(holder);
  if (index === -1) return;
  const wasCurrent = index === waiting.length - 1;
  waiting.splice(index, 1);
  holder.pause();
  if (wasCurrent) waiting[waiting.length - 1]?.play();
};
