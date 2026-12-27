# Ktarian Game

A browser game inspired by the Ktarian game in *Star Trek: The Next Generation*. Guide red discs into shifting violet cones above a floating playfield. Locations include Risa, Crusher’s quarters, Picard’s ready room, Ten Forward, the turbolift, and the main bridge.

![Red discs and violet cones on a floating playfield against a starfield](scene-lab/assets/gameplay.png)

## Run locally

Double-click [`index.html`](index.html) in a browser with WebGL enabled. You can copy that file by itself. Everything you need to play is embedded in it. The game works offline without a server, build step, or package installation.

## Install as an app

Open the game over HTTPS or on localhost. Select **Install game** on the title screen when available, or use your browser’s install menu. In Safari on iPhone or iPad, choose **Share → Add to Home Screen** and enable **Open as Web App** if shown. Once installed, you can launch the game offline.

For hosting, keep `index.html`, `sw.js`, `apple-touch-icon.png`, and the `pwa/` folder together. The downloaded HTML file works on its own for offline play.

## How to play

1. Choose **Play game** or **Timed mode**.
2. Aim with the mouse and hold the left button or **Space** to charge a disc. On a touchscreen, press and drag to aim.
3. Release when the aiming ring turns green. An amber ring means another disc is already heading for that cone.

In **Timed mode**, you start with 90 seconds. Each hit adds three seconds and each miss costs five.

Press **Esc** to close a panel or exit the game.
