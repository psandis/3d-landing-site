import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import light from '../data/light.json'

const uniforms = {
  time: { value: 0 },
  zenith: { value: new THREE.Color(light.sky.zenith) },
  horizon: { value: new THREE.Color(light.sky.horizon) },
  glow: { value: new THREE.Color(light.sky.sunGlow) },
  cloud: { value: new THREE.Color(light.sky.cloud) },
  cover: { value: light.sky.cloudCover },
  speed: { value: light.sky.cloudSpeed },
  sun: { value: new THREE.Vector3(...light.sunDirection).normalize() },
}

const vertexShader = `
  varying vec3 direction;
  void main() {
    direction = position;
    vec4 clip = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0);
    gl_Position = clip.xyww;
  }
`

const fragmentShader = `
  uniform float time, cover, speed;
  uniform vec3 zenith, horizon, glow, cloud, sun;
  varying vec3 direction;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), f.x), f.y);
  }
  float layers(vec2 p) {
    float sum = 0.0, weight = 0.5;
    for (int i = 0; i < 5; i++) { sum += noise(p) * weight; p *= 2.03; weight *= 0.5; }
    return sum;
  }

  void main() {
    vec3 d = normalize(direction);
    float up = max(d.y, 0.0);
    vec3 color = mix(horizon, zenith, pow(up, 0.55));

    float towardSun = max(dot(d, sun), 0.0);
    color += glow * (pow(towardSun, 8.0) * 0.22 + pow(towardSun, 90.0) * 0.45);
    color = mix(color, vec3(1.6, 1.45, 1.15), smoothstep(0.9991, 0.9995, towardSun));

    vec2 plane = d.xz / (d.y + 0.18) * 1.35 + vec2(time * speed * 3.0, time * speed);
    float body = layers(plane);
    float amount = smoothstep(cover, cover + 0.22, body) * smoothstep(0.02, 0.22, d.y);
    vec3 tone = mix(cloud * 0.78, cloud, smoothstep(cover, cover + 0.3, layers(plane + sun.xz * 0.12)));
    color = mix(color, tone, amount * 0.92);

    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>
  }
`

export default function SkyDome() {
  useFrame((state) => {
    uniforms.time.value = state.clock.elapsedTime
  })

  return (
    <mesh renderOrder={-1} frustumCulled={false}>
      <sphereGeometry args={[1, 32, 16]} />
      <shaderMaterial
        uniforms={uniforms}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        side={THREE.BackSide}
        depthWrite={false}
      />
    </mesh>
  )
}
