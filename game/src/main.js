SPELLDROP.MAIN = {
    screen: 'title',
    paused: false,
    lastTime: 0,

    init() {
        const canvas = document.getElementById('gameCanvas');
        const ctx = canvas.getContext('2d');
        SPELLDROP.RENDER.init(ctx);
        SPELLDROP.INPUT.init(canvas);

        const params = new URLSearchParams(window.location.search);
        if (params.has('shot')) {
            SPELLDROP.SHOTS.setup(params.get('shot'), parseInt(params.get('seed') || '12345'));
            this.draw();
        } else {
            this.lastTime = performance.now();
            requestAnimationFrame(ts => this.loop(ts));
        }
    },

    loop(ts) {
        let dt = Math.min(ts - this.lastTime, 100);
        this.lastTime = ts;
        this.update(dt);
        this.draw();
        requestAnimationFrame(ts => this.loop(ts));
    },

    update(dt) {
        if (this.screen === 'title') {
            const click = SPELLDROP.INPUT.consumeClick();
            let clickedPlay = false;
            if (click) {
                for (const b of SPELLDROP.RENDER.buttons) {
                    if (click.x >= b.x && click.x <= b.x + b.w && click.y >= b.y && click.y <= b.y + b.h) {
                        clickedPlay = true; break;
                    }
                }
            }
            if (clickedPlay || SPELLDROP.INPUT.wasPressed('Enter')) {
                this.state = SPELLDROP.WORLD.create((Date.now() % 100000) | 0);
                this.screen = 'play';
            }
        } else if (this.screen === 'play') {
            if (SPELLDROP.INPUT.wasPressed('p')) this.paused = !this.paused;
            if (this.paused) return;

            if (SPELLDROP.INPUT.wasPressed('ArrowLeft')) SPELLDROP.WORLD.move(this.state, -1);
            if (SPELLDROP.INPUT.wasPressed('ArrowRight')) SPELLDROP.WORLD.move(this.state, 1);
            
            // Mouse control for column
            const { X, TILE_SIZE } = SPELLDROP.SPELLDROP.WELL;
            if (this.state.falling) {
                let col = Math.floor((SPELLDROP.INPUT.mouse.x - X) / TILE_SIZE);
                if (col >= 0 && col < SPELLDROP.SPELLDROP.WELL.COLS && col !== this.state.falling.col) {
                    this.state.falling.col = col;
                }
            }

            let dtToTick = SPELLDROP.INPUT.isDown('ArrowDown') ? dt * 14 : dt;
            SPELLDROP.WORLD.tick(this.state, dtToTick);

            const click = SPELLDROP.INPUT.consumeClick();
            if (SPELLDROP.INPUT.wasPressed(' ') || click) SPELLDROP.WORLD.hardDrop(this.state);
            
            if (this.state.over) this.screen = 'over';
        } else if (this.screen === 'over') {
            const click = SPELLDROP.INPUT.consumeClick();
            let clickedAgain = false;
            if (click) {
                for (const b of SPELLDROP.RENDER.buttons) {
                    if (click.x >= b.x && click.x <= b.x + b.w && click.y >= b.y && click.y <= b.y + b.h) {
                        clickedAgain = true; break;
                    }
                }
            }
            if (clickedAgain || SPELLDROP.INPUT.wasPressed('Enter')) {
                this.state = SPELLDROP.WORLD.create((Date.now() % 100000) | 0);
                this.screen = 'play';
            }
        }
    },

    draw() {
        if (this.screen === 'title') SPELLDROP.RENDER.renderTitleScreen();
        else if (this.screen === 'play') SPELLDROP.RENDER.renderPlayScreen(this.state);
        else if (this.screen === 'over') SPELLDROP.RENDER.renderGameOverScreen(this.state);
    }
};

window.onload = () => SPELLDROP.MAIN.init();
