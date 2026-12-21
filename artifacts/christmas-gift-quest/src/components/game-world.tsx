import { Canvas, useFrame, useLoader } from '@react-three/fiber';
import * as THREE from 'three';
import { Suspense, useEffect, useMemo, useRef, useState, type ComponentType, type CSSProperties } from 'react';
import { ErrorBoundary, type ErrorFallbackProps } from './error-boundary';
import { MAPS, POKEMON, SEARCH_SPOTS, type PokemonId, type WorldMap } from '../game-data';
export type { WorldMap } from '../game-data';
export type WorldProps = {
  map: WorldMap;
  player: { x: number; z: number; facing: string; moving: boolean };
  caught: PokemonId[];
  locations: Partial<Record<PokemonId, { x: number; z: number }>>;
  endingUnlocked: boolean;
};

const asset = (path: string) => `${import.meta.env.BASE_URL}${path}`;
function Ground({ map }: { map: WorldMap }) {
  const texture = useLoader(THREE.TextureLoader, asset('game-art/snow-field.webp'));
  const ground = useMemo(() => {
    const clone = texture.clone();
    clone.wrapS = clone.wrapT = THREE.RepeatWrapping;
    clone.repeat.set(3, 3);
    clone.magFilter = THREE.NearestFilter;
    clone.minFilter = THREE.NearestFilter;
    clone.colorSpace = THREE.SRGBColorSpace;
    clone.needsUpdate = true;
    return clone;
  }, [texture]);
  return (
    <>
      <mesh rotation-x={-Math.PI / 2} position-y={-0.07} receiveShadow>
        <planeGeometry args={[30, 30]} />
        <meshStandardMaterial map={ground} color={MAPS[map].groundColor} />
      </mesh>
      {map === 'lake' && <group position={[0, 0.015, 0]}>
        <mesh rotation-x={-Math.PI / 2} position={[-3, 0, 0]}>
          <circleGeometry args={[4.1, 8]} />
          <meshStandardMaterial color="#a9d8e1" roughness={0.18} metalness={0.12} />
        </mesh>
        <mesh rotation-x={-Math.PI / 2} position={[-3, 0.012, 0]}>
          <circleGeometry args={[3.72, 8]} />
          <meshStandardMaterial color="#c4e9ed" roughness={0.22} />
        </mesh>
      </group>}
    </>
  );
}

function Fir({ x, z, scale = 1 }: { x: number; z: number; scale?: number }) {
  return <group position={[x, 0, z]} scale={scale}>
    <mesh position-y={0.45} castShadow>
      <cylinderGeometry args={[0.18, 0.26, 0.9, 5]} />
      <meshStandardMaterial color="#735846" flatShading />
    </mesh>
    {[0, 1, 2].map((tier) => <group key={tier} position-y={0.8 + tier * 0.62}>
      <mesh castShadow>
        <coneGeometry args={[1.08 - tier * 0.23, 1.45, 6]} />
        <meshStandardMaterial color={tier === 2 ? '#2e6654' : '#215746'} flatShading />
      </mesh>
      <mesh position-y={0.29} scale={[0.86, 0.72, 0.86]}>
        <coneGeometry args={[1.08 - tier * 0.23, 1.45, 6]} />
        <meshStandardMaterial color="#f0f4e8" flatShading />
      </mesh>
    </group>)}
  </group>;
}

function House({ x, z, tint = '#b96e55', label }: { x: number; z: number; tint?: string; label: string }) {
  return <group position={[x, 0, z]}>
    <mesh position-y={1.05} castShadow receiveShadow>
      <boxGeometry args={[3.1, 2.1, 2.7]} />
      <meshStandardMaterial color={tint} flatShading />
    </mesh>
    <mesh position-y={2.2} castShadow>
      <boxGeometry args={[3.9, 0.55, 3.3]} />
      <meshStandardMaterial color="#76564d" flatShading />
    </mesh>
    <mesh position-y={2.63} castShadow>
      <boxGeometry args={[3.15, 0.4, 2.7]} />
      <meshStandardMaterial color="#76564d" flatShading />
    </mesh>
    <mesh position-y={2.99} castShadow>
      <boxGeometry args={[2.35, 0.36, 2.1]} />
      <meshStandardMaterial color="#76564d" flatShading />
    </mesh>
    <mesh position-y={2.49}>
      <boxGeometry args={[3.75, 0.12, 3.14]} />
      <meshStandardMaterial color="#f3f2e8" flatShading />
    </mesh>
    <mesh position-y={2.84}>
      <boxGeometry args={[3, 0.12, 2.55]} />
      <meshStandardMaterial color="#f3f2e8" flatShading />
    </mesh>
    <mesh position-y={3.18}>
      <boxGeometry args={[2.2, 0.12, 1.95]} />
      <meshStandardMaterial color="#f3f2e8" flatShading />
    </mesh>
    <mesh position={[-1.05, 2.94, -0.62]} castShadow>
      <boxGeometry args={[0.48, 0.92, 0.52]} />
      <meshStandardMaterial color="#725347" flatShading />
    </mesh>
    <mesh position={[-1.05, 3.42, -0.62]}>
      <boxGeometry args={[0.62, 0.12, 0.66]} />
      <meshStandardMaterial color="#f3f2e8" flatShading />
    </mesh>
    <mesh position={[0.4, 0.6, 1.36]}>
      <boxGeometry args={[0.6, 1.2, 0.08]} />
      <meshStandardMaterial color="#5a4943" flatShading />
    </mesh>
    <mesh position={[0.4, 0.1, 1.52]}>
      <boxGeometry args={[0.96, 0.18, 0.42]} />
      <meshStandardMaterial color="#e9eee2" flatShading />
    </mesh>
    <mesh position={[-0.8, 1.42, 1.39]}>
      <boxGeometry args={[0.72, 0.7, 0.12]} />
      <meshStandardMaterial color="#5a4943" flatShading />
    </mesh>
    <mesh position={[-0.8, 1.42, 1.47]}>
      <boxGeometry args={[0.52, 0.5, 0.05]} />
      <meshStandardMaterial color="#f5d783" emissive="#c98a35" emissiveIntensity={0.16} flatShading />
    </mesh>
    <mesh position={[-0.8, 1.42, 1.51]}>
      <boxGeometry args={[0.08, 0.5, 0.04]} />
      <meshStandardMaterial color="#7c6753" flatShading />
    </mesh>
    <mesh position={[-0.8, 1.42, 1.52]}>
      <boxGeometry args={[0.52, 0.08, 0.04]} />
      <meshStandardMaterial color="#7c6753" flatShading />
    </mesh>
    <mesh position={[0, 1.94, 1.4]}>
      <boxGeometry args={[1.7, 0.34, 0.08]} />
      <meshBasicMaterial color="#f6efdb" />
    </mesh>
    <SignText label={label} position={[0, 1.94, 1.45]} />
  </group>;
}

function SignText({ label, position }: { label: string; position: [number, number, number] }) {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 64;
    const tex = new THREE.CanvasTexture(canvas);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    return tex;
  }, []);
  useEffect(() => {
    const canvas = texture.image as HTMLCanvasElement;
    const context = canvas.getContext('2d');
    let active = true;
    const draw = () => {
      if (!active || !context) return;
      context.fillStyle = '#f6efdb';
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.fillStyle = '#4a4d43';
      context.font = '700 34px "Pixelify Sans", monospace';
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.fillText(label, canvas.width / 2, canvas.height / 2, canvas.width - 12);
      texture.needsUpdate = true;
    };
    draw();
    if (context) void document.fonts.ready.then(draw);
    return () => { active = false; texture.dispose(); };
  }, [label, texture]);
  return <mesh position={position}>
    <planeGeometry args={[1.5, 0.38]} />
    <meshBasicMaterial map={texture} />
  </mesh>;
}

function BigTree() {
  return <group position={[0, 0, -7]}>
    <Fir x={0} z={0} scale={1.8} />
    <mesh position={[0, 5.15, 0]}>
      <octahedronGeometry args={[0.45, 0]} />
      <meshStandardMaterial color="#f4d275" emissive="#b88a31" emissiveIntensity={0.18} flatShading />
    </mesh>
    {[-0.6, 0.55].map((x, i) => <mesh key={x} position={[x, 2.7 + i * 0.7, 0.74]}>
      <sphereGeometry args={[0.16, 6, 5]} />
      <meshStandardMaterial color={i ? '#d75b4d' : '#f1cd70'} flatShading />
    </mesh>)}
  </group>;
}

function Player({ player }: { player: WorldProps['player'] }) {
  const source = useLoader(THREE.TextureLoader, asset('game-art/boy-sprite-sheet.webp'));
  const texture = useMemo(() => {
    const copy = source.clone();
    copy.magFilter = THREE.NearestFilter;
    copy.minFilter = THREE.NearestFilter;
    copy.colorSpace = THREE.SRGBColorSpace;
    copy.repeat.set(0.5, 0.5);
    copy.offset.set(player.facing === 'right' ? 0.5 : 0, player.facing === 'up' ? 0.5 : 0);
    copy.needsUpdate = true;
    return copy;
  }, [source]);
  const ref = useRef<THREE.Group>(null);
  const spriteRef = useRef<THREE.Sprite>(null);
  const visualPosition = useRef(new THREE.Vector3(player.x, 0.8, player.z));
  const targetPosition = useRef(new THREE.Vector3(player.x, 0.8, player.z));
  useFrame((state, delta) => {
    targetPosition.current.set(player.x, 0.8, player.z);
    const distanceToTarget = visualPosition.current.distanceToSquared(targetPosition.current);
    const teleported = distanceToTarget > 25;
    if (teleported) {
      visualPosition.current.copy(targetPosition.current);
    } else {
      visualPosition.current.lerp(targetPosition.current, 1 - Math.exp(-16 * delta));
    }
    const walking = !teleported && (player.moving || distanceToTarget > 0.0004);
    if (ref.current) {
      const bounce = walking ? Math.sin(state.clock.elapsedTime * 13) * 0.035 : Math.sin(state.clock.elapsedTime * 2.4) * 0.02;
      ref.current.position.set(visualPosition.current.x, 0.8 + bounce, visualPosition.current.z);
    }
    if (spriteRef.current) {
      const frame = walking ? Math.floor(state.clock.elapsedTime * 8) % 2 : 0;
      texture.offset.set(frame * 0.5, player.facing === 'up' ? 0.5 : 0);
      spriteRef.current.scale.x = player.facing === 'left' ? -1.55 : 1.55;
    }
  });
  return <group ref={ref}>
    <mesh position-y={-0.64} rotation-x={-Math.PI / 2}>
      <circleGeometry args={[0.42, 12]} />
      <meshBasicMaterial color="#294c49" transparent opacity={0.2} />
    </mesh>
    <sprite ref={spriteRef} scale={[1.55, 1.85, 1]}>
      <spriteMaterial map={texture} transparent alphaTest={0.08} depthWrite={false} />
    </sprite>
  </group>;
}

function SearchBush({ x, z, id, rustles }: { x: number; z: number; id: string; rustles: boolean }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((state) => {
    if (ref.current) {
      const sway = Math.sin(state.clock.elapsedTime * 4 + x + z);
      ref.current.rotation.y = sway * (rustles ? 0.07 : 0.012);
      ref.current.position.y = rustles ? Math.max(0, sway) * 0.045 : 0;
    }
  });
  return <group ref={ref} position={[x, 0, z]} userData={{ searchSpotId: id }}>
    <mesh position={[-0.36, 0.37, 0]} scale={[0.78, 0.64, 0.7]} castShadow>
      <dodecahedronGeometry args={[0.7, 0]} />
      <meshStandardMaterial color="#28614b" flatShading />
    </mesh>
    <mesh position={[0.3, 0.45, 0.02]} scale={[0.82, 0.73, 0.72]} castShadow>
      <dodecahedronGeometry args={[0.7, 0]} />
      <meshStandardMaterial color="#347557" flatShading />
    </mesh>
    <mesh position={[0.02, 0.68, -0.18]} scale={[0.7, 0.63, 0.65]} castShadow>
      <dodecahedronGeometry args={[0.68, 0]} />
      <meshStandardMaterial color="#3a805f" flatShading />
    </mesh>
    <mesh position={[-0.43, 0.69, 0.11]} scale={[0.56, 0.16, 0.5]}>
      <dodecahedronGeometry args={[0.7, 0]} />
      <meshStandardMaterial color="#f2f4e9" flatShading />
    </mesh>
    <mesh position={[0.28, 0.82, 0.04]} scale={[0.55, 0.14, 0.46]}>
      <dodecahedronGeometry args={[0.7, 0]} />
      <meshStandardMaterial color="#f2f4e9" flatShading />
    </mesh>
  </group>;
}

function Scene({ map, player, caught, locations, endingUnlocked }: WorldProps) {
  const mapData = MAPS[map];
  const bushesOnMap = SEARCH_SPOTS.filter((spot) => spot.map === map && (!spot.pokemonId || !caught.includes(spot.pokemonId)))
    .map((spot) => ({
      ...spot,
      rustles: Boolean(spot.pokemonId && POKEMON.some((pokemon) => {
        if (pokemon.id !== spot.pokemonId || pokemon.map !== map || caught.includes(pokemon.id)) return false;
        const location = locations[pokemon.id] ?? pokemon;
        return Math.hypot(location.x - spot.x, location.z - spot.z) < 0.1;
      })),
    }));
  const cameraTarget = useRef(new THREE.Vector3());
  const cameraPosition = useRef(new THREE.Vector3());
  const targetGoal = useRef(new THREE.Vector3());
  const positionGoal = useRef(new THREE.Vector3());
  const cameraInitialized = useRef(false);
  useFrame(({ camera }, delta) => {
    targetGoal.current.set(player.x, 0, player.z);
    positionGoal.current.set(player.x, 17.8, player.z + 19);
    const mapJump = cameraTarget.current.distanceToSquared(targetGoal.current) > 25;
    if (!cameraInitialized.current || mapJump) {
      cameraTarget.current.copy(targetGoal.current);
      cameraPosition.current.copy(positionGoal.current);
      cameraInitialized.current = true;
    } else {
      const follow = 1 - Math.exp(-16 * delta);
      cameraTarget.current.lerp(targetGoal.current, follow);
      cameraPosition.current.lerp(positionGoal.current, follow);
    }
    camera.position.copy(cameraPosition.current);
    camera.lookAt(cameraTarget.current);
  });
  return <>
    <color attach="background" args={[map === 'forest' ? '#bed4da' : '#cadfe6']} />
    <fog attach="fog" args={[map === 'forest' ? '#cadbd9' : '#d9e9ed', 19, 43]} />
    <ambientLight intensity={1.45} />
    <directionalLight position={[-8, 18, 7]} intensity={2.35} castShadow shadow-mapSize-width={1024} shadow-mapSize-height={1024} />
    <Ground map={map} />
    {map === 'village' && <>
      {mapData.houses.map((house) => <House key={house.label} {...house} />)}
      <BigTree />
    </>}
    {map === 'forest' && <group position={[7, 0, -7]}>
      <mesh position-y={1.1} castShadow>
        <dodecahedronGeometry args={[1.5, 0]} />
        <meshStandardMaterial color="#778a80" flatShading />
      </mesh>
      <mesh position={[0, 2.8, 0]}>
        <octahedronGeometry args={[0.34]} />
        <meshStandardMaterial color="#f0ce70" emissive="#bc8130" emissiveIntensity={0.3} />
      </mesh>
    </group>}
    {map === 'lake' && <>
      <mesh position={[-3, 0.05, -4]} rotation-x={-Math.PI / 2} rotation-z={0.3}>
        <ringGeometry args={[4.1, 4.35, 8]} />
        <meshStandardMaterial color="#e4f5ef" />
      </mesh>
      {[-6, 2, 5].map((x, i) => <mesh key={i} position={[x, 0.12, i - 2]} rotation-x={-Math.PI / 2}>
        <circleGeometry args={[0.24 + i * 0.08, 5]} />
        <meshStandardMaterial color="#f2fbf3" />
      </mesh>)}
    </>}
    {mapData.trees.map(([x, z], i) => <Fir key={`${x}-${z}`} x={x} z={z} scale={0.7 + (i % 3) * 0.12} />)}
    {bushesOnMap.map((spot) => <SearchBush key={spot.id} id={spot.id} x={spot.x} z={spot.z} rustles={spot.rustles} />)}
    {endingUnlocked && map === 'village' && <FinalGirl />}
    {mapData.exits.map((exit, index) => <ExitMarker key={`exit-${index}`} destination={MAPS[exit.to].name} x={exit.x} z={exit.z} />)}
    <Player player={player} />
  </>;
}

function FinalGirl() {
  const texture = useLoader(THREE.TextureLoader, asset('game-art/girl-sprite-sheet.webp'));
  const material = useMemo(() => {
    const map = texture.clone();
    map.magFilter = THREE.NearestFilter;
    map.minFilter = THREE.NearestFilter;
    map.repeat.set(0.5, 0.5);
    map.offset.set(0, 0.5);
    map.colorSpace = THREE.SRGBColorSpace;
    return new THREE.SpriteMaterial({ map, transparent: true, alphaTest: 0.08 });
  }, [texture]);
  return <sprite position={[-2, 0.9, -5.2]} scale={[1.4, 1.85, 1]} material={material} />;
}

function ExitMarker({ destination, x, z }: { destination: string; x: number; z: number }) {
  return <group position={[x, 0.04, z]}>
    <mesh rotation-x={-Math.PI / 2}>
      <ringGeometry args={[0.9, 1.1, 12]} />
      <meshBasicMaterial color="#f3d279" />
    </mesh>
    <mesh position-y={0.05}>
      <boxGeometry args={[0.12, 0.08, 1.55]} />
      <meshBasicMaterial color="#f3d279" />
    </mesh>
    <mesh position={[0, 1.9, 0]}>
      <sphereGeometry args={[0.035, 4, 4]} />
      <meshBasicMaterial color="#354e4d" />
    </mesh>
    <group userData={{ destination: destination.toUpperCase() }} />
  </group>;
}

function LoaderFallback() {
  return <mesh rotation-x={-Math.PI / 2}>
    <planeGeometry args={[30, 30]} />
    <meshStandardMaterial color="#dbe9e9" />
  </mesh>;
}

const worldPercent = (value: number) => `${Math.max(2, Math.min(98, ((value + 14) / 28) * 100))}%`;

function WorldFallback({ map, player, caught, locations, endingUnlocked, onRetry }: WorldProps & { onRetry: () => void }) {
  const bushes = SEARCH_SPOTS
    .filter((spot) => spot.map === map && (!spot.pokemonId || !caught.includes(spot.pokemonId)))
    .map((spot) => ({
      ...spot,
      rustles: Boolean(spot.pokemonId && POKEMON.some((pokemon) => {
        if (pokemon.id !== spot.pokemonId || pokemon.map !== map || caught.includes(pokemon.id)) return false;
        const location = locations[pokemon.id] ?? pokemon;
        return Math.hypot(location.x - spot.x, location.z - spot.z) < 0.1;
      })),
    }));
  const playerStyle: CSSProperties = {
    left: worldPercent(player.x),
    top: worldPercent(player.z),
    backgroundImage: `url("${asset('game-art/boy-sprite-sheet.webp')}")`,
    backgroundPosition: player.facing === 'up' ? 'left top' : 'left bottom',
    transform: `translate(-50%, -50%)${player.facing === 'left' ? ' scaleX(-1)' : ''}`,
  };
  return <div
    className={`world-2d-fallback world-2d-fallback-${map}`}
    role="group"
    aria-label={`Snowy ${MAPS[map].name} map`}
    style={{ backgroundImage: `url("${asset('game-art/snow-field.webp')}")` }}
  >
    <div className="world-fallback-horizon" />
    <div className="world-fallback-notice" role="status">
      <span>3D graphics are unavailable</span>
      <button type="button" onClick={onRetry}>Retry 3D</button>
    </div>
    {map === 'village' && <div className="world-fallback-tree" style={{ left:'50%', top:worldPercent(-7), transform:'translate(-50%,-50%) scale(1.45)' }} />}
    {map === 'forest' && <div style={{position:'absolute', left:'75%', top:'25%', transform:'translate(-50%,-50%)', background:'#778a80', borderRadius:'45%', width:'11%',height:'11%',borderTop:'5px solid white'}} />}
    {MAPS[map].exits.map(exit => <div key={exit.to} title={MAPS[exit.to].name}
      className="world-fallback-exit" style={{left:worldPercent(exit.x),top:worldPercent(exit.z)}}>
      {exit.x < 0 ? '←' : '→'}
    </div>)}
    {map === 'lake' && <div className="world-fallback-lake" />}
    {MAPS[map].houses.map((house) => <div
      className="world-fallback-house"
      key={house.label}
      style={{ left: worldPercent(house.x), top: worldPercent(house.z), '--house-color': house.tint } as CSSProperties}
    ><span>{house.label}</span></div>)}
    {MAPS[map].trees.map(([x, z], index) => <div
      className="world-fallback-tree"
      key={`${x}-${z}-${index}`}
      style={{ left: worldPercent(x), top: worldPercent(z) }}
    />)}
    {bushes.map((spot) => <div
      className={`world-fallback-bush${spot.rustles ? ' is-rustling' : ''}`}
      key={spot.id}
      style={{ left: worldPercent(spot.x), top: worldPercent(spot.z) }}
    />)}
    {endingUnlocked && map === 'village' && <div
      className="world-fallback-girl"
      style={{
        left: worldPercent(-2),
        top: worldPercent(-5.2),
        backgroundImage: `url("${asset('game-art/girl-sprite-sheet.webp')}")`,
      }}
    />}
    <div className={`world-fallback-player${player.moving ? ' is-walking' : ''}`} style={playerStyle} />
  </div>;
}

export function GameWorld(props: WorldProps) {
  const [lost, setLost] = useState(false);
  const fallback = (onRetry: () => void) => <WorldFallback {...props} onRetry={onRetry} />;
  const Fallback: ComponentType<ErrorFallbackProps> = ({ resetError }) => fallback(() => {
    setLost(false);
    resetError();
  });
  if (lost) return fallback(() => setLost(false));
  return <ErrorBoundary FallbackComponent={Fallback}>
    <Canvas
      onCreated={({gl}) => {
        gl.domElement.addEventListener('webglcontextlost', (event) => {
          event.preventDefault();
          setLost(true);
        }, { once: true });
        if (gl.getContext().isContextLost()) setLost(true);
      }}
      className="world-canvas"
      camera={{ fov: 35, near: 0.1, far: 90, position: [0, 18, 20] }}
      shadows="basic"
      dpr={[1, 1.5]}
      gl={{ antialias: false, powerPreference: 'low-power', failIfMajorPerformanceCaveat: false, preserveDrawingBuffer: false }}
      aria-label={`Snowy ${props.map} map with Shlawin, the playable character`}
    >
      <Suspense fallback={<LoaderFallback />}>
        <Scene {...props} />
      </Suspense>
    </Canvas>
  </ErrorBoundary>;
}
