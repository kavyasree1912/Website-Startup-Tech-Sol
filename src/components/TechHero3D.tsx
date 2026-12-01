import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Eye, RotateCcw, Sparkles, Layers, Shield, Zap } from 'lucide-react';

interface TechHero3DProps {
  className?: string;
  onEnquire?: () => void;
}

export const TechHero3D: React.FC<TechHero3DProps> = ({ className = '', onEnquire }) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<'luxury' | 'cyber' | 'quantum'>('luxury');
  const [isHovered, setIsHovered] = useState(false);
  const [isInteracting, setIsInteracting] = useState(false);

  // References to keep animation variables outside react re-render cycles
  const sceneRef = useRef<{
    renderer: THREE.WebGLRenderer | null;
    scene: THREE.Scene | null;
    camera: THREE.PerspectiveCamera | null;
    mainGroup: THREE.Group | null;
    materials: THREE.Material[];
    setMode: (m: 'luxury' | 'cyber' | 'quantum') => void;
    resetCamera: () => void;
  } | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Detect software WebGL as per guidelines
    const isSoftwareGl = (() => {
      try {
        const gl = document.createElement('canvas').getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return false;
      }
    })();

    const width = container.clientWidth || 480;
    const height = container.clientHeight || 480;

    // 1. Scene & Camera Setup
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x05070B, 0.04);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 50);
    camera.position.set(0, 0, 7.2);

    // 2. Renderer
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.appendChild(renderer.domElement);

    // 3. Studio Environment Reflection (RoomEnvironment)
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    // 4. Lighting Rig
    const ambientLight = new THREE.AmbientLight(0xfffaed, 0.8);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xffdf88, 2.8);
    keyLight.position.set(5, 7, 6);
    keyLight.castShadow = !isSoftwareGl;
    if (keyLight.castShadow) {
      keyLight.shadow.mapSize.width = 1024;
      keyLight.shadow.mapSize.height = 1024;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0x406090, 1.2);
    fillLight.position.set(-6, -3, -4);
    scene.add(fillLight);

    const rimLight = new THREE.PointLight(0xe5b54f, 3.5, 12);
    rimLight.position.set(0, 3, -3);
    scene.add(rimLight);

    // 5. Build Procedural Composite 3D Emblem Model (Group of 7 distinct parts)
    const mainGroup = new THREE.Group();
    scene.add(mainGroup);

    const trackedMaterials: THREE.Material[] = [];

    // --- Material Definitions ---
    // Luxury Gold PBR
    const goldPbrMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#E5B54F'),
      metalness: 0.95,
      roughness: 0.16,
      clearcoat: 0.8,
      clearcoatRoughness: 0.12,
      reflectivity: 0.95,
      emissive: new THREE.Color('#3A2A08'),
      emissiveIntensity: 0.25,
    });
    trackedMaterials.push(goldPbrMat);

    // Brushed Deep Titanium
    const titaniumMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#1A202C'),
      metalness: 0.85,
      roughness: 0.35,
    });
    trackedMaterials.push(titaniumMat);

    // Cyber Hologram Wireframe Material
    const wireMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#FDE68A'),
      wireframe: true,
      transparent: true,
      opacity: 0.45,
    });
    trackedMaterials.push(wireMat);

    // --- Company Logo Texture & Materials ---
    const logoLoader = new THREE.TextureLoader();
    const logoTexture = logoLoader.load('/sts-logo-original.png', () => {
      renderer.render(scene, camera);
    });
    logoTexture.colorSpace = THREE.SRGBColorSpace;
    logoTexture.generateMipmaps = true;

    const logoFrontMat = new THREE.MeshStandardMaterial({
      map: logoTexture,
      transparent: true,
      roughness: 0.25,
      metalness: 0.2,
      color: new THREE.Color(0xffffff),
      emissive: new THREE.Color('#2A1F08'),
      emissiveIntensity: 0.35,
      side: THREE.FrontSide,
    });
    trackedMaterials.push(logoFrontMat);

    const logoBackMat = logoFrontMat.clone();
    trackedMaterials.push(logoBackMat);

    // --- 3D Company Logo Medallion Group ---
    const logoGroup = new THREE.Group();
    mainGroup.add(logoGroup);

    // 1. Solid Gold Medallion Core Cylinder
    const coinBodyGeo = new THREE.CylinderGeometry(1.3, 1.3, 0.16, 64);
    const coinBodyMesh = new THREE.Mesh(coinBodyGeo, goldPbrMat);
    coinBodyMesh.rotation.x = Math.PI / 2;
    coinBodyMesh.castShadow = !isSoftwareGl;
    logoGroup.add(coinBodyMesh);

    // 2. Front Face with Startup Tech Solutions Company Logo
    const logoDiscGeo = new THREE.CircleGeometry(1.22, 64);
    const logoFrontMesh = new THREE.Mesh(logoDiscGeo, logoFrontMat);
    logoFrontMesh.position.z = 0.085;
    logoGroup.add(logoFrontMesh);

    // 3. Back Face with Startup Tech Solutions Company Logo
    const logoBackMesh = new THREE.Mesh(logoDiscGeo, logoBackMat);
    logoBackMesh.position.z = -0.085;
    logoBackMesh.rotation.y = Math.PI;
    logoGroup.add(logoBackMesh);

    // 4. Milled Luxury Gold Coin Rim Bevel
    const coinRimGeo = new THREE.TorusGeometry(1.32, 0.065, 24, 72);
    const coinRimMesh = new THREE.Mesh(coinRimGeo, goldPbrMat);
    logoGroup.add(coinRimMesh);

    // 5. Tech Hologram Wireframe Accent Ring
    const accentRingGeo = new THREE.TorusGeometry(1.18, 0.025, 16, 64);
    const accentRingMesh = new THREE.Mesh(accentRingGeo, wireMat);
    logoGroup.add(accentRingMesh);

    // --- Part 4: Inner Orbital Gimbal Ring ---
    const innerRingGeo = new THREE.TorusGeometry(1.68, 0.045, 24, 72);
    const innerRingMesh = new THREE.Mesh(innerRingGeo, goldPbrMat);
    innerRingMesh.rotation.x = Math.PI / 3;
    mainGroup.add(innerRingMesh);

    // --- Part 5: Middle Segmented Gimbal Ring ---
    const midRingGeo = new THREE.TorusGeometry(2.05, 0.055, 24, 72);
    const midRingMesh = new THREE.Mesh(midRingGeo, titaniumMat);
    midRingMesh.rotation.y = Math.PI / 4;
    mainGroup.add(midRingMesh);

    // --- Part 6: Outer Master Gyro Ring with Tech Bevel ---
    const outerRingGeo = new THREE.TorusGeometry(2.45, 0.075, 24, 96);
    const outerRingMesh = new THREE.Mesh(outerRingGeo, goldPbrMat);
    outerRingMesh.rotation.z = Math.PI / 6;
    mainGroup.add(outerRingMesh);

    // --- Part 7: Orbiting Satellite Quantum Nodes (4 satellites) ---
    const satellitesGroup = new THREE.Group();
    const satGeo = new THREE.SphereGeometry(0.12, 16, 16);
    const satMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#FFF5D1'),
      emissive: new THREE.Color('#E5B54F'),
      emissiveIntensity: 1.5,
      metalness: 0.9,
      roughness: 0.1,
    });
    trackedMaterials.push(satMat);

    const satPositions = [
      [2.5, 0, 0],
      [-2.5, 0, 0],
      [0, 2.5, 0],
      [0, -2.5, 0],
    ];

    satPositions.forEach(([x, y, z]) => {
      const sat = new THREE.Mesh(satGeo, satMat);
      sat.position.set(x, y, z);
      sat.castShadow = !isSoftwareGl;
      satellitesGroup.add(sat);
    });
    mainGroup.add(satellitesGroup);

    // --- Part 8: Particle Starfield / Energy Sparks around emblem ---
    const particleCount = isSoftwareGl ? 60 : 180;
    const particleGeo = new THREE.BufferGeometry();
    const particleCoords = new Float32Array(particleCount * 3);
    const particleScales = new Float32Array(particleCount);

    for (let i = 0; i < particleCount; i++) {
      const radius = 2.0 + Math.random() * 2.8;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(Math.random() * 2 - 1);

      particleCoords[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      particleCoords[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
      particleCoords[i * 3 + 2] = radius * Math.cos(phi);
      particleScales[i] = Math.random() * 0.8 + 0.2;
    }

    particleGeo.setAttribute('position', new THREE.BufferAttribute(particleCoords, 3));

    // Procedural glowing particle texture
    const particleCanvas = document.createElement('canvas');
    particleCanvas.width = 32;
    particleCanvas.height = 32;
    const ctx = particleCanvas.getContext('2d');
    if (ctx) {
      const gradient = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
      gradient.addColorStop(0, 'rgba(255, 225, 120, 1)');
      gradient.addColorStop(0.3, 'rgba(229, 181, 79, 0.7)');
      gradient.addColorStop(1, 'rgba(229, 181, 79, 0)');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, 32, 32);
    }
    const particleTex = new THREE.CanvasTexture(particleCanvas);
    particleTex.colorSpace = THREE.SRGBColorSpace;

    const particleMat = new THREE.PointsMaterial({
      size: 0.16,
      map: particleTex,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      opacity: 0.75,
    });
    trackedMaterials.push(particleMat);

    const particleSystem = new THREE.Points(particleGeo, particleMat);
    mainGroup.add(particleSystem);

    // --- Part 9: Ground Radial Shadow / Ambient Pedestal Glow ---
    const groundGeo = new THREE.PlaneGeometry(6, 6);
    const groundCanvas = document.createElement('canvas');
    groundCanvas.width = 128;
    groundCanvas.height = 128;
    const gCtx = groundCanvas.getContext('2d');
    if (gCtx) {
      const gGrad = gCtx.createRadialGradient(64, 64, 0, 64, 64, 64);
      gGrad.addColorStop(0, 'rgba(229, 181, 79, 0.35)');
      gGrad.addColorStop(0.35, 'rgba(229, 181, 79, 0.1)');
      gGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      gCtx.fillStyle = gGrad;
      gCtx.fillRect(0, 0, 128, 128);
    }
    const groundTex = new THREE.CanvasTexture(groundCanvas);
    groundTex.colorSpace = THREE.SRGBColorSpace;

    const groundMat = new THREE.MeshBasicMaterial({
      map: groundTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.7,
    });
    trackedMaterials.push(groundMat);

    const groundMesh = new THREE.Mesh(groundGeo, groundMat);
    groundMesh.rotation.x = -Math.PI / 2;
    groundMesh.position.y = -2.8;
    scene.add(groundMesh);

    // 6. Interaction & Mouse Parallax Handling
    const targetRotation = { x: 0.2, y: 0.3 };
    const currentRotation = { x: 0.2, y: 0.3 };
    let isDragging = false;
    let prevPointer = { x: 0, y: 0 };
    let autoSpinSpeed = 0.007;

    const handlePointerDown = (e: PointerEvent) => {
      isDragging = true;
      prevPointer = { x: e.clientX, y: e.clientY };
      setIsInteracting(true);
    };

    const handlePointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -(((e.clientY - rect.top) / rect.height) * 2 - 1);

      if (isDragging) {
        const dx = e.clientX - prevPointer.x;
        const dy = e.clientY - prevPointer.y;
        targetRotation.y += dx * 0.008;
        targetRotation.x += dy * 0.008;
        prevPointer = { x: e.clientX, y: e.clientY };
      } else {
        // Subtle tilt parallax when hovering
        targetRotation.x = ny * 0.45;
        targetRotation.y = nx * 0.55;
      }
    };

    const handlePointerUp = () => {
      isDragging = false;
      setIsInteracting(false);
    };

    const dom = renderer.domElement;
    dom.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);

    // 7. Render Loop with Exponential Damping & Software WebGL pacing
    let frameId = 0;
    const clock = new THREE.Clock();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function animate() {
      const dt = clock.getDelta();
      const elapsed = clock.getElapsedTime();

      // Autonomous continuous rotation
      if (!isDragging) {
        targetRotation.y += autoSpinSpeed;
      }

      // Smooth exponential damping toward target rotation
      currentRotation.x = THREE.MathUtils.damp(currentRotation.x, targetRotation.x, 6, dt);
      currentRotation.y = THREE.MathUtils.damp(currentRotation.y, targetRotation.y, 6, dt);

      mainGroup.rotation.x = currentRotation.x;
      mainGroup.rotation.y = currentRotation.y;

      // Independent sub-part multi-axis rotational articulation
      logoGroup.rotation.y = elapsed * 0.45;
      logoGroup.rotation.x = Math.sin(elapsed * 0.6) * 0.08;

      innerRingMesh.rotation.z = elapsed * 0.5;
      midRingMesh.rotation.x = elapsed * 0.4;
      outerRingMesh.rotation.y = -elapsed * 0.3;

      satellitesGroup.rotation.y = elapsed * 0.65;
      satellitesGroup.rotation.z = Math.sin(elapsed * 0.5) * 0.3;

      particleSystem.rotation.y = elapsed * 0.12;

      // Gentle breathing pulse on the 3D logo medal
      const scalePulse = 1.0 + Math.sin(elapsed * 2.0) * 0.03;
      logoGroup.scale.set(scalePulse, scalePulse, scalePulse);

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(animate);
      } else {
        frameId = requestAnimationFrame(animate);
      }
    }

    animate();

    // 8. Resize Observer
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width: newW, height: newH } = entry.contentRect;
        if (newW > 0 && newH > 0) {
          camera.aspect = newW / newH;
          camera.updateProjectionMatrix();
          renderer.setSize(newW, newH);
        }
      }
    });
    resizeObserver.observe(container);

    // Expose controls for modes
    sceneRef.current = {
      renderer,
      scene,
      camera,
      mainGroup,
      materials: trackedMaterials,
      setMode: (newMode) => {
        if (newMode === 'luxury') {
          goldPbrMat.color.set('#E5B54F');
          goldPbrMat.wireframe = false;
          wireMat.wireframe = true;
          wireMat.color.set('#FDE68A');
          logoFrontMat.emissive.set('#2A1F08');
          logoBackMat.emissive.set('#2A1F08');
          autoSpinSpeed = 0.007;
        } else if (newMode === 'cyber') {
          goldPbrMat.color.set('#38BDF8');
          goldPbrMat.wireframe = false;
          wireMat.wireframe = true;
          wireMat.color.set('#00E5FF');
          logoFrontMat.emissive.set('#0284C7');
          logoBackMat.emissive.set('#0284C7');
          autoSpinSpeed = 0.012;
        } else if (newMode === 'quantum') {
          goldPbrMat.color.set('#A855F7');
          goldPbrMat.wireframe = true;
          wireMat.wireframe = true;
          wireMat.color.set('#E879F9');
          logoFrontMat.emissive.set('#BE185D');
          logoBackMat.emissive.set('#BE185D');
          autoSpinSpeed = 0.016;
        }
      },
      resetCamera: () => {
        targetRotation.x = 0.2;
        targetRotation.y = 0.3;
      },
    };

    // 9. Cleanup
    return () => {
      if (isSoftwareGl) {
        clearTimeout(frameId);
      } else {
        cancelAnimationFrame(frameId);
      }
      resizeObserver.disconnect();
      dom.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);

      trackedMaterials.forEach((m) => m.dispose());
      coinBodyGeo.dispose();
      logoDiscGeo.dispose();
      coinRimGeo.dispose();
      accentRingGeo.dispose();
      innerRingGeo.dispose();
      midRingGeo.dispose();
      outerRingGeo.dispose();
      satGeo.dispose();
      particleGeo.dispose();
      groundGeo.dispose();
      logoTexture.dispose();
      particleTex.dispose();
      groundTex.dispose();
      renderer.dispose();
      if (container.contains(dom)) {
        container.removeChild(dom);
      }
    };
  }, []);

  const handleModeChange = (newMode: 'luxury' | 'cyber' | 'quantum') => {
    setMode(newMode);
    sceneRef.current?.setMode(newMode);
  };

  const handleReset = () => {
    sceneRef.current?.resetCamera();
  };

  return (
    <div
      className={`relative w-full h-[380px] sm:h-[440px] md:h-[500px] flex items-center justify-center select-none ${className}`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* 3D Canvas Mount Point */}
      <div
        ref={mountRef}
        className="w-full h-full cursor-grab active:cursor-grabbing touch-none flex items-center justify-center"
      />

      {/* Floating 3D Badge Indicator (Top Center / Left) */}
      <div className="absolute top-2 left-1/2 -translate-x-1/2 flex items-center gap-2 px-3 py-1 rounded-full bg-[#05070B]/85 border border-[#E5B54F]/30 text-[11px] font-semibold text-[#E5B54F] shadow-lg shadow-black/40 pointer-events-none">
        <Sparkles className="w-3 h-3 text-[#E5B54F]" />
        <span>3D Company Logo Emblem</span>
      </div>

      {/* Interactive Controls Pill (Bottom Center) - Ergonomic 0 Viewport Occlusion */}
      <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex items-center gap-1.5 p-1.5 rounded-2xl bg-[#090C12]/90 border border-white/10 shadow-2xl backdrop-blur-sm z-20">
        <button
          type="button"
          onClick={() => handleModeChange('luxury')}
          className={`px-3 py-1 rounded-xl text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
            mode === 'luxury'
              ? 'bg-[#E5B54F] text-black shadow-md shadow-amber-500/20'
              : 'text-slate-300 hover:text-white hover:bg-white/5'
          }`}
          title="Gold PBR Finish"
        >
          <Sparkles className="w-3 h-3" />
          <span>Gold PBR</span>
        </button>

        <button
          type="button"
          onClick={() => handleModeChange('cyber')}
          className={`px-3 py-1 rounded-xl text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
            mode === 'cyber'
              ? 'bg-sky-400 text-black shadow-md shadow-sky-500/20'
              : 'text-slate-300 hover:text-white hover:bg-white/5'
          }`}
          title="Cyan Cyber Core"
        >
          <Zap className="w-3 h-3" />
          <span>Cyber</span>
        </button>

        <button
          type="button"
          onClick={() => handleModeChange('quantum')}
          className={`px-3 py-1 rounded-xl text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
            mode === 'quantum'
              ? 'bg-purple-500 text-white shadow-md shadow-purple-500/20'
              : 'text-slate-300 hover:text-white hover:bg-white/5'
          }`}
          title="Quantum Lattice Wireframe"
        >
          <Layers className="w-3 h-3" />
          <span>Quantum</span>
        </button>

        <button
          type="button"
          onClick={handleReset}
          className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          title="Reset View"
          aria-label="Reset 3D camera"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Subtle Drag Prompt tooltip */}
      <div
        className={`absolute top-10 right-4 hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-black/60 border border-white/10 text-[10px] text-slate-400 pointer-events-none transition-opacity duration-300 ${
          isHovered && !isInteracting ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <span>Drag to rotate</span>
      </div>
    </div>
  );
};
