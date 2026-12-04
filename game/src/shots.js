SPELLDROP.SHOTS = {
  setup(shot, seed) {
    window.__spelldropShot = true;
    const rng = SPELLDROP.SPELLDROP.RNG(seed);
    if (shot === 'howto') {
      SPELLDROP.MAIN.screen = 'title';
    } else if (shot === 'play') {
      SPELLDROP.MAIN.screen = 'play';
      const grid = Array(9).fill(null).map(() => Array(6).fill(null));
      // Bottom row: S P E L L A
      "SPELL".split("").forEach((l, i) => grid[8][i] = { letter: l, popped: true });
      grid[8][5] = { letter: "A", popped: false };
      // 2nd row: TRAP at 2..5 (cols 1..4)
      "TRAP".split("").forEach((l, i) => grid[7][i+1] = { letter: l, popped: false });
      // 3rd row: MO at 3..4 (cols 2..3)
      "MO".split("").forEach((l, i) => grid[6][i+2] = { letter: l, popped: false });

      SPELLDROP.MAIN.state = {
        grid,
        score: 1250,
        wordsFound: ["SPELL", "TRAP", "CAT", "MOON", "STAR", "RAIN", "LEAF"],
        bestWord: "SPELL",
        banner: "SPELL! +250",
        level: 3,
        nextLetter: "T",
        chain: 1,
        falling: { letter: "E", col: 5, row: 2 }
      };
    } else if (shot === 'over') {
      SPELLDROP.MAIN.screen = 'over';
      SPELLDROP.MAIN.state = {
        score: 1250,
        wordsFound: ["SPELL", "TRAP", "CAT", "MOON", "STAR", "RAIN", "LEAF"],
        bestWord: "SPELL"
      };
    }
  }
};
