# 3D Human Character & Animation Asset Attribution

This directory contains ready-made rigged human `.glb` avatars and motion-captured skeletal animations sourced from open-source GitHub repositories for **LAB-UNIKOM**.

## Avatars (`public/models/avatars/`)

- **`technician-male.glb`**
  - Source: [`mrdoob/three.js` (`examples/models/gltf/readyplayer.me.glb`)](https://github.com/mrdoob/three.js/blob/dev/examples/models/gltf/readyplayer.me.glb)
  - License: MIT License (`mrdoob/three.js`)

- **`technician-female.glb`**
  - Source: [`met4citizen/TalkingHead` (`avatars/brunette-t.glb`)](https://github.com/met4citizen/TalkingHead/blob/main/avatars/brunette-t.glb)
  - License: MIT License (`met4citizen/TalkingHead`)

## Animations (`public/models/animations/`)

- **`M_Standing_Idle_001.glb`**, **`M_Walk_001.glb`**, **`M_Run_001.glb`**, **`M_Standing_Expressions_001.glb`**
- **`F_Standing_Idle_Variations_001.glb`**, **`F_Walk_002.glb`**, **`F_Run_001.glb`**
  - Source: [`readyplayerme/animation-library`](https://github.com/readyplayerme/animation-library)
  - License: Ready Player Me Animation Library License (for use with Ready Player Me avatars)

## Procedural 42U Server Rack Reference (`src/lab3d/ServerRackBuilder.ts`)

- Architecture & live instanced telemetry LED pattern inspired by [`csiber/rackscape`](https://github.com/csiber/rackscape) (`src/scene/Rack.tsx` & `src/scene/Cables.tsx`)
- License: MIT License (`csiber/rackscape`)
