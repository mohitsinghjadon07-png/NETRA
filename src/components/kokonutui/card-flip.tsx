
import { useState, type ReactNode } from 'react';

type CardFlipProps = {
  front?: ReactNode;
  back?: ReactNode;
  flipped?: boolean;
  defaultFlipped?: boolean;
  onFlippedChange?: (flipped: boolean) => void;
  axis?: 'x' | 'y';
  label?: string;
  className?: string;
  faceClassName?: string;
};

export default function CardFlip({
  front,
  back,
  flipped,
  defaultFlipped = false,
  onFlippedChange,
  axis = 'y',
  label = 'Flip card',
  className = '',
  faceClassName = '',
}: CardFlipProps) {
  const [internalFlipped, setInternalFlipped] = useState(defaultFlipped);
  const isFlipped = flipped ?? internalFlipped;

  const toggle = () => {
    const next = !isFlipped;
    if (flipped === undefined) setInternalFlipped(next);
    onFlippedChange?.(next);
  };

  return (
    <div
      className={className}
      role="group"
      aria-label={label}
      style={{ perspective: '1400px', width: '100%' }}
    >
      <div
        style={{
          position: 'relative',
          width: '100%',
          transformStyle: 'preserve-3d',
          transition: 'transform 650ms cubic-bezier(.2,.8,.2,1)',
          transform: axis === 'y'
            ? `rotateY(${isFlipped ? 180 : 0}deg)`
            : `rotateX(${isFlipped ? 180 : 0}deg)`,
        }}
      >
        <div
          className={faceClassName}
          style={{
            width: '100%',
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
          }}
        >
          {front}
        </div>

        <div
          className={faceClassName}
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            transform: axis === 'y' ? 'rotateY(180deg)' : 'rotateX(180deg)',
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
          }}
        >
          {back}
        </div>
      </div>
    </div>
  );
}
