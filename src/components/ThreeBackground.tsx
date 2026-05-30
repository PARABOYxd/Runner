'use client';

import React, { useRef, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';

function ParticleSystem() {
  const pointsRef = useRef<THREE.Points>(null);
  const count = 300;

  const [positions, colors] = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const cols = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 35;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 35;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 20;

      const isOrange = Math.random() > 0.5;
      cols[i * 3] = isOrange ? 1.0 : 0.0;
      cols[i * 3 + 1] = isOrange ? 0.34 : 0.9;
      cols[i * 3 + 2] = isOrange ? 0.13 : 1.0;
    }
    return [pos, cols];
  }, []);

  useFrame((state) => {
    if (pointsRef.current) {
      pointsRef.current.rotation.y = state.clock.getElapsedTime() * 0.015;
      pointsRef.current.rotation.x = Math.sin(state.clock.getElapsedTime() * 0.01) * 0.05;
    }
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          args={[positions, 3]}
        />
        <bufferAttribute
          attach="attributes-color"
          args={[colors, 3]}
        />
      </bufferGeometry>
      <pointsMaterial
        size={0.15}
        vertexColors
        transparent
        opacity={0.5}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
      />
    </points>
  );
}

// Flowing digital wave floor (replaces the rigid grid helper)
function EnergyWaveFloor() {
  const pointsRef = useRef<THREE.Points>(null);
  const count = 40; // 40x40 grid

  const [positions, colors] = useMemo(() => {
    const pos = new Float32Array(count * count * 3);
    const cols = new Float32Array(count * count * 3);
    let index = 0;
    for (let x = 0; x < count; x++) {
      for (let z = 0; z < count; z++) {
        // Grid coordinates
        pos[index * 3] = (x - count / 2) * 0.8;
        pos[index * 3 + 1] = -6; // Vertical position (floor level)
        pos[index * 3 + 2] = (z - count / 2) * 0.8;

        // Dynamic fading blue/orange colors
        const isCenter = Math.abs(x - count/2) < 5 && Math.abs(z - count/2) < 5;
        cols[index * 3] = isCenter ? 1.0 : 0.0;
        cols[index * 3 + 1] = isCenter ? 0.34 : 0.75;
        cols[index * 3 + 2] = isCenter ? 0.13 : 1.0;
        
        index++;
      }
    }
    return [pos, cols];
  }, []);

  useFrame((state) => {
    if (pointsRef.current) {
      const positionAttr = pointsRef.current.geometry.attributes.position as THREE.BufferAttribute;
      const time = state.clock.getElapsedTime();
      let index = 0;

      for (let x = 0; x < count; x++) {
        for (let z = 0; z < count; z++) {
          // Dynamic sine wave height calculation mimicking physical terrain waves
          const xAngle = (x / count) * Math.PI * 4;
          const zAngle = (z / count) * Math.PI * 4;
          const yVal = -5 + Math.sin(xAngle + time) * 0.45 + Math.cos(zAngle + time * 0.8) * 0.35;
          
          positionAttr.setY(index, yVal);
          index++;
        }
      }
      positionAttr.needsUpdate = true;
    }
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          args={[positions, 3]}
        />
        <bufferAttribute
          attach="attributes-color"
          args={[colors, 3]}
        />
      </bufferGeometry>
      <pointsMaterial
        size={0.08}
        vertexColors
        transparent
        opacity={0.3}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

export default function ThreeBackground() {
  return (
    <div className="absolute inset-0 w-full h-full -z-10 bg-[#07080a] overflow-hidden pointer-events-none">
      {/* Background neon ambient gradients */}
      <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] bg-[radial-gradient(circle_at_center,rgba(0,229,255,0.08)_0%,transparent_70%)] blur-[50px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[60%] h-[60%] bg-[radial-gradient(circle_at_center,rgba(255,87,34,0.06)_0%,transparent_70%)] blur-[60px] pointer-events-none" />
      
      <Canvas
        camera={{ position: [0, 0, 10], fov: 60 }}
        gl={{ antialias: true, alpha: true }}
      >
        <ambientLight intensity={0.4} />
        <directionalLight position={[5, 5, 5]} intensity={0.5} />
        <ParticleSystem />
        <EnergyWaveFloor />
      </Canvas>
    </div>
  );
}
