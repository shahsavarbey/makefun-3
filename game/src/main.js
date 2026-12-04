SPELLDROP.MAIN = {
    screen: 'title', // title, play, over
    
    init() {
        const canvas = document.getElementById('gameCanvas');
        this.ctx = canvas.getContext('2d');
        SPELLDROP.RENDER.init(this.ctx);
        SPELLDROP.INPUT.init();

        const params = new URLSearchParams(window.location.search);
        if (params.has('shot')) {
            SPELLDROP.SHOTS.setup(params.get('shot'), parseInt(params.get('seed') || '12345'));
            this.draw();
        } else {
            requestAnimationFrame(() => this.loop());
        }
    },

    loop() {
        this.update();
        this.draw();
        requestAnimationFrame(() => this.loop());
    },

    update() {
        if (this.screen === 'title') {
            const action = SPELLDROP.INPUT.checkButtons(SPELLDROP.RENDER.buttons);
            if (action === 'PLAY' || SPELLDROP.INPUT.isDown('Enter')) this.screen = 'play';
        } else if (this.screen === 'play') {
            if (SPELLDROP.INPUT.isDown('p')) this.screen = 'pause';
        } else if (this.screen === 'over') {
            const action = SPELLDROP.INPUT.checkButtons(SPELLDROP.RENDER.buttons);
            if (action === 'PLAY AGAIN' || SPELLDROP.INPUT.isDown('Enter')) this.screen = 'play';
        }
    },

    draw() {
        if (this.screen === 'title') SPELLDROP.RENDER.renderTitleScreen();
        else if (this.screen === 'play') SPELLDROP.RENDER.renderPlayScreen(this.state || {});
        else if (this.screen === 'over') SPELLDROP.RENDER.renderGameOverScreen(this.state || { score: this.score || 0, wordsFound: [], bestWord: "" });
    }
};

window.onload = () => SPELLDROP.MAIN.init();
