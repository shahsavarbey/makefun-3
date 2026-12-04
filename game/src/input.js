SPELLDROP.INPUT = {
    keys: new Set(),
    pressed: new Set(),
    mouse: { x: 0, y: 0 },
    click: null,

    init(canvas) {
        window.addEventListener('keydown', e => {
            if (!this.keys.has(e.key)) this.pressed.add(e.key);
            this.keys.add(e.key);
        });
        window.addEventListener('keyup', e => this.keys.delete(e.key));
        
        canvas.addEventListener('mousemove', e => {
            const rect = canvas.getBoundingClientRect();
            this.mouse.x = e.clientX - rect.left;
            this.mouse.y = e.clientY - rect.top;
        });
        canvas.addEventListener('mousedown', e => {
            const rect = canvas.getBoundingClientRect();
            this.click = { x: e.clientX - rect.left, y: e.clientY - rect.top };
        });
    },

    isDown(key) { return this.keys.has(key); },

    wasPressed(key) {
        if (this.pressed.has(key)) {
            this.pressed.delete(key);
            return true;
        }
        return false;
    },

    consumeClick() {
        const c = this.click;
        this.click = null;
        return c;
    }
};
