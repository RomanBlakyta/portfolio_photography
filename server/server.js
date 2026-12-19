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

// Заголовки безпеки для всіх відповідей (додаткове завдання). CSP
// дозволяє скрипти лише з сайту та unpkg (Vue з SRI), стилі й шрифти
// Google Fonts, фото з сайту та https-адрес і забороняє вбудовувати
// сторінку у фрейми інших сайтів (frame-ancestors 'none')
const CONTENT_SECURITY_POLICY = [
    "default-src 'self'",
    "script-src 'self' https://unpkg.com",
    "style-src 'self' https://fonts.googleapis.com",
    'font-src https://fonts.gstatic.com',
    "img-src 'self' https:",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
].join('; ');

const SECURITY_HEADERS = {
    'Content-Security-Policy': CONTENT_SECURITY_POLICY,
    'Referrer-Policy': 'no-referrer',
    'X-Content-Type-Options': 'nosniff',
};

// Лише для перевірки клієнта: DEMO_DELAY затримує відповіді API (у мс),
// DEMO_STATUS змушує API відповідати вказаним кодом помилки
const DEMO_DELAY = Number(process.env.DEMO_DELAY) || 0;
const DEMO_STATUS = Number(process.env.DEMO_STATUS) || 0;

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
        ...SECURITY_HEADERS,
        'Content-Type': 'application/json; charset=utf-8',
    });
    res.end(JSON.stringify(data));
}

// Ендпоінти API: GET /api/works – усі роботи,
// GET /api/works/:id – одна робота або 404 з JSON-повідомленням
function handleApi(pathname, res) {
    if (DEMO_STATUS) {
        sendJson(res, DEMO_STATUS, { error: 'Штучна помилка сервера' });
        return;
    }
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
        res.writeHead(200, { ...SECURITY_HEADERS, 'Content-Type': type });
        res.end(content);
    });
}

const server = http.createServer((req, res) => {
    const { pathname } = new URL(req.url, `http://${req.headers.host}`);
    if (req.method !== 'GET' && req.method !== 'HEAD') {
        sendJson(res, 405, { error: 'Сервер приймає лише GET-запити' });
        return;
    }
    if (pathname.startsWith('/api/')) {
        setTimeout(() => handleApi(pathname, res), DEMO_DELAY);
    } else {
        serveStatic(pathname, res);
    }
});

server.listen(PORT, () => {
    console.log(`Сервер запущено на http://localhost:${PORT}`);
    if (DEMO_DELAY || DEMO_STATUS) {
        console.log(`Режим перевірки: затримка ${DEMO_DELAY} мс, ` +
            `код відповіді API ${DEMO_STATUS || 'звичайний'}`);
    }
});