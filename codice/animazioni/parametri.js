export const cascadeSettings = Object.freeze({
  exit: {duration: 190, durationVariation: 65, spread: 75, drop: 13, rotation: 6},
  enter: {duration: 360, durationVariation: 110, spread: 125, drop: 21, rotation: 5}
});

// Reproducible variations avoid uniform trajectories without flickering on retries.
function noise(index, salt) {
  const value = Math.sin((index + 1) * 127.1 + salt * 311.7) * 43758.5453;
  return value - Math.floor(value);
}

export function cascadeProfile(direction, index, count, group = 'title') {
  const config = cascadeSettings[direction];
  const salt = [...group].reduce((sum, char) => sum + char.codePointAt(0), 0);
  const variation = noise(index, salt);
  const progress = count > 1 ? index / (count - 1) : 0;
  const groupDelay = {title: 0, description: 12, ingredients: 25, detail: 35}[group] || 0;
  const rotation = (noise(index, salt + 1) * 2 - 1) * config.rotation;
  return {
    delay: groupDelay + progress * config.spread + variation * 22,
    duration: config.duration + noise(index, salt + 2) * config.durationVariation,
    x: (noise(index, salt + 3) * 2 - 1) * 2.5,
    y: config.drop * (.65 + noise(index, salt + 4) * .7),
    rotation,
    origin: `${35 + variation * 35}% 85%`,
    easing: direction === 'exit' ? 'cubic-bezier(.42,0,.92,.44)' : 'cubic-bezier(.16,.76,.26,1)'
  };
}
