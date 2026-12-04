import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const scriptDir = fileURLToPath(new URL('.', import.meta.url));

try {
    if (!fs.existsSync(out)) {
        fs.mkdirSync(out, { recursive: true });
    }

    // Copy and fix permissions
    const copyAndFix = (src, dest) => {
        if (!fs.existsSync(dest)) {
            fs.mkdirSync(dest, { recursive: true, mode: 0o755 });
        }
        for (const entry of fs.readdirSync(src)) {
            const s = path.join(src, entry);
            const d = path.join(dest, entry);
            const stat = fs.lstatSync(s);
            if (stat.isDirectory()) {
                copyAndFix(s, d);
            } else {
                fs.copyFileSync(s, d);
                fs.chmodSync(d, 0o644);
            }
        }
        fs.chmodSync(dest, 0o755);
    };

    copyAndFix(path.join(scriptDir, 'game'), path.join(out, 'game'));
    copyAndFix(path.join(scriptDir, 'screenshots'), path.join(out, 'screenshots'));

    const dossier = buildDossier(out, {
        text_max_bytes: 163840,
        screenshots: { max: 4, max_bytes: 262144 },
        game_max_files: 993,
        game_max_bytes: 50331648,
        game_path_max_bytes: 1000
    });

    fs.writeFileSync(path.join(out, 'dossier.json'), dossier);
    console.log('Successfully wrote dossier.json');
} catch (err) {
    console.error(err.message);
    process.exit(1);
}
