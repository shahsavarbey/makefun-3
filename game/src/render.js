SPELLDROP.RENDER = {
    buttons: [],
    
    init(ctx) {
        this.ctx = ctx;
    },

    drawTile(x, y, letter, color = SPELLDROP.SPELLDROP.COLORS.TILE) {
        const { TILE_SIZE } = SPELLDROP.SPELLDROP.WELL;
        this.ctx.fillStyle = color;
        this.ctx.beginPath();
        this.ctx.roundRect(x + 2, y + 2, TILE_SIZE - 4, TILE_SIZE - 4, 8);
        this.ctx.fill();
        this.ctx.fillStyle = "#000";
        this.ctx.font = "bold 24px sans-serif";
        this.ctx.textAlign = "center";
        this.ctx.textBaseline = "middle";
        this.ctx.fillText(letter, x + TILE_SIZE / 2, y + TILE_SIZE / 2);
    },

    drawWell() {
        const { X, Y, ROWS, COLS, TILE_SIZE } = SPELLDROP.SPELLDROP.WELL;
        this.ctx.strokeStyle = "#444";
        this.ctx.lineWidth = 2;
        this.ctx.strokeRect(X, Y, COLS * TILE_SIZE, ROWS * TILE_SIZE);
    },

    drawButton(x, y, w, h, label) {
        this.ctx.fillStyle = SPELLDROP.SPELLDROP.COLORS.ACCENT;
        this.ctx.fillRect(x, y, w, h);
        this.ctx.fillStyle = "#FFF";
        this.ctx.font = "bold 24px sans-serif";
        this.ctx.textAlign = "center";
        this.ctx.textBaseline = "middle";
        this.ctx.fillText(label, x + w / 2, y + h / 2);
        this.buttons.push({x, y, w, h, text: label});
    },

    renderTitleScreen() {
        this.buttons = [];
        const { CANVAS, COLORS } = SPELLDROP.SPELLDROP;
        this.ctx.fillStyle = COLORS.BG;
        this.ctx.fillRect(0, 0, CANVAS.WIDTH, CANVAS.HEIGHT);
        
        this.ctx.fillStyle = COLORS.TILE;
        this.ctx.font = "bold 64px sans-serif";
        this.ctx.textAlign = "center";
        this.ctx.fillText("SPELLDROP", 480, 108);
        this.ctx.fillStyle = COLORS.ACCENT;
        this.ctx.fillRect(330, 126, 300, 8);
        
        this.ctx.fillStyle = COLORS.TILE;
        this.ctx.font = "24px sans-serif";
        this.ctx.fillText("Drop letters. Stack them. Let the pile spell.", 480, 172);

        this.ctx.font = "20px sans-serif";
        this.ctx.textAlign = "left";
        const rules = [
            "ARROWS OR MOUSE — AIM THE FALLING LETTER",
            "SPACE OR CLICK — DROP IT INTO THE WELL",
            "WORDS ACROSS AND UP POP FOR POINTS",
            "LONGER WORDS AND CHAINS SCORE MORE",
            "IF THE PILE PASSES THE RIM, IT TOPPLES"
        ];
        rules.forEach((line, i) => this.ctx.fillText(line, 288, 224 + i * 32));

        this.drawButton(380, 396, 200, 54, "PLAY");

        this.ctx.textAlign = "center";
        this.ctx.fillStyle = COLORS.GOLD;
        this.ctx.font = "bold 20px sans-serif";
        this.ctx.fillText("CAT! +90", 480, 470);
        this.drawTile(480 - 70, 478, "C");
        this.drawTile(480 - 70 + 50, 478, "A");
        this.drawTile(480 - 70 + 100, 478, "T");
    },

    renderPlayScreen(state) {
        const { CANVAS, COLORS, WELL } = SPELLDROP.SPELLDROP;
        this.ctx.fillStyle = COLORS.BG;
        this.ctx.fillRect(0, 0, CANVAS.WIDTH, CANVAS.HEIGHT);
        this.drawWell();
        
        // HUD Left
        this.ctx.fillStyle = COLORS.TILE;
        this.ctx.textAlign = "left";
        this.ctx.font = "20px sans-serif";
        this.ctx.fillText("SCORE", 28, 80);
        this.ctx.font = "bold 30px sans-serif";
        this.ctx.fillStyle = COLORS.GOLD;
        this.ctx.fillText(state.score.toString(), 28, 110);
        this.ctx.fillStyle = COLORS.TILE;
        this.ctx.font = "20px sans-serif";
        this.ctx.fillText(`WORDS ${state.wordsFound.length}`, 28, 150);
        this.ctx.fillText(`BEST ${state.bestWord}`, 28, 180);
        this.ctx.fillText(`LEVEL ${state.level}`, 28, 210);

        // HUD Right
        this.ctx.textAlign = "center";
        this.ctx.fillStyle = COLORS.TILE;
        this.ctx.fillText("NEXT", 880, 80);
        this.drawTile(880 - 25, 95, state.nextLetter);
        if (state.chain > 1) {
            this.ctx.fillStyle = COLORS.GOLD;
            this.ctx.fillText(`CHAIN x${state.chain}`, 880, 175);
        }

        // Rim
        this.ctx.strokeStyle = COLORS.ACCENT;
        this.ctx.setLineDash([10, 5]);
        this.ctx.lineWidth = 4;
        this.ctx.strokeRect(WELL.X, WELL.Y, WELL.COLS * WELL.TILE_SIZE, WELL.TILE_SIZE);
        this.ctx.setLineDash([]);

        // Falling + ghost (simplified for render structure)
        if (state.falling) {
            // Move falling letter inside the well to avoid overlap
            const fallingY = (state.falling.row !== undefined) 
                ? (WELL.Y + state.falling.row * WELL.TILE_SIZE)
                : (WELL.Y - WELL.TILE_SIZE);
            this.drawTile(WELL.X + state.falling.col * WELL.TILE_SIZE, fallingY, state.falling.letter);
            this.ctx.fillStyle = "rgba(255,255,255,0.1)";
            this.ctx.fillRect(WELL.X + state.falling.col * WELL.TILE_SIZE + 4, WELL.Y + 4, WELL.TILE_SIZE - 8, WELL.ROWS * WELL.TILE_SIZE - 8);
        }

        // Grid
        state.grid.forEach((row, r) => row.forEach((tile, c) => {
            if (tile) this.drawTile(WELL.X + c * WELL.TILE_SIZE, WELL.Y + r * WELL.TILE_SIZE, tile.letter, tile.popped ? COLORS.GOLD : COLORS.TILE);
        }));

        if (state.banner) {
            this.ctx.fillStyle = COLORS.GOLD;
            this.ctx.font = "bold 34px sans-serif";
            this.ctx.textAlign = "center";
            this.ctx.fillText(state.banner, 480, 44);
        }
    },

    renderGameOverScreen(state) {
        this.buttons = [];
        const { CANVAS, COLORS } = SPELLDROP.SPELLDROP;
        this.ctx.fillStyle = COLORS.BG;
        this.ctx.fillRect(0, 0, CANVAS.WIDTH, CANVAS.HEIGHT);
        
        this.ctx.fillStyle = COLORS.TILE;
        this.ctx.textAlign = "center";
        this.ctx.font = "bold 44px sans-serif";
        this.ctx.fillText("THE PILE TOPPLED", 480, 148);
        
        this.ctx.fillStyle = COLORS.GOLD;
        this.ctx.font = "30px sans-serif";
        this.ctx.fillText(`SCORE ${state.score}`, 480, 208);
        
        this.ctx.fillStyle = COLORS.TILE;
        this.ctx.font = "22px sans-serif";
        this.ctx.fillText(`WORDS FOUND: ${state.wordsFound.length}`, 480, 258);
        this.ctx.fillText(state.wordsFound.join(" · "), 480, 292);
        this.ctx.fillText(`BEST WORD: ${state.bestWord}`, 480, 336);
        
        this.drawButton(360, 388, 240, 56, "PLAY AGAIN");
    }
};
