"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import * as THREE from "three";
import { createArmillaryRings } from "./ArmillaryRings";
import { createConstellationLayer } from "./ConstellationLayer";
import {
  ZodiacTransitionController,
  type CameraFraming,
} from "./ZodiacTransitionController";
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
    const cameraTarget = new THREE.Vector3(0, 0, 0);
    camera.position.set(0, 0, isMobile ? 11.4 : 8.6);
    camera.lookAt(cameraTarget);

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
    const computeFraming = (w: number): CameraFraming => {
      const mobile = w < 768;
      const tablet = w >= 768 && w < 1024;
      if (mobile) {
        return {
          basePos: [0, 0, 11.4],
          baseTarget: [0, 0, 0],
          sphereCenter: [0.35, -0.15, 0],
          baseSphereScale: 0.84,
          zoomDepth: 1.45,
          focusWeightX: 0.14,
        };
      }
      if (tablet) {
        return {
          basePos: [0, 0, 9.8],
          baseTarget: [0, 0, 0],
          sphereCenter: [1.65, 0.0, 0],
          baseSphereScale: 0.92,
          zoomDepth: 1.65,
          focusWeightX: 0.28,
        };
      }
      return {
        basePos: [0, 0, 8.6],
        baseTarget: [0, 0, 0],
        sphereCenter: [2.15, 0.08, 0],
        baseSphereScale: 1.06,
        zoomDepth: 1.9,
        focusWeightX: 0.34,
      };
    };

    let currentFraming = computeFraming(width);
    let controller: ZodiacTransitionController | null = null;

    const updateFraming = (w: number, h: number) => {
      currentFraming = computeFraming(w);
      camera.aspect = w / Math.max(1, h);
      camera.updateProjectionMatrix();
      master.position.set(...currentFraming.sphereCenter);
      if (controller) {
        controller.syncFraming();
      } else {
        camera.position.set(...currentFraming.basePos);
        cameraTarget.set(...currentFraming.baseTarget);
        master.scale.setScalar(currentFraming.baseSphereScale);
      }
      camera.lookAt(cameraTarget);
      renderer.setSize(w, h);
    };

    const rings = createArmillaryRings(isMobile ? 56 : 104);
    rings.outerMeridian.rotation.set(...DEFAULT_ARMILLARY_ROTATION);
    const constellation = createConstellationLayer(isMobile);

    master.add(rings.root, constellation.globe, constellation.constellationGroup);
    scene.add(master);
    updateFraming(width, height);

    controller = new ZodiacTransitionController(rings, constellation, {
      position: camera.position,
      target: cameraTarget,
      sphereScale: master.scale,
      getFraming: () => currentFraming,
    });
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

        // Smooth pointer parallax easing (slightly damped when zoomed into a sign)
        const parallaxFactor = controllerRef.current?.activeSignId ? 0.55 : 1;
        pointer.x += (pointer.tx * parallaxFactor - pointer.x) * Math.min(1, dt * 3);
        pointer.y += (pointer.ty * parallaxFactor - pointer.y) * Math.min(1, dt * 3);
        master.rotation.y = pointer.x;
        master.rotation.x = pointer.y;

        // Subtle vertical float on the constellation inside the sphere
        constellation.constellationGroup.position.y = Math.sin(now * 0.00075) * 0.025;
      }

      camera.lookAt(cameraTarget);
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
      data-testid="celestial-canvas"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
}
