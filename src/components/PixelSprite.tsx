import { SHEETS } from '../ui/sprites';
import type { SpriteRef } from '../ui/sprites';

interface PixelSpriteProps {
  sprite: SpriteRef;
  class?: string;
}

export function PixelSprite(props: PixelSpriteProps) {
  const sheet = () => SHEETS[props.sprite.sheet];
  const offsetX = () => -(props.sprite.col * sheet().stride);
  const offsetY = () => -(props.sprite.row * sheet().stride);

  return (
    <svg
      class={`pixel-sprite ${props.class ?? ''}`}
      viewBox={`0 0 ${sheet().spriteSize} ${sheet().spriteSize}`}
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <image
        href={sheet().url}
        x={offsetX()}
        y={offsetY()}
        width={sheet().width}
        height={sheet().height}
      />
    </svg>
  );
}
