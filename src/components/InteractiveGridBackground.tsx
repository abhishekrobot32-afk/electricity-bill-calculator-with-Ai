import { useEffect, useRef } from "react";

interface InteractiveGridBackgroundProps {
  liveKw: number;
  darkMode: boolean;
  isOnPeak: boolean;
}

interface EnergyPacket {
  x: number;
  y: number;
  vx: number;
  vy: number;
  length: number;
  alpha: number;
}

interface ClickRipple {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
}

export function InteractiveGridBackground({
  liveKw,
  darkMode,
  isOnPeak,
}: InteractiveGridBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef({ liveKw, darkMode, isOnPeak });

  useEffect(() => {
    stateRef.current = { liveKw, darkMode, isOnPeak };
  }, [liveKw, darkMode, isOnPeak]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const gridGap = 48;

    const pointer = { x: -9999, y: -9999, active: false };
    const ripples: ClickRipple[] = [];
    const packets: EnergyPacket[] = [];

    function resize() {
      if (!canvas) return;
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function spawnPacket(): EnergyPacket {
      const horizontal = Math.random() > 0.5;
      const cols = Math.max(1, Math.floor(width / gridGap));
      const rows = Math.max(1, Math.floor(height / gridGap));
      const speedBase = 0.7 + Math.random() * 1.1;

      if (horizontal) {
        const rowY = Math.floor(Math.random() * rows) * gridGap;
        const dir = Math.random() > 0.5 ? 1 : -1;
        return {
          x: dir > 0 ? -40 : width + 40,
          y: rowY,
          vx: dir * speedBase,
          vy: 0,
          length: 28 + Math.random() * 44,
          alpha: 0.25 + Math.random() * 0.45,
        };
      } else {
        const colX = Math.floor(Math.random() * cols) * gridGap;
        const dir = Math.random() > 0.5 ? 1 : -1;
        return {
          x: colX,
          y: dir > 0 ? -40 : height + 40,
          vx: 0,
          vy: dir * speedBase,
          length: 28 + Math.random() * 44,
          alpha: 0.25 + Math.random() * 0.45,
        };
      }
    }

    resize();
    for (let i = 0; i < 20; i++) {
      const p = spawnPacket();
      // Scatter initial positions across viewport
      if (p.vx !== 0) p.x = Math.random() * width;
      else p.y = Math.random() * height;
      packets.push(p);
    }

    const onPointerMove = (e: PointerEvent) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
    };

    const onPointerLeave = () => {
      pointer.active = false;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (prefersReducedMotion) return;
      ripples.push({
        x: e.clientX,
        y: e.clientY,
        radius: 0,
        maxRadius: 260,
        alpha: 0.45,
      });
    };

    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerleave", onPointerLeave);
    window.addEventListener("pointerdown", onPointerDown, { passive: true });

    let rafId = 0;
    let time = 0;

    function drawFrame() {
      if (!ctx) return;
      const { liveKw: kw, darkMode: isDark, isOnPeak: peak } = stateRef.current;
      time += 0.016;

      ctx.clearRect(0, 0, width, height);

      // Ambient radial glow under top hero & pointer
      const accentRgb = peak ? "217, 119, 6" : "16, 185, 129";
      const secondaryRgb = "14, 165, 233";

      if (isDark) {
        const heroGrad = ctx.createRadialGradient(
          width * 0.5,
          height * 0.14,
          10,
          width * 0.5,
          height * 0.14,
          Math.max(width * 0.55, 420)
        );
        heroGrad.addColorStop(0, `rgba(${accentRgb}, 0.11)`);
        heroGrad.addColorStop(0.5, `rgba(${secondaryRgb}, 0.04)`);
        heroGrad.addColorStop(1, "rgba(7, 11, 18, 0)");
        ctx.fillStyle = heroGrad;
        ctx.fillRect(0, 0, width, height);
      }

      if (pointer.active) {
        const pointerGrad = ctx.createRadialGradient(
          pointer.x,
          pointer.y,
          0,
          pointer.x,
          pointer.y,
          220
        );
        pointerGrad.addColorStop(0, `rgba(${accentRgb}, ${isDark ? 0.14 : 0.09})`);
        pointerGrad.addColorStop(1, `rgba(${accentRgb}, 0)`);
        ctx.fillStyle = pointerGrad;
        ctx.fillRect(0, 0, width, height);
      }

      // Subtle architectural grid lines
      ctx.strokeStyle = isDark ? "rgba(148, 163, 184, 0.06)" : "rgba(15, 23, 42, 0.045)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = 0; x <= width; x += gridGap) {
        ctx.moveTo(x + 0.5, 0);
        ctx.lineTo(x + 0.5, height);
      }
      for (let y = 0; y <= height; y += gridGap) {
        ctx.moveTo(0, y + 0.5);
        ctx.lineTo(width, y + 0.5);
      }
      ctx.stroke();

      // Interactive grid nodes (react to cursor proximity, ripples & subtle wave)
      const cols = Math.ceil(width / gridGap) + 1;
      const rows = Math.ceil(height / gridGap) + 1;
      const influenceRadius = 170;

      for (let c = 0; c < cols; c++) {
        const gx = c * gridGap;
        for (let r = 0; r < rows; r++) {
          const gy = r * gridGap;

          let boost = 0;
          if (pointer.active) {
            const dx = gx - pointer.x;
            const dy = gy - pointer.y;
            const dist = Math.hypot(dx, dy);
            if (dist < influenceRadius) {
              boost = Math.max(boost, 1 - dist / influenceRadius);
            }
          }

          for (let k = 0; k < ripples.length; k++) {
            const rp = ripples[k];
            const dist = Math.hypot(gx - rp.x, gy - rp.y);
            const ringDist = Math.abs(dist - rp.radius);
            if (ringDist < 38) {
              boost = Math.max(boost, (1 - ringDist / 38) * rp.alpha * 1.4);
            }
          }

          if (boost > 0.04) {
            const nodeRadius = 1.4 + boost * 2.4;
            ctx.fillStyle = `rgba(${accentRgb}, ${Math.min(0.85, boost * 0.75)})`;
            ctx.beginPath();
            ctx.arc(gx, gy, nodeRadius, 0, Math.PI * 2);
            ctx.fill();

            // Connect nearby lit nodes to pointer for interactive circuit feel
            if (pointer.active && boost > 0.32) {
              ctx.strokeStyle = `rgba(${accentRgb}, ${boost * (isDark ? 0.28 : 0.18)})`;
              ctx.lineWidth = 1;
              ctx.beginPath();
              ctx.moveTo(gx, gy);
              ctx.lineTo(pointer.x, pointer.y);
              ctx.stroke();
            }
          } else {
            ctx.fillStyle = isDark
              ? "rgba(148, 163, 184, 0.16)"
              : "rgba(100, 116, 139, 0.16)";
            ctx.fillRect(gx - 0.75, gy - 0.75, 1.5, 1.5);
          }
        }
      }

      if (!prefersReducedMotion) {
        // Speed multiplier driven by live kW consumption
        const speedFactor = 1 + Math.min(2.5, kw * 0.28);

        // Update & draw flowing current packets along grid tracks
        for (let i = 0; i < packets.length; i++) {
          const p = packets[i];
          p.x += p.vx * speedFactor;
          p.y += p.vy * speedFactor;

          if (p.x < -80 || p.x > width + 80 || p.y < -80 || p.y > height + 80) {
            packets[i] = spawnPacket();
            continue;
          }

          const grad = ctx.createLinearGradient(
            p.x,
            p.y,
            p.x - Math.sign(p.vx) * p.length,
            p.y - Math.sign(p.vy) * p.length
          );
          grad.addColorStop(0, `rgba(${accentRgb}, ${p.alpha * (isDark ? 0.85 : 0.6)})`);
          grad.addColorStop(1, `rgba(${accentRgb}, 0)`);

          ctx.strokeStyle = grad;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(
            p.x - Math.sign(p.vx) * p.length,
            p.y - Math.sign(p.vy) * p.length
          );
          ctx.stroke();
        }

        // Update & draw expanding click ripples
        for (let i = ripples.length - 1; i >= 0; i--) {
          const rp = ripples[i];
          rp.radius += 5.5;
          rp.alpha *= 0.96;
          if (rp.radius >= rp.maxRadius || rp.alpha < 0.02) {
            ripples.splice(i, 1);
            continue;
          }
          ctx.strokeStyle = `rgba(${accentRgb}, ${rp.alpha * 0.55})`;
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          ctx.arc(rp.x, rp.y, rp.radius, 0, Math.PI * 2);
          ctx.stroke();
        }

        rafId = requestAnimationFrame(drawFrame);
      }
    }

    drawFrame();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerleave", onPointerLeave);
      window.removeEventListener("pointerdown", onPointerDown);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-0"
    />
  );
}
