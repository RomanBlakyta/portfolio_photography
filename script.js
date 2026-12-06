// Фреймворк: Vue 3 (практикум 10). Обрано Vue, бо він підключається
// одним тегом script без Babel, а шаблон компонента пишеться майже
// звичайним HTML, тож розмітку карток легко перенести у Vue.
console.log('script.js підключено');

const API_URL = 'https://jsonplaceholder.typicode.com/photos';
const DEFAULT_ALBUM_ID = 1;
const PHOTOS_LIMIT = 12;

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

const PortfolioItem = {
    props: {
        title: String,
        year: Number,
        category: String,
        thumbnailUrl: String,
        description: String,
        recent: Boolean,
    },
    emits: ['delete'],
    data() {
        return { expanded: false };
    },
    methods: {
        toggleDescription() {
            this.expanded = !this.expanded;
        },
    },
    template: `
        <article class="card" :class="{ recent, expanded }"
                 :data-category="category">
            <img v-if="thumbnailUrl" :src="thumbnailUrl" :alt="description">
            <div v-else class="card-no-photo">Фото ще не додано</div>
            <div class="card-caption">
                <h3>{{ title }}</h3>
                <p class="card-year">{{ year }}</p>
                <div class="card-actions">
                    <button type="button" class="card-toggle"
                            :aria-expanded="expanded"
                            @click="toggleDescription">
                        {{ expanded ? 'Згорнути опис' : 'Показати опис' }}
                    </button>
                    <button type="button" class="card-delete"
                            @click="$emit('delete')">
                        Видалити
                    </button>
                </div>
                <p v-if="expanded" class="card-description">
                    {{ description || 'Опис ще не додано' }}.
                    Категорія: {{ category }}.
                </p>
            </div>
        </article>`,
};

const worksApp = Vue.createApp({
    components: { PortfolioItem },
    data() {
        return {
            works: loadInitialWorks(),
            loaded: true,
            storageError: '',
            selectedCategory: 'all',
            newWork: {
                title: '',
                year: null,
                category: 'вулична',
                imageUrl: '',
                description: '',
            },
            yearError: '',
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
    },
    methods: {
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
        addWork(event) {
            const work = this.readForm(event);
            this.works.push(work);
            saveToLocalStorage(this.works);
            console.log(`Додано роботу: ${work.title} (${work.year})`);
        },
        removeWork(id) {
            this.works = this.works.filter(work => work.id !== id);
            saveToLocalStorage(this.works);
            console.log(`Видалено роботу з id ${id}`);
        },
    },
    mounted() {
        saveToLocalStorage(this.works);
        printWorksByCategory(this.works, 'вулична');
        printWorksByCategory(this.works, 'архітектура');
        markOldWorks(this.works);
        printRecentCheck(this.works);
    },
});

worksApp.mount('#works');

// Ручний рендер карток через DOM API (практикум 7). Галерею робіт
// (#gallery) тепер рендерить Vue-компонент PortfolioItem, тому функцію
// залишено тільки для секції «Натхнення» з фото з API (практикум 9)
function renderGallery(list, container) {
    container.innerHTML = '';
    list.forEach(photo => {
        const card = document.createElement('article');
        card.classList.add('card');

        const img = document.createElement('img');
        img.src = photo.image;
        img.alt = photo.description;

        const caption = document.createElement('div');
        caption.classList.add('card-caption');

        const title = document.createElement('h3');
        title.textContent = photo.title;

        const meta = document.createElement('p');
        meta.classList.add('card-year');
        meta.textContent = `Фото №${photo.id}`;

        caption.append(title, meta);
        card.append(img, caption);
        container.append(card);
    });
}

const albumInput = document.querySelector('#album-id');
const reloadButton = document.querySelector('#reload-btn');
const apiStatus = document.querySelector('#api-status');
const apiGallery = document.querySelector('#api-gallery');

function showStatus(text, isError = false) {
    apiStatus.textContent = text;
    apiStatus.classList.toggle('error', isError);
}

// Завантажує фото альбому з JSONPlaceholder
// (https://jsonplaceholder.typicode.com/photos?albumId=1) і виводить
// перші PHOTOS_LIMIT фото в секцію «Натхнення» через renderGallery
async function loadData() {
    const albumId = Number(albumInput.value) || DEFAULT_ALBUM_ID;
    showStatus('Завантаження…');
    reloadButton.disabled = true;

    try {
        const response = await fetch(`${API_URL}?albumId=${albumId}`);
        if (response.status === 404) {
            throw new Error('Альбом не знайдено');
        }
        if (!response.ok) {
            throw new Error('Сервер тимчасово недоступний');
        }

        const photos = await response.json();
        console.log(photos);
        if (photos.length === 0) {
            throw new Error('Альбом не знайдено');
        }

        const items = photos.slice(0, PHOTOS_LIMIT).map(photo => ({
            id: photo.id,
            title: photo.title,
            image: photo.thumbnailUrl,
            description: photo.title,
        }));
        renderGallery(items, apiGallery);
        const total = photos.length;
        showStatus(`Альбом №${albumId}: ${items.length} з ${total} фото`);
    } catch (error) {
        console.error(error);
        apiGallery.innerHTML = '';
        if (error instanceof TypeError) {
            showStatus('Не вдалося завантажити фото. Перевірте ' +
                'з’єднання і натисніть «Оновити».', true);
        } else {
            showStatus(error.message, true);
        }
    } finally {
        reloadButton.disabled = false;
    }
}

reloadButton.addEventListener('click', loadData);

loadData();
