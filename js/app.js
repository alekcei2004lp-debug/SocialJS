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
        usersTotal.textContent = meta.total;
        pageInfo.textContent = `Страница ${currentPage} из ${totalPages}`;

    } catch (error) {
        usersMessage.textContent = 'Ошибка при загрузке пользователей. Попробуйте еще раз.';
        console.error(error);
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
    if (reloadPosts.disabled) return;
    postsMessage.textContent = 'Загрузка публикаций...';
    reloadPosts.disabled = true;
    postFilter.disabled = true;
    nextPosts.disabled = true;
    prevPosts.disabled = true;
    postsPageInfo.textContent = '';

    try {
        const response = await axios.get('https://gorest.co.in/public/v3/posts', 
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
        console.error(error);
    } finally {
        reloadPosts.disabled = false;
        postFilter.disabled = false;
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
        const response = await axios.get(
            `https://gorest.co.in/public/v3/posts/${postId}`,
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
        console.error(error);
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


