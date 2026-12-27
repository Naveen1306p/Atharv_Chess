import * as THREE from 'three';
import { PieceSymbol } from 'chess.js';

function latheFromPoints(pts: [number, number][], segments = 28): THREE.LatheGeometry {
  const vectors = pts.map(([r, y]) => new THREE.Vector2(r, y));
  const geo = new THREE.LatheGeometry(vectors, segments);
  geo.computeVertexNormals();
  return geo;
}

export function buildChessPieceGroup(type: PieceSymbol, material: THREE.Material, color: 'w' | 'b'): THREE.Group {
  const group = new THREE.Group();
  const addMesh = (geo: THREE.BufferGeometry, y = 0, x = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
    const m = new THREE.Mesh(geo, material);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    m.castShadow = true;
    m.receiveShadow = true;
    group.add(m);
    return m;
  };

  switch (type) {
    case 'p': {
      addMesh(
        latheFromPoints([
          [0, 0],
          [0.34, 0],
          [0.35, 0.06],
          [0.29, 0.14],
          [0.2, 0.2],
          [0.14, 0.36],
          [0.11, 0.56],
          [0.19, 0.62],
          [0.12, 0.68],
          [0.08, 0.72],
          [0, 0.72],
        ])
      );
      addMesh(new THREE.SphereGeometry(0.16, 22, 18), 0.84);
      break;
    }

    case 'r': {
      addMesh(
        latheFromPoints([
          [0, 0],
          [0.38, 0],
          [0.39, 0.08],
          [0.32, 0.16],
          [0.24, 0.24],
          [0.21, 0.68],
          [0.27, 0.78],
          [0.3, 0.92],
          [0.3, 1.04],
          [0.19, 1.04],
          [0.19, 0.94],
          [0, 0.94],
        ])
      );
      // Battlement merlons
      for (let i = 0; i < 6; i++) {
        const angle = (i / 6) * Math.PI * 2;
        const bx = Math.cos(angle) * 0.245;
        const bz = Math.sin(angle) * 0.245;
        addMesh(new THREE.BoxGeometry(0.11, 0.14, 0.1), 1.08, bx, bz, 0, -angle, 0);
      }
      break;
    }

    case 'n': {
      // Classic pedestal base
      addMesh(
        latheFromPoints([
          [0, 0],
          [0.38, 0],
          [0.39, 0.08],
          [0.31, 0.18],
          [0.25, 0.25],
          [0.23, 0.3],
          [0, 0.3],
        ])
      );
      // Sculpted horse profile extruded smoothly
      const shape = new THREE.Shape();
      shape.moveTo(-0.2, 0.26);
      shape.quadraticCurveTo(-0.24, 0.56, -0.1, 0.84);
      shape.quadraticCurveTo(-0.08, 1.02, 0.04, 1.12);
      shape.lineTo(0.12, 1.02);
      shape.quadraticCurveTo(0.28, 0.94, 0.36, 0.76);
      shape.quadraticCurveTo(0.32, 0.64, 0.2, 0.68);
      shape.quadraticCurveTo(0.1, 0.72, 0.06, 0.62);
      shape.quadraticCurveTo(0.18, 0.45, 0.2, 0.26);
      shape.closePath();

      const extrudeGeo = new THREE.ExtrudeGeometry(shape, {
        depth: 0.22,
        bevelEnabled: true,
        bevelThickness: 0.06,
        bevelSize: 0.045,
        bevelSegments: 4,
      });
      extrudeGeo.center();
      const head = addMesh(extrudeGeo, 0.74, 0, 0);
      // Point white knights toward black and black knights toward white
      head.rotation.y = color === 'w' ? -Math.PI / 2 : Math.PI / 2;
      break;
    }

    case 'b': {
      addMesh(
        latheFromPoints([
          [0, 0],
          [0.37, 0],
          [0.38, 0.08],
          [0.3, 0.16],
          [0.22, 0.24],
          [0.16, 0.5],
          [0.14, 0.76],
          [0.24, 0.84],
          [0.16, 0.92],
          [0.21, 1.04],
          [0.16, 1.18],
          [0.06, 1.28],
          [0, 1.3],
        ])
      );
      addMesh(new THREE.SphereGeometry(0.075, 16, 14), 1.34);
      break;
    }

    case 'q': {
      addMesh(
        latheFromPoints([
          [0, 0],
          [0.41, 0],
          [0.42, 0.09],
          [0.34, 0.18],
          [0.25, 0.28],
          [0.18, 0.62],
          [0.16, 0.9],
          [0.28, 0.98],
          [0.18, 1.06],
          [0.3, 1.24],
          [0.22, 1.32],
          [0.14, 1.36],
          [0, 1.38],
        ])
      );
      // Coronet crown beads
      for (let i = 0; i < 8; i++) {
        const angle = (i / 8) * Math.PI * 2;
        addMesh(new THREE.SphereGeometry(0.048, 12, 10), 1.35, Math.cos(angle) * 0.24, Math.sin(angle) * 0.24);
      }
      addMesh(new THREE.SphereGeometry(0.085, 16, 14), 1.46);
      break;
    }

    case 'k': {
      addMesh(
        latheFromPoints([
          [0, 0],
          [0.43, 0],
          [0.44, 0.1],
          [0.36, 0.2],
          [0.26, 0.3],
          [0.19, 0.68],
          [0.17, 1.0],
          [0.3, 1.08],
          [0.2, 1.18],
          [0.28, 1.34],
          [0.2, 1.42],
          [0.11, 1.46],
          [0, 1.48],
        ])
      );
      // Imperial cross finial
      addMesh(new THREE.BoxGeometry(0.075, 0.32, 0.075), 1.62);
      addMesh(new THREE.BoxGeometry(0.24, 0.075, 0.075), 1.66);
      break;
    }
  }

  return group;
}
