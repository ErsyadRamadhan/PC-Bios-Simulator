import { useMultiplayerStore } from '../multiplayer/useMultiplayerStore';
import {
  getKostNspSpawnPoseForPlayer,
  isInsideLabRoom,
  KOST_NSP_SPAWN_POSE,
  KOST_NSP_SPAWN_POSES,
  type KostNspSpawnPose,
} from './labLayout';

/**
 * Default fallback world spawn pose (Room 03 of Kost Premium NSP).
 * Individual players wake up in their own assigned Kost room via `getWorldSpawnPoseForPlayer` / `getLocalPlayerSpawnPose`.
 *
 * Single source of truth: change the spawn here, not in the engine, store or multiplayer service.
 * (`SPAWN_POSE` in labLayout stays the in-Lab pose used when leaving a workstation.)
 */
export const WORLD_SPAWN_POSE = KOST_NSP_SPAWN_POSE;

/** All 22 accessible Kost Premium NSP room spawn poses across Lantai 2 (01-11) & Lantai 3 (12-22). */
export const WORLD_SPAWN_POSES: readonly KostNspSpawnPose[] = KOST_NSP_SPAWN_POSES;

/** Whether the spawn sits inside the Lab classroom; seeds `playerInLabRoom` so the first frame is already right. */
export const WORLD_SPAWN_IN_LAB_ROOM = isInsideLabRoom(WORLD_SPAWN_POSE.x, WORLD_SPAWN_POSE.z);

/**
 * Picks a distinct Kost Premium NSP room spawn pose for `playerId` across all 22 rooms (Lantai 2 & Lantai 3).
 * Optionally avoids rooms already listed in `occupiedRoomNumbers`.
 */
export function getWorldSpawnPoseForPlayer(
  playerId?: string,
  occupiedRoomNumbers?: Iterable<number>
): KostNspSpawnPose {
  return getKostNspSpawnPoseForPlayer(playerId, occupiedRoomNumbers);
}

/**
 * Resolves the local player's assigned Kost room spawn pose from their unique session `playerId`.
 * Safe in headless/test contexts where multiplayer store may be uninitialized.
 */
export function getLocalPlayerSpawnPose(): KostNspSpawnPose {
  try {
    const pid = useMultiplayerStore.getState().playerId;
    if (pid) {
      return getKostNspSpawnPoseForPlayer(pid);
    }
  } catch {
    // Fallback cleanly to default Room 03 pose
  }
  return getKostNspSpawnPoseForPlayer();
}
