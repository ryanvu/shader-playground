import { useRef, useMemo, useState, useEffect } from 'react'
import { Canvas, useFrame, createPortal, useThree } from '@react-three/fiber'
import { useFBO } from '@react-three/drei'
import * as THREE from 'three'
import trailShader from '../shaders/trail.glsl';
import vertexShader from '../shaders/vertex.glsl';
import displayShader from '../shaders/display.glsl';
import { useControls } from 'leva'

function MouseTrailFBO({ className = '' }) {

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
        <TrailRenderer />
      </Canvas>
    </div>
  )
}

function TrailRenderer() {
  const { size, gl } = useThree()
  const {
    decay,
    brushIntensity,
    brushSize,
    trailColor,
    bgIntensity,
    animSpeed,
    rAmp,
    gAmp,
    bAmp
  } = useControls({
    // Shader controls
    decay: { value: 0.95, min: 0.8, max: 0.99, step: 0.01 },
    brushIntensity: { value: 50, min: 10, max: 100, step: 5 },
    brushSize: { value: 0.1, min: 0.05, max: 0.3, step: 0.01 },

    // Color controls
    trailColor: { r: 0, g: 0, b: 0 },
    bgIntensity: { value: 0.75, min: 0, max: 2, step: 0.05 },
    rAmp: { value: 0.075, min: 0, max: 1, step: 0.001 },
    gAmp: { value: 0.035, min: 0, max: 1, step: 0.001 },
    bAmp: { value: 0.024, min: 0, max: 1, step: 0.001 },
    animSpeed: { value: 2.0, min: 0.1, max: 5, step: 0.1 }
  })
  // This is where our ping-pong magic will happen
  const renderTargetA = useFBO(512, 512);
  const renderTargetB = useFBO(512, 512);
  // We need a separate scene and camera for the FBO update pass
  const [virtualScene] = useState(() => new THREE.Scene())
  const [virtualCamera] = useState(() => new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1))

  const [clock] = useState(() => new THREE.Clock())

  const meshRef = useRef()
  const mouseRef = useRef({ x: 0, y: 0, velocity: 0 })
  const prevMouse = useRef({ x: 0, y: 0 })
  const pingPong = useRef(true) // true = read from A, write to B
  const velocityTimeout = useRef(null)
  const trailUpdateMaterial = useMemo(() => new THREE.ShaderMaterial({
    uniforms: {
      u_mouse: { value: new THREE.Vector3() },
      u_previousTexture: { value: null },
      u_decay: { value: 0.95 },
      u_trailColor: { value: new THREE.Vector3() },
      // u_resolution: { value: new THREE.Vector2(size.width, size.height) },
      u_time: { value: 0 },
      u_rAmp: { value: rAmp },
      u_gAmp: { value: gAmp },
      u_bAmp: { value: bAmp }
    },
    vertexShader,
    fragmentShader: trailShader
  }), []);

  const displayMaterial = useMemo(() => new THREE.ShaderMaterial({
    uniforms: {
      u_trailTexture: { value: null },
    },
    vertexShader,
    fragmentShader: displayShader
  }), []);

  // Mouse tracking
  useEffect(() => {
    const canvas = gl.domElement

    const handleMouseMove = (event) => {
      const rect = canvas.getBoundingClientRect()
      const x = ((event.clientX - rect.left) / rect.width) * 2 - 1
      const y = -((event.clientY - rect.top) / rect.height) * 2 + 1
      const deltaX = x - prevMouse.current.x
      const deltaY = y - prevMouse.current.y
      const velocity = Math.sqrt(deltaX * deltaX + deltaY * deltaY)

      mouseRef.current = { x, y, velocity }
      prevMouse.current = { x, y }
      clearTimeout(velocityTimeout.current)
      velocityTimeout.current = setTimeout(() => {
        mouseRef.current = { ...mouseRef.current, velocity: 0 }
      }, 100)
    }

    canvas.addEventListener('mousemove', handleMouseMove)
    return () => canvas.removeEventListener('mousemove', handleMouseMove)
  }, [gl])

  useFrame(({ gl, scene, camera }) => {
    // TODO: Implement the actual rendering logic
    const source = pingPong.current ? renderTargetA : renderTargetB;
    const destination = pingPong.current ? renderTargetB : renderTargetA;
    trailUpdateMaterial.uniforms.u_time.value = clock.getElapsedTime() * animSpeed;
    trailUpdateMaterial.uniforms.u_trailColor.value = trailColor;
    // trailUpdateMaterial.uniforms.u_resolution.value.set(size.width, size.height);
    trailUpdateMaterial.uniforms.u_previousTexture.value = source.texture;
    trailUpdateMaterial.uniforms.u_mouse.value.set(
      mouseRef.current.x,
      mouseRef.current.y,
      mouseRef.current.velocity || 0
    );

    trailUpdateMaterial.uniforms.u_rAmp.value = rAmp;
    trailUpdateMaterial.uniforms.u_gAmp.value = gAmp;
    trailUpdateMaterial.uniforms.u_bAmp.value = bAmp;

    gl.setRenderTarget(destination);
    gl.render(virtualScene, virtualCamera);
    gl.setRenderTarget(null);

    displayMaterial.uniforms.u_trailTexture.value = destination.texture
    gl.setRenderTarget(null)
    gl.render(scene, camera)
    pingPong.current = !pingPong.current;
  })

  const portal = createPortal(
    <mesh>
      <planeGeometry args={[2, 2]} />
      <primitive object={trailUpdateMaterial} attach="material" />
    </mesh>,
    virtualScene
  );

  return (
    <>
      {portal}
      <mesh ref={meshRef}>
        <planeGeometry args={[2, 2]} />
        <primitive object={displayMaterial} attach="material" />
      </mesh>
    </>
  )
}

export default MouseTrailFBO;
