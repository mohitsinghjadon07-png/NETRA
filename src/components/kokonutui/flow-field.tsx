
import type { ReactNode } from 'react';

type FlowFieldProps = {
  className?: string;
  children?: ReactNode;
  density?: number;
  speed?: number;
  interactive?: boolean;
};

export default function FlowField({
  className = '',
  children,
  density = 1,
  speed = 1,
  interactive = true,
}: FlowFieldProps) {
  const duration = `${Math.max(8, 30 / Math.max(speed, 0.1))}s`;
  const opacity = Math.min(0.55, Math.max(0.12, density * 0.35));

  return (
    <div
      className={className}
      aria-hidden={children ? undefined : true}
      style={{
        position: 'absolute',
        inset: 0,
        overflow: 'hidden',
        pointerEvents: interactive ? 'auto' : 'none',
        background:
          'radial-gradient(ellipse at 20% 30%, rgba(13,148,136,.16), transparent 45%), radial-gradient(ellipse at 80% 70%, rgba(37,99,235,.15), transparent 48%)',
      }}
    >
      <style>{`
        @keyframes netraFlowOne {
          0% { transform: translate(-8%, -5%) rotate(0deg) scale(1); }
          50% { transform: translate(8%, 6%) rotate(12deg) scale(1.15); }
          100% { transform: translate(-8%, -5%) rotate(0deg) scale(1); }
        }
        @keyframes netraFlowTwo {
          0% { transform: translate(7%, 5%) rotate(0deg) scale(1.1); }
          50% { transform: translate(-7%, -5%) rotate(-14deg) scale(.95); }
          100% { transform: translate(7%, 5%) rotate(0deg) scale(1.1); }
        }
        .netra-flow-one {
          animation: netraFlowOne var(--flow-duration) ease-in-out infinite;
        }
        .netra-flow-two {
          animation: netraFlowTwo var(--flow-duration) ease-in-out infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .netra-flow-one, .netra-flow-two { animation: none; }
        }
      `}</style>

      <div
        className="netra-flow-one"
        style={{
          position: 'absolute',
          inset: '-20%',
          opacity,
          filter: 'blur(55px)',
          background:
            'radial-gradient(ellipse at 35% 40%, rgba(20,184,166,.28), transparent 42%)',
          ['--flow-duration' as string]: duration,
        }}
      />

      <div
        className="netra-flow-two"
        style={{
          position: 'absolute',
          inset: '-20%',
          opacity,
          filter: 'blur(65px)',
          background:
            'radial-gradient(ellipse at 70% 55%, rgba(59,130,246,.24), transparent 44%)',
          ['--flow-duration' as string]: duration,
        }}
      />

      {children && (
        <div style={{ position: 'relative', zIndex: 1, height: '100%' }}>
          {children}
        </div>
      )}
    </div>
  );
}
