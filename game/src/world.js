// SPELLDROP World Game Logic
(function() {
    const ROWS = 9;
    const COLS = 6;
    const WORD_LEN_MAX = (typeof SPELLDROP.WORD_LEN_MAX === 'number') ? SPELLDROP.WORD_LEN_MAX : 8;

    // Default dictionary if SPELLDROP.WORDS is not a Set
    const DEFAULT_WORDS = [
        "CAT", "DOG", "WORD", "SPELL", "DROP", "STONE", "RIVER", "PLANT", "LIGHT", "WATER",
        "HOUSE", "MUSIC", "HAPPY", "BRAVE", "QUICK", "JUMP", "STAR", "MOON", "FISH", "BIRD",
        "TREE", "LEAF", "SNOW", "RAIN", "WIND", "FIRE", "GOLD", "KING", "QUEEN", "APPLE",
        "TABLE", "CHAIR", "TRAIN", "PLANE", "HEART", "DREAM", "CLOUD", "BEACH", "PIANO", "HAT"
    ];

    function getDictionarySet() {
        if (SPELLDROP.WORDS instanceof Set) {
            return SPELLDROP.WORDS;
        }
        return new Set(DEFAULT_WORDS);
    }

    // Scrabble-like frequency pool: A9 B2 C2 D4 E12 F2 G3 H2 I9 J1 K1 L4 M2 N6 O8 P2 Q1 R6 S4 T6 U4 V2 W2 X1 Y2 Z1
    const LETTER_POOL_DEF = [
        ...'A'.repeat(9),
        ...'B'.repeat(2),
        ...'C'.repeat(2),
        ...'D'.repeat(4),
        ...'E'.repeat(12),
        ...'F'.repeat(2),
        ...'G'.repeat(3),
        ...'H'.repeat(2),
        ...'I'.repeat(9),
        ...'J'.repeat(1),
        ...'K'.repeat(1),
        ...'L'.repeat(4),
        ...'M'.repeat(2),
        ...'N'.repeat(6),
        ...'O'.repeat(8),
        ...'P'.repeat(2),
        ...'Q'.repeat(1),
        ...'R'.repeat(6),
        ...'S'.repeat(4),
        ...'T'.repeat(6),
        ...'U'.repeat(4),
        ...'V'.repeat(2),
        ...'W'.repeat(2),
        ...'X'.repeat(1),
        ...'Y'.repeat(2),
        ...'Z'.repeat(1)
    ];

    const VOWELS = new Set(['A', 'E', 'I', 'O', 'U']);

    // Mulberry32 RNG
    function mulberry32(a) {
        let t = a + 0x6D2B79F5;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }

    function nextRandom(state) {
        // state.rngA is 32-bit int
        state.rngA = (state.rngA + 0x6D2B79F5) | 0;
        let t = Math.imul(state.rngA ^ (state.rngA >>> 15), state.rngA | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }

    function shuffleBag(state) {
        let pool = [...LETTER_POOL_DEF];
        // Fisher-Yates shuffle using nextRandom
        for (let i = pool.length - 1; i > 0; i--) {
            let j = Math.floor(nextRandom(state) * (i + 1));
            let temp = pool[i];
            pool[i] = pool[j];
            pool[j] = temp;
        }
        state.bag = pool;
    }

    function drawLetter(state) {
        if (!state.bag || state.bag.length === 0) {
            shuffleBag(state);
        }
        let letter = state.bag.pop();
        
        // Vowel guarantee: if last 2 draws were consonants, ensure this one is a vowel
        if (!state.consecutiveConsonants) state.consecutiveConsonants = 0;
        if (!VOWELS.has(letter)) {
            state.consecutiveConsonants++;
        } else {
            state.consecutiveConsonants = 0;
        }

        if (state.consecutiveConsonants >= 2) {
            // Find a vowel in bag if possible
            let vIdx = -1;
            for (let i = state.bag.length - 1; i >= 0; i--) {
                if (VOWELS.has(state.bag[i])) {
                    vIdx = i;
                    break;
                }
            }
            if (vIdx !== -1) {
                // Swap drawn consonant back and take vowel
                state.bag.push(letter);
                letter = state.bag.splice(vIdx, 1)[0];
            }
            state.consecutiveConsonants = 0;
        }
        return letter;
    }

    function columnHeight(state, col) {
        let count = 0;
        for (let r = 0; r < ROWS; r++) {
            if (state.grid[r][col] !== null) {
                count++;
            }
        }
        return count;
    }

    function landingRow(state, col) {
        // Height = number of tiles in column.
        // If height = 0, landing row is ROWS - 1 (8).
        // If height = 9, landing row is -1 (topple / game over).
        let h = columnHeight(state, col);
        return ROWS - 1 - h;
    }

    function create(seed) {
        let rngA = seed !== undefined ? seed : 12345;
        // Create state object with exact render contract fields
        let state = {
            grid: Array.from({ length: ROWS }, () => Array(COLS).fill(null)),
            falling: null,
            nextLetter: 'A',
            score: 0,
            wordsFound: [],
            bestWord: '',
            level: 1,
            chain: 1,
            banner: null,
            // Internal state
            rngA: rngA,
            bag: [],
            phase: 'fall', // 'fall', 'flash', 'over' (or over boolean)
            over: false,
            drops: 0,
            fallTimer: 0,
            flashTimer: 0,
            lastPop: null,
            consecutiveConsonants: 0
        };

        // Initialize bag and draw nextLetter
        shuffleBag(state);
        state.nextLetter = drawLetter(state);
        spawnFalling(state);
        return state;
    }

    function spawnFalling(state) {
        if (state.over) return;
        let letter = state.nextLetter;
        state.nextLetter = drawLetter(state);
        let col = 2;
        let lRow = landingRow(state, col);
        if (lRow < 0) {
            state.over = true;
            state.falling = null;
            return;
        }
        state.falling = {
            letter: letter,
            col: col,
            row: 0 // starts at row 0 (drawn above/at top)
        };
        state.fallTimer = 0;
        state.phase = 'fall';
    }

    function move(state, dir) {
        if (state.over || state.phase !== 'fall' || !state.falling) return;
        let newCol = state.falling.col + dir;
        if (newCol >= 0 && newCol < COLS) {
            state.falling.col = newCol;
            // Adjust row if needed? The falling row represents its animation or current descent.
            // When moving sideways, does its row reset or stay? Usually stays or adjusts to landing row if dropping, 
            // but prompt says: "move falling tile one column left/right, clamped to 0..5."
        }
    }

    function hardDrop(state) {
        if (state.over || state.phase !== 'fall' || !state.falling) return;
        let col = state.falling.col;
        let lRow = landingRow(state, col);
        if (lRow < 0) {
            state.over = true;
            state.falling = null;
            return;
        }
        state.falling.row = lRow;
        lock(state);
    }

    function lock(state) {
        if (!state.falling) return;
        let { letter, col, row } = state.falling;
        let lRow = landingRow(state, col);
        if (lRow < 0) {
            state.over = true;
            state.falling = null;
            return;
        }
        // Place tile at lRow
        state.grid[lRow][col] = { letter: letter, popped: false };
        state.falling = null;
        state.drops++;
        state.level = 1 + Math.floor(state.drops / 10);
        state.chain = 1;

        resolve(state);
    }

    function getFallInterval(state) {
        const fallCfg = SPELLDROP.SPELLDROP.FALL;
        let interval = fallCfg.START_INTERVAL * Math.pow(fallCfg.SPEED_UP, state.drops);
        return Math.max(fallCfg.MIN_INTERVAL, Math.round(interval));
    }

    function tick(state, dtMs) {
        if (state.over) return;
        if (state.phase === 'fall') {
            if (!state.falling) {
                spawnFalling(state);
                if (state.over) return;
            }
            state.fallTimer += dtMs;
            let interval = getFallInterval(state);
            let lRow = landingRow(state, state.falling.col);

            // Calculate current row based on time descending from row 0 to lRow
            // If interval is e.g. 1000ms per row step, or total descent time. 
            // Prompt: "it descends one row per fall-interval; when it reaches its landing row (the row just above the stack in its column) it locks"
            let targetRow = lRow;
            let rowsToFall = targetRow; // from row 0 to lRow
            // Or elapsed time / interval gives row step
            let steps = Math.floor(state.fallTimer / interval);
            let currentRow = Math.min(targetRow, steps);
            state.falling.row = currentRow;

            if (currentRow >= targetRow) {
                state.falling.row = targetRow;
                lock(state);
            }
        } else if (state.phase === 'flash') {
            state.flashTimer += dtMs;
            if (state.flashTimer >= 450) {
                advance(state);
            }
        }
    }

    function scan(state) {
        // PURE function (no mutation) returning the single best word on the current grid as {word, cells:[{r,c},...], points} or null.
        // Points use chain=1.
        let dict = getDictionarySet();
        let candidates = []; // each candidate: {word, cells, points, type ('row'|'col'), r, c}

        let grid = state.grid;

        // 1. Scan rows (left-to-right)
        for (let r = 0; r < ROWS; r++) {
            // Find maximal contiguous runs of non-null tiles (where popped might be true/false, but usually active grid tiles)
            let runStart = -1;
            for (let c = 0; c <= COLS; c++) {
                let tile = (c < COLS) ? grid[r][c] : null;
                if (tile !== null) {
                    if (runStart === -1) runStart = c;
                } else {
                    if (runStart !== -1) {
                        let runLen = c - runStart;
                        if (runLen >= 3) {
                            // Extract run letters and cells
                            let runCells = [];
                            let runLetters = "";
                            for (let rc = runStart; rc < c; rc++) {
                                runCells.push({ r: r, c: rc });
                                runLetters += grid[r][rc].letter;
                            }
                            // Find dictionary words of length 3..WORD_LEN_MAX that appear as contiguous substring
                            // Per run, take the LONGEST match (ties: leftmost in the run's reading direction)
                            let bestRunMatch = null; // {word, startIdx, length}
                            
                            // Check all substrings
                            for (let subLen = Math.min(WORD_LEN_MAX, runLen); subLen >= 3; subLen--) {
                                let foundMatchInThisLen = false;
                                let bestSubMatch = null;
                                for (let i = 0; i <= runLen - subLen; i++) {
                                    let subWord = runLetters.substr(i, subLen);
                                    if (dict.has(subWord)) {
                                        bestSubMatch = { word: subWord, startIdx: i, length: subLen };
                                        foundMatchInThisLen = true;
                                        break; // leftmost for this length
                                    }
                                }
                                if (foundMatchInThisLen) {
                                    bestRunMatch = bestSubMatch;
                                    break; // longest length
                                }
                            }

                            if (bestRunMatch) {
                                let matchCells = [];
                                for (let k = 0; k < bestRunMatch.length; k++) {
                                    matchCells.push(runCells[bestRunMatch.startIdx + k]);
                                }
                                let len = bestRunMatch.word.length;
                                let points = len * len * 10 * 1; // chain=1 for scan
                                candidates.push({
                                    word: bestRunMatch.word,
                                    cells: matchCells,
                                    points: points,
                                    type: 'row',
                                    r: r,
                                    c: runStart + bestRunMatch.startIdx
                                });
                            }
                        }
                        runStart = -1;
                    }
                }
            }
        }

        // 2. Scan columns (bottom-to-top)
        // Prompt: "every row left-to-right and every column bottom-to-top. In each maximal contiguous run of tiles (length >= 3)..."
        for (let c = 0; c < COLS; c++) {
            let runStart = -1; // row index where run starts (bottom-to-top means higher row index down to lower row index, or we can iterate r from ROWS-1 down to 0)
            // Let's trace from bottom (r = ROWS - 1) up to top (r = 0)
            let runCells = [];
            let runLetters = "";
            for (let r = ROWS - 1; r >= -1; r--) {
                let tile = (r >= 0) ? grid[r][c] : null;
                if (tile !== null) {
                    runCells.push({ r: r, c: c });
                    runLetters += tile.letter;
                } else {
                    if (runCells.length >= 3) {
                        let runLen = runCells.length;
                        let bestRunMatch = null;
                        for (let subLen = Math.min(WORD_LEN_MAX, runLen); subLen >= 3; subLen--) {
                            let foundMatchInThisLen = false;
                            let bestSubMatch = null;
                            for (let i = 0; i <= runLen - subLen; i++) {
                                let subWord = runLetters.substr(i, subLen);
                                if (dict.has(subWord)) {
                                    bestSubMatch = { word: subWord, startIdx: i, length: subLen };
                                    foundMatchInThisLen = true;
                                    break;
                                }
                            }
                            if (foundMatchInThisLen) {
                                bestRunMatch = bestSubMatch;
                                break;
                            }
                        }

                        if (bestRunMatch) {
                            let matchCells = [];
                            for (let k = 0; k < bestRunMatch.length; k++) {
                                matchCells.push(runCells[bestRunMatch.startIdx + k]);
                            }
                            let len = bestRunMatch.word.length;
                            let points = len * len * 10 * 1;
                            // For column, r is the bottommost cell of the match (since we iterate bottom-to-top)
                            candidates.push({
                                word: bestRunMatch.word,
                                cells: matchCells,
                                points: points,
                                type: 'col',
                                r: matchCells[0].r, // topmost or bottommost? Let's check tie-breaker rule
                                c: c
                            });
                        }
                    }
                    runCells = [];
                    runLetters = "";
                }
            }
        }

        if (candidates.length === 0) return null;

        // Sort candidates by rules:
        // "the best word wins: longest length, then a row word beats a column word, then topmost row, then leftmost column."
        candidates.sort((a, b) => {
            // 1. Longest length (descending)
            if (b.word.length !== a.word.length) {
                return b.word.length - a.word.length;
            }
            // 2. Row word beats column word ('row' before 'col')
            if (a.type !== b.type) {
                return a.type === 'row' ? -1 : 1;
            }
            // 3. Topmost row (smallest r)
            if (a.r !== b.r) {
                return a.r - b.r;
            }
            // 4. Leftmost column (smallest c)
            return a.c - b.c;
        });

        let best = candidates[0];
        return {
            word: best.word,
            cells: best.cells,
            points: best.points
        };
    }

    function resolve(state) {
        let match = scan(state);
        if (match) {
            // Calculate points with current chain
            let len = match.word.length;
            let points = len * len * 10 * state.chain;
            state.score += points;
            state.wordsFound.push(match.word);
            if (match.word.length > state.bestWord.length || (match.word.length === state.bestWord.length && state.bestWord === '')) {
                state.bestWord = match.word;
            }
            // Mark tiles popped=true
            match.cells.forEach(cell => {
                if (state.grid[cell.r][cell.c]) {
                    state.grid[cell.r][cell.c].popped = true;
                }
            });
            state.lastPop = {
                word: match.word,
                points: points,
                chain: state.chain,
                cells: match.cells
            };
            state.banner = match.word + "! +" + points;
            state.phase = 'flash';
            state.flashTimer = 0;
        } else {
            // No word found
            state.phase = 'fall';
            spawnFalling(state);
        }
    }

    function advance(state) {
        // Remove currently flashed (popped=true) tiles, settle every column (tiles fall to fill gaps), then scan again
        let grid = state.grid;
        for (let c = 0; c < COLS; c++) {
            let newColTiles = [];
            for (let r = 0; r < ROWS; r++) {
                let tile = grid[r][c];
                if (tile !== null && !tile.popped) {
                    newColTiles.push(tile);
                }
            }
            // Pad with null at top (indices 0 .. ROWS - newColTiles.length - 1)
            let colArr = Array(ROWS).fill(null);
            let startRow = ROWS - newColTiles.length;
            for (let i = 0; i < newColTiles.length; i++) {
                colArr[startRow + i] = newColTiles[i];
            }
            for (let r = 0; r < ROWS; r++) {
                grid[r][c] = colArr[r];
            }
        }

        // Increment chain for next scan step
        state.chain++;
        state.banner = null;

        // Scan again
        let match = scan(state);
        if (match) {
            let len = match.word.length;
            let points = len * len * 10 * state.chain;
            state.score += points;
            state.wordsFound.push(match.word);
            if (match.word.length > state.bestWord.length || (match.word.length === state.bestWord.length && state.bestWord === '')) {
                state.bestWord = match.word;
            }
            match.cells.forEach(cell => {
                if (state.grid[cell.r][cell.c]) {
                    state.grid[cell.r][cell.c].popped = true;
                }
            });
            state.lastPop = {
                word: match.word,
                points: points,
                chain: state.chain,
                cells: match.cells
            };
            state.banner = match.word + "! +" + points;
            state.phase = 'flash';
            state.flashTimer = 0;
        } else {
            // End resolution, chain display stays at last chain count, spawn next falling tile
            state.phase = 'fall';
            spawnFalling(state);
        }
    }

    function clone(state) {
        return JSON.parse(JSON.stringify(state));
    }

    // Attach to SPELLDROP.WORLD
    SPELLDROP.WORLD = {
        create,
        move,
        tick,
        hardDrop,
        advance,
        scan,
        clone,
        columnHeight,
        landingRow
    };
})();
