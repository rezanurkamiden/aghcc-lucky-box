import React, { useEffect, useRef } from 'react';

interface ArtDecoBackgroundProps {
  dimmed?: boolean;
  intense?: boolean;
}

export const ArtDecoBackground: React.FC<ArtDecoBackgroundProps> = ({
  dimmed = false,
  intense = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', handleResize);

    const particleCount = 65;
    const particles = Array.from({ length: particleCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      radius: Math.random() * 2.2 + 0.6,
      speedY: -(Math.random() * 0.45 + 0.12),
      speedX: (Math.random() - 0.5) * 0.25,
      alpha: Math.random() * 0.65 + 0.15,
      twinkleSpeed: Math.random() * 0.02 + 0.008,
      phase: Math.random() * Math.PI * 2,
      color: Math.random() > 0.35 ? '#D4AF37' : '#F5D76E',
    }));

    const render = () => {
      ctx.clearRect(0, 0, width, height);

      for (const p of particles) {
        p.y += p.speedY * (intense ? 2.2 : 1);
        p.x += p.speedX;
        p.phase += p.twinkleSpeed;

        if (p.y < -10) {
          p.y = height + 10;
          p.x = Math.random() * width;
        }
        if (p.x < -10) p.x = width + 10;
        if (p.x > width + 10) p.x = -10;

        const currentAlpha = p.alpha * (0.55 + 0.45 * Math.sin(p.phase));
        ctx.save();
        ctx.globalAlpha = currentAlpha;
        ctx.fillStyle = p.color;
        ctx.shadowBlur = p.radius * 5;
        ctx.shadowColor = '#F5D76E';
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animationFrameId);
    };
  }, [intense]);

  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
      {/* Base Luxury Gradient */}
      <div
        className="absolute inset-0 transition-opacity duration-700"
        style={{
          background:
            'radial-gradient(ellipse at 50% 15%, #192033 0%, #10131B 45%, #0B0B0D 100%)',
        }}
      />

      {/* Golden Top Light Rays */}
      <div
        className="absolute -top-1/2 left-1/2 -translate-x-1/2 w-[140vw] h-[100vh] opacity-25"
        style={{
          background:
            'conic-gradient(from 180deg at 50% 50%, transparent 0deg, rgba(212,175,55,0.18) 12deg, transparent 24deg, rgba(245,215,110,0.12) 48deg, transparent 60deg, rgba(212,175,55,0.16) 90deg, transparent 105deg, rgba(245,215,110,0.12) 150deg, transparent 175deg, rgba(212,175,55,0.15) 210deg, transparent 235deg, rgba(245,215,110,0.14) 275deg, transparent 300deg, rgba(212,175,55,0.16) 335deg, transparent 360deg)',
        }}
      />

      {/* Art Deco Geometric Border Frame */}
      <svg
        className="absolute inset-0 w-full h-full opacity-25"
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient id="goldFrameGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#F5D76E" stopOpacity="0.8" />
            <stop offset="50%" stopColor="#D4AF37" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#F5D76E" stopOpacity="0.8" />
          </linearGradient>
        </defs>
        <rect
          x="16"
          y="16"
          width="calc(100% - 32px)"
          height="calc(100% - 32px)"
          fill="none"
          stroke="url(#goldFrameGrad)"
          strokeWidth="1.5"
        />
        <rect
          x="24"
          y="24"
          width="calc(100% - 48px)"
          height="calc(100% - 48px)"
          fill="none"
          stroke="url(#goldFrameGrad)"
          strokeWidth="0.75"
          strokeDasharray="8 6"
        />
      </svg>

      {/* Art Deco Corner Ornaments */}
      {(['top-4 left-4', 'top-4 right-4 scale-x-[-1]', 'bottom-4 left-4 scale-y-[-1]', 'bottom-4 right-4 scale-[-1]'] as const).map(
        (pos, idx) => (
          <svg
            key={idx}
            viewBox="0 0 120 120"
            className={`absolute ${pos} w-20 h-20 md:w-28 md:h-28 text-[#D4AF37]/50`}
            fill="none"
          >
            <path d="M4 4 L80 4 M4 4 L4 80" stroke="currentColor" strokeWidth="2" />
            <path d="M12 12 L56 12 L12 56 Z" stroke="currentColor" strokeWidth="1" fill="rgba(212,175,55,0.06)" />
            <path d="M22 22 L42 22 M22 22 L22 42" stroke="#F5D76E" strokeWidth="1.5" />
            <circle cx="12" cy="12" r="2.5" fill="#F5D76E" />
          </svg>
        )
      )}

      {/* Floating Golden Particles Canvas */}
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />

      {/* Dim Overlay for dramatic focus */}
      <div
        className={`absolute inset-0 bg-black transition-opacity duration-500 ${
          dimmed ? 'opacity-65' : 'opacity-0'
        }`}
      />
    </div>
  );
};
