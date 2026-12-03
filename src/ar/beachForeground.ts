// Anchored at the lower left; a small compound breeze avoids a mechanical sway.
// Draw onto the capture canvas after the person so photos and recordings include it.
export function drawBeachForeground(
  ctx: CanvasRenderingContext2D,
  bush: HTMLImageElement,
  width: number,
  height: number,
  elapsedSeconds: number,
) {
  if (!bush.complete || !bush.naturalWidth || !bush.naturalHeight) return;
  const bushHeight = height * 0.37;
  const bushWidth = bushHeight * bush.naturalWidth / bush.naturalHeight;
  const phase = elapsedSeconds * Math.PI * 2 / 6.8;
  const sway = Math.sin(phase) * 0.018 + Math.sin(phase * 0.7) * 0.006;
  ctx.save();
  ctx.translate(-width * 0.012, height + height * 0.008);
  ctx.rotate(sway);
  ctx.drawImage(bush, -bushWidth * 0.025, -bushHeight, bushWidth, bushHeight);
  ctx.restore();
}
