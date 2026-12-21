import Image from "next/image";

interface DecorativeAssetLayerProps {
  src: string;
  alt: string;
  width: number;
  height: number;
  rotationDeg?: number;
  className?: string;
  motionClassName?: string;
  priority?: boolean;
}

/**
 * Positioned decorative illustration / collage layer with rotation support.
 */
export function DecorativeAssetLayer({
  src,
  alt,
  width,
  height,
  rotationDeg = 0,
  className = "",
  motionClassName = "",
  priority = false,
}: DecorativeAssetLayerProps) {
  const imageNode = (
    <Image
      src={src}
      alt={alt}
      width={width}
      height={height}
      priority={priority}
      className="h-auto w-full object-contain"
    />
  );

  return (
    <div
      style={rotationDeg !== 0 ? { transform: `rotate(${rotationDeg}deg)` } : undefined}
      className={`pointer-events-none select-none ${className}`}
    >
      {motionClassName ? (
        <div className={motionClassName}>{imageNode}</div>
      ) : (
        imageNode
      )}
    </div>
  );
}
