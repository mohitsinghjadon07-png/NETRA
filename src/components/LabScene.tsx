
import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import {
  Canvas,
  useFrame,
  useThree,
  type ThreeEvent,
} from '@react-three/fiber';
import { ContactShadows, Html, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { Workstation } from '../data/lab';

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

function Part({
  position,
  size,
  color,
  metalness = 0,
  roughness = 0.72,
}: {
  position: [number, number, number];
  size: [number, number, number];
  color: string;
  metalness?: number;
  roughness?: number;
}) {
  return (
    <mesh position={position} castShadow receiveShadow>
      <boxGeometry args={size} />
      <meshStandardMaterial
        color={color}
        metalness={metalness}
        roughness={roughness}
      />
    </mesh>
  );
}

function CeilingFan({ x, z }: { x: number; z: number }) {
  const blades = [0, 1, 2, 3];

  return (
    <group position={[x, 3.55, z]}>
      <mesh position={[0, 0.12, 0]}>
        <cylinderGeometry args={[0.09, 0.09, 0.25, 12]} />
        <meshStandardMaterial color="#64748b" metalness={0.7} />
      </mesh>

      {blades.map((blade) => (
        <mesh
          key={blade}
          rotation={[0, blade * Math.PI / 2, 0]}
          position={[0, 0, 0]}
        >
          <boxGeometry args={[1.15, 0.045, 0.16]} />
          <meshStandardMaterial
            color="#8493a5"
            metalness={0.35}
            roughness={0.55}
          />
        </mesh>
      ))}
    </group>
  );
}

function RoomShell() {
  const windows = [-7, -3.5, 0, 3.5, 7];

  return (
    <group>
      <mesh position={[0, -0.16, 0]} receiveShadow>
        <boxGeometry args={[19, 0.3, 22]} />
        <meshStandardMaterial color="#263241" roughness={0.88} />
      </mesh>

      <gridHelper
        args={[19, 38, '#3b4a5c', '#303d4d']}
        position={[0, 0.006, 0]}
      />

      <Part
        position={[0, 2, -10.95]}
        size={[19, 4.1, 0.18]}
        color="#293747"
      />

      <Part
        position={[-9.45, 2, 0]}
        size={[0.18, 4.1, 22]}
        color="#263444"
      />

      <Part
        position={[9.45, 2, 0]}
        size={[0.18, 4.1, 22]}
        color="#263444"
      />

      {windows.map((x) => (
        <group key={x} position={[x, 2.65, -10.83]}>
          <Part
            position={[0, 0, 0]}
            size={[2.7, 1.55, 0.055]}
            color="#31516a"
            roughness={0.25}
          />

          <Part
            position={[0, 0, 0.045]}
            size={[0.055, 1.62, 0.07]}
            color="#8ba6ba"
            metalness={0.55}
          />

          <Part
            position={[0, 0, 0.045]}
            size={[2.75, 0.055, 0.07]}
            color="#8ba6ba"
            metalness={0.55}
          />
        </group>
      ))}

      <Part
        position={[0, 3.95, 0]}
        size={[18.8, 0.18, 21.8]}
        color="#303c4b"
      />

      {[-6, -2, 2, 6].map((x) => (
        <group key={x}>
          {[-7, -2, 3, 8].map((z) => (
            <group key={`${x}-${z}`} position={[x, 3.82, z]}>
              <Part
                position={[0, 0, 0]}
                size={[1.8, 0.07, 0.55]}
                color="#a6b6c4"
              />

              <mesh position={[0, -0.045, 0]}>
                <boxGeometry args={[1.55, 0.025, 0.35]} />
                <meshBasicMaterial color="#d7e6ef" />
              </mesh>
            </group>
          ))}
        </group>
      ))}

      {[-5.3, 5.3].map((x) =>
        [-5, 4].map((z) => (
          <CeilingFan key={`${x}-${z}`} x={x} z={z} />
        ))
      )}

      {/* Instructor station */}
      <group position={[0, 0, -9.8]}>
        <Part
          position={[0, 0.9, 0]}
          size={[2.3, 0.16, 0.85]}
          color="#596777"
        />

        <Part
          position={[0, 1.55, -0.28]}
          size={[2.2, 1.05, 0.08]}
          color="#101923"
        />

        <Part
          position={[0, 1.55, -0.225]}
          size={[2.05, 0.88, 0.015]}
          color="#1d3c53"
        />
      </group>

      <Html position={[0, 3.25, -10.78]} center transform distanceFactor={12}>
        <div className="room-wall-label">NETRA · COMPUTER LAB</div>
      </Html>
    </group>
  );
}

function Chair({
  position,
}: {
  position: [number, number, number];
}) {
  return (
    <group position={position}>
      <Part
        position={[0, 0.52, 0]}
        size={[0.55, 0.12, 0.58]}
        color="#39495b"
      />

      <Part
        position={[0, 0.9, -0.23]}
        size={[0.52, 0.72, 0.11]}
        color="#46586c"
      />

      <mesh position={[0, 0.27, 0]}>
        <cylinderGeometry args={[0.055, 0.075, 0.42, 12]} />
        <meshStandardMaterial color="#8b9aaa" metalness={0.65} />
      </mesh>

      <mesh position={[0, 0.06, 0]}>
        <cylinderGeometry args={[0.25, 0.25, 0.06, 6]} />
        <meshStandardMaterial color="#526174" />
      </mesh>
    </group>
  );
}

/* Individual selectable computer */
function PcUnit({
  station,
  selected,
  showLabels,
  onSelect,
  localZ,
}: {
  station: Workstation;
  selected: boolean;
  showLabels: boolean;
  onSelect: (station: Workstation) => void;
  localZ: number;
}) {
  const [hovered, setHovered] = useState(false);

  const led =
    station.status === 'Online'
      ? '#34d399'
      : station.status === 'At risk'
        ? '#fbbf24'
        : '#94a3b8';

  const screen =
    station.status === 'Offline'
      ? '#303b48'
      : station.status === 'At risk'
        ? '#493a25'
        : '#142a3d';

  const click = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    onSelect(station);
  };

  return (
    <group
      position={[0, 0, localZ]}
      rotation={[0, Math.PI / 2, 0]}
      onClick={click}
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
      <group scale={selected ? 1.06 : hovered ? 1.025 : 1}>
        <Part
          position={[0, 1.43, -0.22]}
          size={[0.88, 0.62, 0.085]}
          color={selected ? '#3184bd' : '#536579'}
          metalness={0.25}
        />

        <Part
          position={[0, 1.43, -0.17]}
          size={[0.78, 0.49, 0.012]}
          color={screen}
          roughness={0.3}
        />

        <Part
          position={[0, 1.11, -0.22]}
          size={[0.09, 0.18, 0.12]}
          color="#8999a9"
          metalness={0.45}
        />

        <Part
          position={[0, 1.01, -0.12]}
          size={[0.38, 0.035, 0.2]}
          color="#8a99a8"
          metalness={0.35}
        />

        <Part
          position={[-0.03, 0.91, 0.22]}
          size={[0.7, 0.035, 0.2]}
          color="#273544"
        />

        <Part
          position={[0.48, 0.92, 0.2]}
          size={[0.1, 0.045, 0.14]}
          color="#66778a"
        />

        <Part
          position={[0.62, 0.38, -0.12]}
          size={[0.3, 0.62, 0.46]}
          color="#536477"
        />

        <Part
          position={[0.62, 0.43, 0.115]}
          size={[0.22, 0.32, 0.018]}
          color="#263747"
        />

        <mesh position={[0.62, 0.58, 0.13]}>
          <sphereGeometry args={[0.025, 10, 10]} />
          <meshBasicMaterial color={led} />
        </mesh>

        <mesh position={[0.37, 1.03, -0.145]}>
          <sphereGeometry args={[0.022, 10, 10]} />
          <meshBasicMaterial color={led} />
        </mesh>

        {selected && (
          <mesh position={[0, 0.89, -0.2]}>
            <torusGeometry args={[0.66, 0.018, 6, 36]} />
            <meshBasicMaterial color="#48b9e8" />
          </mesh>
        )}

        {showLabels && (
          <Html
            position={[0, 1.95, -0.2]}
            center
            transform
            distanceFactor={12}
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
      </group>

      {hovered && (
        <Html
          position={[0, 2.18, 0]}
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

/* Six horizontal tables with three PCs on each table */
function DeskRow({
  stations,
  selectedId,
  onSelect,
  showLabels,
}: {
  stations: Workstation[];
  selectedId: string | null;
  onSelect: (station: Workstation) => void;
  showLabels: boolean;
}) {
  const deskNumbers = [1, 2, 3, 4, 5, 6];
  const row = stations[0]?.row ?? 1;
  const rowZ = stations[0]?.z ?? 0;

  return (
    <group>
      {deskNumbers.map((desk) => {
        const deskStations = stations.filter(
          (station) => station.desk === desk
        );

        const centerX = deskStations[1]?.x ?? 0;

        return (
          <group
            key={desk}
            position={[centerX, 0, rowZ]}
          >
            {/* Shared horizontal table */}
            <Part
              position={[0, 0.82, 0]}
              size={[2.65, 0.13, 1.55]}
              color="#596777"
            />

            {/* Table legs */}
            {[-1.08, 1.08].map((dx) =>
              [-0.58, 0.58].map((dz) => (
                <Part
                  key={`${dx}-${dz}`}
                  position={[dx, 0.4, dz]}
                  size={[0.07, 0.8, 0.07]}
                  color="#8291a1"
                  metalness={0.55}
                />
              ))
            )}

            <Part
              position={[0, 0.37, 0]}
              size={[2.45, 0.05, 1.35]}
              color="#344454"
              metalness={0.25}
            />

            {/* Three PCs side by side */}
            {deskStations.map((station) => (
              <PcUnit
                key={station.id}
                station={station}
                selected={station.id === selectedId}
                onSelect={onSelect}
                showLabels={showLabels}
                localZ={station.x - centerX}
              />
            ))}

            {/* Three chairs on the front side */}
            {deskStations.map((station) => (
              <Chair
                key={`chair-${station.id}`}
                position={[
                  station.x - centerX,
                  0,
                  1.25,
                ]}
              />
            ))}

            <Html
              position={[0, 1.05, -0.78]}
              center
              distanceFactor={15}
            >
              <div className="desk-number-label">
                ROW {row} · DESK {String(desk).padStart(2, '0')}
              </div>
            </Html>
          </group>
        );
      })}
    </group>
  );
}

/* Smooth camera movement */
function CameraDirector({
  selected,
  focusCounter,
}: {
  selected: Workstation | null;
  focusCounter: number;
}) {
  const camera = useThree((state) => state.camera);

  const controls = useThree(
    (state) =>
      (state as unknown as { controls?: ControlLike }).controls
  );

  const destination = useRef(
    new THREE.Vector3(0, 10.8, 25.5)
  );

  const lookAt = useRef(
    new THREE.Vector3(0, 0.8, 0)
  );

  const transitioning = useRef(true);

  useEffect(() => {
    if (selected) {
      destination.current.set(
        selected.x + (selected.x < 0 ? -3.0 : 3.0),
        3.0,
        selected.z + 3.2
      );

      lookAt.current.set(
        selected.x,
        1.2,
        selected.z
      );
    } else {
      destination.current.set(0, 10.8, 25.5);
      lookAt.current.set(0, 0.8, 0);
    }

    transitioning.current = true;
  }, [selected, focusCounter]);

  useFrame((_, delta) => {
    if (!transitioning.current) return;

    const alpha = 1 - Math.exp(-delta * 2.7);

    camera.position.lerp(destination.current, alpha);

    if (controls) {
      controls.target.lerp(lookAt.current, alpha);
      controls.update();

      if (
        camera.position.distanceToSquared(destination.current) < 0.003 &&
        controls.target.distanceToSquared(lookAt.current) < 0.003
      ) {
        camera.position.copy(destination.current);
        controls.target.copy(lookAt.current);
        controls.update();
        transitioning.current = false;
      }
    } else {
      camera.lookAt(lookAt.current);

      if (
        camera.position.distanceToSquared(destination.current) < 0.003
      ) {
        camera.position.copy(destination.current);
        camera.lookAt(lookAt.current);
        transitioning.current = false;
      }
    }
  });

  return null;
}

function LabContents({
  stations,
  selectedId,
  onSelect,
  focusCounter,
  showLabels,
}: Props) {
  const selected = useMemo(
    () =>
      stations.find((station) => station.id === selectedId) ?? null,
    [stations, selectedId]
  );

  const rowOne = stations.filter(
    (station) => station.row === 1
  );

  const rowTwo = stations.filter(
    (station) => station.row === 2
  );

  return (
    <>
      <color attach="background" args={['#18222e']} />
      <fog attach="fog" args={['#18222e', 25, 48]} />

      <ambientLight intensity={0.58} />
      <hemisphereLight args={['#a9c7df', '#253140', 0.7]} />

      <directionalLight
        position={[-8, 13, 9]}
        intensity={1.35}
        castShadow
        shadow-mapSize={[2048, 2048]}
      />

      <pointLight
        position={[0, 3.4, 0]}
        intensity={0.55}
        color="#80c9e8"
        distance={24}
      />

      <RoomShell />

      <DeskRow
        stations={rowOne}
        selectedId={selectedId}
        onSelect={onSelect}
        showLabels={showLabels}
      />

      <DeskRow
        stations={rowTwo}
        selectedId={selectedId}
        onSelect={onSelect}
        showLabels={showLabels}
      />

      <ContactShadows
        position={[0, 0.015, 0]}
        opacity={0.3}
        scale={23}
        blur={2.8}
        far={5}
      />

      <OrbitControls
        makeDefault
        enableDamping
        dampingFactor={0.08}
        minDistance={4}
        maxDistance={34}
        maxPolarAngle={Math.PI / 2.04}
        minPolarAngle={0.12}
      />

      <CameraDirector
        selected={selected}
        focusCounter={focusCounter}
      />
    </>
  );
}

export function LabScene(props: Props) {
  return (
    <div className="lab-canvas-wrap">
      <Canvas
        fallback={
          <div className="webgl-fallback">
            3D graphics are unavailable in this browser.
            Use the workstation index to select endpoints.
          </div>
        }
        shadows
        dpr={[1, 1.5]}
        camera={{
          position: [0, 10.8, 25.5],
          fov: 43,
          near: 0.1,
          far: 120,
        }}
        gl={{
          antialias: true,
          alpha: false,
        }}
      >
        <Suspense fallback={null}>
          <LabContents {...props} />
        </Suspense>
      </Canvas>

      <div className="scene-hint">
        <span className="hint-dot" />
        Drag to orbit <i /> Scroll to zoom <i /> Select a monitor to focus
      </div>

      <div className="scene-status">
        4-LAB DIGITAL TWIN · 144 ENDPOINTS
      </div>
    </div>
  );
}
