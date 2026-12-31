
// Авторизация GoRest
const authPanel = document.querySelector('#auth-panel');
const authForm = document.querySelector('#auth-form');
const tokenInput = document.querySelector('#api-token');
const disconnectBtn = document.querySelector('#disconnect');
const authMessage = document.querySelector('#auth-message');

// Токен из "печенек"
function getToken() {
    const cookie = document.cookie.split('; ')
    .find(item => item.startsWith('socialjs_token='));

    return cookie
        ? decodeURIComponent(cookie.slice('socialjs_token='.length))
        : '';
}

// Сейв и удаление токена
function setToken(token) {
    const secure = location.protocol === 'https:' ? '; Secure' : '';
    const expires = token ? '' : '; Max-Age=0';

    document.cookie = `socialjs_token=${encodeURIComponent(token)}; SameSite=Strict${secure}${expires}`;
}

// axios
const api = axios.create({
    baseURL: 'https://gorest.co.in/public/v3/',
    allowAbsoluteUrls: false,
    timeout: 10000
});

// Добалвение токена к запросам
api.interceptors.request.use(config => {
    const token = getToken();

    if (token && !config.headers.Authorization) {
        config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
});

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

// пагинация для ленты
const prevPosts = document.querySelector('#prev-posts');
const nextPosts = document.querySelector('#next-posts');
const postsPageInfo = document.querySelector('#posts-page-info');
const postsPageSize = 20;
let postsPage = 1;

// Навигация
const usersPage = document.querySelector('#users-page');
const feedPage = document.querySelector('#feed-page');
const menuLinks = document.querySelectorAll('.header nav a');

//Публикация
const postsList = document.querySelector('.posts-list');
const postTemplate = document.querySelector('#post-template');
const postsMessage = document.querySelector('#posts-message');
const reloadPosts = document.querySelector('#reload-posts');

// Сортировка
const postStatus = document.querySelector('#post-status');
const postSort = document.querySelector('#post-sort');
const postFilter = document.querySelector('#post-filters');

// Страница публикации
const postPage = document.querySelector('#post-page');
const postContent = document.querySelector('#post-content');
const postMessage = document.querySelector('#post-message');
const postAuthor = document.querySelector('#post-author');
const commentsList = document.querySelector('#comments-list');

// Профиль пользователя
const profileView = document.querySelector('#profile-view');
const profilePanel = document.querySelector('#profile-panel');
const profileForm = document.querySelector('#profile-form');
const profileMessage = document.querySelector('#profile-message');
const profileKey = 'socialjs.profile';
let currentUser = null;

// Создание поста
const newPostPanel = document.querySelector('#new-post-panel');
const newPostForm = document.querySelector('#new-post-form');
const newPostMessage = document.querySelector('#new-post-message');
let refreshPending = false;

// Лайк
const likesKey = 'likes';
let likedPosts = getLikedPosts();
function getLikedPosts() {
    try {
        const saved = JSON.parse(localStorage.getItem(likesKey));
        return Array.isArray(saved) ? saved : [];
    } catch {
        console.error('Ошибка');
        return [];
    }
}

// Изменение состояния лайка
function updateLikeButton(button, isLiked) {
    button.setAttribute('aria-pressed', isLiked);
    button.querySelector('.like-icon').textContent = isLiked ? '❤️' : '🤍';
}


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

// Отображение профиля
function showProfile(user) {
    currentUser = user;
    const index = parseInt(user.id.slice(-2), 16) % 36;
    profileView.querySelector('img').src =
        `assets/faces/${index}.svg`;
    profileView.querySelector('strong').textContent = user.name;
    profileView.hidden = false;
    profilePanel.hidden = true;
    newPostPanel.hidden = false;
}

// Получение профиля из localStorage
function readProfile() {
    try {
        return JSON.parse(localStorage.getItem(profileKey));
    } catch {
        return null;
    }
}

// GoRest 1.6 
async function getUsers(page = 1) {
    updateButtons(true);
    usersMessage.textContent = 'Загрузка пользователей...';

    try {
        const response = await api.get(
            'users',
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
        usersTotal.textContent = meta.total;
        pageInfo.textContent = `Страница ${currentPage} из ${totalPages}`;

    } catch (error) {
        usersMessage.textContent = 'Ошибка при загрузке пользователей. Попробуйте еще раз.';
        handleApiError(error);;
    } finally {
    updateButtons(false);
    }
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

// Функция для создания карточки публикации
function createPostCard(post) {
    const postCard = postTemplate.content.firstElementChild.cloneNode(true);
    const avatarIndex = parseInt(post.user_id.slice(-2), 16) % 36;
    postCard.dataset.id = post.id;
    postCard.dataset.userId = post.user_id;
    postCard.querySelector('img').src = `assets/faces/${avatarIndex}.svg`;
    postCard.querySelector('h2').textContent = post.title;
    postCard.querySelector('p').textContent = post.body;
    postCard.querySelector('strong').textContent = post.user?.name || 'Недоступно';
    postCard.querySelector('.draft').hidden = post.status !== 'draft';
    postCard.querySelector('.post-link').href = `#post/${post.id}`;
    const likeBtn = postCard.querySelector('.like-btn');
    updateLikeButton(likeBtn, likedPosts.includes(postCard.dataset.id));
    return postCard;
}

async function getPosts() {
    if (reloadPosts.disabled) {
        refreshPending = true;
        return;
    }
    postsMessage.textContent = 'Загрузка публикаций...';
    reloadPosts.disabled = true;
    postFilter.disabled = true;
    nextPosts.disabled = true;
    prevPosts.disabled = true;
    postsPageInfo.textContent = '';

    try {
        const response = await api.get('posts',
            {
                params: {
                    'page[size]': postsPageSize,
                    'page[number]': postsPage,
                    include: 'user',
                    sort: postSort.value,
                    'filter[status]': postStatus.value || undefined
                },
                timeout: 10000
            }
        );

        const posts = response.data.data;
        const postsTotalPages = Math.ceil(
            response.data.meta.total / postsPageSize
        );
        postsList.replaceChildren(...posts.map(createPostCard));
        postsMessage.textContent = posts.length ? '' : 'Публикации не найдены';
        if (posts.length) {
            postsPageInfo.textContent = `Страница ${postsPage} из ${postsTotalPages}`;
        }
        prevPosts.disabled = postsPage <= 1;
        nextPosts.disabled = postsPage >= postsTotalPages;

    } catch (error) {
        postsList.replaceChildren();
        postsMessage.textContent = 'Ошибка при загрузке публикаций. Попробуйте еще раз.';
        handleApiError(error);
    } finally {
        reloadPosts.disabled = false;
        postFilter.disabled = false;
        if (refreshPending) {
            refreshPending = false;
            getPosts();
        }
    }
}

// Комментарии
function renderComments(comments) {
    commentsList.replaceChildren();

    if (!comments.length) {
        commentsList.textContent = 'Комментариев пока нет';
        return;
    }

    comments.forEach(comment => {
        const card = document.createElement('article');
        const date = document.createElement('small');
        const text = document.createElement('p');

        card.className = 'post-card';

        date.textContent = new Date(comment.created_at)
        .toLocaleString('ru-RU');

        text.textContent = comment.body;

        card.append(date, text);
        commentsList.append(card);

    });
}

async function getPost(postId) {
    postContent.hidden = true;
    postMessage.textContent = 'Загрузка публикаций...';

    try {
        const response = await api.get(
            `posts/${postId}`,
            {
                params: {
                    include: 'user,comments'
                },
                timeout: 10000
            }
        );

        if (location.hash !== `#post/${postId}`) return;
        const post = response.data;

        postContent.querySelector('h1').textContent = post.title;
        postContent.querySelector('#post-body').textContent = post.body;
        postContent.querySelector('.draft').hidden = post.status !== 'draft';

        if (post.user) {
            postAuthor.replaceChildren(createUserCard(post.user));
        } else {
            postAuthor.textContent = 'Автор недоступен';
        }

        renderComments(post.comments ?? []);
        postMessage.textContent = '';
        postContent.hidden = false;
    } catch (error) {
        if (location.hash !== `#post/${postId}`) return;
        postMessage.textContent = error.response?.status === 404
            ? 'Публикация не найдена'
            : 'Не удалось загрузить публикацию';
        handleApiError(error);
    }
}

// Переключение между страницами
function showPage() {
    const postId = location.hash.match(/^#post\/([\w-]+)$/)?.[1];
    const isFeed = location.hash === '#feed';
    const isUsers = !isFeed && !postId;
    usersPage.hidden = !isUsers;
    feedPage.hidden = !isFeed;
    postPage.hidden = !postId;
    const currentHash = isUsers ? '#users' : '#feed';
    menuLinks.forEach(link => {
        if (link.hash === currentHash) {
            link.setAttribute('aria-current', 'page');
        } else {
            link.removeAttribute('aria-current');
        }
    });

    if (postId) {
        window.scrollTo(0, 0);
        getPost(postId);
    } else if (isFeed && !postsList.children.length) {
        getPosts();
    } else if (isUsers && !usersList.children.length && !reloadBtn.disabled) {
        getUsers(currentPage);
    }
}

//Обработчик клика по кнопке лайка
postsList.addEventListener('click', (event) => {
    const likeBtn = event.target.closest('.like-btn');
    if (!likeBtn) return;

    const postId = likeBtn.closest('.post-card').dataset.id;
    const isLiked = likedPosts.includes(postId);

    const nextLikes = isLiked ? likedPosts.filter(id => id !== postId) : [...likedPosts, postId];
    try {
        localStorage.setItem(likesKey, JSON.stringify(nextLikes));
        likedPosts = nextLikes;
        updateLikeButton(likeBtn, !isLiked);
    } catch (error) {
        console.error('Не удалось сохранить лайк.', error);
    }

});

// Проверка токена
const hasToken = Boolean(getToken());

authForm.hidden = hasToken;
disconnectBtn.hidden = !hasToken;

if (hasToken) {
    authPanel.querySelector('summary').textContent =
        'GoRest · токен сохранён';
}

// Подключение к GoRest
authForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const token = tokenInput.value.trim();
    const button = authForm.querySelector('button');
    if (!token || button.disabled) return;
    button.disabled = true;
    authMessage.textContent = 'Проверяем токен...';

    try {
        await api.get('users', {
            params: {
                'page[size]': 1
            },
            headers: {
                Authorization: `Bearer ${token}`
            }
        });
        
        setToken(token);
        if (getToken() !== token) {
            authMessage.textContent = 'Браузер не сохранил cookie';
            return;
        }
        location.reload();
        } catch (error) {
            const status = error.response?.status;
            if (status === 401) {
                authMessage.textContent = 'Токен не принят';
            } else if (status === 403) {
                authMessage.textContent = 'Проверь право users:read';
            } else {
                authMessage.textContent = 'Не удалось проверить токен. Попробуй ещё раз.';
            }

        } finally {
            tokenInput.value = '';
            button.disabled = false;
        }
    });

// Восстановление профиля
async function restoreProfile() {
    if (!hasToken) return;
    const saved = readProfile();
    if (!saved?.id) {
        profilePanel.hidden = false;
        return;
    }
    try {
        const response = await api.get(
            'users/' + encodeURIComponent(saved.id)
        );
        showProfile(response.data);
    } catch (error) {
        if (error.response?.status === 404) {
            profilePanel.hidden = false;
            return;
        }
        handleApiError(error);
        profileMessage.textContent =
            'Не удалось проверить профиль. Обнови страницу.';
    }
}

restoreProfile();

// Отключение от GoRest
disconnectBtn.addEventListener('click', () => {
    setToken('');
    location.reload();
});

// Обработка ошибок API
function handleApiError(error) {
    const status = error.response?.status;

    console.error(status, error.message);

    if (status === 401 || status === 403) {
        authPanel.open = true;
        authMessage.textContent = 'Проверь токен и права доступа';
    }
}



// Обновление публикаций и переключение между страницами
reloadPosts.addEventListener('click', getPosts);
window.addEventListener('hashchange', showPage);
showPage();

// Изменение сортировки и фильтрации публикаций
postFilter.addEventListener('change', () => {
    postsPage = 1;
    getPosts();
});

//Следующая и предыдущая страница публикаций

nextPosts.addEventListener('click', () => {
    postsPage++;
    getPosts();
});

prevPosts.addEventListener('click', () => {
    postsPage--;
    getPosts();
});

// Создание пользователя
profileForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const button = profileForm.querySelector('button');
    if (button.disabled || currentUser) return;
    const fields = new FormData(profileForm);
    const name = fields.get('name').trim();
    const email = fields.get('email').trim();
    if (!name) {
        profileMessage.textContent = 'Введи имя.';
        return;
    }

    button.disabled = true;
    profileMessage.textContent = 'Создаём профиль...';

    try {
        const response = await api.post('users', {
            name,
            email,
            status: 'active'
        });
        showProfile(response.data);
    } catch (error) {
        handleApiError(error);
        const status = error.response?.status;
        profileMessage.textContent =
            status === 409 || status === 422
                ? 'Проверь имя и почту. Возможно, адрес уже занят.'
                : 'Не удалось создать профиль.';
        return;
    } finally {
        button.disabled = false;
    }
    try {
        localStorage.setItem(
            profileKey,
            JSON.stringify(currentUser)
        );

        profileMessage.textContent = 'Профиль создан.';
    } catch {
        profileMessage.textContent =
            'Профиль создан, но браузер не сохранил его.';
    }

    getUsers(1);
});

// Создание постов
newPostForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const group = newPostForm.querySelector('fieldset');
    if (group.disabled) return;

    if (!currentUser || !getToken()) {
        newPostMessage.textContent =
            'Проверка подключения.';
        return;
    }

    const fields = new FormData(newPostForm);
    const title = fields.get('title').trim();
    const body = fields.get('body').trim();
    if (!title || !body) {
        newPostMessage.textContent =
            'Заполни текст.';
        return;
    }

    group.disabled = true;
    newPostMessage.textContent = 'Публикация...';

    try {
        await api.post('posts', {
            user_id: currentUser.id,
            title,
            body,
            status: 'published'
        });
    } catch (error) {
        handleApiError(error);
        newPostMessage.textContent =
            error.response?.status === 403
                ? 'Проверь право posts'
                : 'Не удалось подтвердить публикацию. Проверь ленту.';

            return;
    } finally {
        group.disabled = false;
    }

    newPostForm.reset();
    newPostPanel.open = false;
    newPostMessage.textContent = 'Пост опубликован.';

    postStatus.value = '';
    postSort.value = '-created_at';
    postsPage = 1;

    getPosts();

});