
import {
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState
} from 'react';

import {
  Canvas,
  useFrame,
  useThree,
  type ThreeEvent
} from '@react-three/fiber';

import {
  ContactShadows,
  Html,
  OrbitControls
} from '@react-three/drei';

import * as THREE from 'three';

import type { Workstation } from '../data/lab';

// --------------------------------------------------
// TYPES
// --------------------------------------------------

interface Props {
  stations: Workstation[];
  selectedId: string | null;
  onSelect: (station: Workstation) => void;
  focusCounter: number;
  showLabels: boolean;
}

interface ControlLike {
  target: THREE.Vector3;
  update: () => void;
}

// --------------------------------------------------
// REUSABLE BOX
// --------------------------------------------------

function Box({
  position,
  size,
  color,
  roughness = 0.72,
  metalness = 0
}: {
  position: [number, number, number];
  size: [number, number, number];
  color: string;
  roughness?: number;
  metalness?: number;
}) {
  return (
    <mesh position={position} castShadow receiveShadow>
      <boxGeometry args={size} />
      <meshStandardMaterial
        color={color}
        roughness={roughness}
        metalness={metalness}
      />
    </mesh>
  );
}

// --------------------------------------------------
// LABORATORY ROOM
// --------------------------------------------------

function RoomShell() {
  const windowPositions = [-6.2, -3.1, 0, 3.1, 6.2];

  return (
    <group>
      {/* Floor */}
      <mesh position={[0, -0.12, 0]} receiveShadow>
        <boxGeometry args={[18, 0.22, 14.2]} />
        <meshStandardMaterial
          color="#e8edf2"
          roughness={0.9}
        />
      </mesh>

      <gridHelper
        args={[18, 36, '#d5dee8', '#dfe6ee']}
        position={[0, 0.005, 0]}
      />

      {/* Room walls */}
      <Box
        position={[0, 2, -7.05]}
        size={[18, 4.1, 0.18]}
        color="#f8fafc"
      />

      <Box
        position={[-9, 2, 0]}
        size={[0.18, 4.1, 14.2]}
        color="#f7f9fb"
      />

      <Box
        position={[9, 2, 0]}
        size={[0.18, 4.1, 14.2]}
        color="#f7f9fb"
      />

      {/* Windows */}
      {windowPositions.map((x, i) => (
        <group key={i} position={[x, 2.65, -6.94]}>
          <Box
            position={[0, 0, 0.015]}
            size={[2.35, 1.65, 0.05]}
            color="#cde3f2"
            roughness={0.28}
          />

          <Box
            position={[0, 0, 0.05]}
            size={[0.055, 1.68, 0.06]}
            color="#ffffff"
          />

          <Box
            position={[0, 0, 0.05]}
            size={[2.4, 0.055, 0.06]}
            color="#ffffff"
          />
        </group>
      ))}

      {/* Back wall ledge */}
      <Box
        position={[0, 0.14, -6.83]}
        size={[17.4, 0.14, 0.22]}
        color="#d4dce5"
      />

      {/* Ceiling */}
      <Box
        position={[0, 3.9, -1]}
        size={[17.8, 0.12, 12]}
        color="#f4f6f9"
      />

      {/* Ceiling lights */}
      {[-5.6, -1.9, 1.9, 5.6].map((x) => (
        <group key={x} position={[x, 3.76, 0]}>
          <Box
            position={[0, 0, 0]}
            size={[1.55, 0.09, 0.52]}
            color="#ffffff"
          />

          <mesh position={[0, -0.055, 0]}>
            <boxGeometry args={[1.35, 0.018, 0.32]} />
            <meshBasicMaterial color="#fefefe" />
          </mesh>
        </group>
      ))}

      {/* NETRA room identity */}
      <Html
        position={[0, 3.25, -6.78]}
        center
        transform
        distanceFactor={10}
      >
        <div className="room-wall-label">
          NETRA · COMPUTER LAB
        </div>
      </Html>

      {/* Instructor desk */}
      <group position={[-7.8, 0, -5.8]}>
        <Box
          position={[0, 0.9, 0]}
          size={[1.45, 0.16, 0.7]}
          color="#d7e0e9"
        />

        <Box
          position={[0, 1.38, -0.12]}
          size={[0.55, 0.43, 0.07]}
          color="#344256"
        />

        <Box
          position={[0, 1.38, -0.075]}
          size={[0.48, 0.36, 0.012]}
          color="#d7efff"
        />

        <Html
          position={[0, 1.72, 0]}
          center
          transform
          distanceFactor={12}
        >
          <div className="instructor-tag">
            INSTRUCTOR
          </div>
        </Html>
      </group>
    </group>
  );
}

// --------------------------------------------------
// CHAIR MODEL
// --------------------------------------------------

function Chair({
  x,
  z
}: {
  x: number;
  z: number;
}) {
  return (
    <group position={[x, 0, z]}>
      <mesh
        position={[0, 0.54, 0]}
        castShadow
      >
        <boxGeometry args={[0.76, 0.13, 0.72]} />
        <meshStandardMaterial color="#596579" roughness={0.7} />
      </mesh>

      <mesh
        position={[0, 0.96, -0.27]}
        rotation={[-0.12, 0, 0]}
        castShadow
      >
        <boxGeometry args={[0.72, 0.82, 0.13]} />
        <meshStandardMaterial color="#647187" roughness={0.82} />
      </mesh>

      <mesh
        position={[0, 0.29, 0]}
        castShadow
      >
        <cylinderGeometry args={[0.08, 0.11, 0.46, 12]} />
        <meshStandardMaterial
          color="#a6b1bd"
          metalness={0.5}
        />
      </mesh>

      <mesh position={[0, 0.08, 0]}>
        <cylinderGeometry args={[0.34, 0.34, 0.07, 5]} />
        <meshStandardMaterial color="#687487" />
      </mesh>

      {[-0.28, 0.28].map((dx) =>
        [-0.28, 0.28].map((dz) => (
          <mesh
            key={`${dx}-${dz}`}
            position={[dx, 0.045, dz]}
            rotation={[Math.PI / 2, 0, 0]}
          >
            <cylinderGeometry args={[0.065, 0.065, 0.08, 10]} />
            <meshStandardMaterial color="#3e4a5a" />
          </mesh>
        ))
      )}
    </group>
  );
}

// --------------------------------------------------
// INDIVIDUAL WORKSTATION MODEL
// --------------------------------------------------

function WorkstationModel({
  station,
  selected,
  onSelect,
  showLabels
}: {
  station: Workstation;
  selected: boolean;
  onSelect: (station: Workstation) => void;
  showLabels: boolean;
}) {
  const [hovered, setHovered] = useState(false);

  const screenColor =
    station.status === 'Offline'
      ? '#8d98a7'
      : station.status === 'At risk'
        ? '#f0aa51'
        : '#1d293b';

  const frameColor = selected
    ? '#2563eb'
    : hovered
      ? '#4c83db'
      : '#7c8999';

  const handleClick = (
    event: ThreeEvent<MouseEvent>
  ) => {
    event.stopPropagation();
    onSelect(station);
  };

  return (
    <group
      position={[station.x, 0, station.z]}
      onClick={handleClick}
      onPointerOver={(event) => {
        event.stopPropagation();
        setHovered(true);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = 'auto';
      }}
    >
      <group
        scale={
          selected ? 1.035 : hovered ? 1.015 : 1
        }
      >
        {/* Desk top */}
        <Box
          position={[0, 0.84, 0]}
          size={[2.22, 0.12, 0.94]}
          color={selected ? '#dbeafe' : '#c9bda7'}
          roughness={0.78}
        />

        {/* Desk legs */}
        {[-1, 1].map((x) =>
          [-0.36, 0.36].map((z) => (
            <Box
              key={`${x}-${z}`}
              position={[x, 0.41, z]}
              size={[0.065, 0.82, 0.065]}
              color="#aab5c0"
              metalness={0.45}
            />
          ))
        )}

        <Box
          position={[0, 0.37, 0]}
          size={[1.95, 0.055, 0.72]}
          color="#aeb9c5"
          metalness={0.28}
        />

        {/* Monitor frame */}
        <Box
          position={[0, 1.48, -0.22]}
          size={[0.98, 0.69, 0.095]}
          color={frameColor}
          roughness={0.42}
        />

        {/* Monitor screen */}
        <mesh
          position={[0, 1.49, -0.166]}
          castShadow
        >
          <planeGeometry args={[0.87, 0.56]} />
          <meshStandardMaterial
            color={screenColor}
            emissive={
              station.status === 'Online'
                ? '#0a2542'
                : station.status === 'At risk'
                  ? '#3f2407'
                  : '#252b34'
            }
            emissiveIntensity={0.34}
            roughness={0.4}
          />
        </mesh>

        <mesh position={[0, 1.49, -0.153]}>
          <planeGeometry args={[0.78, 0.46]} />
          <meshBasicMaterial
            color={
              station.status === 'Online'
                ? '#21364c'
                : station.status === 'At risk'
                  ? '#47351e'
                  : '#555f6b'
            }
          />
        </mesh>

        {/* Monitor stand */}
        <mesh position={[0, 1.13, -0.22]}>
          <boxGeometry args={[0.09, 0.22, 0.12]} />
          <meshStandardMaterial
            color="#9aa6b3"
            metalness={0.5}
          />
        </mesh>

        <Box
          position={[0, 1.025, -0.12]}
          size={[0.43, 0.045, 0.24]}
          color="#98a5b2"
          metalness={0.35}
        />

        {/* Monitor status LED */}
        <mesh position={[0.4, 1.055, -0.13]}>
          <sphereGeometry args={[0.025, 10, 10]} />
          <meshBasicMaterial
            color={
              station.status === 'Online'
                ? '#22c55e'
                : station.status === 'At risk'
                  ? '#f59e0b'
                  : '#9ca3af'
            }
          />
        </mesh>

        {/* Keyboard */}
        <Box
          position={[-0.08, 0.93, 0.25]}
          size={[0.86, 0.035, 0.25]}
          color="#525f70"
          roughness={0.42}
        />

        {/* Mouse */}
        <Box
          position={[0.57, 0.94, 0.22]}
          size={[0.11, 0.055, 0.17]}
          color="#677487"
          roughness={0.4}
        />

        {/* CPU tower */}
        <Box
          position={[0.72, 0.39, -0.12]}
          size={[0.36, 0.66, 0.52]}
          color="#d3dce5"
          roughness={0.62}
        />

        <Box
          position={[0.72, 0.48, 0.147]}
          size={[0.25, 0.37, 0.018]}
          color="#aab6c3"
        />

        <mesh position={[0.72, 0.61, 0.16]}>
          <circleGeometry args={[0.035, 12]} />
          <meshBasicMaterial
            color={
              station.status === 'Online'
                ? '#22c55e'
                : station.status === 'At risk'
                  ? '#f59e0b'
                  : '#9ca3af'
            }
          />
        </mesh>

        {/* Chair */}
        <Chair x={0} z={1.12} />

        {/* Workstation label */}
        {showLabels && (
          <Html
            position={[0, 2.03, -0.22]}
            center
            transform
            distanceFactor={13}
          >
            <div
              className={`pc-3d-label ${
                selected ? 'pc-3d-label-active' : ''
              }`}
            >
              {station.id}
            </div>
          </Html>
        )}

        {/* Selected workstation ring */}
        {selected && (
          <mesh position={[0, 0.91, -0.22]}>
            <torusGeometry args={[0.78, 0.018, 6, 40]} />
            <meshBasicMaterial color="#3b82f6" />
          </mesh>
        )}
      </group>

      {/* Hover information */}
      {hovered && (
        <Html
          position={[0, 2.3, 0]}
          center
          distanceFactor={11}
          style={{ pointerEvents: 'none' }}
        >
          <div className="scene-tooltip">
            <strong>{station.id}</strong>
            <span>{station.status}</span>
          </div>
        </Html>
      )}
    </group>
  );
}

// --------------------------------------------------
// CAMERA DIRECTOR
// --------------------------------------------------

function CameraDirector({
  selected,
  focusCounter
}: {
  selected: Workstation | null;
  focusCounter: number;
}) {
  const camera = useThree(
    (state) => state.camera
  );

  const controls = useThree(
    (state) =>
      (
        state as unknown as {
          controls?: ControlLike;
        }
      ).controls
  );

  const destination = useRef(
    new THREE.Vector3(13.8, 10.5, 17.5)
  );

  const lookAt = useRef(
    new THREE.Vector3(0, 0.8, -0.3)
  );

  // The camera only moves while a focus transition is active.
  const transitioning = useRef(true);

  useEffect(() => {
    if (selected) {
      // Camera position in front of selected monitor.
      destination.current.set(
        selected.x + 2.1,
        2.55,
        selected.z + 3.8
      );

      // Camera viewing target.
      lookAt.current.set(
        selected.x,
        1.23,
        selected.z - 0.18
      );
    } else {
      // Overview camera.
      destination.current.set(
        13.8,
        10.5,
        17.5
      );

      lookAt.current.set(
        0,
        0.8,
        -0.3
      );
    }

    // Begin transition after selection or reset.
    transitioning.current = true;

  }, [selected, focusCounter]);

  useFrame((_, delta) => {
    // Critical: never override manual orbit after arrival.
    if (!transitioning.current) return;

    // Exponential smoothing produces frame-rate independent motion.
    const alpha = 1 - Math.exp(-delta * 3.2);

    // Move camera towards the destination.
    camera.position.lerp(
      destination.current,
      alpha
    );

    if (controls) {
      // Move OrbitControls viewing target too.
      controls.target.lerp(
        lookAt.current,
        alpha
      );

      controls.update();

      const cameraArrived =
        camera.position.distanceToSquared(
          destination.current
        ) < 0.0025;

      const targetArrived =
        controls.target.distanceToSquared(
          lookAt.current
        ) < 0.0025;

      if (cameraArrived && targetArrived) {
        // Snap to exact destination and stop animation.
        camera.position.copy(
          destination.current
        );

        controls.target.copy(
          lookAt.current
        );

        controls.update();

        transitioning.current = false;
      }

    } else {
      // Fallback if OrbitControls are unavailable.
      camera.lookAt(lookAt.current);

      if (
        camera.position.distanceToSquared(
          destination.current
        ) < 0.0025
      ) {
        camera.position.copy(
          destination.current
        );

        camera.lookAt(lookAt.current);

        transitioning.current = false;
      }
    }
  });

  return null;
}

// --------------------------------------------------
// MAIN 3D LABORATORY CONTENT
// --------------------------------------------------

function LabContents({
  stations,
  selectedId,
  onSelect,
  focusCounter,
  showLabels
}: Props) {
  const selected = useMemo(
    () =>
      stations.find(
        (station) => station.id === selectedId
      ) ?? null,
    [stations, selectedId]
  );

  return (
    <>
      {/* White laboratory background */}
      <color
        attach="background"
        args={['#edf2f7']}
      />

      {/* Lighting */}
      <ambientLight intensity={0.9} />

      <hemisphereLight
        args={['#ffffff', '#c7d2df', 1.05]}
      />

      <directionalLight
        position={[-7, 12, 8]}
        intensity={2.25}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-12}
        shadow-camera-right={12}
        shadow-camera-top={12}
        shadow-camera-bottom={-12}
      />

      <pointLight
        position={[0, 3.5, -2]}
        intensity={0.65}
        color="#dbeafe"
        distance={19}
      />

      {/* Room structure */}
      <RoomShell />

      {/* Every workstation is individually selectable */}
      {stations.map((station) => (
        <WorkstationModel
          key={station.id}
          station={station}
          selected={station.id === selectedId}
          onSelect={onSelect}
          showLabels={showLabels}
        />
      ))}

      {/* Contact shadows */}
      <ContactShadows
        position={[0, 0.015, 0]}
        opacity={0.22}
        scale={20}
        blur={2.6}
        far={4}
      />

      {/* Manual orbit and zoom */}
      <OrbitControls
        makeDefault
        enableDamping
        dampingFactor={0.08}
        minDistance={4}
        maxDistance={27}
        maxPolarAngle={Math.PI / 2.05}
        minPolarAngle={0.18}
      />

      {/* Automatic camera focusing */}
      <CameraDirector
        selected={selected}
        focusCounter={focusCounter}
      />
    </>
  );
}

// --------------------------------------------------
// EXPORTED LAB SCENE
// --------------------------------------------------

export function LabScene(props: Props) {
  return (
    <div className="lab-canvas-wrap">

      <Canvas
        fallback={
          <div className="webgl-fallback">
            3D graphics are unavailable in this browser.
            Use the workstation index below to select endpoints.
          </div>
        }
        shadows
        dpr={[1, 1.65]}
        camera={{
          position: [13.8, 10.5, 17.5],
          fov: 43,
          near: 0.1,
          far: 120
        }}
        gl={{
          antialias: true,
          alpha: false
        }}
      >
        <Suspense fallback={null}>
          <LabContents {...props} />
        </Suspense>
      </Canvas>

      {/* Interaction instructions */}
      <div className="scene-hint">
        <span className="hint-dot" />
        Drag to orbit
        <i />
        Scroll to zoom
        <i />
        Select a monitor to focus
      </div>

      {/* Scene status */}
      <div className="scene-status">
        INTERACTIVE 3D · DRAFT ROOM LAYOUT
      </div>

    </div>
  );
}
