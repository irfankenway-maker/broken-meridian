// The light of each land: where the sun hangs, its colour, and the colours of the air. Numbers are light, so they may go over 1.
export const MOODS = {
  // Late gold: the road to the Crown.
  gold: { sun: [0.52, 0.30, -0.80], sunC: [1.0, 0.74, 0.47, 5.2], fog: 1,
    low: [0.40, 0.40, 0.41], lowSun: [0.80, 0.42, 0.21], high: [0.018, 0.075, 0.135], highSun: [0.045, 0.12, 0.19], mid: [0.13, 0.27, 0.34], midSun: [0.42, 0.38, 0.34], glow: [0.286, 0.123, 0.040], disc: [1.12, 0.64, 0.32], under: [0.22, 0.27, 0.33], cloud: [0.55, 0.60, 0.64], cloudSun: [1.7, 1.05, 0.62], clouds: 1 },
  // The hour after a storm: a sea of cool light, and one warm gap in it where the sun stands behind the wave.
  storm: { sun: [0.30, 0.40, -0.87], sunC: [1.0, 0.80, 0.60, 5.0], fog: 1.25,
    low: [0.36, 0.47, 0.50], lowSun: [0.86, 0.62, 0.46], high: [0.020, 0.060, 0.105], highSun: [0.06, 0.13, 0.17], mid: [0.12, 0.26, 0.31], midSun: [0.52, 0.46, 0.40], glow: [0.30, 0.17, 0.08], disc: [1.2, 0.78, 0.46], under: [0.16, 0.25, 0.28], cloud: [0.30, 0.38, 0.42], cloudSun: [1.9, 1.25, 0.86], clouds: 1.8 },
  // Evening at the dock: deep blue above, a line of rose along the ring.
  dusk: { sun: [-0.62, 0.17, -0.77], sunC: [1.0, 0.56, 0.34, 4.2], fog: 0.55,
    low: [0.34, 0.30, 0.36], lowSun: [1.0, 0.42, 0.20], high: [0.010, 0.030, 0.075], highSun: [0.05, 0.07, 0.14], mid: [0.09, 0.14, 0.25], midSun: [0.52, 0.28, 0.26], glow: [0.36, 0.13, 0.05], disc: [1.3, 0.62, 0.30], under: [0.10, 0.12, 0.19], cloud: [0.24, 0.24, 0.32], cloudSun: [1.7, 0.80, 0.52], clouds: 0.9 },
  // Where the glass hunters sleep: a pale, cold morning with a small white sun behind it.
  frost: { sun: [-0.44, 0.26, -0.86], sunC: [0.86, 0.92, 1.0, 4.4], fog: 1.5,
    low: [0.42, 0.56, 0.62], lowSun: [0.90, 0.86, 0.80], high: [0.012, 0.070, 0.110], highSun: [0.05, 0.14, 0.20], mid: [0.14, 0.32, 0.38], midSun: [0.46, 0.54, 0.55], glow: [0.20, 0.22, 0.24], disc: [0.95, 0.98, 1.05], under: [0.16, 0.30, 0.36], cloud: [0.40, 0.54, 0.60], cloudSun: [1.35, 1.35, 1.35], clouds: 1.5 },
  // The underside of the ring: night, with the last of the sun coming up from below the edge.
  deep: { sun: [0.40, 0.21, -0.89], sunC: [1.0, 0.60, 0.36, 4.2], fog: 0.75, fill: [0.17, 0.155, 0.22],
    low: [0.19, 0.24, 0.39], lowSun: [1.10, 0.44, 0.22], high: [0.012, 0.026, 0.075], highSun: [0.05, 0.058, 0.13], mid: [0.070, 0.125, 0.26], midSun: [0.44, 0.21, 0.24], glow: [0.38, 0.13, 0.06], disc: [1.25, 0.62, 0.34], under: [0.05, 0.065, 0.13], cloud: [0.15, 0.17, 0.27], cloudSun: [1.6, 0.66, 0.42], clouds: 1.0 },
  // Close to the sun: the air itself glows, and everything that is not lit is dark red.
  ember: { sun: [0.16, 0.34, -0.93], sunC: [1.0, 0.56, 0.27, 6.4], fog: 1.15,
    low: [0.62, 0.25, 0.13], lowSun: [1.25, 0.52, 0.18], high: [0.060, 0.018, 0.022], highSun: [0.20, 0.06, 0.035], mid: [0.30, 0.105, 0.070], midSun: [0.86, 0.33, 0.13], glow: [0.55, 0.20, 0.055], disc: [1.7, 0.80, 0.30], under: [0.34, 0.12, 0.065], cloud: [0.34, 0.15, 0.11], cloudSun: [2.3, 0.95, 0.38], clouds: 1.3 },
  // Inside the broken garden dome: night and stars above, green breath below, and a cold white sun that only comes in through the hole.
  lung: { sun: [0.33, 0.60, -0.73], sunC: [0.80, 0.98, 1.0, 3.9], fog: 2.0,
    low: [0.036, 0.125, 0.135], lowSun: [0.12, 0.29, 0.28], high: [0.004, 0.008, 0.024], highSun: [0.014, 0.030, 0.052], mid: [0.012, 0.042, 0.066], midSun: [0.05, 0.13, 0.15], glow: [0.07, 0.13, 0.13], disc: [0.95, 1.1, 1.1], under: [0.062, 0.135, 0.135], cloud: [0.05, 0.10, 0.13], cloudSun: [0.55, 0.75, 0.75], clouds: 0, fill: [0.16, 0.27, 0.27] },
};
