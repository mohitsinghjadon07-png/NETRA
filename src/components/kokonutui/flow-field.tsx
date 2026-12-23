
import { useEffect, useRef, type ReactNode } from 'react';

type FlowFieldProps = {
  className?: string;
  children?: ReactNode;
  density?: number;
  speed?: number;
  interactive?: boolean;
};

type Particle = {
  x: number;
  y: number;
  life: number;
  maxLife: number;
  vx: number;
  vy: number;
};

export default function FlowField({
  className = '',
  children,
  density = 1,
  speed = 1,
  interactive = true,
}: FlowFieldProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');

    if (!root || !canvas || !ctx) return;

    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;

    const particles: Particle[] = [];
    const pointer = {
      x: -1000,
      y: -1000,
      active: false,
      lastX: -1000,
      lastY: -1000,
      vx: 0,
      vy: 0,
    };

    const gusts: { x: number; y: number; start: number }[] = [];

    let width = 0;
    let height = 0;
    let raf = 0;
    let lastTime = 0;
    let visible = true;

    const particleCount = () =>
      Math.max(
        120,
        Math.round(
          Math.min(width * height / 1500, 900) * Math.max(0.2, density),
        ),
      );

    const spawn = (particle: Particle, randomY = true) => {
      particle.x = Math.random() * width;
      particle.y = randomY ? Math.random() * height : height * 0.5;
      particle.life = 0;
      particle.maxLife = 3 + Math.random() * 6;
      particle.vx = 0;
      particle.vy = 0;
    };

    const resize = () => {
      const rect = root.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      width = rect.width;
      height = rect.height;

      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const count = particleCount();

      while (particles.length < count) {
        const particle: Particle = {
          x: 0,
          y: 0,
          life: 0,
          maxLife: 1,
          vx: 0,
          vy: 0,
        };
        spawn(particle);
        particle.life = Math.random() * particle.maxLife;
        particles.push(particle);
      }

      particles.length = count;
    };

    const field = (x: number, y: number, time: number) => {
      const wave =
        Math.sin(y * 0.003 + x * 0.0015 + time * 0.00022) * 0.8 +
        Math.cos(x * 0.002 - time * 0.00018) * 0.35 +
        Math.sin((x + y) * 0.0012 + time * 0.00012) * 0.45;

      return wave;
    };

    const onPointerMove = (event: PointerEvent) => {
      if (!interactive) return;

      const rect = root.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;

      pointer.vx = x - pointer.lastX;
      pointer.vy = y - pointer.lastY;
      pointer.lastX = x;
      pointer.lastY = y;

      pointer.x = x;
      pointer.y = y;
      pointer.active =
        x >= 0 && y >= 0 && x <= width && y <= height;
    };

    const onPointerLeave = () => {
      pointer.active = false;
      pointer.x = -1000;
      pointer.y = -1000;
    };

    const onPointerDown = (event: PointerEvent) => {
      if (!interactive || event.button !== 0) return;

      const target = event.target instanceof Element ? event.target : null;

      if (
        target?.closest(
          'button, input, textarea, select, a, label, [role="button"]',
        )
      ) {
        return;
      }

      const rect = root.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;

      if (x < 0 || y < 0 || x > width || y > height) return;

      gusts.push({ x, y, start: performance.now() });

      if (gusts.length > 4) gusts.shift();
    };

    const frame = (now: number) => {
      raf = 0;
      if (!visible) return;

      raf = requestAnimationFrame(frame);

      const dt = lastTime
        ? Math.min((now - lastTime) / 1000, 0.04)
        : 1 / 60;

      lastTime = now;

      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = 'rgba(0,0,0,0.12)';
      ctx.fillRect(0, 0, width, height);

      ctx.globalCompositeOperation = 'source-over';
      ctx.lineWidth = 1.15;
      ctx.lineCap = 'round';

      const time = now * speed;

      for (const particle of particles) {
        particle.life += dt;

        if (particle.life > particle.maxLife) {
          spawn(particle);
          continue;
        }

        const oldX = particle.x;
        const oldY = particle.y;

        const angle = field(oldX, oldY, time);
        let forceX = Math.cos(angle) * 64 * speed;
        let forceY = Math.sin(angle) * 64 * speed;

        if (pointer.active) {
          const dx = oldX - pointer.x;
          const dy = oldY - pointer.y;
          const distance = Math.sqrt(dx * dx + dy * dy) + 0.01;

          if (distance < 120) {
            const influence = (1 - distance / 120) * 2.4;
            forceX += (dx / distance) * influence * 90;
            forceY += (dy / distance) * influence * 90;
          }
        }

        for (const gust of gusts) {
          const age = now - gust.start;
          const dx = oldX - gust.x;
          const dy = oldY - gust.y;
          const distance = Math.sqrt(dx * dx + dy * dy) + 0.01;
          const radius = age * 0.45;
          const difference = distance - radius;

          const influence =
            Math.exp(-(difference * difference) / 4500) *
            Math.max(0, 1 - age / 1400);

          forceX += (dx / distance) * influence * 180;
          forceY += (dy / distance) * influence * 180;
        }

        particle.vx += (forceX - particle.vx) * Math.min(1, dt * 5);
        particle.vy += (forceY - particle.vy) * Math.min(1, dt * 5);

        particle.x += particle.vx * dt;
        particle.y += particle.vy * dt;

        if (
          particle.x < -10 ||
          particle.x > width + 10 ||
          particle.y < -10 ||
          particle.y > height + 10
        ) {
          spawn(particle);
          continue;
        }

        const fade = Math.min(
          1,
          particle.life / 0.7,
          (particle.maxLife - particle.life) / 0.7,
        );

        const alpha = Math.max(0, fade) * 0.65;

        ctx.strokeStyle = `rgba(63, 207, 220, ${alpha})`;
        ctx.beginPath();
        ctx.moveTo(oldX, oldY);
        ctx.lineTo(particle.x, particle.y);
        ctx.stroke();
      }

      while (
        gusts.length &&
        now - gusts[0].start > 1500
      ) {
        gusts.shift();
      }
    };

    const start = () => {
      if (!raf && visible && !reducedMotion) {
        lastTime = 0;
        raf = requestAnimationFrame(frame);
      }
    };

    resize();

    if (reducedMotion) {
      ctx.strokeStyle = 'rgba(63,207,220,0.22)';
      ctx.lineWidth = 1;

      for (let i = 0; i < 160; i++) {
        const x = Math.random() * width;
        const y = Math.random() * height;
        const angle = field(x, y, 0);

        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(
          x + Math.cos(angle) * 35,
          y + Math.sin(angle) * 35,
        );
        ctx.stroke();
      }
    } else {
      start();
    }

    const observer = new ResizeObserver(resize);
    observer.observe(root);

    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;

      if (visible) start();
      else {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    });

    intersection.observe(root);

    document.addEventListener('visibilitychange', start);
    window.addEventListener('pointermove', onPointerMove, {
      passive: true,
    });
    window.addEventListener('pointerdown', onPointerDown, {
      passive: true,
    });
    window.addEventListener('pointerleave', onPointerLeave);

    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      intersection.disconnect();

      document.removeEventListener('visibilitychange', start);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerleave', onPointerLeave);
    };
  }, [density, speed, interactive]);

  return (
    <div
      ref={rootRef}
      className={className}
      aria-hidden="true"
    >
      <canvas ref={canvasRef} />

      {children && (
        <div className="flow-field-content">
          {children}
        </div>
      )}
    </div>
  );
}
