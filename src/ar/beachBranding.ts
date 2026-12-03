// Reference positions measured against the 720 × 1280 beach video.
// Cache the stationary artwork once rather than drawing text every camera frame.
export function createBeachBranding(logo: HTMLImageElement) {
  const layer = document.createElement('canvas');
  layer.width = 144;
  layer.height = 160;
  const ctx = layer.getContext('2d');
  if (!ctx) return layer;

  ctx.shadowColor = 'rgba(255,255,255,0.65)';
  ctx.shadowBlur = 3;
  // Use the transparent bounds of the supplied square logo without its padding.
  ctx.drawImage(logo, 950, 168, 1643, 3208, 50, 21, 44, 86);
  ctx.fillStyle = '#fff';
  ctx.font = '500 22px Arial, sans-serif';
  ctx.textBaseline = 'alphabetic';
  ctx.shadowColor = 'rgba(0,0,0,0.3)';
  ctx.shadowBlur = 3;
  const letters = [...'SMARA'];
  const widths = letters.map(letter => ctx.measureText(letter).width);
  const tracking = (108 - widths.reduce((sum, width) => sum + width, 0)) / 4;
  let x = 18;
  letters.forEach((letter, index) => {
    ctx.fillText(letter, x, 141);
    x += widths[index] + tracking;
  });
  return layer;
}

export function drawBeachBranding(ctx: CanvasRenderingContext2D, layer: HTMLCanvasElement, width: number, height: number) {
  ctx.drawImage(layer, width * 558 / 720, height * 1100 / 1280, width * 144 / 720, height * 160 / 1280);
}
