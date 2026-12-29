export function nearestSlide(offset, width, count) {
  if (width <= 0 || count < 1) return 0;
  return Math.max(0, Math.min(count - 1, Math.round(offset / width)));
}

export function swipeTarget(index, distance, width, velocity, count) {
  const committed = Math.abs(distance) >= Math.min(80, width * .18) ||
    (Math.abs(distance) > 18 && Math.abs(velocity) > .45);
  return committed ? Math.max(0, Math.min(count - 1, index + Math.sign(distance))) : index;
}
