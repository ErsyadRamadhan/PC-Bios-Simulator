import * as THREE from 'three';
import {
  buildUnikomMiracleBuilding,
  type MiracleBikeSlot,
  type MiracleCarSlot,
} from './UnikomMiracleBuilder';
import { buildUnikomSmartBuilding } from './UnikomSmartBuildingBuilder';
import type { SmartBasementCarSlot } from './UnikomSmartBasementBuilder';

export interface UnikomBuildingsOptions {
  groundY: number;
  plazaTileMat?: THREE.Material;
  grassMat?: THREE.Material;
}

export interface UnikomBuildingsHandle {
  group: THREE.Group;
  miracleGroup: THREE.Group;
  smartBuildingGroup: THREE.Group;
  basementGroup: THREE.Group;
  basementLight: THREE.PointLight;
  basementLights: THREE.PointLight[];
  smartBasementCarSlots: SmartBasementCarSlot[];
  miracleCarSlots: MiracleCarSlot[];
  miracleBikeSlots: MiracleBikeSlot[];
  miracleExtraBikeSlots: MiracleBikeSlot[];
  update: (timeSec: number) => void;
  dispose: () => void;
}

/**
 * Orchestrates the 1:1 photo-matched UNIKOM Jl. Dipati Ukur landmark buildings:
 * 1. Gedung Miracle UNIKOM (`UnikomMiracleWing`, z = -26.5 .. -63.8) via `buildUnikomMiracleBuilding`
 * 2. Gedung Baru UNIKOM / Smart Building (`GedungBaruUnikomSmartBuilding`, z = -64.5 .. -106.0)
 *    via `buildUnikomSmartBuilding`
 */
export function buildUnikomCampusBuildings(
  options: UnikomBuildingsOptions
): UnikomBuildingsHandle {
  const { groundY: SW_Y, grassMat } = options;
  const root = new THREE.Group();
  root.name = 'UnikomCampusBuildingsRoot';

  const miracleHandle = buildUnikomMiracleBuilding({
    groundY: SW_Y,
    grassMat,
  });
  const smartHandle = buildUnikomSmartBuilding({
    groundY: SW_Y,
    grassMat,
  });

  root.add(miracleHandle.group, smartHandle.group);

  return {
    group: root,
    miracleGroup: miracleHandle.group,
    smartBuildingGroup: smartHandle.group,
    basementGroup: smartHandle.basementGroup,
    basementLight: smartHandle.basementLight,
    basementLights: smartHandle.basementLights,
    smartBasementCarSlots: smartHandle.smartBasementCarSlots,
    miracleCarSlots: miracleHandle.carSlots,
    miracleBikeSlots: miracleHandle.bikeSlots,
    miracleExtraBikeSlots: miracleHandle.extraBikeSlots,
    update: (timeSec: number) => {
      miracleHandle.update(timeSec);
      smartHandle.update(timeSec);
    },
    dispose: () => {
      miracleHandle.dispose();
      smartHandle.dispose();
    },
  };
}
