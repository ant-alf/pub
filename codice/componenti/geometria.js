// A 400-unit scene: any number/order of layers, no product-specific positions.
export function measureStack(layers, open = false) {
  let cursor = open ? 12 : 54;
  let bottom = 0;
  const positions = layers.map(layer => {
    const [x0, y0, x1, y1] = layer.bounds;
    const height = layer.displayWidth * (y1 - y0 + 1) / (x1 - x0 + 1);
    const position = {top: cursor, left: (400 - layer.displayWidth) / 2,
      width: layer.displayWidth, height};
    bottom = Math.max(bottom, cursor + height);
    cursor += open ? height + 21 : layer.stackAdvance;
    return position;
  });
  return {positions, height: bottom + 28};
}
