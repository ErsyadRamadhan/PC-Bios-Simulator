import { isInsideLabRoom, KOST_NSP_SPAWN_POSE } from './labLayout';

/**
 * Where a player enters the world: first spawn, "back to menu" reset, respawn after WASTED and the pose a client
 * reports before its first movement broadcast. The player wakes up in room 03 of Kost Premium NSP.
 *
 * Single source of truth: change the spawn here, not in the engine, store or multiplayer service.
 * (`SPAWN_POSE` in labLayout stays the in-Lab pose used when leaving a workstation.)
 */
export const WORLD_SPAWN_POSE = KOST_NSP_SPAWN_POSE;

/** Whether the spawn sits inside the Lab classroom; seeds `playerInLabRoom` so the first frame is already right. */
export const WORLD_SPAWN_IN_LAB_ROOM = isInsideLabRoom(WORLD_SPAWN_POSE.x, WORLD_SPAWN_POSE.z);
