const usersList = document.querySelector('.users-list');
const userTemplate = document.querySelector('#user-template');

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

// GoRest
async function getUsers() {
    usersList.textContent = 'Загрузка пользователей...';

    try {
        const response = await axios.get(
            'https://gorest.co.in/public/v3/users',
            {
                params: {
                    'page[size]': 10
                },
                timeout: 5000
            }
        );

        renderUsers(response.data.data);

    } catch (error) {
        usersList.textContent = 'Ошибка загрузки пользователей';
        console.error(error);
    }
}

getUsers();