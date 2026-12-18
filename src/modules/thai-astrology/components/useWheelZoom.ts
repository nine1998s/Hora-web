"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import {
  INITIAL_CAMERA,
  WHEEL_SIZE,
  ZOOM_STEP,
  cameraToSvgTransform,
  clampPan,
  clampZoom,
  computeFocusCamera,
  getZoomDetailLevel,
  type WheelCameraState,
  type ZoomDetailLevel,
} from "./wheel-math";

export function useWheelZoom(
  svgRef: React.RefObject<SVGSVGElement | null>,
  cameraGroupRef: React.RefObject<SVGGElement | null>
) {
  const stateRef = useRef<WheelCameraState>({ ...INITIAL_CAMERA });
  const tweenRef = useRef<gsap.core.Tween | null>(null);
  const [detailLevel, setDetailLevel] = useState<ZoomDetailLevel>("overview");
  const [zoomPercent, setZoomPercent] = useState(100);
  const [isDragging, setIsDragging] = useState(false);

  const lastLevelRef = useRef<ZoomDetailLevel>("overview");
  const lastPctRef = useRef(100);

  const syncDom = useCallback(() => {
    const g = cameraGroupRef.current;
    const s = stateRef.current;
    if (g) {
      g.setAttribute("transform", cameraToSvgTransform(s));
    }
    const level = getZoomDetailLevel(s.scale);
    if (level !== lastLevelRef.current) {
      lastLevelRef.current = level;
      setDetailLevel(level);
    }
    const pct = Math.round(s.scale * 100);
    if (Math.abs(pct - lastPctRef.current) >= 2) {
      lastPctRef.current = pct;
      setZoomPercent(pct);
    }
  }, [cameraGroupRef]);

  const killTween = useCallback(() => {
    if (tweenRef.current) {
      tweenRef.current.kill();
      tweenRef.current = null;
    }
  }, []);

  const animateTo = useCallback(
    (target: WheelCameraState, duration = 0.85, ease = "power3.inOut") => {
      killTween();
      const bounded = clampPan(target);
      const reduced =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (reduced || duration <= 0) {
        stateRef.current = { ...bounded };
        syncDom();
        return;
      }
      tweenRef.current = gsap.to(stateRef.current, {
        scale: bounded.scale,
        x: bounded.x,
        y: bounded.y,
        duration,
        ease,
        onUpdate: syncDom,
        onComplete: () => {
          tweenRef.current = null;
          lastPctRef.current = Math.round(stateRef.current.scale * 100);
          setZoomPercent(lastPctRef.current);
          syncDom();
        },
      });
    },
    [killTween, syncDom]
  );

  const zoomIn = useCallback(() => {
    const cur = stateRef.current;
    const nextScale = clampZoom(cur.scale * ZOOM_STEP);
    const ratio = nextScale / cur.scale;
    animateTo({ scale: nextScale, x: cur.x * ratio, y: cur.y * ratio }, 0.72, "power2.out");
  }, [animateTo]);

  const zoomOut = useCallback(() => {
    const cur = stateRef.current;
    const nextScale = clampZoom(cur.scale / ZOOM_STEP);
    const ratio = nextScale / cur.scale;
    animateTo({ scale: nextScale, x: cur.x * ratio, y: cur.y * ratio }, 0.72, "power2.out");
  }, [animateTo]);

  const resetView = useCallback(() => {
    animateTo(INITIAL_CAMERA, 0.85, "power3.inOut");
  }, [animateTo]);

  const focusPoint = useCallback(
    (lonDeg: number, radius: number, targetScale = 2.05, duration = 1.0) => {
      const target = computeFocusCamera(lonDeg, radius, targetScale);
      animateTo(target, duration, "power3.inOut");
    },
    [animateTo]
  );

  // Pointer drag-to-pan & 2-finger touch pinch-to-zoom + wheel zoom
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;

    const pointers = new Map<number, { x: number; y: number }>();
    let dragOrigin: { px: number; py: number; sx: number; sy: number } | null = null;
    let pinchOrigin: { dist: number; scale: number; x: number; y: number } | null = null;

    const getSvgUnitsPerPixel = () => {
      const rect = svg.getBoundingClientRect();
      return rect.width > 0 ? WHEEL_SIZE / rect.width : 1;
    };

    const onWheel = (e: WheelEvent) => {
      // Allow smooth wheel zoom when cursor is over the observatory SVG
      if (stateRef.current.scale <= 1.001 && e.deltaY > 0 && !e.ctrlKey) {
        return; // Let page scroll naturally when already at full overview scrolling down
      }
      e.preventDefault();
      killTween();
      const factor = e.deltaY < 0 ? 1.12 : 1 / 1.12;
      const cur = stateRef.current;
      const nextScale = clampZoom(cur.scale * factor);
      const ratio = nextScale / cur.scale;
      stateRef.current = clampPan({
        scale: nextScale,
        x: cur.x * ratio,
        y: cur.y * ratio,
      });
      syncDom();
    };

    const onPointerDown = (e: PointerEvent) => {
      if ((e.target as HTMLElement)?.closest("[data-wheel-interactive='true']")) {
        // Still allow pinch tracking, but don't hijack simple button clicks unless dragged
      }
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 1 && stateRef.current.scale > 1.01) {
        dragOrigin = {
          px: e.clientX,
          py: e.clientY,
          sx: stateRef.current.x,
          sy: stateRef.current.y,
        };
      } else if (pointers.size === 2) {
        dragOrigin = null;
        const [a, b] = Array.from(pointers.values());
        pinchOrigin = {
          dist: Math.hypot(a.x - b.x, a.y - b.y) || 1,
          scale: stateRef.current.scale,
          x: stateRef.current.x,
          y: stateRef.current.y,
        };
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!pointers.has(e.pointerId)) return;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (pointers.size === 2 && pinchOrigin) {
        killTween();
        const [a, b] = Array.from(pointers.values());
        const dist = Math.hypot(a.x - b.x, a.y - b.y) || 1;
        const ratio = dist / pinchOrigin.dist;
        const nextScale = clampZoom(pinchOrigin.scale * ratio);
        const effRatio = nextScale / pinchOrigin.scale;
        stateRef.current = clampPan({
          scale: nextScale,
          x: pinchOrigin.x * effRatio,
          y: pinchOrigin.y * effRatio,
        });
        syncDom();
      } else if (pointers.size === 1 && dragOrigin) {
        const dxPx = e.clientX - dragOrigin.px;
        const dyPx = e.clientY - dragOrigin.py;
        if (Math.hypot(dxPx, dyPx) > 4) {
          setIsDragging(true);
          killTween();
          const upp = getSvgUnitsPerPixel();
          stateRef.current = clampPan({
            scale: stateRef.current.scale,
            x: dragOrigin.sx + dxPx * upp,
            y: dragOrigin.sy + dyPx * upp,
          });
          syncDom();
        }
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      pointers.delete(e.pointerId);
      if (pointers.size < 2) pinchOrigin = null;
      if (pointers.size === 0) {
        dragOrigin = null;
        setIsDragging(false);
      }
    };

    svg.addEventListener("wheel", onWheel, { passive: false });
    svg.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);

    return () => {
      killTween();
      svg.removeEventListener("wheel", onWheel);
      svg.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
    };
  }, [svgRef, killTween, syncDom]);

  return {
    detailLevel,
    zoomPercent,
    isDragging,
    zoomIn,
    zoomOut,
    resetView,
    focusPoint,
  };
}
