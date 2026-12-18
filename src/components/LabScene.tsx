
import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import {
  Canvas,
  useFrame,
  useThree,
  type ThreeEvent,
} from '@react-three/fiber';
import { ContactShadows, Html, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { LabId, Workstation } from '../data/lab';

interface Props {
  stations: Workstation[];
  activeLab: LabId;
  selectedId: string | null;
  onSelect: (station: Workstation) => void;
  focusCounter: number;
  showLabels: boolean;
}

const labOffsets: Record<LabId, number> = {
  'Lab-4': -40,
  'Lab-3': -20,
  'Lab-2': 0,
  'Lab-1': 20,
};

const labIds: LabId[] = ['Lab-4', 'Lab-3', 'Lab-2', 'Lab-1'];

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

function GlassWall({
  position,
  size,
}: {
  position: [number, number, number];
  size: [number, number, number];
}) {
  return (
    <mesh position={position}>
      <boxGeometry args={size} />
      <meshPhysicalMaterial
        color="#7ca9bd"
        transparent
        opacity={0.12}
        roughness={0.12}
        metalness={0.15}
        depthWrite={false}
      />
    </mesh>
  );
}

function CeilingFan({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x, 3.55, z]}>
      <mesh position={[0, 0.12, 0]}>
        <cylinderGeometry args={[0.09, 0.09, 0.25, 12]} />
        <meshStandardMaterial color="#64748b" metalness={0.7} />
      </mesh>

      {[0, 1, 2, 3].map((blade) => (
        <mesh
          key={blade}
          rotation={[0, blade * Math.PI / 2, 0]}
        >
          <boxGeometry args={[1.15, 0.045, 0.16]} />
          <meshStandardMaterial color="#8493a5" />
        </mesh>
      ))}
    </group>
  );
}

function RoomShell({
  labId,
  active,
}: {
  labId: LabId;
  active: boolean;
}) {
  const x = labOffsets[labId];
  const windows = [-7, -3.5, 0, 3.5, 7];

  return (
    <group position={[x, 0, 0]}>
      {/* Room floor */}
      <Part
        position={[0, -0.16, 0]}
        size={[19, 0.3, 22]}
        color={active ? '#303e4e' : '#263442'}
      />

      <gridHelper
        args={[19, 38, '#3b4a5c', '#303d4d']}
        position={[0, 0.006, 0]}
      />

      {/* Back wall */}
      <Part
        position={[0, 2, -10.95]}
        size={[19, 4.1, 0.18]}
        color="#293747"
      />

      {/* Glass side partitions: neighboring rooms remain visible */}
      <GlassWall
        position={[-9.45, 2, 0]}
        size={[0.08, 3.9, 21.8]}
      />
      <GlassWall
        position={[9.45, 2, 0]}
        size={[0.08, 3.9, 21.8]}
      />

      {/* Partition frames */}
      {[-9.45, 9.45].map((side) => (
        <group key={side}>
          {[-10, -5, 0, 5, 10].map((z) => (
            <Part
              key={z}
              position={[side, 2, z]}
              size={[0.12, 4, 0.12]}
              color="#71899b"
              metalness={0.6}
            />
          ))}
          <Part
            position={[side, 3.95, 0]}
            size={[0.12, 0.12, 22]}
            color="#71899b"
            metalness={0.6}
          />
          <Part
            position={[side, 0.08, 0]}
            size={[0.12, 0.12, 22]}
            color="#71899b"
            metalness={0.6}
          />
        </group>
      ))}

      {/* Back windows */}
      {windows.map((windowX) => (
        <group key={windowX} position={[windowX, 2.65, -10.83]}>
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

      {/* Ceiling */}
      <Part
        position={[0, 3.95, 0]}
        size={[18.8, 0.18, 21.8]}
        color="#303c4b"
      />

      {/* Ceiling lights */}
      {[-6, -2, 2, 6].map((lightX) =>
        [-7, -2, 3, 8].map((z) => (
          <group key={`${lightX}-${z}`} position={[lightX, 3.82, z]}>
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
        ))
      )}

      {[-5.3, 5.3].map((fanX) =>
        [-5, 4].map((z) => (
          <CeilingFan key={`${fanX}-${z}`} x={fanX} z={z} />
        ))
      )}

      {/* Instructor desk */}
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

      {/* Room identification */}
      <Html
        position={[0, 3.25, -10.78]}
        center
        transform
        distanceFactor={12}
      >
        <div className="room-wall-label">
          NETRA · {labId.toUpperCase()}
        </div>
      </Html>

      {!active && (
        <pointLight
          position={[0, 3, 0]}
          intensity={0.25}
          color="#8ab8d4"
          distance={22}
        />
      )}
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

function PcUnit({
  station,
  selected,
  showLabels,
  onSelect,
  interactive,
}: {
  station: Workstation;
  selected: boolean;
  showLabels: boolean;
  onSelect: (station: Workstation) => void;
  interactive: boolean;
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
    if (!interactive) return;
    event.stopPropagation();
    onSelect(station);
  };

  return (
    <group
      position={[station.x, 0, station.z]}
      onClick={interactive ? click : undefined}
      onPointerOver={
        interactive
          ? (event) => {
              event.stopPropagation();
              setHovered(true);
              document.body.style.cursor = 'pointer';
            }
          : undefined
      }
      onPointerOut={
        interactive
          ? () => {
              setHovered(false);
              document.body.style.cursor = 'auto';
            }
          : undefined
      }
    >
      <group scale={selected ? 1.06 : hovered ? 1.025 : 1}>
        {/* Monitor body */}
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

        {/* Monitor stand */}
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

        {/* Keyboard and mouse */}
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

        {/* CPU cabinet */}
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

        {showLabels && interactive && (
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

      {hovered && interactive && (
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

function DeskRow({
  stations,
  selectedId,
  onSelect,
  showLabels,
  interactive,
}: {
  stations: Workstation[];
  selectedId: string | null;
  onSelect: (station: Workstation) => void;
  showLabels: boolean;
  interactive: boolean;
}) {
  const desks = [1, 2, 3, 4, 5, 6];

  return (
    <group>
      {desks.map((desk) => {
        const deskStations = stations.filter(
          (station) => station.desk === desk
        );

        if (deskStations.length === 0) return null;

        const centerX = deskStations[1]?.x ?? deskStations[0].x;
        const rowZ = deskStations[0].z;

        return (
          <group key={desk}>
            {/* One shared table for three computers */}
            <Part
              position={[centerX, 0.82, rowZ]}
              size={[2.65, 0.13, 1.55]}
              color="#596777"
            />

            {/* Table legs */}
            {[-1.08, 1.08].map((dx) =>
              [-0.58, 0.58].map((dz) => (
                <Part
                  key={`${desk}-${dx}-${dz}`}
                  position={[centerX + dx, 0.4, rowZ + dz]}
                  size={[0.07, 0.8, 0.07]}
                  color="#8291a1"
                  metalness={0.55}
                />
              ))
            )}

            {deskStations.map((station) => (
              <ReactPc
                key={station.id}
                station={station}
                selected={station.id === selectedId}
                onSelect={onSelect}
                showLabels={showLabels}
                interactive={interactive}
              />
            ))}

            {/* Three chairs */}
            {deskStations.map((station) => (
              <Chair
                key={`chair-${station.id}`}
                position={[station.x, 0, rowZ + 1.25]}
              />
            ))}
          </group>
        );
      })}
    </group>
  );
}

function ReactPc(props: React.ComponentProps<typeof PcUnit>) {
  return <PcUnit {...props} />;
}

function CameraDirector({
  activeLab,
  selected,
  focusCounter,
}: {
  activeLab: LabId;
  selected: Workstation | null;
  focusCounter: number;
}) {
  const camera = useThree((state) => state.camera);
  const controls = useThree(
    (state) =>
      (state as unknown as {
        controls?: { target: THREE.Vector3; update: () => void };
      }).controls
  );

  const roomX = labOffsets[activeLab];

  const destination = useRef(
    new THREE.Vector3(roomX, 1.65, 7.5)
  );
  const lookAt = useRef(
    new THREE.Vector3(roomX, 1.6, -2)
  );
  const transitioning = useRef(true);

  useEffect(() => {
    const offset = labOffsets[activeLab];

    if (selected && selected.labId === activeLab) {
      destination.current.set(
        offset + selected.x + (selected.x < 0 ? -2.4 : 2.4),
        2.6,
        selected.z + 3.8
      );

      lookAt.current.set(
        offset + selected.x,
        1.3,
        selected.z
      );
    } else {
      // Human eye-level view from inside the active laboratory.
      destination.current.set(offset, 1.65, 7.5);
      lookAt.current.set(offset, 1.6, -2);
    }

    transitioning.current = true;
  }, [activeLab, selected, focusCounter]);

  useFrame((_, delta) => {
    if (!transitioning.current) return;

    const alpha = 1 - Math.exp(-delta * 2.5);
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
  activeLab,
  selectedId,
  onSelect,
  focusCounter,
  showLabels,
}: Props) {
  const selected = useMemo(
    () =>
      stations.find(
        (station) =>
          station.id === selectedId &&
          station.labId === activeLab
      ) ?? null,
    [stations, selectedId, activeLab]
  );

  return (
    <>
      <color attach="background" args={['#18222e']} />
      <fog attach="fog" args={['#18222e', 45, 100]} />

      <ambientLight intensity={0.62} />
      <hemisphereLight args={['#a9c7df', '#253140', 0.7]} />

      <directionalLight
        position={[0, 13, 9]}
        intensity={1.3}
        castShadow
        shadow-mapSize={[2048, 2048]}
      />

      {/* Render all four connected laboratories */}
      {labIds.map((labId) => {
        const labStations = stations.filter(
          (station) => station.labId === labId
        );

        const rowOne = labStations.filter(
          (station) => station.row === 1
        );
        const rowTwo = labStations.filter(
          (station) => station.row === 2
        );

        const isActive = labId === activeLab;

        return (
          <group key={labId} position={[0, 0, 0]}>
            <RoomShell labId={labId} active={isActive} />

            {/* Slightly softer lighting in neighboring rooms */}
            <group
              position={[labOffsets[labId], 0, 0]}
            >
              <pointLight
                position={[0, 3.4, 0]}
                intensity={isActive ? 0.65 : 0.32}
                color="#80c9e8"
                distance={24}
              />
            </group>

            <DeskRow
              stations={rowOne}
              selectedId={isActive ? selectedId : null}
              onSelect={onSelect}
              showLabels={showLabels}
              interactive={isActive}
            />

            <DeskRow
              stations={rowTwo}
              selectedId={isActive ? selectedId : null}
              onSelect={onSelect}
              showLabels={showLabels}
              interactive={isActive}
            />
          </group>
        );
      })}

      <ContactShadows
        position={[0, 0.015, 0]}
        opacity={0.28}
        scale={90}
        blur={2.8}
        far={5}
      />

      <OrbitControls
        makeDefault
        enableDamping
        dampingFactor={0.08}
        minDistance={3}
        maxDistance={35}
        maxPolarAngle={Math.PI / 2.03}
        minPolarAngle={0.12}
      />

      <CameraDirector
        activeLab={activeLab}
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
          position: [0, 1.65, 7.5],
          fov: 90,
          near: 0.1,
          far: 150,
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
        Drag to look around <i /> Scroll to zoom <i /> Select a PC in the active lab
      </div>

      <div className="scene-status">
        4 CONNECTED LABS · 144 ENDPOINTS
      </div>
    </div>
  );
}
