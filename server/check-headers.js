// Автоматична перевірка сервера (додаткове завдання): кожна відповідь
// має містити заголовки безпеки, публічні файли – відкриватися (200),
// а службові файли й код сервера – бути недоступними (404).
// Запуск: у теці server спершу npm start, потім у другому терміналі
// npm run check
const http = require('http');

const BASE_URL = 'http://localhost:3000';

const REQUIRED_HEADERS = {
    'content-security-policy': value =>
        value.includes("frame-ancestors 'none'")
        && !value.includes('unsafe-eval')
        && !value.includes('unsafe-inline'),
    'referrer-policy': value => value === 'no-referrer',
    'x-content-type-options': value => value === 'nosniff',
};

const CHECKS = [
    { path: '/', status: 200 },
    { path: '/script.js', status: 200 },
    { path: '/css/style.css', status: 200 },
    { path: '/assets/img/house.png', status: 200 },
    { path: '/api/works', status: 200 },
    { path: '/api/works/99', status: 404 },
    { path: '/.git/config', status: 404 },
    { path: '/.idea/workspace.xml', status: 404 },
    { path: '/server/server.js', status: 404 },
    { path: '/server/data/works.json', status: 404 },
    { path: '/css/../server/server.js', status: 404 },
];

function get(path) {
    return new Promise((resolve, reject) => {
        http.get(BASE_URL + path, response => {
            response.resume();
            resolve(response);
        }).on('error', reject);
    });
}

async function main() {
    let failed = 0;
    for (const check of CHECKS) {
        const response = await get(check.path);
        const problems = [];
        if (response.statusCode !== check.status) {
            problems.push(`статус ${response.statusCode}, ` +
                `очікувався ${check.status}`);
        }
        for (const [name, isValid] of Object.entries(REQUIRED_HEADERS)) {
            const value = response.headers[name];
            if (!value || !isValid(value)) {
                problems.push(`${name}: ${value || 'немає'}`);
            }
        }
        if (problems.length > 0) {
            failed += 1;
            console.log(`✗ ${check.path} – ${problems.join('; ')}`);
        } else {
            console.log(`✓ ${check.path} – ${response.statusCode}, ` +
                'заголовки на місці');
        }
    }
    console.log(failed > 0
        ? `Не пройдено перевірок: ${failed} з ${CHECKS.length}`
        : `Усі ${CHECKS.length} перевірок пройдено`);
    process.exitCode = failed > 0 ? 1 : 0;
}

main().catch(error => {
    console.error(`Сервер недоступний (${error.message}). ` +
        'Спершу запустіть npm start.');
    process.exitCode = 1;
});