"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import * as THREE from "three";
import { createArmillaryRings } from "./ArmillaryRings";
import { createConstellationLayer } from "./ConstellationLayer";
import { ZodiacTransitionController } from "./ZodiacTransitionController";
import { DEFAULT_ARMILLARY_ROTATION, type ZodiacSign } from "./zodiac-data";

function hasWebGL(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext("webgl2") || canvas.getContext("webgl"))
    );
  } catch {
    return false;
  }
}

export function CelestialSphere({
  selectedSign,
  paused = false,
}: {
  selectedSign: ZodiacSign | null;
  paused?: boolean;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const controllerRef = useRef<ZodiacTransitionController | null>(null);
  const pausedRef = useRef(paused);
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  // Initialize Three.js scene once
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    if (!hasWebGL()) {
      queueMicrotask(() => setWebglFailed(true));
      return;
    }

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      queueMicrotask(() => setWebglFailed(true));
      return;
    }

    const isMobile = window.innerWidth < 768;
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2));
    renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || 680);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || 680;
    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 100);
    camera.position.set(0, 0, isMobile ? 11.2 : 8.8);

    // Rich warm champagne-gold & cool midnight-blue studio lighting
    const ambient = new THREE.AmbientLight(0xdbe6ff, 0.55);
    const keyLight = new THREE.DirectionalLight(0xffe7b3, 2.8);
    keyLight.position.set(5, 6, 7);
    const rimLight = new THREE.DirectionalLight(0x7ca2ff, 1.5);
    rimLight.position.set(-6, -3, -5);
    const goldFill = new THREE.PointLight(0xd6b66c, 4.5, 16, 1.4);
    goldFill.position.set(0, 0, 2.6);
    const bottomWarm = new THREE.PointLight(0xb89554, 2.2, 14, 1.5);
    bottomWarm.position.set(2, -4, 3);
    scene.add(ambient, keyLight, rimLight, goldFill, bottomWarm);

    // Master rig positioned on the right side on desktop, centered on mobile
    const master = new THREE.Group();
    const updateFraming = (w: number, h: number) => {
      const mobile = w < 768;
      const tablet = w >= 768 && w < 1024;
      camera.aspect = w / Math.max(1, h);
      camera.position.z = mobile ? 11.4 : tablet ? 9.8 : 8.6;
      camera.updateProjectionMatrix();
      if (mobile) {
        master.position.set(0.35, -0.25, 0);
        master.scale.setScalar(0.84);
      } else if (tablet) {
        master.position.set(1.65, 0.0, 0);
        master.scale.setScalar(0.92);
      } else {
        master.position.set(2.15, 0.05, 0);
        master.scale.setScalar(1.06);
      }
      renderer.setSize(w, h);
    };

    const rings = createArmillaryRings(isMobile ? 56 : 104);
    rings.outerMeridian.rotation.set(...DEFAULT_ARMILLARY_ROTATION);
    const constellation = createConstellationLayer(isMobile);

    master.add(rings.root, constellation.globe, constellation.constellationGroup);
    scene.add(master);
    updateFraming(width, height);

    const controller = new ZodiacTransitionController(rings, constellation);
    controllerRef.current = controller;

    // Subtle pointer parallax
    const pointer = { tx: 0, ty: 0, x: 0, y: 0 };
    const onPointerMove = (e: PointerEvent) => {
      if (prefersReduced || pausedRef.current) return;
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = (e.clientY / window.innerHeight) * 2 - 1;
      pointer.tx = nx * 0.12;
      pointer.ty = ny * 0.08;
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    // ResizeObserver for crisp responsive sizing
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width: rw, height: rh } = entry.contentRect;
        if (rw > 0 && rh > 0) updateFraming(rw, rh);
      }
    });
    ro.observe(container);

    // Animation loop (pauses when tab is hidden or user toggles pause)
    let rafId = 0;
    let hidden = document.visibilityState === "hidden";
    let lastTime = performance.now();

    const onVisibility = () => {
      hidden = document.visibilityState === "hidden";
      if (!hidden) lastTime = performance.now();
    };
    document.addEventListener("visibilitychange", onVisibility);

    const animate = (now: number) => {
      rafId = window.requestAnimationFrame(animate);
      if (hidden) return;
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (!prefersReduced && !pausedRef.current) {
        // Refined slow continuous idle motion
        rings.innerColure.rotation.y += dt * 0.09;
        rings.innerColure.rotation.x += dt * 0.035;
        rings.equatorial.rotation.y -= dt * 0.04;
        constellation.globe.rotation.y += dt * 0.025;

        // Smooth pointer parallax easing
        pointer.x += (pointer.tx - pointer.x) * Math.min(1, dt * 3);
        pointer.y += (pointer.ty - pointer.y) * Math.min(1, dt * 3);
        master.rotation.y = pointer.x;
        master.rotation.x = pointer.y;
      }

      renderer.render(scene, camera);
    };
    rafId = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("visibilitychange", onVisibility);
      ro.disconnect();
      controller.dispose();
      controllerRef.current = null;
      rings.dispose();
      constellation.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Trigger coordinated 7-phase GSAP transition whenever selectedSign changes
  useEffect(() => {
    const controller = controllerRef.current;
    if (!controller) return;
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    controller.transitionTo(selectedSign, prefersReduced);
  }, [selectedSign]);

  if (webglFailed) {
    return (
      <Image
        src="/images/hero/celestial-sphere.jpg"
        alt="ARMKANGHORA golden Thai-inspired celestial armillary sphere"
        fill
        priority
        sizes="100vw"
        className="object-cover object-[72%_center] sm:object-right"
      />
    );
  }

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
}
