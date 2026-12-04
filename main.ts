import fs from 'node:fs';
import path from 'node:path';
import { buildDossier } from './vendor/makefun-game.ts';

const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

try {
    if (fs.existsSync(out)) fs.rmSync(out, { recursive: true });
    fs.mkdirSync(out, { recursive: true });
    
    // Copy game/
    const copyDir = (src, dest) => {
        fs.mkdirSync(dest, { recursive: true });
        for (const entry of fs.readdirSync(src)) {
            const s = path.join(src, entry);
            const d = path.join(dest, entry);
            if (fs.lstatSync(s).isDirectory()) copyDir(s, d);
            else fs.copyFileSync(s, d);
        }
    };
    copyDir('game', path.join(out, 'game'));
    copyDir('screenshots', path.join(out, 'screenshots'));

    const dossier = buildDossier(process.cwd(), {
        text_max_bytes: 163840,
        screenshots: { max: 4, max_bytes: 262144 },
        game_max_files: 993,
        game_max_bytes: 50331648,
        game_path_max_bytes: 1000
    });
    
    fs.writeFileSync(path.join(out, 'dossier.json'), JSON.stringify(dossier, null, 2));
    console.log('Successfully wrote dossier.json');
} catch (err) {
    console.error(err.message);
    process.exit(1);
}
