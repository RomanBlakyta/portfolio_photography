// Фреймворк: Vue 3 (практикум 10). Обрано Vue, бо він підключається
// одним тегом script без Babel. Додаткове завдання: шаблони замінено
// на render-функції h(), тому достатньо runtime-збірки Vue без
// компілятора шаблонів – вона не створює код із рядків під час роботи
// і працює під Content-Security-Policy без 'unsafe-eval'.
console.log('script.js підключено');

// Власний сервер (практикум 14): сторінку й API віддає один Node-сервер,
// тому достатньо відносної адреси без домену й порту
const API_URL = '/api/works';

const CURRENT_YEAR = 2026;

const STORAGE_KEY = 'portfolioWorks';

// Початкові роботи: потрапляють у сховище лише під час першого запуску
const DEFAULT_WORKS = [
    {
        id: 1,
        title: 'Львівська вулиця',
        year: 2025,
        category: 'вулична',
        imageUrl: 'assets/img/street.png',
        description: 'Вулиця старого Львова з жовтим трамваєм',
    },
    {
        id: 2,
        title: 'Провулок',
        year: 2024,
        category: 'вулична',
        imageUrl: 'assets/img/clock.png',
        description: 'Вузький провулок з годинником і аркою',
    },
    {
        id: 3,
        title: 'Будинок',
        year: 2023,
        category: 'архітектура',
        imageUrl: 'assets/img/house.png',
        description: 'Фасад будинку з ліпниною та балконом',
    },
    {
        id: 4,
        title: 'Цвинтар',
        year: 2022,
        category: 'архітектура',
        imageUrl: 'assets/img/cemetry.png',
        description: 'Надгробок зі скульптурою серед дерев',
    },
    {
        id: 5,
        title: 'Магія чисел',
        year: 2021,
        category: 'вулична',
        imageUrl: 'assets/img/numbers.png',
        description: 'Вхід до бару з цифрами 69 на вивісці',
    },
    {
        id: 6,
        title: 'Дзвіниця',
        year: 2024,
        category: 'архітектура',
        imageUrl: 'assets/img/cathedral.png',
        description: 'Дзвіниця із зеленим куполом на тлі хмар',
    },
];

// Зберігає масив робіт у localStorage як JSON-рядок
function saveToLocalStorage(items) {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch (error) {
        console.error('Не вдалося зберегти в localStorage:', error);
    }
}

// Читає роботи з localStorage; якщо даних немає або вони пошкоджені,
// повертає порожній масив
function loadFromLocalStorage() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        return raw ? JSON.parse(raw) : [];
    } catch (error) {
        console.error('Пошкоджені дані в localStorage:', error);
        return [];
    }
}

// Роботи для першого показу: збережені в localStorage або початкові
function loadInitialWorks() {
    const saved = loadFromLocalStorage();
    if (saved.length > 0) {
        return saved;
    }
    return DEFAULT_WORKS.map(work => ({ ...work }));
}

const DB_NAME = 'PortfolioDB';
const DB_VERSION = 1;
const STORE_NAME = 'works';
const MIGRATED_KEY = 'portfolioWorksMigrated';

let dbPromise = null;

// Відкриває базу PortfolioDB версії 1. Під час першого відкриття
// onupgradeneeded створює сховище works з ключем id. З’єднання
// зберігається в dbPromise, щоб не відкривати базу для кожної операції
function openDB() {
    if (!dbPromise) {
        dbPromise = new Promise((resolve, reject) => {
            const request = indexedDB.open(DB_NAME, DB_VERSION);
            request.onupgradeneeded = event => {
                const db = event.target.result;
                if (!db.objectStoreNames.contains(STORE_NAME)) {
                    db.createObjectStore(STORE_NAME, { keyPath: 'id' });
                }
            };
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }
    return dbPromise;
}

// Додає нову роботу або оновлює наявну з тим самим id:
// put() у транзакції readwrite
async function addItem(item) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put(item);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
    });
}

// Повертає всі роботи зі сховища works (транзакція readonly)
async function getAllItems() {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const request = tx.objectStore(STORE_NAME).getAll();
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

// Видаляє роботу з указаним id (транзакція readwrite)
async function deleteItem(id) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).delete(id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
    });
}

// Одноразова міграція: якщо сховище works порожнє, переносить у нього
// роботи з localStorage (або початкові, якщо там нічого немає) і ставить
// прапорець, щоб не повторювати перенесення при наступних запусках
async function migrateFromLocalStorage() {
    if (localStorage.getItem(MIGRATED_KEY) === 'true') {
        return;
    }
    const stored = await getAllItems();
    if (stored.length === 0) {
        const saved = loadFromLocalStorage();
        const source = saved.length > 0 ? saved : DEFAULT_WORKS;
        for (const work of source) {
            await addItem(work);
        }
        const what = saved.length > 0
            ? 'робіт з localStorage' : 'початкових робіт';
        console.log(`IndexedDB: перенесено ${what} – ${source.length}`);
    }
    localStorage.setItem(MIGRATED_KEY, 'true');
}

// Виводить у консоль роботи заданої категорії і повертає їх кількість
function printWorksByCategory(list, category) {
    console.log(`Роботи категорії «${category}»:`);
    let count = 0;
    for (const work of list) {
        if (work.category === category) {
            count++;
            console.log(`${count}. ${work.title} (${work.year})`);
        }
    }
    console.log(`Усього: ${count} з ${list.length} робіт`);
    return count;
}

// Позначає кожну роботу як архівну (старшу 3 років) або актуальну
function markOldWorks(list) {
    console.log('Вік робіт:');
    for (const work of list) {
        const age = CURRENT_YEAR - work.year;
        let label;
        if (age > 3) {
            label = 'архівна, старша 3 років';
        } else {
            label = 'актуальна';
        }
        console.log(`${work.title} (${work.year}) – ${age} р. – ${label}`);
    }
}

// Повертає true, якщо роботі не більше 2 років
const isRecent = year => (CURRENT_YEAR - year) <= 2;

function printRecentCheck(list) {
    console.log('Перевірка isRecent:');
    for (const work of list) {
        const recent = isRecent(work.year);
        const status = recent ? 'нова робота' : 'не нова';
        console.log(`${work.title} (${work.year}): ${recent} – ${status}`);
    }
}

// Практикум 15: фото роботи може бути лише http(s)-посиланням на файл
// зображення. Схеми на кшталт javascript: чи data: і посилання не на
// картинку відкидаються і у формі, і під час показу збережених робіт
const IMAGE_EXTENSIONS = /\.(png|jpe?g|webp|gif|avif)$/i;

function isSafeImageUrl(value) {
    if (!value) {
        return true;
    }
    try {
        const url = new URL(value, location.href);
        // http дозволено лише для фото з самого сайту: CSP (img-src)
        // пропускає сторонні зображення тільки через https
        const allowed = url.protocol === 'https:'
            || url.origin === location.origin;
        return allowed && IMAGE_EXTENSIONS.test(url.pathname);
    } catch {
        return false;
    }
}

const { h } = Vue;

const CATEGORIES = [
    { value: 'вулична', label: 'Вулична' },
    { value: 'архітектура', label: 'Архітектура' },
    { value: 'портрет', label: 'Портрет' },
];

const PortfolioItem = {
    props: {
        title: String,
        year: Number,
        category: String,
        thumbnailUrl: String,
        description: String,
        recent: Boolean,
        link: String,
        detailed: Boolean,
    },
    emits: ['delete'],
    // Поки фото вантажиться (imageReady = false), картка має клас loading,
    // і CSS тримає її анімацію появи на паузі
    data() {
        return { expanded: this.detailed, imageReady: false };
    },
    computed: {
        safeImageUrl() {
            const url = this.thumbnailUrl;
            return isSafeImageUrl(url) ? url : '';
        },
        loading() {
            return Boolean(this.safeImageUrl) && !this.imageReady;
        },
    },
    methods: {
        toggleDescription() {
            this.expanded = !this.expanded;
        },
    },
    render() {
        const media = this.safeImageUrl
            ? h('div', { class: 'card-media' }, [
                h('img', {
                    src: this.safeImageUrl,
                    alt: this.description,
                    onLoad: () => { this.imageReady = true; },
                    onError: () => { this.imageReady = true; },
                }),
            ])
            : h('div', { class: 'card-no-photo' }, 'Фото ще не додано');
        const title = this.link
            ? h('h3', [
                h('a', { href: this.link, 'data-link': '' }, this.title),
            ])
            : h('h3', this.title);
        const description = `${this.description || 'Опис ще не додано'}.`
            + ` Категорія: ${this.category}.`;

        return h('article', {
            class: ['card', {
                recent: this.recent,
                expanded: this.expanded,
                loading: this.loading,
            }],
            'data-category': this.category,
        }, [
            media,
            h('div', { class: 'card-caption' }, [
                title,
                h('p', { class: 'card-year' }, String(this.year)),
                h('div', { class: 'card-actions' }, [
                    h('button', {
                        type: 'button',
                        class: 'card-toggle',
                        'aria-expanded': this.expanded,
                        onClick: this.toggleDescription,
                    }, this.expanded ? 'Згорнути опис' : 'Показати опис'),
                    h('button', {
                        type: 'button',
                        class: 'card-delete',
                        onClick: () => this.$emit('delete'),
                    }, 'Видалити'),
                ]),
                this.expanded
                    ? h('p', { class: 'card-description' }, description)
                    : null,
            ]),
        ]);
    },
};

const worksApp = Vue.createApp({
    data() {
        return {
            works: [],
            loaded: false,
            storageError: '',
            dbReady: false,
            selectedCategory: 'all',
            newWork: {
                title: '',
                year: null,
                category: 'вулична',
                imageUrl: '',
                description: '',
            },
            yearError: '',
            imageError: '',
            lastAddedId: null,
            page: 'list',
            detailId: null,
        };
    },
    computed: {
        visibleWorks() {
            if (this.selectedCategory === 'all') {
                return this.works;
            }
            return this.works.filter(
                work => work.category === this.selectedCategory);
        },
        countText() {
            if (!this.loaded) {
                return 'Завантаження робіт…';
            }
            const total = this.works.length;
            if (this.selectedCategory === 'all') {
                return `Робіт у галереї: ${total}`;
            }
            return `Показано ${this.visibleWorks.length} з ${total} робіт`;
        },
        currentWork() {
            return this.works.find(
                work => String(work.id) === this.detailId) || null;
        },
    },
    watch: {
        'newWork.year'(year) {
            const max = CURRENT_YEAR;
            if (typeof year === 'number' && year > max) {
                this.yearError = `Рік не може бути більшим за ${max}`;
            } else {
                this.yearError = '';
            }
            this.$refs.yearInput.setCustomValidity(this.yearError);
        },
        'newWork.imageUrl'(value) {
            this.imageError = isSafeImageUrl(value.trim()) ? ''
                : 'Потрібне https-посилання на фото (.jpg, .png, .webp…)';
            this.$refs.imageInput.setCustomValidity(this.imageError);
        },
    },
    methods: {
        // Номер картки для затримки анімації: картки з'являються «хвилею»,
        // а щойно додана робота – одразу, без очікування своєї черги
        cardOrder(work, index) {
            return work.id === this.lastAddedId ? 0 : index;
        },
        goToCategory(category) {
            navigate(category === 'all' ? '/' : `/category/${category}`);
        },
        isNew(year) {
            return isRecent(year);
        },
        readForm(event) {
            const work = {
                id: Date.now(),
                title: this.newWork.title.trim(),
                year: this.newWork.year,
                category: this.newWork.category,
                imageUrl: this.newWork.imageUrl.trim(),
                description: this.newWork.description.trim(),
            };
            event.target.reset();
            this.newWork = {
                title: '',
                year: null,
                category: 'вулична',
                imageUrl: '',
                description: '',
            };
            return work;
        },
        workCard(work, extraProps) {
            return h(PortfolioItem, {
                key: work.id,
                title: work.title,
                year: work.year,
                category: work.category,
                thumbnailUrl: work.imageUrl,
                description: work.description,
                recent: this.isNew(work.year),
                onDelete: () => this.removeWork(work.id),
                ...extraProps,
            });
        },
        categoryOptions() {
            return CATEGORIES.map(category => h('option',
                { value: category.value }, category.label));
        },
        renderList() {
            const cards = this.visibleWorks.map((work, index) =>
                this.workCard(work, {
                    style: { '--order': this.cardOrder(work, index) },
                    link: '#/works/' + work.id,
                }));
            return [
                h('h2', 'Роботи'),
                h('div', { class: 'works-toolbar' }, [
                    h('label', { for: 'category-filter' }, 'Категорія'),
                    h('select', {
                        id: 'category-filter',
                        value: this.selectedCategory,
                        onChange: event => {
                            this.goToCategory(event.target.value);
                        },
                    }, [
                        h('option', { value: 'all' }, 'Усі роботи'),
                        ...this.categoryOptions(),
                    ]),
                ]),
                h('p', { id: 'projects-count' }, this.countText),
                this.storageError
                    ? h('p', { class: 'storage-error', role: 'alert' },
                        this.storageError)
                    : null,
                h('div', { class: 'works-grid', id: 'gallery' }, cards),
                this.renderForm(),
            ];
        },
        renderForm() {
            const work = this.newWork;
            const field = children =>
                h('div', { class: 'form-field' }, children);
            const error = (id, text) => h('p',
                { class: 'form-error', id, 'aria-live': 'polite' }, text);

            return h('form', {
                id: 'work-form',
                class: 'work-form',
                onSubmit: event => {
                    event.preventDefault();
                    this.addWork(event);
                },
            }, [
                h('h3', 'Додати роботу'),
                field([
                    h('label', { for: 'work-title' }, 'Назва роботи'),
                    h('input', {
                        type: 'text', id: 'work-title', name: 'title',
                        required: true,
                        value: work.title,
                        onInput: event => {
                            work.title = event.target.value;
                        },
                    }),
                ]),
                field([
                    h('label', { for: 'work-year' }, 'Рік зйомки'),
                    h('input', {
                        type: 'number', id: 'work-year', name: 'year',
                        required: true, min: 2000, ref: 'yearInput',
                        value: work.year,
                        onInput: event => {
                            const year = event.target.valueAsNumber;
                            work.year = Number.isNaN(year) ? null : year;
                        },
                    }),
                    error('year-error', this.yearError),
                ]),
                field([
                    h('label', { for: 'work-category' }, 'Категорія'),
                    h('select', {
                        id: 'work-category', name: 'category',
                        value: work.category,
                        onChange: event => {
                            work.category = event.target.value;
                        },
                    }, this.categoryOptions()),
                ]),
                field([
                    h('label', { for: 'work-image' },
                        'Посилання на фото (необов’язково)'),
                    h('input', {
                        type: 'url', id: 'work-image', name: 'imageUrl',
                        placeholder: 'https://…', ref: 'imageInput',
                        value: work.imageUrl,
                        onInput: event => {
                            work.imageUrl = event.target.value;
                        },
                    }),
                    error('image-error', this.imageError),
                ]),
                field([
                    h('label', { for: 'work-description' },
                        'Опис (необов’язково)'),
                    h('textarea', {
                        id: 'work-description', name: 'description', rows: 3,
                        value: work.description,
                        onInput: event => {
                            work.description = event.target.value;
                        },
                    }),
                ]),
                h('button', { type: 'submit' }, 'Додати'),
            ]);
        },
        renderDetail(work) {
            return h('div', { class: 'work-detail' }, [
                this.workCard(work, { detailed: true }),
                h('p', { class: 'detail-links' }, [
                    h('a', { href: '#/', 'data-link': '' }, '← Усі роботи'),
                    h('a', {
                        href: '#/category/' + work.category,
                        'data-link': '',
                    }, `Інші роботи категорії «${work.category}»`),
                ]),
            ]);
        },
        renderNotFound() {
            return h('div', { class: 'not-found' }, [
                h('h2', 'Сторінку не знайдено'),
                h('p', 'Такої роботи чи адреси в портфоліо немає.'),
                h('a', { href: '#/', 'data-link': '' },
                    'Повернутися до галереї'),
            ]);
        },
        async reloadWorks() {
            this.works = await getAllItems();
        },
        async addWork(event) {
            const work = this.readForm(event);
            this.lastAddedId = work.id;
            if (this.dbReady) {
                await addItem(work);
                await this.reloadWorks();
            } else {
                this.works.push(work);
                saveToLocalStorage(this.works);
            }
            console.log(`Додано роботу: ${work.title} (${work.year})`);
        },
        async removeWork(id) {
            if (this.dbReady) {
                await deleteItem(id);
                await this.reloadWorks();
            } else {
                this.works = this.works.filter(work => work.id !== id);
                saveToLocalStorage(this.works);
            }
            console.log(`Видалено роботу з id ${id}`);
            if (this.page === 'detail') {
                navigate('/');
            }
        },
    },
    async mounted() {
        try {
            await migrateFromLocalStorage();
            await this.reloadWorks();
            this.dbReady = true;
        } catch (error) {
            console.error('IndexedDB недоступна:', error);
            this.storageError = 'Не вдалося відкрити сховище IndexedDB. ' +
                'Роботи показано з резервної копії, а зміни збережуться ' +
                'лише в localStorage.';
            this.works = loadInitialWorks();
        }
        this.loaded = true;
        printWorksByCategory(this.works, 'вулична');
        printWorksByCategory(this.works, 'архітектура');
        markOldWorks(this.works);
        printRecentCheck(this.works);
    },
    // Вміст секції #works: замість шаблону в index.html – render-функції.
    // v-model замінено парою value + onInput, v-for – map(), v-if – ?:
    render() {
        if (this.page === 'list') {
            return this.renderList();
        }
        if (this.page === 'detail' && !this.loaded) {
            return h('p', 'Завантаження роботи…');
        }
        if (this.page === 'detail' && this.currentWork) {
            return this.renderDetail(this.currentWork);
        }
        return this.renderNotFound();
    },
});

const app = worksApp.mount('#works');

// Ручний рендер карток через DOM API (практикум 7). Галерею робіт
// (#gallery) тепер рендерить Vue-компонент PortfolioItem, тому функцію
// залишено тільки для секції «Натхнення» з фото з API (практикум 9)
function renderGallery(list, container) {
    container.innerHTML = '';
    list.forEach((photo, index) => {
        const card = document.createElement('article');
        card.classList.add('card', 'loading');
        card.style.setProperty('--order', index);

        // Анімація появи стартує, коли фото завантажилось або не змогло
        const media = document.createElement('div');
        media.classList.add('card-media');
        const img = document.createElement('img');
        const show = () => card.classList.remove('loading');
        img.addEventListener('load', show);
        img.addEventListener('error', show);
        img.src = photo.image;
        img.alt = photo.description;
        media.append(img);

        const caption = document.createElement('div');
        caption.classList.add('card-caption');

        const title = document.createElement('h3');
        title.textContent = photo.title;

        const meta = document.createElement('p');
        meta.classList.add('card-year');
        meta.textContent = `Фото №${photo.id}`;

        caption.append(title, meta);
        card.append(media, caption);
        container.append(card);
    });
}

const workInput = document.querySelector('#work-id');
const reloadButton = document.querySelector('#reload-btn');
const apiStatus = document.querySelector('#api-status');
const apiGallery = document.querySelector('#api-gallery');

function showStatus(text, isError = false) {
    apiStatus.textContent = text;
    apiStatus.classList.toggle('error', isError);
}

// Ліміт очікування відповіді API (додаткове завдання)
const REQUEST_TIMEOUT = 5000;
// Контролер поточного запиту: новий запит скасовує попередній, щоб
// застаріла відповідь не перезаписала свіжішу
let currentRequest = null;

// Завантажує роботи з власного сервера: без номера – весь список
// (GET /api/works), з номером – одну роботу (GET /api/works/:id),
// і виводить їх у секцію «Натхнення» через renderGallery.
// Таймаут, помилка сервера й відсутність мережі мають різні повідомлення
async function loadData() {
    const workId = Number(workInput.value);
    const url = workId ? `${API_URL}/${workId}` : API_URL;

    if (currentRequest) {
        currentRequest.abort();
    }
    const controller = new AbortController();
    currentRequest = controller;
    let timedOut = false;
    const timer = setTimeout(() => {
        timedOut = true;
        controller.abort();
    }, REQUEST_TIMEOUT);
    showStatus('Завантаження…');

    try {
        const response = await fetch(url, { signal: controller.signal });
        if (response.status === 404) {
            throw new Error(`Роботу №${workId} не знайдено`);
        }
        if (response.status >= 500) {
            throw new Error(`Помилка сервера (код ${response.status}). ` +
                'Спробуйте пізніше.');
        }
        if (!response.ok) {
            throw new Error(`Сервер відповів кодом ${response.status}`);
        }

        const data = await response.json();
        if (controller !== currentRequest) {
            return;
        }
        console.log(data);
        const works = Array.isArray(data) ? data : [data];

        const items = works.map(work => ({
            id: work.id,
            title: work.title,
            image: work.imageUrl,
            description: work.title,
        }));
        renderGallery(items, apiGallery);
        showStatus(workId ? `Робота №${workId}`
            : `Робіт на сервері: ${items.length}`);
    } catch (error) {
        // Запит скасовано новішим – його результат уже не потрібен
        if (controller !== currentRequest) {
            return;
        }
        console.error(error);
        apiGallery.innerHTML = '';
        if (timedOut) {
            showStatus(`Сервер не відповів за ${REQUEST_TIMEOUT / 1000} с. ` +
                'Натисніть «Показати», щоб спробувати ще раз.', true);
        } else if (!navigator.onLine) {
            showStatus('Немає підключення до мережі. Перевірте ' +
                'з’єднання і спробуйте ще раз.', true);
        } else if (error instanceof TypeError) {
            showStatus('Не вдалося зв’язатися із сервером. Перевірте, ' +
                'чи він запущений, і натисніть «Показати».', true);
        } else {
            showStatus(error.message, true);
        }
    } finally {
        clearTimeout(timer);
        if (controller === currentRequest) {
            currentRequest = null;
        }
    }
}

reloadButton.addEventListener('click', loadData);

loadData();


// Таблиця маршрутів SPA (hash-роутинг): шлях після # в адресі →
// view-функція сторінки. :id і :category – параметри, які matchRoute
// витягує з поточного шляху й передає у view
const routes = [
    { path: '/', view: renderHome },
    { path: '/works/:id', view: renderWorkDetail },
    { path: '/category/:category', view: renderCategory },
];

function matchRoute(path) {
    const pathParts = path.split('/').filter(Boolean);
    for (const route of routes) {
        const routeParts = route.path.split('/').filter(Boolean);
        if (routeParts.length !== pathParts.length) continue;
        const params = {};
        const isMatch = routeParts.every((part, i) => {
            if (part.startsWith(':')) {
                params[part.slice(1)] = pathParts[i];
                return true;
            }
            return part === pathParts[i];
        });
        if (isMatch) return { view: route.view, params };
    }
    return null;
}

// Розділи «Про мене», «Навички» й «Натхнення» показуються лише на
// головній: CSS ховає їх за атрибутом data-page на body
function showPage(name) {
    document.body.dataset.page = name;
}

function renderHome() {
    showPage('home');
    app.page = 'list';
    app.selectedCategory = 'all';
}

function renderCategory(params) {
    showPage('category');
    app.page = 'list';
    app.selectedCategory = params.category;
}

function renderWorkDetail(params) {
    showPage('detail');
    app.page = 'detail';
    app.detailId = params.id;
}

function renderNotFound() {
    showPage('notfound');
    app.page = 'notfound';
}

function navigate(path) {
    location.hash = path;
}

function router(event) {
    const hash = decodeURIComponent(location.hash.slice(1));
    // Якорі меню (#aboutMe, #contacts…) – не маршрути, а розділи головної
    if (hash && !hash.startsWith('/')) {
        renderHome();
        document.getElementById(hash)?.scrollIntoView();
        return;
    }
    const match = matchRoute(hash || '/');
    if (match) {
        match.view(match.params);
    } else {
        renderNotFound();
    }
    if (event) {
        document.getElementById('works').scrollIntoView();
    }
}

window.addEventListener('hashchange', router);
window.addEventListener('DOMContentLoaded', () => router());

document.addEventListener('click', event => {
    const link = event.target.closest('a[data-link]');
    if (!link) return;
    event.preventDefault();
    navigate(link.getAttribute('href').slice(1));
});