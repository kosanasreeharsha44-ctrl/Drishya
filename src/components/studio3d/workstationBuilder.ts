import * as THREE from 'three';
import type { ProceduralStudioTextures } from './textures.ts';

export type InteractiveDeviceId = 'monitor' | 'laptop' | 'phone' | 'cpu';

export interface WorkstationBuildResult {
  root: THREE.Group;
  interactiveProxies: THREE.Mesh[];
  highlightMeshes: Record<InteractiveDeviceId, THREE.Mesh[]>;
  animatedFans: THREE.Group[];
  dispose: () => void;
}

const DESK_TOP_Y = 0;
const MAT_TOP_Y = 0.022;
const FLOOR_Y = -0.78;

function createRoundedPanelShape(width: number, height: number, radius: number): THREE.Shape {
  const shape = new THREE.Shape();
  const hw = width / 2;
  const hh = height / 2;
  const r = Math.min(radius, hw * 0.45, hh * 0.45);
  shape.moveTo(-hw + r, -hh);
  shape.lineTo(hw - r, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
  shape.lineTo(hw, hh - r);
  shape.quadraticCurveTo(hw, hh, hw - r, hh);
  shape.lineTo(-hw + r, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
  shape.lineTo(-hw, -hh + r);
  shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  return shape;
}

export function buildWorkstationScene(
  textures: ProceduralStudioTextures,
  isSoftwareGl: boolean
): WorkstationBuildResult {
  const root = new THREE.Group();
  const interactiveProxies: THREE.Mesh[] = [];
  const animatedFans: THREE.Group[] = [];
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const highlightMeshes: Record<InteractiveDeviceId, THREE.Mesh[]> = {
    monitor: [],
    laptop: [],
    phone: [],
    cpu: [],
  };

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  // Shared calibrated dark cinematic PBR materials
  const deskMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xdfd8ce,
      map: textures.deskColor,
      bumpMap: textures.deskBump,
      bumpScale: 0.008,
      roughness: 0.86,
      metalness: 0.02,
      envMapIntensity: 0.42,
    })
  );

  const deskPadMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.deskMatColor,
      roughness: 0.9,
      metalness: 0.02,
      envMapIntensity: 0.45,
    })
  );

  const brushedAlumMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x2b2e37,
      metalness: 0.82,
      roughness: 0.36,
      bumpMap: textures.brushedBump,
      bumpScale: 0.003,
      anisotropy: 0.75,
    })
  );

  const champagneAccentMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xd6b27c,
      metalness: 0.88,
      roughness: 0.22,
      clearcoat: 0.4,
    })
  );

  const darkGraphiteMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x16181f,
      metalness: 0.45,
      roughness: 0.52,
    })
  );

  const matteChassisMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x111217,
      metalness: 0.22,
      roughness: 0.76,
    })
  );

  const glassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x1c2028,
      metalness: 0.05,
      roughness: 0.08,
      transmission: isSoftwareGl ? 0 : 0.88,
      transparent: true,
      opacity: isSoftwareGl ? 0.34 : 1,
      ior: 1.5,
      thickness: 0.04,
      clearcoat: 1.0,
      depthWrite: false,
    })
  );

  const warmEmissiveMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd6b27c,
      emissive: 0xd6b27c,
      emissiveIntensity: 1.4,
      roughness: 0.3,
    })
  );

  const shadowDiscMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    })
  );

  const proxyMat = trackMat(
    new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
    })
  );

  // Helper to add contact shadow discs on surface
  const addContactShadow = (x: number, y: number, z: number, sx: number, sz: number) => {
    const disc = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(1, 24)), shadowDiscMat);
    disc.rotation.x = -Math.PI / 2;
    disc.position.set(x, y + 0.004, z);
    disc.scale.set(sx, sz, 1);
    root.add(disc);
  };

  // 1. STUDIO FLOOR & DESK
  const floor = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(8.5, 8.5, 0.04, 48)),
    trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x0b0c10,
        roughness: 0.9,
        metalness: 0.05,
      })
    )
  );
  floor.position.set(0, FLOOR_Y - 0.02, 0);
  floor.receiveShadow = !isSoftwareGl;
  root.add(floor);

  // Subtle architectural floor ring framing the workstation stage for 360-degree depth
  const stageRing = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(2.55, 2.58, 64)),
    trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xd6b27c,
        transparent: true,
        opacity: 0.14,
        side: THREE.DoubleSide,
      })
    )
  );
  stageRing.rotation.x = -Math.PI / 2;
  stageRing.position.set(0, FLOOR_Y + 0.002, 0);
  root.add(stageRing);

  addContactShadow(0, FLOOR_Y, 0, 2.5, 1.35);

  const deskGroup = new THREE.Group();
  const deskSlab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.45, 0.06, 1.52)), deskMat);
  deskSlab.position.set(0, DESK_TOP_Y - 0.03, 0);
  deskSlab.castShadow = !isSoftwareGl;
  deskSlab.receiveShadow = !isSoftwareGl;
  deskGroup.add(deskSlab);

  // Subtle metallic front & rear chamfer trim offset cleanly outside slab bounds for 360° polish
  const frontTrim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.45, 0.012, 0.014)), darkGraphiteMat);
  frontTrim.position.set(0, DESK_TOP_Y - 0.052, 0.768);
  deskGroup.add(frontTrim);
  const rearTrim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.45, 0.012, 0.014)), darkGraphiteMat);
  rearTrim.position.set(0, DESK_TOP_Y - 0.052, -0.768);
  deskGroup.add(rearTrim);

  // Machined rear cable management grommet & braided umbilical
  const cableGrommet = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.045, 0.045, 0.012, 20)), champagneAccentMat);
  cableGrommet.position.set(-0.05, DESK_TOP_Y + 0.005, -0.52);
  deskGroup.add(cableGrommet);

  // Steel desk legs grounded on FLOOR_Y
  const legHeight = DESK_TOP_Y - 0.06 - FLOOR_Y;
  [-1.52, 1.52].forEach((lx) => {
    [-0.56, 0.56].forEach((lz) => {
      const leg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, legHeight, 0.06)), darkGraphiteMat);
      leg.position.set(lx, FLOOR_Y + legHeight / 2, lz);
      leg.castShadow = !isSoftwareGl;
      deskGroup.add(leg);
    });
    const crossbar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.05, 0.04, 1.18)), brushedAlumMat);
    crossbar.position.set(lx, FLOOR_Y + 0.08, 0);
    deskGroup.add(crossbar);
  });

  // Stitched desk mat (offset cleanly >= 0.02 height so zero Z-fighting)
  const deskMatMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.75, MAT_TOP_Y, 0.72)), deskPadMat);
  deskMatMesh.position.set(-0.08, MAT_TOP_Y / 2, 0.24);
  deskMatMesh.receiveShadow = !isSoftwareGl;
  deskGroup.add(deskMatMesh);
  root.add(deskGroup);

  // 2. LARGE PRO STUDIO MONITOR (Centerpiece, clickable -> Virtual Desktop)
  const monitorGroup = new THREE.Group();
  monitorGroup.position.set(-0.05, DESK_TOP_Y, -0.34);

  const monBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, 0.02, 0.26)), brushedAlumMat);
  monBase.position.set(0, 0.01, 0);
  monBase.castShadow = !isSoftwareGl;
  monitorGroup.add(monBase);

  const monNeck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.44, 0.045)), brushedAlumMat);
  monNeck.position.set(0, 0.24, -0.06);
  monNeck.rotation.x = -0.06;
  monNeck.castShadow = !isSoftwareGl;
  monitorGroup.add(monNeck);

  const monHub = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 0.05, 20)), champagneAccentMat);
  monHub.rotation.x = Math.PI / 2;
  monHub.position.set(0, 0.44, -0.03);
  monitorGroup.add(monHub);

  // Display panel assembly
  const panelPivot = new THREE.Group();
  panelPivot.position.set(0, 0.49, 0.02);

  const monBackShell = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.48, 0.84, 0.036)), darkGraphiteMat);
  monBackShell.castShadow = !isSoftwareGl;
  panelPivot.add(monBackShell);

  // Rear monitor VESA spine, vent louver & champagne accent bar (visible in 360 orbit)
  const monRearVesa = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.24, 0.024)), brushedAlumMat);
  monRearVesa.position.set(0, -0.04, -0.024);
  panelPivot.add(monRearVesa);

  const monRearAccent = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.68, 0.01, 0.008)), champagneAccentMat);
  monRearAccent.position.set(0, 0.26, -0.021);
  panelPivot.add(monRearAccent);

  const monBezelFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.5, 0.86, 0.02)), brushedAlumMat);
  monBezelFrame.position.z = 0.012;
  panelPivot.add(monBezelFrame);

  const monScreenMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.monitorScreen,
      emissive: 0xffffff,
      emissiveMap: textures.monitorScreen,
      emissiveIntensity: 0.82,
      roughness: 0.14,
      metalness: 0.04,
    })
  );
  const monScreenMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.43, 0.79)), monScreenMat);
  monScreenMesh.position.z = 0.024;
  panelPivot.add(monScreenMesh);

  // Subtle warm monitor task light-bar mounted on top
  const lightBar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.014, 0.014, 0.76, 16)), darkGraphiteMat);
  lightBar.rotation.z = Math.PI / 2;
  lightBar.position.set(0, 0.445, 0.05);
  panelPivot.add(lightBar);

  const lightBarStrip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.7, 0.008, 0.01)), warmEmissiveMat);
  lightBarStrip.position.set(0, 0.432, 0.052);
  panelPivot.add(lightBarStrip);

  // Monitor rim highlight ring for hover state
  const monHighlight = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.52, 0.88, 0.01)),
    trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xd6b27c,
        emissive: 0xd6b27c,
        emissiveIntensity: 0,
        transparent: true,
        opacity: 0.25,
        depthWrite: false,
      })
    )
  );
  monHighlight.position.z = 0.01;
  monHighlight.visible = false;
  panelPivot.add(monHighlight);
  highlightMeshes.monitor.push(monHighlight);

  // Invisible raycast proxy for Monitor
  const monProxy = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.54, 0.9, 0.18)), proxyMat);
  monProxy.position.set(0, 0, 0.04);
  monProxy.userData = { interactiveId: 'monitor' satisfies InteractiveDeviceId };
  panelPivot.add(monProxy);
  interactiveProxies.push(monProxy);

  monitorGroup.add(panelPivot);
  addContactShadow(-0.05, DESK_TOP_Y, -0.34, 0.42, 0.26);
  root.add(monitorGroup);

  // 3. PREMIUM ALUMINUM LAPTOP ON STAND (Left of monitor)
  const laptopGroup = new THREE.Group();
  laptopGroup.position.set(-1.14, DESK_TOP_Y, -0.02);
  laptopGroup.rotation.y = 0.42;

  // Machined stand
  const standBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.44, 0.016, 0.3)), brushedAlumMat);
  standBase.position.set(0, 0.008, 0);
  laptopGroup.add(standBase);

  const standRiser = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.1, 0.03)), brushedAlumMat);
  standRiser.position.set(0, 0.06, -0.06);
  standRiser.rotation.x = 0.25;
  laptopGroup.add(standRiser);

  const lapChassisPivot = new THREE.Group();
  lapChassisPivot.position.set(0, 0.11, 0.02);
  lapChassisPivot.rotation.x = 0.22;

  // Base unibody
  const lapBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.58, 0.018, 0.39)), brushedAlumMat);
  lapBase.castShadow = !isSoftwareGl;
  lapChassisPivot.add(lapBase);

  const lapTrackpad = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.004, 0.11)), darkGraphiteMat);
  lapTrackpad.position.set(0, 0.01, 0.11);
  lapChassisPivot.add(lapTrackpad);

  const lapKeyWell = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.48, 0.004, 0.17)), matteChassisMat);
  lapKeyWell.position.set(0, 0.01, -0.04);
  lapChassisPivot.add(lapKeyWell);

  // Lid & Live Reference Display
  const lapLidPivot = new THREE.Group();
  lapLidPivot.position.set(0, 0.01, -0.19);
  lapLidPivot.rotation.x = -0.45;

  const lapLidShell = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.58, 0.38, 0.012)), brushedAlumMat);
  lapLidShell.position.set(0, 0.19, 0);
  lapLidShell.castShadow = !isSoftwareGl;
  lapLidPivot.add(lapLidShell);

  // Outer laptop lid studio emblem & machined hinge barrel (visible from behind)
  const lapOuterCrest = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.016, 0.004)), champagneAccentMat);
  lapOuterCrest.position.set(0, 0.2, -0.008);
  lapLidPivot.add(lapOuterCrest);

  const lapHinge = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.01, 0.01, 0.42, 12)), darkGraphiteMat);
  lapHinge.rotation.z = Math.PI / 2;
  lapHinge.position.set(0, 0.004, 0);
  lapLidPivot.add(lapHinge);

  const lapScreenMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.laptopScreen,
      emissive: 0xffffff,
      emissiveMap: textures.laptopScreen,
      emissiveIntensity: 0.72,
      roughness: 0.16,
    })
  );
  const lapScreenMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.54, 0.34)), lapScreenMat);
  lapScreenMesh.position.set(0, 0.19, 0.008);
  lapLidPivot.add(lapScreenMesh);

  const lapHighlight = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.6, 0.4, 0.01)),
    trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xd6b27c,
        emissive: 0xd6b27c,
        emissiveIntensity: 0,
        transparent: true,
        opacity: 0.25,
        depthWrite: false,
      })
    )
  );
  lapHighlight.position.set(0, 0.19, 0.002);
  lapHighlight.visible = false;
  lapLidPivot.add(lapHighlight);
  highlightMeshes.laptop.push(lapHighlight);

  lapChassisPivot.add(lapLidPivot);

  const lapProxy = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.66, 0.48, 0.5)), proxyMat);
  lapProxy.position.set(0, 0.16, -0.02);
  lapProxy.userData = { interactiveId: 'laptop' satisfies InteractiveDeviceId };
  lapChassisPivot.add(lapProxy);
  interactiveProxies.push(lapProxy);

  laptopGroup.add(lapChassisPivot);
  addContactShadow(-1.14, DESK_TOP_Y, -0.02, 0.34, 0.28);
  root.add(laptopGroup);

  // 4. INTERACTIVE SMARTPHONE ON MAGSAFE DOCK (Right of desk mat)
  const phoneGroup = new THREE.Group();
  phoneGroup.position.set(0.62, DESK_TOP_Y, 0.18);
  phoneGroup.rotation.y = -0.35;

  const dockBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.095, 0.018, 24)), brushedAlumMat);
  dockBase.position.y = 0.009;
  phoneGroup.add(dockBase);

  const dockStem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.012, 0.015, 0.16, 12)), brushedAlumMat);
  dockStem.position.set(0, 0.09, -0.02);
  dockStem.rotation.x = 0.22;
  phoneGroup.add(dockStem);

  const phoneBodyPivot = new THREE.Group();
  phoneBodyPivot.position.set(0, 0.19, 0.01);
  phoneBodyPivot.rotation.x = -0.25;

  const phoneBodyShape = createRoundedPanelShape(0.145, 0.295, 0.022);
  const phoneChassisGeo = trackGeo(
    new THREE.ExtrudeGeometry(phoneBodyShape, {
      depth: 0.014,
      bevelEnabled: true,
      bevelThickness: 0.003,
      bevelSize: 0.003,
      bevelSegments: 2,
    })
  );
  phoneChassisGeo.center();
  const phoneChassis = new THREE.Mesh(phoneChassisGeo, brushedAlumMat);
  phoneChassis.castShadow = !isSoftwareGl;
  phoneBodyPivot.add(phoneChassis);

  // Rear camera plateau + twin lenses (visible on 360 orbit)
  const camIsland = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.056, 0.062, 0.008)), darkGraphiteMat);
  camIsland.position.set(-0.032, 0.095, -0.012);
  phoneBodyPivot.add(camIsland);

  [0.108, 0.082].forEach((cy) => {
    const lensRing = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.01, 0.01, 0.006, 14)), champagneAccentMat);
    lensRing.rotation.x = Math.PI / 2;
    lensRing.position.set(-0.04, cy, -0.016);
    phoneBodyPivot.add(lensRing);
  });

  const phoneScreenMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.phoneScreen,
      emissive: 0xffffff,
      emissiveMap: textures.phoneScreen,
      emissiveIntensity: 0.85,
      roughness: 0.12,
    })
  );
  const phoneScreenMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.13, 0.275)), phoneScreenMat);
  phoneScreenMesh.position.z = 0.011;
  phoneBodyPivot.add(phoneScreenMesh);

  const phoneHighlight = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.165, 0.315, 0.01)),
    trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xd6b27c,
        emissive: 0xd6b27c,
        emissiveIntensity: 0,
        transparent: true,
        opacity: 0.32,
        depthWrite: false,
      })
    )
  );
  phoneHighlight.position.z = 0.004;
  phoneHighlight.visible = false;
  phoneBodyPivot.add(phoneHighlight);
  highlightMeshes.phone.push(phoneHighlight);

  const phoneProxy = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.38, 0.18)), proxyMat);
  phoneProxy.userData = { interactiveId: 'phone' satisfies InteractiveDeviceId };
  phoneBodyPivot.add(phoneProxy);
  interactiveProxies.push(phoneProxy);

  phoneGroup.add(phoneBodyPivot);
  addContactShadow(0.62, DESK_TOP_Y, 0.18, 0.15, 0.15);
  root.add(phoneGroup);

  // 5. MECHANICAL KEYBOARD WITH INSTANCED KEYCAPS (Center-front on Desk Mat)
  const kbGroup = new THREE.Group();
  kbGroup.position.set(-0.15, MAT_TOP_Y, 0.22);
  kbGroup.rotation.x = 0.06;

  const kbCase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.74, 0.028, 0.26)), darkGraphiteMat);
  kbCase.position.y = 0.014;
  kbCase.castShadow = !isSoftwareGl;
  kbGroup.add(kbCase);

  // Champagne rotary encoder knob
  const kbKnob = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 0.016, 18)), champagneAccentMat);
  kbKnob.position.set(0.33, 0.034, -0.09);
  kbGroup.add(kbKnob);

  // InstancedMesh for 70+ sculpted mechanical keycaps
  const keyRows = 5;
  const keyCols = 14;
  const totalKeys = keyRows * keyCols;
  const keyGeo = trackGeo(new THREE.BoxGeometry(0.038, 0.016, 0.036));
  const keyMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.72,
      metalness: 0.08,
    })
  );
  const keyInstanced = new THREE.InstancedMesh(keyGeo, keyMat, totalKeys);
  const dummy = new THREE.Object3D();
  const keyColor = new THREE.Color();

  let kIdx = 0;
  for (let r = 0; r < keyRows; r++) {
    for (let c = 0; c < keyCols; c++) {
      // Skip gaps around bottom spacebar
      if (r === 4 && (c >= 4 && c <= 8) && c !== 6) {
        dummy.scale.set(0, 0, 0);
        dummy.position.set(0, -10, 0);
      } else {
        const isSpace = r === 4 && c === 6;
        const kx = -0.315 + c * 0.048;
        const kz = -0.09 + r * 0.045;
        dummy.position.set(kx, 0.034, kz);
        dummy.scale.set(isSpace ? 5.6 : 1, 1, 1);
        if (r === 0 && c === 0) {
          keyColor.setHex(0xd6b27c); // Champagne Esc key
        } else if (r === 2 && c === 13) {
          keyColor.setHex(0xc49a6c); // Accent Enter key
        } else {
          keyColor.setHex((r + c) % 2 === 0 ? 0x22252f : 0x272b36);
        }
        keyInstanced.setColorAt(kIdx, keyColor);
      }
      dummy.updateMatrix();
      keyInstanced.setMatrixAt(kIdx, dummy.matrix);
      kIdx++;
    }
  }
  keyInstanced.instanceMatrix.needsUpdate = true;
  if (keyInstanced.instanceColor) keyInstanced.instanceColor.needsUpdate = true;
  keyInstanced.computeBoundingSphere();
  kbGroup.add(keyInstanced);
  root.add(kbGroup);

  // 6. SCULPTED ERGONOMIC MOUSE
  const mouseGroup = new THREE.Group();
  mouseGroup.position.set(0.39, MAT_TOP_Y, 0.25);

  const mouseBody = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.068, 20, 16)), darkGraphiteMat);
  mouseBody.scale.set(0.88, 0.55, 1.38);
  mouseBody.position.y = 0.028;
  mouseBody.castShadow = !isSoftwareGl;
  mouseGroup.add(mouseBody);

  const scrollWheel = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.012, 0.012, 0.012, 14)), champagneAccentMat);
  scrollWheel.rotation.z = Math.PI / 2;
  scrollWheel.position.set(0, 0.056, -0.035);
  mouseGroup.add(scrollWheel);
  root.add(mouseGroup);

  // 7. DETAILED CPU WORKSTATION CABINET (Right side of desk, clickable -> CPU focus)
  const cpuGroup = new THREE.Group();
  cpuGroup.position.set(1.22, DESK_TOP_Y, -0.14);
  cpuGroup.rotation.y = -0.18;

  // Rubber feet
  [-0.12, 0.12].forEach((fx) => {
    [-0.22, 0.22].forEach((fz) => {
      const foot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.022, 0.025, 0.024, 12)), matteChassisMat);
      foot.position.set(fx, 0.012, fz);
      cpuGroup.add(foot);
    });
  });

  // Main outer frame (left/interior side facing workstation has glass window!)
  const cpuBaseY = 0.024;
  const cpuH = 0.68;
  const cpuW = 0.3;
  const cpuD = 0.56;

  // Back + Rear I/O detail + Right steel shell + Top + Bottom
  const cpuBackWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(cpuW, cpuH, 0.024)), darkGraphiteMat);
  cpuBackWall.position.set(0, cpuBaseY + cpuH / 2, -cpuD / 2 + 0.012);
  cpuGroup.add(cpuBackWall);

  const rearIoPlate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.11, 0.24, 0.008)), brushedAlumMat);
  rearIoPlate.position.set(0.05, cpuBaseY + 0.46, -cpuD / 2 - 0.002);
  cpuGroup.add(rearIoPlate);

  const rearPsuGrill = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.11, 0.008)), matteChassisMat);
  rearPsuGrill.position.set(0, cpuBaseY + 0.09, -cpuD / 2 - 0.002);
  cpuGroup.add(rearPsuGrill);

  const cpuRightWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.022, cpuH, cpuD)), darkGraphiteMat);
  cpuRightWall.position.set(cpuW / 2 - 0.011, cpuBaseY + cpuH / 2, 0);
  cpuRightWall.castShadow = !isSoftwareGl;
  cpuGroup.add(cpuRightWall);

  const cpuTopPlate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(cpuW, 0.024, cpuD)), brushedAlumMat);
  cpuTopPlate.position.set(0, cpuBaseY + cpuH - 0.012, 0);
  cpuGroup.add(cpuTopPlate);

  const cpuBottomPlate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(cpuW, 0.024, cpuD)), darkGraphiteMat);
  cpuBottomPlate.position.set(0, cpuBaseY + 0.012, 0);
  cpuGroup.add(cpuBottomPlate);

  // Front vented mesh fascia + subtle champagne power strip
  const cpuFrontPanel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(cpuW, cpuH, 0.028)), brushedAlumMat);
  cpuFrontPanel.position.set(0, cpuBaseY + cpuH / 2, cpuD / 2 - 0.014);
  cpuFrontPanel.castShadow = !isSoftwareGl;
  cpuGroup.add(cpuFrontPanel);

  const cpuFrontAccent = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.008, cpuH * 0.72, 0.01)), warmEmissiveMat);
  cpuFrontAccent.position.set(-cpuW / 2 + 0.02, cpuBaseY + cpuH * 0.5, cpuD / 2 + 0.002);
  cpuGroup.add(cpuFrontAccent);

  // Internal Motherboard Tray
  const moboTray = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.016, cpuH * 0.76, cpuD * 0.78)), matteChassisMat);
  moboTray.position.set(0.08, cpuBaseY + cpuH * 0.52, -0.02);
  cpuGroup.add(moboTray);

  // Horizontal GPU Shroud + Backplate + Warm LED bar
  const gpuShroud = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.055, 0.31)), brushedAlumMat);
  gpuShroud.position.set(-0.01, cpuBaseY + 0.27, 0.01);
  cpuGroup.add(gpuShroud);

  const gpuAccent = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.008, 0.01, 0.24)), warmEmissiveMat);
  gpuAccent.position.set(-0.082, cpuBaseY + 0.27, 0.01);
  cpuGroup.add(gpuAccent);

  // PSU Shroud bottom block
  const psuShroud = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(cpuW - 0.05, 0.14, cpuD - 0.06)), matteChassisMat);
  psuShroud.position.set(0.01, cpuBaseY + 0.09, 0);
  cpuGroup.add(psuShroud);

  // CPU Cooler Pump + 4 RAM bars + 2 Fans
  const cpuPump = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.042, 0.042, 0.04, 20)), champagneAccentMat);
  cpuPump.rotation.z = Math.PI / 2;
  cpuPump.position.set(0.05, cpuBaseY + 0.44, -0.04);
  cpuGroup.add(cpuPump);

  for (let r = 0; r < 4; r++) {
    const ramStick = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.032, 0.11, 0.009)), brushedAlumMat);
    ramStick.position.set(0.055, cpuBaseY + 0.44, 0.04 + r * 0.018);
    cpuGroup.add(ramStick);
  }

  // Front Dual Intake Fans (inside chassis)
  const fanRingGeo = trackGeo(new THREE.TorusGeometry(0.068, 0.009, 8, 24));
  const fanBladeGeo = trackGeo(new THREE.BoxGeometry(0.11, 0.016, 0.006));
  [0.24, 0.46].forEach((fy) => {
    const fanGrp = new THREE.Group();
    fanGrp.position.set(0, cpuBaseY + fy, cpuD / 2 - 0.055);
    const ring = new THREE.Mesh(fanRingGeo, champagneAccentMat);
    fanGrp.add(ring);

    const bladesGroup = new THREE.Group();
    for (let b = 0; b < 3; b++) {
      const blade = new THREE.Mesh(fanBladeGeo, brushedAlumMat);
      blade.rotation.z = (b * Math.PI) / 3;
      bladesGroup.add(blade);
    }
    fanGrp.add(bladesGroup);
    animatedFans.push(bladesGroup);
    cpuGroup.add(fanGrp);
  });

  // Tempered Glass Left Side Panel (facing center desk)
  const cpuGlass = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.01, cpuH - 0.06, cpuD - 0.06)), glassMat);
  cpuGlass.position.set(-cpuW / 2 + 0.01, cpuBaseY + cpuH / 2, 0);
  cpuGlass.renderOrder = 5;
  cpuGroup.add(cpuGlass);

  const cpuHighlight = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.014, cpuH - 0.02, cpuD - 0.02)),
    trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xd6b27c,
        emissive: 0xd6b27c,
        emissiveIntensity: 0,
        transparent: true,
        opacity: 0.25,
        depthWrite: false,
      })
    )
  );
  cpuHighlight.position.set(-cpuW / 2 + 0.002, cpuBaseY + cpuH / 2, 0);
  cpuHighlight.visible = false;
  cpuGroup.add(cpuHighlight);
  highlightMeshes.cpu.push(cpuHighlight);

  const cpuProxy = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(cpuW + 0.08, cpuH + 0.06, cpuD + 0.06)), proxyMat);
  cpuProxy.position.set(0, cpuBaseY + cpuH / 2, 0);
  cpuProxy.userData = { interactiveId: 'cpu' satisfies InteractiveDeviceId };
  cpuGroup.add(cpuProxy);
  interactiveProxies.push(cpuProxy);

  addContactShadow(1.22, DESK_TOP_Y, -0.14, 0.28, 0.38);
  root.add(cpuGroup);

  // 8. ARCHITECTURAL STUDIO ACCESSORIES (Desk Lamp + Audio Dial Interface)
  const lampGroup = new THREE.Group();
  lampGroup.position.set(-1.45, DESK_TOP_Y, -0.45);
  const lampBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.09, 0.1, 0.022, 20)), darkGraphiteMat);
  lampBase.position.y = 0.011;
  lampGroup.add(lampBase);
  const lampStem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.012, 0.014, 0.52, 12)), brushedAlumMat);
  lampStem.position.set(0, 0.27, 0);
  lampStem.rotation.z = -0.14;
  lampGroup.add(lampStem);
  const lampArm = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.01, 0.01, 0.32, 12)), brushedAlumMat);
  lampArm.position.set(0.14, 0.56, 0.06);
  lampArm.rotation.z = 1.25;
  lampGroup.add(lampArm);
  const lampShade = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.085, 0.12, 20)), darkGraphiteMat);
  lampShade.position.set(0.28, 0.58, 0.1);
  lampShade.rotation.z = 0.5;
  lampGroup.add(lampShade);
  const lampBulb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.032, 12, 12)), warmEmissiveMat);
  lampBulb.position.set(0.29, 0.54, 0.1);
  lampGroup.add(lampBulb);
  addContactShadow(-1.45, DESK_TOP_Y, -0.45, 0.13, 0.13);
  root.add(lampGroup);

  // Audio Interface / Color Grading Dial next to keyboard
  const dialBox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.042, 0.13)), brushedAlumMat);
  dialBox.position.set(-0.74, DESK_TOP_Y + 0.021, 0.26);
  dialBox.rotation.y = 0.18;
  root.add(dialBox);

  const dialKnob = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.028, 0.03, 0.022, 20)), champagneAccentMat);
  dialKnob.position.set(-0.74, DESK_TOP_Y + 0.052, 0.26);
  root.add(dialKnob);

  return {
    root,
    interactiveProxies,
    highlightMeshes,
    animatedFans,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
