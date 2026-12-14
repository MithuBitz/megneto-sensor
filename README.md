# Magnetometer Compass

A compass app for Android and iOS, built with **Expo SDK 55** and **React Native**. It reads the phone's magnetometer, turns the raw magnetic field into a compass heading, and shows it on an animated dial.

---

## Features

- **Live heading** in degrees (0–359°) and as one of 8 directions (N, NE, E, SE, S, SW, W, NW).
- **Rotating compass dial** with ticks every 5°, a degree label every 30°, and N, E, S, W marked. North is shown in red.
- **Smooth animation**: the dial turns along the shortest path, so going from 359° to 1° moves 2° and does not spin all the way round.
- **Raw sensor readout**: live X, Y and Z values in microtesla (μT).
- **Availability check**: shows "Magnetometer not available." if the device has no sensor, for example a web browser or some emulators.
- Dark theme, and the layout respects safe areas (notch and home indicator).

---

## Tech stack

| Part | Library |
| --- | --- |
| Framework | Expo SDK 55 (`expo ~55.0.32`) |
| UI | React Native 0.83, React 19.2 |
| Routing | `expo-router` (file-based routes in `src/app/`) |
| Sensor | `expo-sensors` → `Magnetometer` |
| Animation | `react-native-reanimated` 4 |
| Safe areas | `react-native-safe-area-context` |
| Language | TypeScript 5.9 |

`app.json` turns on the React Compiler and typed routes.

---

## Project structure

```
src/
├── app/
│   ├── _layout.tsx          # Root Stack navigator, header hidden, dark background
│   └── index.tsx            # Home screen: renders <Compass />
├── components/
│   └── compass.tsx          # Compass UI: heading readout, rotating dial, X/Y/Z chips
├── hooks/
│   └── use-magnetometer.ts  # useMegnetoMeter(): subscribes to the sensor, computes the heading
└── utils/
    └── tilt-math.ts         # Vector helpers (clamp, magnitude, …); not used by the compass yet
```

---

## Getting started

### Requirements

- Node.js (LTS) and npm (a `bun.lock` file is also included if you use Bun)
- A **physical Android or iOS phone** with the **Expo Go** app or a development build. Simulators, emulators and browsers usually have no real magnetometer.

### Install and run

```bash
npm install
npx expo start
```

Scan the QR code with Expo Go (Android) or the Camera app (iOS).

### Scripts

| Command | What it does |
| --- | --- |
| `npm start` | Starts the Expo dev server |
| `npm run android` | Starts the server and opens the app on Android |
| `npm run ios` | Starts the server and opens the app on iOS |
| `npm run web` | Starts the web build. The compass shows "not available" there. |
| `npm run lint` | Runs `expo lint` |

### Using the app

1. Hold the phone **flat**, screen facing up.
2. Turn slowly. The number at the top is your heading, and the dial turns so that **N** points to magnetic north.
3. The cyan marker above the dial shows the direction the top of the phone is pointing.

---

## How the app works

### 1. Reading the sensor: `useMegnetoMeter()`

[`src/hooks/use-magnetometer.ts`](src/hooks/use-magnetometer.ts)

1. Calls `Magnetometer.isAvailableAsync()` and stores the result in `available`.
2. Sets the update interval to **100 ms** (10 readings per second).
3. Subscribes with `Magnetometer.addListener`. Each reading `{ x, y, z }` (in μT) is saved to state, and the heading is computed from it.
4. Removes the listener when the component unmounts, so the sensor stops and the battery is not drained.

It returns `{ available, x, y, z, heading }`.

### 2. Turning the field into a heading: `getHeading(x, y)`

```ts
const radians = Platform.OS === "ios" ? Math.atan2(x, y) : Math.atan2(-x, -y);
const degrees = (radians * 180) / Math.PI;
return (degrees + 360) % 360;
```

- `atan2` gives the angle of the horizontal field vector `(x, y)`.
- iOS and Android report the axes with opposite signs, so the Android branch negates both values to make 0° mean north on both platforms.
- The result is converted from radians to degrees and normalized to **0–360°**.

### 3. Drawing the compass: `<Compass />`

[`src/components/compass.tsx`](src/components/compass.tsx)

- **Dial rotation**: the dial turns by `-heading`, so the "N" on the dial keeps pointing north while the phone turns.
- **Shortest-path turn**: the code computes the smallest signed angle between the current and new rotation, `((diff % 360) + 540) % 360 - 180`, and adds it to the current rotation. This avoids a full spin when the heading wraps from 359° to 0°.
- **Animation**: `withTiming` (150 ms, ease-out) on a Reanimated shared value. The animation runs on the UI thread.
- **Direction name**: `DIRECTIONS[Math.round(heading / 45) % 8]` splits the circle into eight 45° slices.
- **Ticks**: 72 ticks, one every 5°. A major tick and a label every 30°, a mid tick every 10°.

---

## What is a magnetometer?

A **magnetometer** is a sensor that measures a **magnetic field**: how strong it is and which way it points. Almost every smartphone has a small 3-axis magnetometer chip. It is the sensor behind the compass in map apps.

### How it works inside the phone

Phone magnetometers are tiny chips. Most use one of two physical effects:

- **Hall effect**: when current flows through a conductor in a magnetic field, the field pushes the moving charges to one side, which creates a small voltage across the conductor. That voltage is proportional to the field strength.
- **Magnetoresistance (AMR, GMR or TMR)**: some materials change their electrical resistance in a magnetic field. The chip measures that change.

The chip has three sensing elements at right angles, one for each axis, so it measures the field as a **3D vector**.

### Units

Readings are in **microtesla (μT)**. 1 μT = 10⁻⁶ tesla.

| Source | Typical strength |
| --- | --- |
| Earth's magnetic field | about **25–65 μT** (weakest near the equator, strongest near the poles) |
| Fridge magnet | about 5,000 μT |
| Phone speaker or magnetic case, up close | can be hundreds of μT or more |

With nothing magnetic nearby, the total field strength `√(x² + y² + z²)` should be roughly 25–65 μT. Much larger values mean something nearby is interfering.

### Device axes

The axes are fixed to the phone, not to the world:

```
          +Y (toward the top of the screen)
           ▲
           │
           │
   ────────┼────────►  +X (toward the right edge)
           │
           ●  +Z (out of the screen, toward your face)
```

- **X**: left ↔ right across the screen
- **Y**: bottom ↔ top of the screen
- **Z**: through the screen, back ↔ front

### From magnetic field to compass heading

Earth's magnetic field points roughly toward **magnetic north**. It also tilts down into the ground (or up out of it), and the angle depends on where you are on Earth.

When the phone lies **flat**, the Z axis points straight up, so:

- **X and Y** together measure the **horizontal** part of the field, which points north.
- **Z** measures mostly the **vertical** part, which does not help with direction.

The angle of the vector `(x, y)` therefore tells you how the phone is turned relative to north:

```
heading = atan2(x, y)    →  convert to degrees  →  wrap to 0–360°
```

| Heading | Direction the top of the phone points |
| --- | --- |
| 0° | North |
| 90° | East |
| 180° | South |
| 270° | West |

### Limitations

1. **Tilt.** The formula assumes the phone is flat. If you tilt it, part of the vertical field leaks into X and Y and the heading becomes wrong. Professional compasses correct for this with the accelerometer ("tilt compensation"). This app does not, which is why it asks you to hold the phone flat.
2. **Magnetic interference.** Metal objects, magnets, laptops, speakers, car bodies, steel desks and magnetic phone cases all bend or swamp the field. Move away from them for an accurate reading.
3. **Calibration.** Over time the sensor picks up an offset (called "hard-iron" and "soft-iron" error) from magnetized parts inside the phone. If the heading looks wrong, move the phone through a **figure-8** in the air a few times. Android and iOS then recalibrate the sensor automatically.
4. **Magnetic north vs true north.** A magnetometer points to **magnetic** north, not the geographic North Pole. The difference is called **magnetic declination**. It depends on where you are and ranges from 0° to more than 20°. This app shows magnetic north and does not correct for declination.
5. **Noise.** Raw readings jitter a little. The app smooths what you see with a short 150 ms animation instead of filtering the data.

### Other uses of a magnetometer

- Compass and map orientation (the blue arrow in map apps)
- Combined with the accelerometer and gyroscope for full 3D orientation (AR, games, VR)
- Detecting metal or magnets ("metal detector" apps)
- Indoor positioning from magnetic "fingerprints" inside buildings
- Smart-cover sensing (some phones and tablets detect a magnetic flip cover)

---

## Troubleshooting

| Problem | Fix |
| --- | --- |
| "Magnetometer not available." | Use a real phone. Web and most emulators have no magnetometer. |
| Heading jumps or is way off | Move away from metal and magnets, take off any magnetic case, and do the figure-8 calibration. |
| Heading changes when you tilt the phone | Expected: hold the phone flat. |
| Values stuck at 0 | Restart the app. Check the phone has a magnetometer: some low-cost phones don't. |

---

## Further reading

- Expo `Magnetometer` docs (SDK 55): <https://docs.expo.dev/versions/v55.0.0/sdk/magnetometer/>
- Expo Router: <https://docs.expo.dev/router/introduction/>
- React Native Reanimated: <https://docs.swmansion.com/react-native-reanimated/>
