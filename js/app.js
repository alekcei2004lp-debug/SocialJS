const usersList = document.querySelector('.users-list');
const userTemplate = document.querySelector('#user-template');

// пагинация
const prevBtn = document.querySelector('#prev-page');
const nextBtn = document.querySelector('#next-page');
const reloadBtn = document.querySelector('#reload-users');
const pageInfo = document.querySelector('#page-info');
const usersTotal = document.querySelector('#users-total');
const usersMessage = document.querySelector('#users-message');
const pageSize = 10;
let currentPage = 1;
let totalPages = 1;

// Функция для создания аватарки пользователя
function createUserCard(user) {
    const userCard = userTemplate.content.firstElementChild.cloneNode(true);
    const status = userCard.querySelector('.user-status');
    const isOnline = user.status === 'active';
    const avatarIndex = parseInt(user.id.slice(-2), 16) % 36;

    userCard.querySelector('img').src = `assets/faces/${avatarIndex}.svg`;
    userCard.querySelector('h2').textContent = user.name;
    userCard.querySelector('p').textContent = user.email;

    status.textContent = isOnline ? 'Онлайн' : 'Офлайн';
    status.classList.toggle('active', isOnline);

    return userCard;
}

function renderUsers(users) {
    if (!users.length) {
        usersList.textContent = 'Пользователи не найдены';
        return;
    }

    const cards = users.map(createUserCard);
    usersList.replaceChildren(...cards);
}

// Состояние кнопок пагинации
function updateButtons(loading) {
    prevBtn.disabled = loading || currentPage <= 1;
    nextBtn.disabled = loading || currentPage >= totalPages;
    reloadBtn.disabled = loading;
}

// GoRest 1.6 
async function getUsers(page = 1) {
    updateButtons(true);
    usersMessage.textContent = 'Загрузка пользователей...';

    try {
        const response = await axios.get(
            'https://gorest.co.in/public/v3/users',
            {
                params: {
                    'page[size]': 10,
                    'page[number]': page
                },
                timeout: 5000
            }
        );

        const { data, meta } = response.data;
        renderUsers(data);

        usersMessage.textContent = '';

        currentPage = page;
        totalPages = Math.max(1, Math.ceil(meta.total / pageSize));
        usersTotal.textContent = `Всего пользователей: ${meta.total}`;
        pageInfo.textContent = `Страница ${currentPage} из ${totalPages}`;
        renderUsers(response.data.data);

    } catch (error) {
        usersMessage.textContent = 'Ошибка при загрузке пользователей. Попробуйте еще раз.';
        console.error(error);
    } finally {
    updateButtons(false);
    }

    // Обработчики событий для кнопок пагинации
    prevBtn.addEventListener('click', () => {
        getUsers(currentPage - 1);
    });
    
    nextBtn.addEventListener('click', () => {
        getUsers(currentPage + 1);
    });

    reloadBtn.addEventListener('click', () => {
        getUsers(currentPage);
    });
}
getUsers(currentPage);
