// Найпростіший сервер портфоліо на модулі http (практикум 14):
// віддає JSON-дані робіт через /api/works і роздає статичні файли сайту
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 3000;
// Корінь сайту – тека проєкту на рівень вище за server/
const ROOT = path.join(__dirname, '..');
const works = require('./data/works.json');

// Практикум 15: віддаємо лише файли сайту. Службові теки (.git, .idea)
// і код самого сервера (server/) через браузер недоступні
const PUBLIC_FILES = ['index.html', 'script.js'];
const PUBLIC_DIRS = ['css', 'assets'];

function isPublic(relativePath) {
    const [firstPart] = relativePath.split(path.sep);
    return PUBLIC_FILES.includes(relativePath)
        || PUBLIC_DIRS.includes(firstPart);
}

const MIME_TYPES = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.webp': 'image/webp',
    '.svg': 'image/svg+xml',
    '.ico': 'image/x-icon',
};

function sendJson(res, status, data) {
    res.writeHead(status, {
        'Content-Type': 'application/json; charset=utf-8',
        'X-Content-Type-Options': 'nosniff',
    });
    res.end(JSON.stringify(data));
}

// Ендпоінти API: GET /api/works – усі роботи,
// GET /api/works/:id – одна робота або 404 з JSON-повідомленням
function handleApi(pathname, res) {
    if (pathname === '/api/works') {
        sendJson(res, 200, works);
        return;
    }
    const match = pathname.match(/^\/api\/works\/([^/]+)$/);
    if (match) {
        const work = works.find(item => String(item.id) === match[1]);
        if (work) {
            sendJson(res, 200, work);
        } else {
            sendJson(res, 404, {
                error: `Роботу з id ${match[1]} не знайдено`,
            });
        }
        return;
    }
    sendJson(res, 404, { error: 'Такого ендпоінта немає' });
}

// Роздача статичних файлів (HTML, CSS, JS, фото) з кореня сайту
function serveStatic(pathname, res) {
    const fileName = pathname === '/' ? 'index.html' : pathname;
    const filePath = path.join(ROOT, fileName);
    // Не випускаємо запит за межі теки сайту (захист від «../») і не
    // віддаємо нічого, крім публічних файлів
    const relativePath = path.relative(ROOT, filePath);
    if (relativePath.startsWith('..') || !isPublic(relativePath)) {
        sendJson(res, 404, { error: 'Файл не знайдено' });
        return;
    }
    fs.readFile(filePath, (error, content) => {
        if (error) {
            sendJson(res, 404, { error: 'Файл не знайдено' });
            return;
        }
        const ext = path.extname(filePath).toLowerCase();
        const type = MIME_TYPES[ext] || 'application/octet-stream';
        res.writeHead(200, {
            'Content-Type': type,
            'X-Content-Type-Options': 'nosniff',
        });
        res.end(content);
    });
}

const server = http.createServer((req, res) => {
    const { pathname } = new URL(req.url, `http://${req.headers.host}`);
    if (req.method !== 'GET') {
        sendJson(res, 405, { error: 'Сервер приймає лише GET-запити' });
        return;
    }
    if (pathname.startsWith('/api/')) {
        handleApi(pathname, res);
    } else {
        serveStatic(pathname, res);
    }
});

server.listen(PORT, () => {
    console.log(`Сервер запущено на http://localhost:${PORT}`);
});