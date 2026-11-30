console.log('script.js підключено');

const placeholderCard = document.querySelector('#placeholder-card');
placeholderCard.remove();

const CURRENT_YEAR = 2026;

const works = [
    {
        title: 'Львівська вулиця',
        year: 2025,
        category: 'вулична',
        image: 'assets/img/street.png',
        description: 'Вулиця старого Львова з жовтим трамваєм',
    },
    {
        title: 'Провулок',
        year: 2024,
        category: 'вулична',
        image: 'assets/img/clock.png',
        description: 'Вузький провулок з годинником на стіні та аркою',
    },
    {
        title: 'Будинок',
        year: 2023,
        category: 'архітектура',
        image: 'assets/img/house.png',
        description: 'Фасад старовинного будинку з ліпниною й балконом',
    },
    {
        title: 'Цвинтар',
        year: 2022,
        category: 'архітектура',
        image: 'assets/img/cemetry.png',
        description: 'Кам’яний надгробок зі скульптурою серед дерев',
    },
    {
        title: 'Магія чисел',
        year: 2021,
        category: 'вулична',
        image: 'assets/img/numbers.png',
        description: 'Вхід до бару з цифрами 69 на вивісці',
    },
    {
        title: 'Дзвіниця',
        year: 2024,
        category: 'архітектура',
        image: 'assets/img/cathedral.png',
        description: 'Дзвіниця із зеленим куполом на тлі хмар',
    },
];

const listContainer = document.querySelector('#gallery');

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

printWorksByCategory(works, 'вулична');
printWorksByCategory(works, 'архітектура');

markOldWorks(works);

console.log('Перевірка isRecent:');
for (const work of works) {
    const recent = isRecent(work.year);
    const status = recent ? 'нова робота' : 'не нова';
    console.log(`${work.title} (${work.year}): ${recent} – ${status}`);
}

// Очищає галерею і створює картку article для кожної роботи масиву:
// фото з src і alt (або заглушка, якщо фото немає), назва в h3, рік у p;
// нові роботи отримують клас recent
function renderGallery(list) {
    listContainer.innerHTML = '';
    list.forEach(work => {
        const card = document.createElement('article');
        card.classList.add('card');
        card.dataset.category = work.category;
        if (isRecent(work.year)) {
            card.classList.add('recent');
        }

        let media;
        if (work.image) {
            media = document.createElement('img');
            media.src = work.image;
            media.alt = work.description;
        } else {
            media = document.createElement('div');
            media.classList.add('card-no-photo');
            media.textContent = 'Фото ще не додано';
        }

        const caption = document.createElement('div');
        caption.classList.add('card-caption');

        const title = document.createElement('h3');
        title.textContent = work.title;

        const year = document.createElement('p');
        year.classList.add('card-year');
        year.textContent = work.year;

        caption.append(title, year);
        card.append(media, caption);
        listContainer.append(card);
    });
}

renderGallery(works);

const projectsCount = document.querySelector('#projects-count');
const categoryFilter = document.querySelector('#category-filter');
const form = document.querySelector('#work-form');
const titleInput = document.querySelector('#work-title');
const yearInput = document.querySelector('#work-year');
const categorySelect = document.querySelector('#work-category');
const yearError = document.querySelector('#year-error');

// Ховає картки, чия категорія не збігається з обраною у фільтрі,
// і оновлює підсумок у #projects-count
function applyFilter() {
    const chosen = categoryFilter.value;
    const total = works.length;
    let visible = 0;
    listContainer.querySelectorAll('.card').forEach(card => {
        const hide = chosen !== 'all' && card.dataset.category !== chosen;
        card.classList.toggle('hidden', hide);
        if (!hide) {
            visible++;
        }
    });
    if (chosen === 'all') {
        projectsCount.textContent = `Робіт у галереї: ${total}`;
    } else {
        projectsCount.textContent = `Показано ${visible} з ${total} робіт`;
    }
}

applyFilter();

// Подія change на фільтрі: показує лише роботи обраної категорії
categoryFilter.addEventListener('change', applyFilter);

// Подія input на полі року: рік не може бути в майбутньому
yearInput.addEventListener('input', () => {
    if (yearInput.value !== '' && Number(yearInput.value) > CURRENT_YEAR) {
        const message = `Рік не може бути більшим за ${CURRENT_YEAR}`;
        yearInput.setCustomValidity(message);
        yearError.textContent = message;
    } else {
        yearInput.setCustomValidity('');
        yearError.textContent = '';
    }
});

// Подія submit форми: додає нову роботу в масив і перемальовує галерею
// без перезавантаження сторінки
form.addEventListener('submit', event => {
    event.preventDefault();

    const newWork = {
        title: titleInput.value.trim(),
        year: Number(yearInput.value),
        category: categorySelect.value,
        image: '',
        description: '',
    };

    works.push(newWork);
    renderGallery(works);
    applyFilter();
    form.reset();
    console.log(`Додано роботу: ${newWork.title} (${newWork.year})`);
});