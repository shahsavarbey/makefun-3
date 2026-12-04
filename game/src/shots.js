SPELLDROP.SHOTS = {
    setup(shot, seed) {
        if (shot === 'howto') {
            SPELLDROP.MAIN.screen = 'title';
            return;
        }

        const world = SPELLDROP.WORLD;
        let state = world.create(seed);

        if (shot === 'play') {
            // Autopilot
            let dropsPlayed = 0;
            let fallbackState = null;
            while (!state.over && dropsPlayed < 60) {
                let bestCol = -1;
                let bestVal = -Infinity;

                for (let col = 0; col < 6; col++) {
                    let clone = world.clone(state);
                    clone.falling.col = col;
                    world.hardDrop(clone);
                    
                    // Advance through flashes
                    while (clone.phase === 'flash') {
                        world.advance(clone);
                    }
                    
                    let tilesOnGrid = 0;
                    for (let r = 0; r < 9; r++) {
                        for (let c = 0; c < 6; c++) {
                            if (clone.grid[r][c]) tilesOnGrid++;
                        }
                    }
                    
                    let tallest = 0;
                    for (let c = 0; c < 6; c++) {
                        tallest = Math.max(tallest, world.columnHeight(clone, c));
                    }
                    
                    let longestWord = 0;
                    if (clone.lastPop) {
                        longestWord = clone.lastPop.word.length;
                    }

                    let val = (clone.score - state.score) * 1000 - (tilesOnGrid * 4) - (tallest * 25) + (longestWord * 40);
                    if (val > bestVal) {
                        bestVal = val;
                        bestCol = col;
                    }
                }

                state.falling.col = bestCol;
                world.hardDrop(state);
                
                // After hardDrop, check real state
                if (state.phase === 'flash') {
                    let tilesOnGrid = 0;
                    for (let r = 0; r < 9; r++) {
                        for (let c = 0; c < 6; c++) {
                            if (state.grid[r][c]) tilesOnGrid++;
                        }
                    }

                    if (tilesOnGrid >= 10 && dropsPlayed >= 5) {
                        if (state.lastPop.word.length >= 4) {
                            // Freeze immediately
                            SPELLDROP.MAIN.state = state;
                            SPELLDROP.MAIN.screen = 'play';
                            return;
                        } else if (!fallbackState) {
                            // Save fallback for 3-letter pop
                            fallbackState = world.clone(state);
                        }
                    }
                }
                
                // Continue simulation
                while (state.phase === 'flash') {
                    world.advance(state);
                }
                dropsPlayed++;
            }
            
            SPELLDROP.MAIN.state = fallbackState || state;
            SPELLDROP.MAIN.screen = 'play';
        } else if (shot === 'over') {
            // First 12 drops
            for (let i = 0; i < 12; i++) {
                if (state.over) break;
                // Autopilot best for these 12
                let bestCol = -1;
                let bestVal = -Infinity;
                for (let col = 0; col < 6; col++) {
                    let clone = world.clone(state);
                    clone.falling.col = col;
                    world.hardDrop(clone);
                    while (clone.phase === 'flash') world.advance(clone);
                    
                    let tilesOnGrid = 0;
                    for (let r = 0; r < 9; r++) for (let c = 0; c < 6; c++) if (clone.grid[r][c]) tilesOnGrid++;
                    
                    let tallest = 0;
                    for (let c = 0; c < 6; c++) tallest = Math.max(tallest, world.columnHeight(clone, c));
                    
                    let longestWord = clone.lastPop ? clone.lastPop.word.length : 0;
                    let val = (clone.score - state.score) * 1000 - (tilesOnGrid * 4) - (tallest * 25) + (longestWord * 40);
                    if (val > bestVal) { bestVal = val; bestCol = col; }
                }
                state.falling.col = bestCol;
                world.hardDrop(state);
                while (state.phase === 'flash') world.advance(state);
            }
            
            // Then play badly
            let dropsPlayed = 0;
            while (!state.over && dropsPlayed < 200) {
                // Tallest column, tie: middle-most (cols 2 or 3, let's say 2)
                let tallestHeight = -1;
                let bestCol = 2;
                for (let c = 0; c < 6; c++) {
                    let h = world.columnHeight(state, c);
                    if (h > tallestHeight) {
                        tallestHeight = h;
                        bestCol = c;
                    }
                }
                state.falling.col = bestCol;
                world.hardDrop(state);
                while (state.phase === 'flash') world.advance(state);
                dropsPlayed++;
            }
            SPELLDROP.MAIN.state = state;
            SPELLDROP.MAIN.screen = 'over';
        }
    }
};
