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
