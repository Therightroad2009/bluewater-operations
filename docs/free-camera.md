# Free camera and the ship (0.17.0, 2026-12-28)

- `game/ship/solid.js`: the camera is a ball of 0.45 m that slides along the real mesh of the ship, glass and rails included. It is moved in the ship's axes in steps of 0.25 m, so a fast camera or a ship at 30x cannot leave it inside. The mesh is sorted into boxes of 1 m once after loading.
- Key 2 on the bridge first goes to the ship camera and starts the free camera there. Key 1 does the same without the free camera.
- After a pause (button or key P) time goes on at 1x. Choosing a speed while paused still starts at that speed.
