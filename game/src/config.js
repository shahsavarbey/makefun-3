const SPELLDROP = typeof window !== 'undefined' ? window : global;
SPELLDROP.SPELLDROP = {
  CANVAS: { WIDTH: 960, HEIGHT: 540 },
  WELL: {
    COLS: 6,
    ROWS: 9,
    TILE_SIZE: 50,
    X: 330,
    Y: 50,
  },
  COLORS: {
    BG: "#0A0D15",
    TILE: "#EADDC6",
    ACCENT: "#D72638",
    GOLD: "#FFD700",
  },
  FALL: {
    START_INTERVAL: 1000,
    MIN_INTERVAL: 200,
    SPEED_UP: 0.95,
  },
  SCORING: {
    BASE: 10,
    CHAIN_MULTIPLIER: 2,
  },
  RNG: (seed) => {
    let s = seed || 12345;
    return () => {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };
  }
};
