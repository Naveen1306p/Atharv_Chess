import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Chess, Color, Square } from 'chess.js';
import { CameraAngle, ChessTheme } from '../../types/chess';
import { buildChessPieceGroup } from './pieceGeometry';
import { createEnvironmentBackdropTexture, createSquareTexture } from './boardTextures';
import { Camera, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

function squareToWorld(sq: Square): THREE.Vector3 {
  const file = FILES.indexOf(sq[0]);
  const rank = parseInt(sq[1], 10) - 1;
  return new THREE.Vector3(file - 3.5, 0, 3.5 - rank);
}

interface ChessBoard3DProps {
  fen: string;
  theme: ChessTheme;
  orientation?: Color;
  interactive?: boolean;
  cameraAngle?: CameraAngle;
  showLegalMoves?: boolean;
  animationsEnabled?: boolean;
  lastMove?: { from: Square; to: Square } | null;
  hintMove?: { from: Square; to: Square } | null;
  onMove: (from: Square, to: Square) => void;
}

export const ChessBoard3D: React.FC<ChessBoard3DProps> = ({
  fen,
  theme,
  orientation = 'w',
  interactive = true,
  cameraAngle = 'default',
  showLegalMoves = true,
  animationsEnabled = true,
  lastMove,
  hintMove,
  onMove,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [selectedSq, setSelectedSq] = useState<Square | null>(null);
  const [activeAngle, setActiveAngle] = useState<CameraAngle>(cameraAngle);

  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const boardGroupRef = useRef<THREE.Group | null>(null);
  const piecesGroupRef = useRef<THREE.Group | null>(null);
  const highlightsGroupRef = useRef<THREE.Group | null>(null);
  const squareMeshesRef = useRef<THREE.Mesh[]>([]);
  const pieceMeshesRef = useRef<Map<Square, THREE.Group>>(new Map());
  const lightsRef = useRef<{
    ambient: THREE.HemisphereLight;
    key: THREE.DirectionalLight;
    rim: THREE.DirectionalLight;
  } | null>(null);
  const targetCamPosRef = useRef<THREE.Vector3 | null>(null);
  const particlesRef = useRef<{ mesh: THREE.Mesh; vel: THREE.Vector3; life: number }[]>([]);

  const stateRef = useRef({
    fen,
    interactive,
    selectedSq,
    onMove,
    orientation,
  });
  stateRef.current = { fen, interactive, selectedSq, onMove, orientation };

  // Camera presets
  const applyCameraPreset = (angle: CameraAngle, orient: Color) => {
    const zSign = orient === 'w' ? 1 : -1;
    let pos: THREE.Vector3;
    switch (angle) {
      case 'top':
        pos = new THREE.Vector3(0, 11.2, 0.25 * zSign);
        break;
      case 'side':
        pos = new THREE.Vector3(9.4 * zSign, 5.2, 0.1);
        break;
      case 'cinematic':
        pos = new THREE.Vector3(6.8 * zSign, 4.4, 7.6 * zSign);
        break;
      default:
        pos = new THREE.Vector3(0, 7.6, 8.2 * zSign);
    }
    targetCamPosRef.current = pos;
    setActiveAngle(angle);
  };

  useEffect(() => {
    applyCameraPreset(cameraAngle, orientation);
  }, [cameraAngle, orientation]);

  // Spawn capture burst particles
  const spawnBurst = (pos: THREE.Vector3, colorHex: string) => {
    if (!sceneRef.current || !animationsEnabled) return;
    const mat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.9 });
    const geo = new THREE.OctahedronGeometry(0.08, 0);
    for (let i = 0; i < 14; i++) {
      const m = new THREE.Mesh(geo, mat.clone());
      m.position.set(pos.x, 0.45, pos.z);
      const vel = new THREE.Vector3(
        (Math.random() - 0.5) * 4.2,
        2.2 + Math.random() * 2.8,
        (Math.random() - 0.5) * 4.2
      );
      sceneRef.current.add(m);
      particlesRef.current.push({ mesh: m, vel, life: 0.65 });
    }
  };

  // Initialize Three.js Scene once
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(42, container.clientWidth / Math.max(1, container.clientHeight), 0.1, 100);
    camera.position.set(0, 7.6, 8.2);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 4.6;
    controls.maxDistance = 16;
    controls.maxPolarAngle = Math.PI / 2.15;
    controls.target.set(0, 0.25, 0);
    controls.addEventListener('start', () => {
      targetCamPosRef.current = null;
    });
    controlsRef.current = controls;

    // Lighting rig
    const ambient = new THREE.HemisphereLight('#ffe7c4', '#1a1510', 0.7);
    scene.add(ambient);

    const key = new THREE.DirectionalLight('#fff2dc', 2.2);
    key.position.set(6, 12, 7);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.near = 2;
    key.shadow.camera.far = 30;
    const s = 6.2;
    key.shadow.camera.left = -s;
    key.shadow.camera.right = s;
    key.shadow.camera.top = s;
    key.shadow.camera.bottom = -s;
    key.shadow.bias = -0.0005;
    scene.add(key);

    const rim = new THREE.DirectionalLight('#d4a259', 0.9);
    rim.position.set(-7, 6, -8);
    scene.add(rim);

    lightsRef.current = { ambient, key, rim };

    // Ground table reflection plane
    const tablePlane = new THREE.Mesh(
      new THREE.CircleGeometry(18, 64),
      new THREE.MeshStandardMaterial({ color: '#0e0c0a', roughness: 0.75, metalness: 0.15 })
    );
    tablePlane.rotation.x = -Math.PI / 2;
    tablePlane.position.y = -0.34;
    tablePlane.receiveShadow = true;
    scene.add(tablePlane);

    const boardGroup = new THREE.Group();
    scene.add(boardGroup);
    boardGroupRef.current = boardGroup;

    const highlightsGroup = new THREE.Group();
    scene.add(highlightsGroup);
    highlightsGroupRef.current = highlightsGroup;

    const piecesGroup = new THREE.Group();
    scene.add(piecesGroup);
    piecesGroupRef.current = piecesGroup;

    // Pointer interaction (raycast click)
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downX = 0;
    let downY = 0;

    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!stateRef.current.interactive) return;
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 7) return; // user was orbiting camera

      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);

      const hits = raycaster.intersectObjects(squareMeshesRef.current, false);
      if (hits.length === 0) {
        setSelectedSq(null);
        return;
      }
      const sq = hits[0].object.userData.square as Square;
      const chess = new Chess(stateRef.current.fen);
      const currentSelected = stateRef.current.selectedSq;

      if (currentSelected) {
        const legal = chess.moves({ square: currentSelected, verbose: true });
        if (legal.some((m) => m.to === sq)) {
          stateRef.current.onMove(currentSelected, sq);
          setSelectedSq(null);
          return;
        }
      }
      const piece = chess.get(sq);
      if (piece && piece.color === chess.turn()) {
        setSelectedSq((prev) => (prev === sq ? null : sq));
      } else {
        setSelectedSq(null);
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    // Resize observer
    const ro = new ResizeObserver(() => {
      if (!container) return;
      const w = container.clientWidth;
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    ro.observe(container);

    // Animation loop
    let rafId = 0;
    const clock = new THREE.Clock();
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, clock.getDelta());

      if (targetCamPosRef.current) {
        camera.position.lerp(targetCamPosRef.current, dt * 4.5);
        if (camera.position.distanceTo(targetCamPosRef.current) < 0.08) {
          targetCamPosRef.current = null;
        }
      }

      // Animate capture particles
      for (let i = particlesRef.current.length - 1; i >= 0; i--) {
        const p = particlesRef.current[i];
        p.life -= dt;
        p.vel.y -= 9.2 * dt;
        p.mesh.position.addScaledVector(p.vel, dt);
        p.mesh.rotation.x += dt * 6;
        p.mesh.rotation.y += dt * 5;
        const m = p.mesh.material as THREE.MeshBasicMaterial;
        m.opacity = Math.max(0, p.life / 0.65);
        if (p.life <= 0) {
          scene.remove(p.mesh);
          m.dispose();
          particlesRef.current.splice(i, 1);
        }
      }

      // Smoothly bob selected piece slightly
      const sel = stateRef.current.selectedSq;
      pieceMeshesRef.current.forEach((grp, sq) => {
        const targetY = sq === sel ? 0.24 + Math.sin(clock.elapsedTime * 5) * 0.04 : 0;
        grp.position.y += (targetY - grp.position.y) * Math.min(1, dt * 12);
      });

      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      controls.dispose();
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Build / update Board & Theme materials
  useEffect(() => {
    const scene = sceneRef.current;
    const boardGroup = boardGroupRef.current;
    const lights = lightsRef.current;
    if (!scene || !boardGroup || !lights) return;

    scene.background = createEnvironmentBackdropTexture(theme.board3D.backgroundTop, theme.board3D.backgroundBottom);
    scene.fog = new THREE.FogExp2(theme.board3D.fogColor, 0.028);

    lights.ambient.color.set(theme.board3D.ambientColor);
    lights.ambient.intensity = theme.board3D.ambientIntensity;
    lights.key.color.set(theme.board3D.keyLightColor);
    lights.key.intensity = theme.board3D.keyLightIntensity;
    lights.rim.color.set(theme.board3D.rimLightColor);
    lights.rim.intensity = theme.board3D.rimLightIntensity;

    // Clear previous board
    while (boardGroup.children.length > 0) {
      boardGroup.remove(boardGroup.children[0]);
    }
    squareMeshesRef.current = [];

    const lightTex = createSquareTexture(theme.board3D.lightColor, theme.board3D.textureType, true);
    const darkTex = createSquareTexture(theme.board3D.darkColor, theme.board3D.textureType, false);

    const lightMat = new THREE.MeshStandardMaterial({
      map: lightTex,
      roughness: theme.board3D.textureType === 'marble' || theme.board3D.textureType === 'ice' ? 0.18 : 0.38,
      metalness: theme.board3D.textureType === 'metal' ? 0.35 : 0.06,
    });
    const darkMat = new THREE.MeshStandardMaterial({
      map: darkTex,
      roughness: theme.board3D.textureType === 'marble' || theme.board3D.textureType === 'ice' ? 0.18 : 0.38,
      metalness: theme.board3D.textureType === 'metal' ? 0.35 : 0.06,
    });

    const sqGeo = new THREE.BoxGeometry(1, 0.14, 1);
    for (let r = 0; r < 8; r++) {
      for (let f = 0; f < 8; f++) {
        const isLight = (f + r) % 2 === 1;
        const mesh = new THREE.Mesh(sqGeo, isLight ? lightMat : darkMat);
        mesh.position.set(f - 3.5, -0.07, 3.5 - r);
        mesh.receiveShadow = true;
        mesh.userData = { square: `${FILES[f]}${r + 1}` as Square };
        boardGroup.add(mesh);
        squareMeshesRef.current.push(mesh);
      }
    }

    // Beveled Outer Frame
    const frameMat = new THREE.MeshStandardMaterial({
      color: theme.board3D.frameColor,
      metalness: theme.board3D.frameMetalness,
      roughness: theme.board3D.frameRoughness,
    });
    const frameBase = new THREE.Mesh(new THREE.BoxGeometry(9.05, 0.32, 9.05), frameMat);
    frameBase.position.y = -0.22;
    frameBase.receiveShadow = true;
    frameBase.castShadow = true;
    boardGroup.add(frameBase);

    // Subtle accent trim rail
    const trimMat = new THREE.MeshStandardMaterial({
      color: theme.ui.accent,
      metalness: 0.78,
      roughness: 0.25,
      emissive: theme.board3D.textureType === 'cyber' ? new THREE.Color(theme.ui.accent) : new THREE.Color('#000000'),
      emissiveIntensity: theme.board3D.textureType === 'cyber' ? 0.55 : 0,
    });
    const trimGeo = new THREE.BoxGeometry(8.22, 0.04, 8.22);
    const trim = new THREE.Mesh(trimGeo, trimMat);
    trim.position.y = -0.045;
    boardGroup.add(trim);
  }, [theme]);

  // Sync Pieces with FEN
  useEffect(() => {
    const piecesGroup = piecesGroupRef.current;
    if (!piecesGroup) return;

    const prevMap = pieceMeshesRef.current;
    while (piecesGroup.children.length > 0) {
      piecesGroup.remove(piecesGroup.children[0]);
    }
    const newMap = new Map<Square, THREE.Group>();

    const chess = new Chess(fen);
    const whiteMat = new THREE.MeshPhysicalMaterial({
      color: theme.board3D.whitePieceColor,
      metalness: theme.board3D.pieceMetalness,
      roughness: theme.board3D.pieceRoughness,
      clearcoat: theme.board3D.pieceClearcoat,
      clearcoatRoughness: 0.14,
    });
    const blackMat = new THREE.MeshPhysicalMaterial({
      color: theme.board3D.blackPieceColor,
      metalness: theme.board3D.pieceMetalness,
      roughness: theme.board3D.pieceRoughness,
      clearcoat: theme.board3D.pieceClearcoat,
      clearcoatRoughness: 0.16,
    });

    const board = chess.board();
    for (let r = 0; r < 8; r++) {
      for (let f = 0; f < 8; f++) {
        const piece = board[r][f];
        if (!piece) continue;
        const sq = `${FILES[f]}${8 - r}` as Square;
        const grp = buildChessPieceGroup(piece.type, piece.color === 'w' ? whiteMat : blackMat, piece.color);
        const pos = squareToWorld(sq);
        grp.position.set(pos.x, 0, pos.z);
        grp.scale.setScalar(0.84);
        piecesGroup.add(grp);
        newMap.set(sq, grp);
      }
    }

    // Trigger particle burst when a capture just happened
    if (lastMove && prevMap.size > newMap.size) {
      spawnBurst(squareToWorld(lastMove.to), theme.ui.accent);
    }

    pieceMeshesRef.current = newMap;
  }, [fen, theme, lastMove]);

  // Sync Highlights (selected, legal moves, last move, check, hint)
  useEffect(() => {
    const group = highlightsGroupRef.current;
    if (!group) return;
    while (group.children.length > 0) {
      group.remove(group.children[0]);
    }

    const addTile = (sq: Square, color: string, opacity = 0.45, y = 0.008) => {
      const pos = squareToWorld(sq);
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(0.92, 0.92),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false })
      );
      m.rotation.x = -Math.PI / 2;
      m.position.set(pos.x, y, pos.z);
      group.add(m);
    };

    const addRing = (sq: Square, color: string, inner = 0.16, outer = 0.28) => {
      const pos = squareToWorld(sq);
      const m = new THREE.Mesh(
        new THREE.RingGeometry(inner, outer, 28),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false })
      );
      m.rotation.x = -Math.PI / 2;
      m.position.set(pos.x, 0.014, pos.z);
      group.add(m);
    };

    if (lastMove) {
      addTile(lastMove.from, theme.ui.accent, 0.28);
      addTile(lastMove.to, theme.ui.accent, 0.42);
    }

    if (hintMove) {
      addTile(hintMove.from, '#10b981', 0.45);
      addTile(hintMove.to, '#10b981', 0.6);
    }

    const chess = new Chess(fen);
    if (chess.inCheck()) {
      const turn = chess.turn();
      const board = chess.board();
      for (let r = 0; r < 8; r++) {
        for (let f = 0; f < 8; f++) {
          const p = board[r][f];
          if (p && p.type === 'k' && p.color === turn) {
            addTile(`${FILES[f]}${8 - r}` as Square, '#ef4444', 0.62, 0.012);
          }
        }
      }
    }

    if (selectedSq) {
      addTile(selectedSq, theme.ui.accent, 0.56, 0.011);
      if (showLegalMoves) {
        const moves = chess.moves({ square: selectedSq, verbose: true });
        for (const m of moves) {
          if (m.captured) {
            addRing(m.to, '#ef4444', 0.34, 0.46);
          } else {
            addRing(m.to, '#10b981', 0.08, 0.2);
          }
        }
      }
    }
  }, [fen, selectedSq, lastMove, hintMove, showLegalMoves, theme]);

  const zoom = (factor: number) => {
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    if (!cam || !ctrl) return;
    const dir = cam.position.clone().sub(ctrl.target).multiplyScalar(factor);
    const len = THREE.MathUtils.clamp(dir.length(), 4.6, 15.5);
    dir.setLength(len);
    targetCamPosRef.current = ctrl.target.clone().add(dir);
  };

  return (
    <div className="board-3d-shell" ref={containerRef}>
      <div className="board-3d-hud">
        <button className="btn btn-ghost btn-sm" onClick={() => zoom(0.8)} title="Zoom In">
          <ZoomIn size={16} />
        </button>
        <button className="btn btn-ghost btn-sm" onClick={() => zoom(1.25)} title="Zoom Out">
          <ZoomOut size={16} />
        </button>
        <button
          className={`btn btn-sm ${activeAngle === 'default' ? 'btn-primary' : 'btn-ghost'}`}
          onClick={() => applyCameraPreset('default', orientation)}
        >
          3D
        </button>
        <button
          className={`btn btn-sm ${activeAngle === 'top' ? 'btn-primary' : 'btn-ghost'}`}
          onClick={() => applyCameraPreset('top', orientation)}
        >
          Top
        </button>
        <button
          className={`btn btn-sm ${activeAngle === 'cinematic' ? 'btn-primary' : 'btn-ghost'}`}
          onClick={() => applyCameraPreset('cinematic', orientation)}
        >
          <Camera size={14} /> Angle
        </button>
        <button
          className="btn btn-ghost btn-sm"
          onClick={() => applyCameraPreset('default', orientation)}
          title="Reset Camera"
        >
          <RotateCcw size={15} />
        </button>
      </div>
    </div>
  );
};
