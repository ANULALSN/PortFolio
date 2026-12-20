/**
 * Global Paper Texture overlay layer rendered behind page content.
 * Uses Aged Beige Paper Texture blended softly over --color-canvas.
 */
export function PaperTextureLayer() {
  return (
    <div
      aria-hidden="true"
      className="paper-grain-overlay fixed inset-0 z-0"
    />
  );
}
