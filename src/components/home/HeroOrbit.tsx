"use client";

import { useEffect, useRef } from "react";

/**
 * The hero's 3D scene: five glass objects (a form, an order, the production board, an invitation, a text update)
 * floating in perspective around a chrome orbit, joined by glowing paths that carry orders between them.
 * CSS 3D and SVG only: it renders with the page, needs no WebGL, and holds still for reduced motion.
 * On devices with a fine pointer the scene tilts gently toward the cursor.
 */
export function HeroOrbit() {
  const stage = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = stage.current;
    if (!el || !window.matchMedia("(pointer: fine)").matches || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0, tx = 0, ty = 0, cx = 0, cy = 0;
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      tx = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / (r.width / 2)));
      ty = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height / 2)) / (r.height / 2)));
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const tick = () => {
      cx += (tx - cx) * 0.08; cy += (ty - cy) * 0.08;
      el.style.setProperty("--px", cx.toFixed(3)); el.style.setProperty("--py", cy.toFixed(3));
      raf = Math.abs(tx - cx) + Math.abs(ty - cy) > 0.002 ? requestAnimationFrame(tick) : 0;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => { window.removeEventListener("pointermove", onMove); cancelAnimationFrame(raf); };
  }, []);

  return (
    <div className="ho" ref={stage} aria-hidden="true">
      <div className="ho-scene">
        {/* Light and floor */}
        <div className="ho-glow" />
        <div className="ho-floor" />
        {/* Chrome orbits and glowing connections */}
        <svg className="ho-orbits" viewBox="0 0 600 520" focusable="false">
          <defs>
            <linearGradient id="ho-chrome" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#FFFFFF" /><stop offset=".25" stopColor="#9FB3A8" /><stop offset=".5" stopColor="#F4F7F5" />
              <stop offset=".75" stopColor="#6F8A7E" /><stop offset="1" stopColor="#E9EFEC" />
            </linearGradient>
            <linearGradient id="ho-beam" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#3FE29A" stopOpacity="0" /><stop offset=".5" stopColor="#3FE29A" /><stop offset="1" stopColor="#F2C94C" stopOpacity=".2" />
            </linearGradient>
            <filter id="ho-blur"><feGaussianBlur stdDeviation="3" /></filter>
          </defs>
          <ellipse cx="300" cy="270" rx="250" ry="92" className="ho-ring" transform="rotate(-12 300 270)" />
          <ellipse cx="300" cy="270" rx="190" ry="210" className="ho-ring ho-ring-2" transform="rotate(64 300 270)" />
          <ellipse cx="300" cy="270" rx="160" ry="56" className="ho-ring ho-ring-3" transform="rotate(18 300 270)" />
          {/* connections: form → order → board → notification; board → invitation */}
          <path id="ho-p1" d="M128 128 C 200 170, 210 210, 300 262" className="ho-path" />
          <path id="ho-p2" d="M300 262 C 380 220, 430 170, 472 140" className="ho-path" />
          <path id="ho-p3" d="M300 262 C 360 320, 420 360, 470 400" className="ho-path" />
          <path id="ho-p4" d="M300 262 C 230 320, 180 360, 132 404" className="ho-path" />
          <path d="M128 128 C 200 170, 210 210, 300 262" className="ho-path-glow" />
          <path d="M300 262 C 380 220, 430 170, 472 140" className="ho-path-glow" />
          <path d="M300 262 C 360 320, 420 360, 470 400" className="ho-path-glow" />
          <path d="M300 262 C 230 320, 180 360, 132 404" className="ho-path-glow" />
        </svg>
        {/* Travelling orders along the paths (CSS offset-path) */}
        <i className="ho-pulse ho-pulse-1" /><i className="ho-pulse ho-pulse-2" /><i className="ho-pulse ho-pulse-3" /><i className="ho-pulse ho-pulse-4" />

        {/* The core: QueuedToGo, where everything meets */}
        <div className="ho-core">
          <div className="ho-core-glass">
            <svg viewBox="0 0 64 40" className="ho-mark"><path d="M4 20 H40" /><path d="M32 8 L46 20 L32 32" /><circle cx="52" cy="20" r="6" /></svg>
          </div>
        </div>

        {/* 1. A digital event form */}
        <div className="ho-obj ho-form">
          <div className="ho-glass">
            <b className="ho-t">Harbourfront Food Fest</b>
            <span className="ho-l">Your name</span><span className="ho-in" />
            <span className="ho-l">Choose</span>
            <span className="ho-chips"><em className="on">Tacos</em><em>Bao</em><em>Churros</em></span>
            <span className="ho-btn">Place order</span>
          </div>
        </div>
        {/* 2. An incoming order */}
        <div className="ho-obj ho-order">
          <div className="ho-glass ho-glass-solid">
            <span className="ho-stub">QTG-1043</span>
            <b>Lena Ortiz</b><small>Hoodie · Red · M × 2</small>
            <span className="ho-new">New order</span>
          </div>
        </div>
        {/* 3. The production workflow */}
        <div className="ho-obj ho-board">
          <div className="ho-glass">
            <span className="ho-k">Production</span>
            <div className="ho-lanes">
              <span><i /><i /></span><span><i className="move" /></span><span><i /></span><span className="done"><i /></span>
            </div>
          </div>
        </div>
        {/* 4. A guest invitation */}
        <div className="ho-obj ho-invite">
          <div className="ho-env"><span className="ho-seal" /></div>
          <span className="ho-card">You&apos;re invited</span>
        </div>
        {/* 5. A live notification */}
        <div className="ho-obj ho-note">
          <div className="ho-glass ho-glass-solid ho-bubble">
            <span className="ho-dot" /><b>Your order is ready</b><small>Pick it up at stand 4 · QTG-1043</small>
          </div>
        </div>
      </div>
    </div>
  );
}
