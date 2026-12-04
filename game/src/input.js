SPELLDROP.INPUT = {
    keys: {},
    mouse: { x: 0, y: 0, clicked: false },
    
    init() {
        window.addEventListener('keydown', e => this.keys[e.key] = true);
        window.addEventListener('keyup', e => this.keys[e.key] = false);
        window.addEventListener('mousedown', e => {
            this.mouse.clicked = true;
            this.mouse.x = e.clientX;
            this.mouse.y = e.clientY;
        });
    },

    isDown(key) { return !!this.keys[key]; },
    
    checkButtons(buttons) {
        if (!this.mouse.clicked) return null;
        for (const btn of buttons) {
            if (this.mouse.x >= btn.x && this.mouse.x <= btn.x + btn.w &&
                this.mouse.y >= btn.y && this.mouse.y <= btn.y + btn.h) {
                this.mouse.clicked = false;
                return btn.text;
            }
        }
        this.mouse.clicked = false;
        return null;
    }
};
