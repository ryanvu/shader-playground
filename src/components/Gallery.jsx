import { useRef, useMemo, useState, useEffect } from 'react'
import { Canvas, useFrame, createPortal, useThree, extend } from '@react-three/fiber'
import { useFBO, useTexture, shaderMaterial } from '@react-three/drei'
import * as THREE from 'three'
import { useControls } from 'leva'

// Import shader code as plain strings
import vertexShader from '../shaders/vertex.glsl';
import displayShader from '../shaders/gallery.glsl';

// ShaderMaterial setup
const GalleryMaterial = shaderMaterial(
  {
    u_texture: new THREE.Texture(),
    u_next_texture: new THREE.Texture(),
    u_progress: 0.0,
    u_resolution: new THREE.Vector2(0, 0),
    u_transition_mask: new THREE.Texture(),
    u_gridSize: 8.0
  },
  vertexShader,
  displayShader
);

extend({ GalleryMaterial });

// Array of photo paths
const photos = [
  '/images/photo1.png',
  '/images/photo2.png',
  '/images/photo3.png',
];

const transitionMasks = [
  '/images/mask1.jpg',
  '/images/mask2.jpg',
  '/images/mask3.jpg',
];

const Scene = () => {
  const { size } = useThree();
  const materialRef = useRef();

  const [currentIndex, setCurrentIndex] = useState(0);
  const [nextIndex, setNextIndex] = useState(1);

  const [isAnimating, setIsAnimating] = useState(false);

  // Load all textures
  const textures = useTexture(photos);
  const masks = useTexture(transitionMasks);

  // Use Leva to control animation speed
  const { animationSpeed, gridSize } = useControls({
    animationSpeed: {
      value: 1.5,
      min: 0.1,
      max: 5.0,
      step: 0.1
    },
    gridSize: {
      value: 8.0,
      min: 4.0,
      max: 50.0,
      step: 1.0
    }
  });

  // Animation logic with useFrame
  useFrame((state, delta) => {
    if (isAnimating) {
      const progress = materialRef.current.uniforms.u_progress.value;
      const newProgress = Math.min(progress + delta * animationSpeed, 1.0);
      materialRef.current.uniforms.u_progress.value = newProgress;

      if (newProgress >= 1.0) {
        // Complete transition: swap textures smoothly
        materialRef.current.uniforms.u_texture.value = textures[nextIndex];
        materialRef.current.uniforms.u_progress.value = 0.0;

        setCurrentIndex(nextIndex);
        setIsAnimating(false);
      }
    }
  });

  useEffect(() => {
    // Always keep next texture ready
    materialRef.current.uniforms.u_next_texture.value = textures[nextIndex];
    materialRef.current.uniforms.u_transition_mask.value = masks[currentIndex];
    materialRef.current.uniforms.u_resolution.value.set(size.width, size.height);

    // Only set current texture if not animating (to avoid disrupting transitions)
    if (!isAnimating) {
      materialRef.current.uniforms.u_texture.value = textures[currentIndex];
    }
  }, [currentIndex, nextIndex, textures, masks, size, isAnimating]);

  const handleNext = () => {
    console.log('handleNext clicked: ');
    if (isAnimating) return;
    setIsAnimating(true);
    setNextIndex((currentIndex + 1) % photos.length);
  };

  const handlePrev = () => {
    if (isAnimating) return;
    setIsAnimating(true);
    setNextIndex((currentIndex - 1 + photos.length) % photos.length);
  };

  useEffect(() => {
    materialRef.current.uniforms.u_gridSize.value = gridSize;
  }, [gridSize]);

  return (
    <>
      <mesh onClick={handleNext}>
        <planeGeometry args={[2, 2]} />
        <galleryMaterial ref={materialRef} />
      </mesh>
    </>
  );
};

// Main component with C
const Gallery = ({ className = '' }) => {
  return (
    <div className={`w-full h-full ${className}`}>
      <Canvas
        orthographic
        camera={{
          left: -1, right: 1,
          top: 1, bottom: -1,
          near: 0, far: 1,
          position: [0, 0, 0.5]
        }}
      >
        <Scene />
      </Canvas>
    </div>
  );
};

export default Gallery;
