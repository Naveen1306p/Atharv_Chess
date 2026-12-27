import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { Chess } from 'chess.js';
import { ChessTheme } from '../../types/chess';
import { buildChessPieceGroup } from './pieceGeometry';
import { createEnvironmentBackdropTexture, createSquareTexture } from './boardTextures';

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

interface MenuBackdrop3DProps {
  theme: ChessTheme;
}

export const MenuBackdrop3D: React.FC<MenuBackdrop3DProps> = ({ theme }) => {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = hostRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = createEnvironmentBackdropTexture(theme.board3D.backgroundTop, theme.board3D.backgroundBottom);
    scene.fog = new THREE.FogExp2(theme.board3D.fogColor, 0.036);

    const camera = new THREE.PerspectiveCamera(40, window.innerWidth / Math.max(1, window.innerHeight), 0.1, 100);
    camera.position.set(5.5, 5.2, 8.8);
    camera.lookAt(-0.8, 0.2, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.8));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    container.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(theme.board3D.ambientColor, '#120f0b', theme.board3D.ambientIntensity));
    const key = new THREE.DirectionalLight(theme.board3D.keyLightColor, theme.board3D.keyLightIntensity);
    key.position.set(7, 11, 6);
    key.castShadow = true;
    scene.add(key);

    const rim = new THREE.DirectionalLight(theme.board3D.rimLightColor, theme.board3D.rimLightIntensity * 1.2);
    rim.position.set(-7, 5, -7);
    scene.add(rim);

    const rootGroup = new THREE.Group();
    rootGroup.position.set(1.6, -0.3, 0);
    scene.add(rootGroup);

    const lightTex = createSquareTexture(theme.board3D.lightColor, theme.board3D.textureType, true);
    const darkTex = createSquareTexture(theme.board3D.darkColor, theme.board3D.textureType, false);
    const lightMat = new THREE.MeshStandardMaterial({ map: lightTex, roughness: 0.35, metalness: 0.1 });
    const darkMat = new THREE.MeshStandardMaterial({ map: darkTex, roughness: 0.35, metalness: 0.1 });
    const sqGeo = new THREE.BoxGeometry(1, 0.14, 1);

    for (let r = 0; r < 8; r++) {
      for (let f = 0; f < 8; f++) {
        const mesh = new THREE.Mesh(sqGeo, (f + r) % 2 === 1 ? lightMat : darkMat);
        mesh.position.set(f - 3.5, -0.07, 3.5 - r);
        mesh.receiveShadow = true;
        rootGroup.add(mesh);
      }
    }

    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(9.05, 0.32, 9.05),
      new THREE.MeshStandardMaterial({
        color: theme.board3D.frameColor,
        metalness: theme.board3D.frameMetalness,
        roughness: theme.board3D.frameRoughness,
      })
    );
    frame.position.y = -0.22;
    rootGroup.add(frame);

    const whiteMat = new THREE.MeshPhysicalMaterial({
      color: theme.board3D.whitePieceColor,
      metalness: theme.board3D.pieceMetalness,
      roughness: theme.board3D.pieceRoughness,
      clearcoat: theme.board3D.pieceClearcoat,
    });
    const blackMat = new THREE.MeshPhysicalMaterial({
      color: theme.board3D.blackPieceColor,
      metalness: theme.board3D.pieceMetalness,
      roughness: theme.board3D.pieceRoughness,
      clearcoat: theme.board3D.pieceClearcoat,
    });

    const chess = new Chess();
    chess.move('e4');
    chess.move('e5');
    chess.move('Nf3');
    chess.move('Nc6');
    chess.move('Bc4');
    chess.move('Bc5');
    const board = chess.board();

    for (let r = 0; r < 8; r++) {
      for (let f = 0; f < 8; f++) {
        const p = board[r][f];
        if (!p) continue;
        const grp = buildChessPieceGroup(p.type, p.color === 'w' ? whiteMat : blackMat, p.color);
        grp.position.set(f - 3.5, 0, r - 3.5);
        grp.scale.setScalar(0.84);
        rootGroup.add(grp);
      }
    }

    // Subtle floating gold dust particles
    const starCount = 120;
    const starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      starPositions[i * 3] = (Math.random() - 0.5) * 24;
      starPositions[i * 3 + 1] = Math.random() * 8 - 1;
      starPositions[i * 3 + 2] = (Math.random() - 0.5) * 24;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    const stars = new THREE.Points(
      starGeo,
      new THREE.PointsMaterial({ color: theme.ui.accent, size: 0.08, transparent: true, opacity: 0.55 })
    );
    scene.add(stars);

    const onResize = () => {
      camera.aspect = window.innerWidth / Math.max(1, window.innerHeight);
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener('resize', onResize);

    let rafId = 0;
    const clock = new THREE.Clock();
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      rootGroup.rotation.y = Math.sin(t * 0.16) * 0.55 + t * 0.06;
      rootGroup.position.y = -0.3 + Math.sin(t * 0.6) * 0.08;
      stars.rotation.y = -t * 0.02;
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [theme]);

  return <div className="menu-backdrop-canvas" ref={hostRef} />;
};
