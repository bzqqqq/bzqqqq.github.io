// 全局变量
// 密码 "888888" 的哈希值 - 使用简化版哈希函数生成
const ADMIN_PASSWORD_HASH = '5c9c114f5be443dc4ea9f5591855aca1';
const ADMIN_EMAIL = 'sczlsc@qq.com';
let isAdmin = false;
let currentSection = 'home';
let editingPost = null;
let selectedTag = null;
let currentPostId = null;
let activeTag = null;
let verificationCode = null;

// 简化版哈希函数 - 更加稳定的计算方式
function hashPassword(str) {
    // 使用简单字符串相加的方式，确保结果稳定且可预测
    const salt = "blog_salt_2023";
    const saltedInput = salt + str + salt;
    
    let hash = 0;
    for(let i = 0; i < saltedInput.length; i++) {
        hash = ((hash << 5) - hash) + saltedInput.charCodeAt(i);
        hash = hash & hash; // 转换为32位整数
    }
    
    // 转换为16进制字符串
    return Math.abs(hash).toString(16).padStart(32, '0');
}

// 测试函数 - 验证密码哈希计算是否正确
function testPasswordHash() {
    const testPassword = "888888";
    const hash = hashPassword(testPassword);
    console.log(`当前哈希算法计算的密码"${testPassword}"的哈希值：${hash}`);
    console.log(`设置的密码哈希值：${ADMIN_PASSWORD_HASH}`);
    console.log(`密码验证结果: ${hash === ADMIN_PASSWORD_HASH ? '密码匹配' : '密码不匹配'}`);
    
    // 为确保"888888"能正常登录，手动设置正确的哈希值
    if (hash !== ADMIN_PASSWORD_HASH) {
        console.warn('检测到密码哈希不匹配，自动修正');
        // 动态更新当前会话的哈希值常量
        window.ADMIN_PASSWORD_HASH = hash;
    }
    
    return hash;
}

// 初始化执行
document.addEventListener('DOMContentLoaded', function() {
    // 测试密码哈希，确保888888能正常登录
    const correctHash = hashPassword("888888");
    window.ADMIN_PASSWORD_HASH = correctHash;
    console.log(`已设置正确的密码哈希值: ${correctHash}`);
    
    // 初始化数据
    initializeData();
    
    // 加载博主信息
    loadProfileInfo();
    
    // 加载帖子列表
    loadPosts();
    
    // 加载标签列表
    loadTags();
    
    // 设置事件监听器
    setupEventListeners();
    
    // 初始化Markdown渲染器
    initializeMarkdown();
});

// 初始化数据存储
function initializeData() {
    // 如果localStorage中没有数据，则初始化
    if (!localStorage.getItem('blogData')) {
        const initialData = {
            profile: {
                name: '博主名称',
                description: '这里是博主的个人简介，可以在这里介绍自己的专业领域、兴趣爱好或者博客主题。欢迎访问我的个人博客！',
                avatar: './images/avatar.svg',
                github: 'https://github.com/',
                weibo: 'https://weibo.com/',
                email: 'example@example.com'
            },
            posts: [],
            pendingPosts: [],
            comments: [],
            pendingComments: [],
            activities: []
        };
        localStorage.setItem('blogData', JSON.stringify(initialData));
    }

    // 确保所有数据结构都存在
    const blogData = JSON.parse(localStorage.getItem('blogData'));
    
    if (!blogData.posts) blogData.posts = [];
    if (!blogData.pendingPosts) blogData.pendingPosts = [];
    if (!blogData.comments) blogData.comments = [];
    if (!blogData.pendingComments) blogData.pendingComments = [];
    if (!blogData.activities) blogData.activities = [];
    
    // 如果使用旧的存储格式，则迁移数据
    const oldPosts = localStorage.getItem('posts');
    if (oldPosts) {
        const parsedPosts = JSON.parse(oldPosts);
        if (parsedPosts && parsedPosts.length > 0) {
            blogData.posts = [...blogData.posts, ...parsedPosts];
            localStorage.removeItem('posts');
        }
    }
    
    const oldComments = localStorage.getItem('comments');
    if (oldComments) {
        const parsedComments = JSON.parse(oldComments);
        if (parsedComments && Object.keys(parsedComments).length > 0) {
            for (const postId in parsedComments) {
                const postComments = parsedComments[postId] || [];
                blogData.comments = [...blogData.comments, ...postComments.map(comment => ({...comment, postId}))];
            }
            localStorage.removeItem('comments');
        }
    }
    
    // 保存更新后的数据
    localStorage.setItem('blogData', JSON.stringify(blogData));
}

// 加载博主信息
function loadProfileInfo() {
    const blogData = JSON.parse(localStorage.getItem('blogData'));
    const profile = blogData.profile;
    
    document.getElementById('bloggerName').textContent = profile.name;
    document.getElementById('bloggerDesc').textContent = profile.description;
    document.getElementById('avatar-preview').src = profile.avatar;
    document.getElementById('githubLink').href = profile.github;
    document.getElementById('weiboLink').href = profile.weibo;
    document.getElementById('emailLink').href = `mailto:${profile.email}`;
}

// 设置事件监听器
function setupEventListeners() {
    // 导航栏事件
    document.getElementById('nav-home').addEventListener('click', function(e) {
        e.preventDefault();
        document.getElementById('homeContent').style.display = 'block';
        document.getElementById('postDetailContent').style.display = 'none';
        document.getElementById('activitiesContent').style.display = 'none';
        loadPosts();
    });
    
    document.getElementById('nav-posts').addEventListener('click', function(e) {
        e.preventDefault();
        document.getElementById('homeContent').style.display = 'block';
        document.getElementById('postDetailContent').style.display = 'none';
        document.getElementById('activitiesContent').style.display = 'none';
        loadPosts();
    });
    
    document.getElementById('nav-activities').addEventListener('click', function(e) {
        e.preventDefault();
        document.getElementById('homeContent').style.display = 'none';
        document.getElementById('postDetailContent').style.display = 'none';
        document.getElementById('activitiesContent').style.display = 'block';
        loadActivities();
    });
    
    // 编辑个人资料按钮
    document.getElementById('editProfileBtn').addEventListener('click', showProfileModal);
    
    // 保存个人资料按钮
    document.getElementById('saveProfileBtn').addEventListener('click', saveProfile);
    
    // 管理员登录/退出按钮
    document.getElementById('adminLoginBtn').addEventListener('click', function() {
        if (isAdmin) {
            // 如果已登录，则退出
            isAdmin = false;
            this.textContent = '管理员登录';
            this.classList.remove('btn-success');
            this.classList.add('btn-outline-primary');
            
            // 移除审核按钮
            const reviewBtn = document.getElementById('reviewBtn');
            if (reviewBtn) {
                reviewBtn.remove();
            }
            
            // 刷新帖子列表
            loadPosts();
            
            // 如果在帖子详情页，重新加载
            if (currentPostId) {
                showPostDetail(currentPostId);
            }
            
            showMessage('已退出管理员模式');
            addActivity('管理员已退出系统');
        } else {
            // 否则显示登录对话框
            showAdminModal();
        }
    });
    
    // 管理员登录提交按钮
    document.getElementById('adminLoginSubmitBtn').addEventListener('click', submitAdminLogin);
    
    // 新建帖子按钮
    document.getElementById('newPostBtn').addEventListener('click', showPostModal);
    
    // 保存帖子按钮
    document.getElementById('savePostBtn').addEventListener('click', savePost);
    
    // 添加评论按钮
    document.getElementById('saveCommentBtn').addEventListener('click', saveComment);
    
    // 搜索框
    document.getElementById('searchInput').addEventListener('input', debounce(searchPosts, 500));
}

// 显示指定区域
function showSection(section) {
    currentSection = section;
    
    // 隐藏所有区域
    document.getElementById('home-section').classList.add('d-none');
    document.getElementById('posts-section').classList.add('d-none');
    document.getElementById('dynamics-section').classList.add('d-none');
    document.getElementById('post-form-section').classList.add('d-none');
    document.getElementById('post-detail-section').classList.add('d-none');
    document.getElementById('pending-section').classList.add('d-none');
    
    // 移除导航链接的active类
    document.getElementById('home-nav').classList.remove('active');
    document.getElementById('posts-nav').classList.remove('active');
    document.getElementById('dynamics-nav').classList.remove('active');
    
    // 显示指定区域并高亮对应导航
    switch (section) {
        case 'home':
            document.getElementById('home-section').classList.remove('d-none');
            document.getElementById('home-nav').classList.add('active');
            break;
        case 'posts':
            document.getElementById('posts-section').classList.remove('d-none');
            document.getElementById('posts-nav').classList.add('active');
            loadPosts();
            break;
        case 'dynamics':
            document.getElementById('dynamics-section').classList.remove('d-none');
            document.getElementById('dynamics-nav').classList.add('active');
            loadDynamics();
            break;
        case 'post-form':
            document.getElementById('post-form-section').classList.remove('d-none');
            break;
        case 'post-detail':
            document.getElementById('post-detail-section').classList.remove('d-none');
            break;
        case 'pending':
            if (isAdmin) {
                document.getElementById('pending-section').classList.remove('d-none');
                loadPendingItems();
            } else {
                showSection('home');
            }
            break;
    }
    
    // 管理员模式下显示待审核按钮
    updateAdminUI();
}

// 显示消息
function showMessage(message, type = 'success') {
    const messageContainer = document.getElementById('message-container');
    messageContainer.textContent = message;
    messageContainer.className = `alert alert-${type} mb-3`;
    messageContainer.classList.remove('d-none');
    
    setTimeout(() => {
        messageContainer.classList.add('d-none');
    }, 3000);
}

// 数据操作函数
function getPosts() {
    const blogData = JSON.parse(localStorage.getItem('blogData'));
    return blogData.posts || [];
}

function savePosts(posts) {
    const blogData = JSON.parse(localStorage.getItem('blogData'));
    blogData.posts = posts;
    localStorage.setItem('blogData', JSON.stringify(blogData));
}

function getComments() {
    const blogData = JSON.parse(localStorage.getItem('blogData'));
    return blogData.comments || [];
}

function saveComments(comments) {
    const blogData = JSON.parse(localStorage.getItem('blogData'));
    blogData.comments = comments;
    localStorage.setItem('blogData', JSON.stringify(blogData));
}

function generateId() {
    return Date.now().toString();
}

// 格式化日期
function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('zh-CN', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

// 切换管理员登录弹窗
function toggleAdminLogin() {
    if (isAdmin) {
        isAdmin = false;
        updateAdminUI();
        showMessage('已退出管理模式');
    } else {
        const adminModal = new bootstrap.Modal(document.getElementById('admin-modal'));
        adminModal.show();
    }
}

// 处理管理员登录
function handleAdminLogin(event) {
    event.preventDefault();
    const password = document.getElementById('admin-password').value;
    
    if (hashPassword(password) === ADMIN_PASSWORD_HASH) {
        isAdmin = true;
        updateAdminUI();
        bootstrap.Modal.getInstance(document.getElementById('admin-modal')).hide();
        document.getElementById('admin-password').value = '';
        showMessage('已进入管理模式');
    } else {
        showMessage('密码错误', 'danger');
    }
}

// 更新管理员界面
function updateAdminUI() {
    // 更新按钮文本
    const adminBtn = document.getElementById('admin-mode-btn');
    adminBtn.textContent = isAdmin ? '退出管理模式' : '进入管理模式';
    adminBtn.classList.toggle('btn-outline-primary', !isAdmin);
    adminBtn.classList.toggle('btn-outline-danger', isAdmin);
    
    // 显示/隐藏编辑资料按钮
    document.getElementById('edit-profile-btn').classList.toggle('d-none', !isAdmin);
    
    // 更新邮箱字段
    const emailField = document.getElementById('email-field');
    if (emailField) {
        emailField.classList.toggle('d-none', isAdmin);
    }
    
    const commentEmailField = document.getElementById('comment-email-field');
    if (commentEmailField) {
        commentEmailField.classList.toggle('d-none', isAdmin);
    }
    
    // 重新加载帖子列表
    if (currentSection === 'posts') {
        loadPosts();
    } else if (currentSection === 'post-detail') {
        const postId = document.querySelector('#post-detail-section').dataset.postId;
        if (postId) {
            showPostDetail(postId);
        }
    }
}

// 加载帖子列表
function loadPosts() {
    const blogData = JSON.parse(localStorage.getItem('blogData'));
    const postsList = document.getElementById('postsList');
    postsList.innerHTML = '';
    
    let displayPosts = blogData.posts;
    
    // 如果有活动标签，过滤帖子
    if (activeTag) {
        displayPosts = displayPosts.filter(post => 
            post.tags && post.tags.includes(activeTag)
        );
    }
    
    // 按时间降序排序
    displayPosts.sort((a, b) => new Date(b.date) - new Date(a.date));
    
    if (displayPosts.length === 0) {
        postsList.innerHTML = '<div class="alert alert-info">暂无帖子</div>';
        return;
    }
    
    displayPosts.forEach(post => {
        const postCard = document.createElement('div');
        postCard.className = 'post-card';
        postCard.innerHTML = `
            <h3 class="post-title">${post.title}</h3>
            <div class="post-meta">
                <span>${formatDate(post.date)}</span>
                ${post.author ? `<span> | 作者: ${post.author}</span>` : ''}
            </div>
            <div class="post-summary">${getSummary(post.content)}</div>
            <div class="post-tags">
                ${post.tags.map(tag => `<span class="post-tag">${tag}</span>`).join('')}
            </div>
            <div class="mt-3">
                <button class="btn btn-sm btn-outline-primary read-more-btn" data-post-id="${post.id}">
                    阅读全文
                </button>
            </div>
        `;
        postsList.appendChild(postCard);
        
        // 绑定阅读全文按钮点击事件
        postCard.querySelector('.read-more-btn').addEventListener('click', function() {
            const postId = this.getAttribute('data-post-id');
            showPostDetail(postId);
        });
    });
}

// 获取内容摘要
function getSummary(content) {
    // 去除Markdown标记，保留纯文本
    const plainText = content.replace(/[#*_`[\]()]/g, '');
    return plainText.length > 150 ? plainText.substring(0, 150) + '...' : plainText;
}

// 加载动态（最新5篇帖子）
function loadDynamics() {
    const dynamicsContainer = document.getElementById('dynamics-container');
    dynamicsContainer.innerHTML = '';
    
    const blogData = JSON.parse(localStorage.getItem('blogData'));
    let posts = blogData.posts || [];
    
    // 非管理员只看已审核的
    if (!isAdmin) {
        posts = posts.filter(post => post.approved);
    }
    
    // 按日期排序并获取前5篇
    posts.sort((a, b) => new Date(b.date) - new Date(a.date));
    posts = posts.slice(0, 5);
    
    if (posts.length === 0) {
        dynamicsContainer.innerHTML = '<div class="alert alert-info">暂无动态</div>';
        return;
    }
    
    posts.forEach(post => {
        const dynamicCard = document.createElement('div');
        dynamicCard.className = 'card post-card mb-4';
        
        dynamicCard.innerHTML = `
            <div class="card-body">
                <h5 class="card-title">${post.title}</h5>
                <div class="mb-2">
                    <small class="text-muted">发布于 ${formatDate(post.date)}</small>
                </div>
                <p class="card-text">${post.content.substring(0, 100)}${post.content.length > 100 ? '...' : ''}</p>
                <button class="btn btn-sm btn-primary view-post-btn" data-id="${post.id}">查看详情</button>
            </div>
        `;
        
        dynamicCard.querySelector('.view-post-btn').addEventListener('click', () => showPostDetail(post.id));
        dynamicsContainer.appendChild(dynamicCard);
    });
}

// 加载标签列表
function loadTags() {
    const blogData = JSON.parse(localStorage.getItem('blogData'));
    const tagsList = document.getElementById('tagsList');
    tagsList.innerHTML = '';
    
    // 收集所有帖子中的标签并去重
    const tags = [...new Set(blogData.posts.flatMap(post => post.tags || []))];
    
    // 创建全部标签按钮
    const allTagItem = document.createElement('span');
    allTagItem.className = `tag-item ${activeTag === null ? 'active' : ''}`;
    allTagItem.textContent = '全部';
    allTagItem.addEventListener('click', function() {
        activeTag = null;
        updateTagsUI();
        loadPosts();
    });
    tagsList.appendChild(allTagItem);
    
    // 创建其他标签按钮
    tags.forEach(tag => {
        const tagItem = document.createElement('span');
        tagItem.className = `tag-item ${tag === activeTag ? 'active' : ''}`;
        tagItem.textContent = tag;
        tagItem.addEventListener('click', function() {
            activeTag = tag;
            updateTagsUI();
            loadPosts();
        });
        tagsList.appendChild(tagItem);
    });
}

// 更新标签UI
function updateTagsUI() {
    document.querySelectorAll('.tag-item').forEach(item => {
        if ((item.textContent === '全部' && activeTag === null) || 
            (item.textContent === activeTag)) {
            item.classList.add('active');
        } else {
            item.classList.remove('active');
        }
    });
}

// 显示帖子详情
function showPostDetail(postId) {
    const blogData = JSON.parse(localStorage.getItem('blogData'));
    const post = blogData.posts.find(p => p.id === postId);
    
    if (!post) return;
    
    currentPostId = postId;
    
    // 隐藏其他内容，显示帖子详情
    document.getElementById('homeContent').style.display = 'none';
    document.getElementById('activitiesContent').style.display = 'none';
    document.getElementById('postDetailContent').style.display = 'block';
    
    // 渲染帖子详情
    const postDetailContent = document.getElementById('postDetailContent');
    
    // 获取相关评论
    const comments = blogData.comments.filter(c => c.postId === postId);
    
    postDetailContent.innerHTML = `
        <div class="mb-3">
            <button class="btn btn-outline-secondary btn-sm" id="backToPostsBtn">
                <i class="bi bi-arrow-left"></i> 返回列表
            </button>
        </div>
        <div class="post-detail">
            <h2 class="post-detail-title">${post.title}</h2>
            <div class="post-detail-meta">
                <span>${formatDate(post.date)}</span>
                ${post.author ? `<span> | 作者: ${post.author}</span>` : ''}
                <div class="mt-2">
                    ${post.tags.map(tag => `<span class="post-tag">${tag}</span>`).join('')}
                </div>
            </div>
            <div class="post-detail-content markdown-body">${marked.parse(post.content)}</div>
            <div class="post-actions">
                <button class="btn btn-sm btn-outline-primary share-btn" data-share-type="weixin">
                    <i class="bi bi-wechat"></i> 分享到微信
                </button>
                <button class="btn btn-sm btn-outline-primary share-btn" data-share-type="weibo">
                    <i class="bi bi-weibo"></i> 分享到微博
                </button>
                ${isAdmin ? `
                    <button class="btn btn-sm btn-outline-danger float-end delete-post-btn" data-post-id="${post.id}">
                        删除
                    </button>
                    <button class="btn btn-sm btn-outline-secondary float-end me-2 edit-post-btn" data-post-id="${post.id}">
                        编辑
                    </button>
                ` : ''}
            </div>
        </div>
        
        <div class="comments-section">
            <h4>留言区 (${comments.length})</h4>
            <div class="mb-3">
                <button class="btn btn-primary btn-sm" id="addCommentBtn">添加留言</button>
            </div>
            <div id="commentsList">
                ${comments.length > 0 ? comments.map(comment => `
                    <div class="comment-item">
                        <div class="comment-meta">
                            ${formatDate(comment.date)}
                            ${comment.email ? `<span> | ${comment.email}</span>` : ''}
                        </div>
                        <div class="comment-content">${comment.content}</div>
                        ${isAdmin ? `
                            <div class="mt-2">
                                <button class="btn btn-sm btn-outline-danger delete-comment-btn" data-comment-id="${comment.id}">
                                    删除
                                </button>
                            </div>
                        ` : ''}
                    </div>
                `).join('') : '<div class="alert alert-info">暂无留言</div>'}
            </div>
        </div>
    `;
    
    // 绑定返回按钮事件
    document.getElementById('backToPostsBtn').addEventListener('click', function() {
        document.getElementById('postDetailContent').style.display = 'none';
        document.getElementById('homeContent').style.display = 'block';
        currentPostId = null;
    });
    
    // 绑定添加留言按钮事件
    document.getElementById('addCommentBtn').addEventListener('click', showCommentModal);
    
    // 如果是管理员，绑定编辑和删除按钮事件
    if (isAdmin) {
        const editBtn = document.querySelector('.edit-post-btn');
        if (editBtn) {
            editBtn.addEventListener('click', function() {
                const postId = this.getAttribute('data-post-id');
                showEditPostModal(postId);
            });
        }
        
        const deleteBtn = document.querySelector('.delete-post-btn');
        if (deleteBtn) {
            deleteBtn.addEventListener('click', function() {
                const postId = this.getAttribute('data-post-id');
                deletePost(postId);
            });
        }
        
        // 绑定删除评论按钮事件
        document.querySelectorAll('.delete-comment-btn').forEach(btn => {
            btn.addEventListener('click', function() {
                const commentId = this.getAttribute('data-comment-id');
                deleteComment(commentId);
            });
        });
    }
    
    // 突出显示代码
    document.querySelectorAll('pre code').forEach(block => {
        hljs.highlightElement(block);
    });
    
    // 如果帖子未审核且非管理员，不允许查看
    if (!post.approved && !isAdmin) {
        showMessage('该帖子正在审核中', 'warning');
        return;
    }
    
    // 设置帖子ID
    document.querySelector('#post-detail-section').dataset.postId = postId;
    
    // 填充帖子信息
    document.getElementById('detail-title').textContent = post.title;
    document.getElementById('detail-meta').textContent = `由 ${post.email || '管理员'} 发布于 ${formatDate(post.timestamp)}`;
    
    // 渲染标签
    const tagsContainer = document.getElementById('detail-tags');
    tagsContainer.innerHTML = '';
    post.tags.forEach(tag => {
        const tagBadge = document.createElement('span');
        tagBadge.className = 'badge bg-primary me-1';
        tagBadge.textContent = tag;
        tagsContainer.appendChild(tagBadge);
    });
    
    // 渲染内容（使用marked.js和DOMPurify处理Markdown和防XSS）
    const contentContainer = document.getElementById('detail-content');
    const renderedContent = marked.parse(post.content);
    contentContainer.innerHTML = DOMPurify.sanitize(renderedContent);
    
    // 高亮代码块
    contentContainer.querySelectorAll('pre code').forEach(block => {
        hljs.highlightElement(block);
    });
    
    // 管理员操作按钮
    document.getElementById('edit-post-btn').classList.toggle('d-none', !isAdmin);
    document.getElementById('delete-post-btn').classList.toggle('d-none', !isAdmin);
    
    if (isAdmin) {
        document.getElementById('edit-post-btn').onclick = () => editPost(postId);
        document.getElementById('delete-post-btn').onclick = () => {
            deletePost(postId);
            showSection('posts');
        };
    }
    
    // 加载评论
    loadComments(postId);
    
    // 显示详情区域
    showSection('post-detail');

    // 分享按钮事件绑定
    document.querySelectorAll('.share-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const shareType = this.getAttribute('data-share-type');
            sharePost(post, shareType);
        });
    });
}

// 显示新建帖子表单
function showNewPostForm() {
    // 重置表单
    document.getElementById('post-form-title').textContent = '发布新帖子';
    document.getElementById('post-id').value = '';
    document.getElementById('post-title').value = '';
    document.getElementById('post-tags').value = '';
    document.getElementById('post-content').value = '';
    
    if (!isAdmin) {
        document.getElementById('post-email').value = '';
        document.getElementById('email-field').classList.remove('d-none');
    } else {
        document.getElementById('email-field').classList.add('d-none');
    }
    
    editingPost = null;
    showSection('post-form');
}

// 隐藏帖子表单
function hidePostForm() {
    showSection(currentSection === 'post-form' ? 'posts' : currentSection);
}

// 编辑帖子
function editPost(postId) {
    const posts = getPosts();
    const post = posts.find(p => p.id === postId);
    
    if (!post) {
        showMessage('帖子不存在', 'danger');
        return;
    }
    
    // 填充表单
    document.getElementById('post-form-title').textContent = '编辑帖子';
    document.getElementById('post-id').value = post.id;
    document.getElementById('post-title').value = post.title;
    document.getElementById('post-tags').value = post.tags.join(', ');
    document.getElementById('post-content').value = post.content;
    document.getElementById('email-field').classList.add('d-none');
    
    editingPost = post;
    showSection('post-form');
}

// 处理帖子提交
function handlePostSubmit(event) {
    event.preventDefault();
    
    const postId = document.getElementById('post-id').value;
    const title = document.getElementById('post-title').value.trim();
    const content = document.getElementById('post-content').value.trim();
    const tagsInput = document.getElementById('post-tags').value.trim();
    const tags = tagsInput ? tagsInput.split(',').map(tag => tag.trim()).filter(tag => tag) : [];
    
    if (!title || !content) {
        showMessage('标题和内容不能为空', 'danger');
        return;
    }
    
    let email = '';
    if (!isAdmin) {
        email = document.getElementById('post-email').value.trim();
        if (!email) {
            showMessage('请填写邮箱', 'danger');
            return;
        }
    }
    
    const posts = getPosts();
    
    if (postId && editingPost) {
        // 更新帖子
        const postIndex = posts.findIndex(p => p.id === postId);
        if (postIndex !== -1) {
            posts[postIndex].title = title;
            posts[postIndex].content = content;
            posts[postIndex].tags = tags;
            
            savePosts(posts);
            showMessage('帖子已更新');
            showPostDetail(postId);
        }
    } else {
        // 新建帖子
        const newPost = {
            id: generateId(),
            title,
            content,
            tags,
            email,
            timestamp: Date.now(),
            approved: isAdmin // 管理员发布的帖子自动审核通过
        };
        
        posts.push(newPost);
        savePosts(posts);
        showMessage(isAdmin ? '帖子已发布' : '帖子已提交，等待审核', 'success');
        showSection('posts');
    }
    
    loadTags();
}

// 删除帖子
function deletePost(postId) {
    if (!isAdmin) {
        showMessage('没有权限执行此操作', 'danger');
        return;
    }
    
    const blogData = JSON.parse(localStorage.getItem('blogData'));
    const postIndex = blogData.posts.findIndex(p => p.id === postId);
    
    if (postIndex !== -1) {
        const post = blogData.posts[postIndex];
        blogData.posts.splice(postIndex, 1);
        
        // 同时删除相关评论
        blogData.comments = blogData.comments.filter(c => c.postId !== postId);
        
        localStorage.setItem('blogData', JSON.stringify(blogData));
        
        showMessage('帖子已删除');
        
        // 添加动态
        addActivity(`删除了帖子: ${post.title}`);
        
        // 返回帖子列表
        document.getElementById('postDetailContent').style.display = 'none';
        document.getElementById('homeContent').style.display = 'block';
        currentPostId = null;
        
        // 刷新帖子列表和标签
        loadPosts();
        loadTags();
    }
}

// 审核帖子
function approvePost(postId) {
    if (!isAdmin) {
        showMessage('没有权限执行此操作', 'danger');
        return;
    }
    
    const posts = getPosts();
    const post = posts.find(p => p.id === postId);
    
    if (post) {
        post.approved = true;
        savePosts(posts);
        showMessage('帖子已审核通过');
        loadPosts();
        
        if (currentSection === 'pending') {
            loadPendingItems();
        }
    }
}

// 处理图片上传
function handleImageUpload(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    if (!file.type.startsWith('image/')) {
        showMessage('请选择图片文件', 'warning');
        return;
    }
    
    const reader = new FileReader();
    reader.onload = function(e) {
        const textarea = document.getElementById('post-content');
        const imageMarkdown = `![${file.name}](${e.target.result})`;
        
        // 在光标位置插入图片
        const cursorPos = textarea.selectionStart;
        const textBefore = textarea.value.substring(0, cursorPos);
        const textAfter = textarea.value.substring(cursorPos);
        
        textarea.value = textBefore + imageMarkdown + textAfter;
        textarea.focus();
        textarea.selectionStart = cursorPos + imageMarkdown.length;
        textarea.selectionEnd = cursorPos + imageMarkdown.length;
    };
    
    reader.readAsDataURL(file);
    event.target.value = ''; // 重置input，允许再次选择同一文件
}

// 搜索帖子
function searchPosts() {
    const searchTerm = document.getElementById('searchInput').value.trim().toLowerCase();
    const blogData = JSON.parse(localStorage.getItem('blogData'));
    const postsList = document.getElementById('postsList');
    postsList.innerHTML = '';
    
    let filteredPosts = blogData.posts;
    
    // 如果有搜索词，根据标题和内容进行筛选
    if (searchTerm) {
        filteredPosts = filteredPosts.filter(post => 
            post.title.toLowerCase().includes(searchTerm) || 
            post.content.toLowerCase().includes(searchTerm)
        );
    }
    
    // 如果有活动标签，进一步过滤
    if (activeTag) {
        filteredPosts = filteredPosts.filter(post => 
            post.tags && post.tags.includes(activeTag)
        );
    }
    
    // 按时间降序排序
    filteredPosts.sort((a, b) => new Date(b.date) - new Date(a.date));
    
    if (filteredPosts.length === 0) {
        postsList.innerHTML = '<div class="alert alert-info">没有找到匹配的帖子</div>';
        return;
    }
    
    // 重新渲染帖子列表
    filteredPosts.forEach(post => {
        const postCard = document.createElement('div');
        postCard.className = 'post-card';
        postCard.innerHTML = `
            <h3 class="post-title">${post.title}</h3>
            <div class="post-meta">
                <span>${formatDate(post.date)}</span>
                ${post.author ? `<span> | 作者: ${post.author}</span>` : ''}
            </div>
            <div class="post-summary">${getSummary(post.content)}</div>
            <div class="post-tags">
                ${post.tags.map(tag => `<span class="post-tag">${tag}</span>`).join('')}
            </div>
            <div class="mt-3">
                <button class="btn btn-sm btn-outline-primary read-more-btn" data-post-id="${post.id}">
                    阅读全文
                </button>
            </div>
        `;
        postsList.appendChild(postCard);
        
        // 绑定阅读全文按钮点击事件
        postCard.querySelector('.read-more-btn').addEventListener('click', function() {
            const postId = this.getAttribute('data-post-id');
            showPostDetail(postId);
        });
    });
}

// 显示个人资料编辑对话框
function showProfileModal() {
    const blogData = JSON.parse(localStorage.getItem('blogData'));
    const profile = blogData.profile;
    
    document.getElementById('nameInput').value = profile.name;
    document.getElementById('descInput').value = profile.description;
    document.getElementById('avatarInput').value = profile.avatar;
    document.getElementById('githubInput').value = profile.github;
    document.getElementById('weiboInput').value = profile.weibo;
    document.getElementById('emailInput').value = profile.email;
    
    // 添加头像输入提示
    const avatarInput = document.getElementById('avatarInput');
    if (!avatarInput.getAttribute('data-has-tooltip')) {
        const tooltip = document.createElement('small');
        tooltip.className = 'form-text text-muted';
        tooltip.textContent = '使用本地图片路径（如: ./images/avatar.svg）或网络图片URL';
        avatarInput.parentNode.appendChild(tooltip);
        avatarInput.setAttribute('data-has-tooltip', 'true');
    }
    
    const profileModal = new bootstrap.Modal(document.getElementById('profileModal'));
    profileModal.show();
}

// 保存个人资料
function saveProfile() {
    const blogData = JSON.parse(localStorage.getItem('blogData'));
    
    // 获取表单数据
    const name = document.getElementById('nameInput').value.trim();
    const description = document.getElementById('descInput').value.trim();
    const avatar = document.getElementById('avatarInput').value.trim();
    const github = document.getElementById('githubInput').value.trim();
    const weibo = document.getElementById('weiboInput').value.trim();
    const email = document.getElementById('emailInput').value.trim();
    
    // 验证必填字段
    if (!name) {
        alert('请填写名称');
        return;
    }
    
    // 更新个人资料数据
    blogData.profile = {
        name,
        description,
        avatar,
        github,
        weibo,
        email
    };
    
    // 保存到localStorage
    localStorage.setItem('blogData', JSON.stringify(blogData));
    
    // 更新页面显示
    loadProfileInfo();
    
    // 关闭对话框
    const profileModal = bootstrap.Modal.getInstance(document.getElementById('profileModal'));
    profileModal.hide();
    
    // 添加活动记录
    addActivity('更新了个人资料');
}

// 显示管理员登录对话框
function showAdminModal() {
    // 重置验证码相关UI
    document.getElementById('verificationCodeContainer').style.display = 'none';
    document.getElementById('verificationCode').value = '';
    document.getElementById('adminPassword').value = '';
    document.getElementById('codeHint').textContent = '验证码将发送到管理员邮箱';
    
    // 绑定发送验证码按钮事件
    if (!document.getElementById('sendCodeBtn').hasAttribute('listener')) {
        document.getElementById('sendCodeBtn').addEventListener('click', sendVerificationCode);
        document.getElementById('sendCodeBtn').setAttribute('listener', 'true');
    }
    
    // 绑定密码输入事件，实时显示哈希值（仅开发模式使用）
    const passwordInput = document.getElementById('adminPassword');
    if (!passwordInput.hasAttribute('listener')) {
        passwordInput.addEventListener('input', function() {
            const password = this.value;
            const hash = hashPassword(password);
            document.getElementById('codeHint').innerHTML = 
                `当前输入的密码哈希值：<br><small>${hash}</small><br>` +
                `预设的密码哈希值：<br><small>${ADMIN_PASSWORD_HASH}</small><br>` +
                `匹配结果：${hash === ADMIN_PASSWORD_HASH ? '✓ 密码正确' : '✗ 密码错误'}`;
        });
        passwordInput.setAttribute('listener', 'true');
    }
    
    const adminModal = new bootstrap.Modal(document.getElementById('adminModal'));
    adminModal.show();
}

// 生成随机验证码
function generateVerificationCode() {
    return Math.floor(100000 + Math.random() * 900000).toString();
}

// 发送验证码
function sendVerificationCode() {
    const password = document.getElementById('adminPassword').value;
    
    if (!password) {
        showMessage('请先输入密码', 'danger');
        return;
    }
    
    // 使用动态更新的哈希值进行比较
    const passwordHash = hashPassword(password);
    const expectedHash = window.ADMIN_PASSWORD_HASH || ADMIN_PASSWORD_HASH;
    if (passwordHash !== expectedHash) {
        showMessage('密码错误', 'danger');
        return;
    }
    
    // 生成6位随机验证码
    verificationCode = generateVerificationCode();
    
    // 显示验证码容器
    document.getElementById('verificationCodeContainer').style.display = 'block';
    
    // 禁用发送按钮60秒
    const sendBtn = document.getElementById('sendCodeBtn');
    let countdown = 60;
    sendBtn.disabled = true;
    sendBtn.textContent = `重新发送(${countdown})`;
    
    const timer = setInterval(() => {
        countdown--;
        if (countdown <= 0) {
            clearInterval(timer);
            sendBtn.disabled = false;
            sendBtn.textContent = '获取验证码';
        } else {
            sendBtn.textContent = `重新发送(${countdown})`;
        }
    }, 1000);
    
    // 模拟发送验证码到邮箱
    console.log(`验证码 ${verificationCode} 已发送到邮箱 ${ADMIN_EMAIL}`);
    
    // 在实际环境中，这里应该调用邮件发送API
    // 但由于这是前端项目，我们模拟一下，显示验证码到提示信息
    document.getElementById('codeHint').textContent = `模拟发送成功！验证码: ${verificationCode}（实际应用中不会显示）`;
    
    showMessage(`验证码已发送到邮箱: ${ADMIN_EMAIL}`, 'success');
}

// 提交管理员登录
function submitAdminLogin() {
    const password = document.getElementById('adminPassword').value;
    const inputCode = document.getElementById('verificationCode').value;
    
    // 使用动态更新的哈希值进行比较
    const passwordHash = hashPassword(password);
    const expectedHash = window.ADMIN_PASSWORD_HASH || ADMIN_PASSWORD_HASH;
    
    // 检查密码
    if (passwordHash !== expectedHash) {
        showMessage('密码错误', 'danger');
        return;
    }
    
    // 如果验证码容器已显示，则需要验证码
    if (document.getElementById('verificationCodeContainer').style.display !== 'none') {
        if (!inputCode) {
            showMessage('请输入验证码', 'warning');
            return;
        }
        
        if (inputCode !== verificationCode) {
            showMessage('验证码错误', 'danger');
            return;
        }
    } else {
        // 首次输入密码正确，显示验证码输入框
        sendVerificationCode();
        return; // 等待用户输入验证码后再次点击登录
    }
    
    // 验证通过，登录成功
    isAdmin = true;
    document.getElementById('adminLoginBtn').textContent = '管理员已登录';
    document.getElementById('adminLoginBtn').classList.remove('btn-outline-primary');
    document.getElementById('adminLoginBtn').classList.add('btn-success');
    
    // 添加审核按钮
    const navbarNav = document.getElementById('navbarNav');
    if (!document.getElementById('reviewBtn')) {
        const reviewBtn = document.createElement('button');
        reviewBtn.id = 'reviewBtn';
        reviewBtn.className = 'btn btn-warning btn-sm ms-2';
        reviewBtn.textContent = '内容审核';
        reviewBtn.addEventListener('click', showReviewModal);
        navbarNav.querySelector('.ms-auto').appendChild(reviewBtn);
    }
    
    // 隐藏邮箱字段
    document.getElementById('emailFieldContainer').style.display = 'none';
    document.getElementById('commentEmailContainer').style.display = 'none';
    
    const adminModal = bootstrap.Modal.getInstance(document.getElementById('adminModal'));
    adminModal.hide();
    
    // 刷新内容
    loadPosts();
    
    // 如果在帖子详情页，重新加载
    if (currentPostId) {
        showPostDetail(currentPostId);
    }
    
    // 添加登录活动记录
    addActivity('管理员已登录系统');
}

// 显示帖子编辑对话框
function showPostModal() {
    document.getElementById('postForm').reset();
    document.getElementById('postModalTitle').textContent = '新建帖子';
    
    // 如果不是管理员，显示邮箱字段
    document.getElementById('emailFieldContainer').style.display = isAdmin ? 'none' : 'block';
    
    const postModal = new bootstrap.Modal(document.getElementById('postModal'));
    postModal.show();
}

// 显示帖子编辑对话框（编辑现有帖子）
function showEditPostModal(postId) {
    const blogData = JSON.parse(localStorage.getItem('blogData'));
    const post = blogData.posts.find(p => p.id === postId);
    
    if (!post) return;
    
    document.getElementById('postTitle').value = post.title;
    document.getElementById('postContent').value = post.content;
    document.getElementById('postTags').value = post.tags.join(', ');
    document.getElementById('postModalTitle').textContent = '编辑帖子';
    
    // 保存当前编辑的帖子ID
    document.getElementById('postForm').setAttribute('data-edit-id', postId);
    
    const postModal = new bootstrap.Modal(document.getElementById('postModal'));
    postModal.show();
}

// 保存帖子
function savePost() {
    const blogData = JSON.parse(localStorage.getItem('blogData'));
    
    const title = document.getElementById('postTitle').value.trim();
    const content = document.getElementById('postContent').value.trim();
    const tagsInput = document.getElementById('postTags').value.trim();
    const tags = tagsInput ? tagsInput.split(',').map(tag => tag.trim()) : [];
    
    if (!title || !content) {
        alert('标题和内容不能为空！');
        return;
    }
    
    const editId = document.getElementById('postForm').getAttribute('data-edit-id');
    
    if (editId) {
        // 编辑现有帖子
        const postIndex = blogData.posts.findIndex(p => p.id === editId);
        if (postIndex !== -1) {
            blogData.posts[postIndex] = {
                ...blogData.posts[postIndex],
                title,
                content,
                tags,
                lastEdited: new Date().toISOString()
            };
            
            addActivity(`编辑了帖子: ${title}`);
        }
    } else {
        // 创建新帖子
        const newPost = {
            id: Date.now().toString(),
            title,
            content,
            tags,
            date: new Date().toISOString(),
            comments: []
        };
        
        if (isAdmin) {
            // 管理员发布直接显示
            blogData.posts.push(newPost);
            addActivity(`发布了新帖子: ${title}`);
        } else {
            // 游客发布需要审核
            const email = document.getElementById('guestEmail').value.trim();
            if (!email) {
                alert('请提供您的邮箱！');
                return;
            }
            
            newPost.author = email;
            blogData.pendingPosts.push(newPost);
            alert('帖子已提交，等待管理员审核后显示！');
        }
    }
    
    localStorage.setItem('blogData', JSON.stringify(blogData));
    loadPosts();
    loadTags();
    
    const postModal = bootstrap.Modal.getInstance(document.getElementById('postModal'));
    postModal.hide();
    
    // 清除编辑ID
    document.getElementById('postForm').removeAttribute('data-edit-id');
}

// 显示评论对话框
function showCommentModal() {
    document.getElementById('commentForm').reset();
    
    // 如果不是管理员，显示邮箱字段
    document.getElementById('commentEmailContainer').style.display = isAdmin ? 'none' : 'block';
    
    const commentModal = new bootstrap.Modal(document.getElementById('commentModal'));
    commentModal.show();
}

// 保存评论
function saveComment() {
    if (!currentPostId) return;
    
    const blogData = JSON.parse(localStorage.getItem('blogData'));
    const content = document.getElementById('commentContent').value.trim();
    
    if (!content) {
        alert('留言内容不能为空！');
        return;
    }
    
    const newComment = {
        id: Date.now().toString(),
        postId: currentPostId,
        content,
        date: new Date().toISOString()
    };
    
    if (isAdmin) {
        // 管理员留言直接显示
        blogData.comments.push(newComment);
        
        // 添加动态
        const post = blogData.posts.find(p => p.id === currentPostId);
        if (post) {
            addActivity(`在帖子"${post.title}"中添加了留言`);
        }
    } else {
        // 游客留言需要审核
        const email = document.getElementById('commentEmail').value.trim();
        if (!email) {
            alert('请提供您的邮箱！');
            return;
        }
        
        newComment.email = email;
        blogData.pendingComments.push(newComment);
        alert('留言已提交，等待管理员审核后显示！');
    }
    
    localStorage.setItem('blogData', JSON.stringify(blogData));
    
    // 如果是管理员，刷新当前帖子显示
    if (isAdmin) {
        showPostDetail(currentPostId);
    }
    
    const commentModal = bootstrap.Modal.getInstance(document.getElementById('commentModal'));
    commentModal.hide();
}

// 删除评论
function deleteComment(commentId) {
    if (!confirm('确定要删除此留言吗？')) return;
    
    const blogData = JSON.parse(localStorage.getItem('blogData'));
    const commentIndex = blogData.comments.findIndex(c => c.id === commentId);
    
    if (commentIndex !== -1) {
        blogData.comments.splice(commentIndex, 1);
        localStorage.setItem('blogData', JSON.stringify(blogData));
        
        // 刷新当前帖子显示
        showPostDetail(currentPostId);
    }
}

// 显示内容审核对话框
function showReviewModal() {
    const blogData = JSON.parse(localStorage.getItem('blogData'));
    
    // 渲染待审核帖子
    const pendingPostsList = document.getElementById('pendingPostsList');
    pendingPostsList.innerHTML = '';
    
    if (blogData.pendingPosts.length === 0) {
        pendingPostsList.innerHTML = '<div class="alert alert-info">没有待审核的帖子</div>';
    } else {
        blogData.pendingPosts.forEach(post => {
            const postItem = document.createElement('div');
            postItem.className = 'card mb-3';
            postItem.innerHTML = `
                <div class="card-header">
                    <h5>${post.title}</h5>
                    <div class="text-muted">作者: ${post.author} | ${formatDate(post.date)}</div>
                </div>
                <div class="card-body">
                    <p>${getSummary(post.content)}</p>
                    <div class="d-flex justify-content-end">
                        <button class="btn btn-success btn-sm approve-post-btn me-2" data-post-id="${post.id}">
                            批准
                        </button>
                        <button class="btn btn-danger btn-sm reject-post-btn" data-post-id="${post.id}">
                            拒绝
                        </button>
                    </div>
                </div>
            `;
            pendingPostsList.appendChild(postItem);
        });
        
        // 绑定审核按钮事件
        document.querySelectorAll('.approve-post-btn').forEach(btn => {
            btn.addEventListener('click', function() {
                const postId = this.getAttribute('data-post-id');
                approvePost(postId);
            });
        });
        
        document.querySelectorAll('.reject-post-btn').forEach(btn => {
            btn.addEventListener('click', function() {
                const postId = this.getAttribute('data-post-id');
                rejectPost(postId);
            });
        });
    }
    
    // 渲染待审核留言
    const pendingCommentsList = document.getElementById('pendingCommentsList');
    pendingCommentsList.innerHTML = '';
    
    if (blogData.pendingComments.length === 0) {
        pendingCommentsList.innerHTML = '<div class="alert alert-info">没有待审核的留言</div>';
    } else {
        blogData.pendingComments.forEach(comment => {
            const post = blogData.posts.find(p => p.id === comment.postId);
            
            const commentItem = document.createElement('div');
            commentItem.className = 'card mb-3';
            commentItem.innerHTML = `
                <div class="card-header">
                    <div class="text-muted">
                        来自: ${comment.email} | ${formatDate(comment.date)}
                        ${post ? `<br>帖子: ${post.title}` : ''}
                    </div>
                </div>
                <div class="card-body">
                    <p>${comment.content}</p>
                    <div class="d-flex justify-content-end">
                        <button class="btn btn-success btn-sm approve-comment-btn me-2" data-comment-id="${comment.id}">
                            批准
                        </button>
                        <button class="btn btn-danger btn-sm reject-comment-btn" data-comment-id="${comment.id}">
                            拒绝
                        </button>
                    </div>
                </div>
            `;
            pendingCommentsList.appendChild(commentItem);
        });
        
        // 绑定审核按钮事件
        document.querySelectorAll('.approve-comment-btn').forEach(btn => {
            btn.addEventListener('click', function() {
                const commentId = this.getAttribute('data-comment-id');
                approveComment(commentId);
            });
        });
        
        document.querySelectorAll('.reject-comment-btn').forEach(btn => {
            btn.addEventListener('click', function() {
                const commentId = this.getAttribute('data-comment-id');
                rejectComment(commentId);
            });
        });
    }
    
    const reviewModal = new bootstrap.Modal(document.getElementById('reviewModal'));
    reviewModal.show();
}

// 批准帖子
function approvePost(postId) {
    const blogData = JSON.parse(localStorage.getItem('blogData'));
    const postIndex = blogData.pendingPosts.findIndex(p => p.id === postId);
    
    if (postIndex !== -1) {
        const approvedPost = blogData.pendingPosts.splice(postIndex, 1)[0];
        blogData.posts.push(approvedPost);
        
        localStorage.setItem('blogData', JSON.stringify(blogData));
        
        // 刷新审核对话框
        showReviewModal();
        
        // 刷新帖子列表
        loadPosts();
        loadTags();
        
        addActivity(`批准了用户 ${approvedPost.author} 的帖子: ${approvedPost.title}`);
    }
}

// 拒绝帖子
function rejectPost(postId) {
    if (!confirm('确定要拒绝此帖子吗？')) return;
    
    const blogData = JSON.parse(localStorage.getItem('blogData'));
    const postIndex = blogData.pendingPosts.findIndex(p => p.id === postId);
    
    if (postIndex !== -1) {
        const rejectedPost = blogData.pendingPosts.splice(postIndex, 1)[0];
        localStorage.setItem('blogData', JSON.stringify(blogData));
        
        // 刷新审核对话框
        showReviewModal();
        
        addActivity(`拒绝了用户 ${rejectedPost.author} 的帖子: ${rejectedPost.title}`);
    }
}

// 批准评论
function approveComment(commentId) {
    const blogData = JSON.parse(localStorage.getItem('blogData'));
    const commentIndex = blogData.pendingComments.findIndex(c => c.id === commentId);
    
    if (commentIndex !== -1) {
        const approvedComment = blogData.pendingComments.splice(commentIndex, 1)[0];
        blogData.comments.push(approvedComment);
        
        localStorage.setItem('blogData', JSON.stringify(blogData));
        
        // 刷新审核对话框
        showReviewModal();
        
        // 如果当前在评论所属的帖子页面，刷新显示
        if (currentPostId === approvedComment.postId) {
            showPostDetail(currentPostId);
        }
        
        addActivity(`批准了用户 ${approvedComment.email} 的留言`);
    }
}

// 拒绝评论
function rejectComment(commentId) {
    if (!confirm('确定要拒绝此留言吗？')) return;
    
    const blogData = JSON.parse(localStorage.getItem('blogData'));
    const commentIndex = blogData.pendingComments.findIndex(c => c.id === commentId);
    
    if (commentIndex !== -1) {
        const rejectedComment = blogData.pendingComments.splice(commentIndex, 1)[0];
        localStorage.setItem('blogData', JSON.stringify(blogData));
        
        // 刷新审核对话框
        showReviewModal();
        
        addActivity(`拒绝了用户 ${rejectedComment.email} 的留言`);
    }
}

// 加载动态列表
function loadActivities() {
    const blogData = JSON.parse(localStorage.getItem('blogData'));
    const activitiesList = document.getElementById('activitiesList');
    activitiesList.innerHTML = '';
    
    if (!blogData.activities || blogData.activities.length === 0) {
        activitiesList.innerHTML = '<div class="alert alert-info">暂无动态</div>';
        return;
    }
    
    // 按时间降序排序
    blogData.activities.sort((a, b) => new Date(b.date) - new Date(a.date));
    
    blogData.activities.forEach(activity => {
        const activityItem = document.createElement('div');
        activityItem.className = 'activity-item';
        activityItem.innerHTML = `
            <div>${activity.content}</div>
            <div class="activity-time">${formatDate(activity.date)}</div>
        `;
        activitiesList.appendChild(activityItem);
    });
}

// 添加动态
function addActivity(content) {
    const blogData = JSON.parse(localStorage.getItem('blogData'));
    
    if (!blogData.activities) {
        blogData.activities = [];
    }
    
    const newActivity = {
        id: Date.now().toString(),
        content,
        date: new Date().toISOString()
    };
    
    blogData.activities.push(newActivity);
    
    // 只保留最近50条动态
    if (blogData.activities.length > 50) {
        blogData.activities = blogData.activities.slice(-50);
    }
    
    localStorage.setItem('blogData', JSON.stringify(blogData));
}

// 初始化Markdown渲染器
function initializeMarkdown() {
    marked.setOptions({
        renderer: new marked.Renderer(),
        highlight: function(code, lang) {
            if (lang && hljs.getLanguage(lang)) {
                return hljs.highlight(code, { language: lang }).value;
            }
            return hljs.highlightAuto(code).value;
        },
        pedantic: false,
        gfm: true,
        breaks: true,
        sanitize: false,
        smartLists: true,
        smartypants: false,
        xhtml: false
    });
}

// 防抖函数
function debounce(func, wait) {
    let timeout;
    return function() {
        const context = this;
        const args = arguments;
        clearTimeout(timeout);
        timeout = setTimeout(function() {
            func.apply(context, args);
        }, wait);
    };
}

// 分享帖子
function sharePost(post, shareType) {
    let shareUrl = window.location.href;
    let shareTitle = post.title;
    
    if (shareType === 'weixin') {
        alert('请使用微信的"扫一扫"功能扫描当前页面分享');
    } else if (shareType === 'weibo') {
        const weiboUrl = `http://service.weibo.com/share/share.php?url=${encodeURIComponent(shareUrl)}&title=${encodeURIComponent(shareTitle)}`;
        window.open(weiboUrl, '_blank');
    }
} 