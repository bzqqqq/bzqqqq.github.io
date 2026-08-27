// edit.js 编辑页面逻辑
function getQueryParam(name) {
    const url = new URL(window.location.href);
    return url.searchParams.get(name);
}
function save(key, value) { localStorage.setItem(key, JSON.stringify(value)); }
function load(key, def) { let v = localStorage.getItem(key); return v ? JSON.parse(v) : def; }

// 全局变量
const ADMIN_PASSWORD = '888888';
let isAdmin = false;
let editMode = false;
let postId = null;
let blogData = null;
let currentEditId = null;

// 页面加载完成后执行
document.addEventListener('DOMContentLoaded', () => {
    setupEventListeners();
    
    // 检查URL参数，看是否是编辑模式
    const urlParams = new URLSearchParams(window.location.search);
    postId = urlParams.get('id');
    
    if (postId) {
        editMode = true;
    }
    
    // 加载数据
    loadBlogData();
    
    // 初始化Markdown渲染器
    initializeMarkdown();
});

// 设置事件监听器
function setupEventListeners() {
    // 密码验证
    document.getElementById('password-form').addEventListener('submit', handlePasswordSubmit);
    
    // 编辑器表单
    document.getElementById('editor-form').addEventListener('submit', handleEditorSubmit);
    document.getElementById('preview-btn').addEventListener('click', updatePreview);
    
    // 插入图片
    document.getElementById('insert-image-btn').addEventListener('click', () => document.getElementById('image-upload').click());
    document.getElementById('image-upload').addEventListener('change', handleImageUpload);
    
    // 编辑器实时预览
    document.getElementById('post-title').addEventListener('input', updatePreview);
    document.getElementById('post-tags').addEventListener('input', updatePreview);
    document.getElementById('post-content').addEventListener('input', updatePreview);
    
    // 编辑类型切换
    document.getElementById('editType').addEventListener('change', function() {
        if (this.value === 'post') {
            document.getElementById('postEditor').style.display = 'block';
            document.getElementById('profileEditor').style.display = 'none';
            document.getElementById('postSelector').style.display = 'block';
        } else {
            document.getElementById('postEditor').style.display = 'none';
            document.getElementById('profileEditor').style.display = 'block';
            document.getElementById('postSelector').style.display = 'none';
        }
    });
    
    // 帖子选择器变化
    document.getElementById('postSelect').addEventListener('change', function() {
        const postId = this.value;
        if (postId === 'new') {
            // 新建帖子
            document.getElementById('postTitle').value = '';
            document.getElementById('postContent').value = '';
            document.getElementById('postTags').value = '';
            document.getElementById('contentPreview').innerHTML = '';
            currentEditId = null;
        } else {
            // 加载现有帖子
            loadPost(postId);
        }
    });
    
    // 内容实时预览
    document.getElementById('postContent').addEventListener('input', function() {
        const content = this.value;
        document.getElementById('contentPreview').innerHTML = marked.parse(content);
        
        // 高亮代码
        document.querySelectorAll('#contentPreview pre code').forEach(block => {
            hljs.highlightElement(block);
        });
    });
    
    // 保存按钮
    document.getElementById('saveBtn').addEventListener('click', saveData);
    
    // 导出按钮
    document.getElementById('exportBtn').addEventListener('click', exportData);
    
    // 导入按钮
    document.getElementById('importBtn').addEventListener('click', function() {
        const importModal = new bootstrap.Modal(document.getElementById('importModal'));
        importModal.show();
    });
    
    // 确认导入按钮
    document.getElementById('confirmImportBtn').addEventListener('click', importData);
}

// 处理密码验证
function handlePasswordSubmit(event) {
    event.preventDefault();
    
    const password = document.getElementById('admin-password').value;
    
    if (password === ADMIN_PASSWORD) {
        isAdmin = true;
        document.getElementById('password-section').classList.add('d-none');
        document.getElementById('editor-section').classList.remove('d-none');
        
        // 如果是编辑模式，加载帖子内容
        if (editMode && postId) {
            loadPostContent(postId);
        }
        
        // 初始化预览
        updatePreview();
    } else {
        alert('密码错误，请重试！');
    }
}

// 处理编辑器表单提交
function handleEditorSubmit(event) {
    event.preventDefault();
    
    if (!isAdmin) {
        alert('未授权操作');
        return;
    }
    
    const title = document.getElementById('post-title').value.trim();
    const content = document.getElementById('post-content').value.trim();
    const tagsInput = document.getElementById('post-tags').value.trim();
    const tags = tagsInput ? tagsInput.split(',').map(tag => tag.trim()).filter(tag => tag) : [];
    
    if (!title || !content) {
        alert('标题和内容不能为空');
        return;
    }
    
    // 获取现有帖子列表
    const posts = JSON.parse(localStorage.getItem('posts')) || [];
    
    if (editMode && postId) {
        // 更新帖子
        const postIndex = posts.findIndex(p => p.id === postId);
        if (postIndex !== -1) {
            posts[postIndex].title = title;
            posts[postIndex].content = content;
            posts[postIndex].tags = tags;
            posts[postIndex].lastEdited = Date.now();
            
            localStorage.setItem('posts', JSON.stringify(posts));
            alert('帖子已更新');
        } else {
            alert('找不到要编辑的帖子');
        }
    } else {
        // 新建帖子
        const newPost = {
            id: generateId(),
            title,
            content,
            tags,
            email: '', // 管理员发帖不需要邮箱
            timestamp: Date.now(),
            approved: true // 管理员发布的帖子自动审核通过
        };
        
        posts.push(newPost);
        localStorage.setItem('posts', JSON.stringify(posts));
        alert('帖子已发布');
        
        // 清空表单，准备下一篇
        document.getElementById('post-title').value = '';
        document.getElementById('post-tags').value = '';
        document.getElementById('post-content').value = '';
        updatePreview();
    }
}

// 加载帖子内容
function loadPostContent(postId) {
    const posts = JSON.parse(localStorage.getItem('posts')) || [];
    const post = posts.find(p => p.id === postId);
    
    if (post) {
        document.getElementById('post-title').value = post.title;
        document.getElementById('post-tags').value = post.tags.join(', ');
        document.getElementById('post-content').value = post.content;
        updatePreview();
    } else {
        alert('找不到指定的帖子');
        window.location.href = 'index.html';
    }
}

// 更新预览
function updatePreview() {
    const title = document.getElementById('post-title').value.trim();
    const content = document.getElementById('post-content').value.trim();
    const tagsInput = document.getElementById('post-tags').value.trim();
    const tags = tagsInput ? tagsInput.split(',').map(tag => tag.trim()).filter(tag => tag) : [];
    
    // 更新标题预览
    document.getElementById('preview-title').textContent = title || '未命名帖子';
    
    // 更新标签预览
    const tagsContainer = document.getElementById('preview-tags');
    tagsContainer.innerHTML = '';
    
    tags.forEach(tag => {
        const tagElement = document.createElement('span');
        tagElement.className = 'badge bg-primary me-1';
        tagElement.textContent = tag;
        tagsContainer.appendChild(tagElement);
    });
    
    // 更新内容预览 (使用marked.js和DOMPurify)
    const contentContainer = document.getElementById('preview-content');
    
    if (content) {
        const renderedContent = marked.parse(content);
        contentContainer.innerHTML = DOMPurify.sanitize(renderedContent);
        
        // 应用语法高亮
        contentContainer.querySelectorAll('pre code').forEach(block => {
            hljs.highlightElement(block);
        });
    } else {
        contentContainer.innerHTML = '<p class="text-muted">帖子内容将显示在这里...</p>';
    }
}

// 处理图片上传
function handleImageUpload(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    if (!file.type.startsWith('image/')) {
        alert('请选择图片文件');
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
        
        // 更新预览
        updatePreview();
    };
    
    reader.readAsDataURL(file);
    event.target.value = ''; // 重置input，允许再次选择同一文件
}

// 生成唯一ID
function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substring(2);
}

// 初始化表单
const titleInput = document.getElementById('editTitle');
const contentInput = document.getElementById('editContent');
const tagsInput = document.getElementById('editTags');
const imgUpload = document.getElementById('editImgUpload');
const previewDiv = document.getElementById('preview');

titleInput.value = post.title;
contentInput.value = post.content;
tagsInput.value = (post.tags||[]).join(',');
let images = post.images || [];

function renderPreview() {
    const previewDiv = document.getElementById('preview');
    previewDiv.innerHTML = `<h3>预览</h3><div>${renderContent(document.getElementById('editContent').value)}</div>`;
    document.querySelectorAll('.preview pre code').forEach(block => { hljs.highlightElement(block); });
}
document.getElementById('editContent').addEventListener('input', renderPreview);
renderPreview();

imgUpload.addEventListener('change', function(e) {
    const files = Array.from(e.target.files);
    const readers = files.map(file => {
        return new Promise(res => {
            const reader = new FileReader();
            reader.onload = evt => res(evt.target.result);
            reader.readAsDataURL(file);
        });
    });
    Promise.all(readers).then(imgs => {
        images = images.concat(imgs);
        renderPreview();
        alert('图片已添加，可多次插入，保存后生效');
    });
});

let isAdmin = false;
const modeBtn = document.getElementById('modeBtn');
const modeStatus = document.getElementById('modeStatus');

function updateModeUI() {
    if (isAdmin) {
        modeStatus.textContent = '当前：管理模式';
        modeStatus.style.color = '#10b981';
        titleInput.disabled = false;
        contentInput.disabled = false;
        tagsInput.disabled = false;
        imgUpload.disabled = false;
        document.getElementById('editForm').querySelectorAll('button, input, textarea').forEach(el => el.disabled = false);
    } else {
        modeStatus.textContent = '当前：浏览模式';
        modeStatus.style.color = '#e11d48';
        titleInput.disabled = true;
        contentInput.disabled = true;
        tagsInput.disabled = true;
        imgUpload.disabled = true;
        document.getElementById('editForm').querySelectorAll('button, input, textarea').forEach(el => el.disabled = true);
        // 浏览模式下允许邮箱留言和编辑请求
        titleInput.disabled = true;
        contentInput.disabled = true;
        tagsInput.disabled = true;
        imgUpload.disabled = true;
        modeBtn.disabled = false;
    }
}

modeBtn.onclick = function() {
    if (!isAdmin) {
        const pwd = prompt('请输入管理密码：');
        if (pwd === '888888') {
            isAdmin = true;
            updateModeUI();
            alert('已进入管理模式！');
        } else {
            alert('密码错误！');
        }
    } else {
        isAdmin = false;
        updateModeUI();
    }
};

// 初始为浏览模式
updateModeUI();

document.getElementById('editForm').onsubmit = function(e) {
    e.preventDefault();
    if (!isAdmin) {
        // 浏览模式下只能留言或请求编辑
        const email = prompt('请输入您的邮箱（用于编辑请求/留言）：');
        if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
            alert('请输入有效邮箱！');
            return;
        }
        alert('您的编辑请求已提交（本地模拟），管理员审核后可生效。');
        window.close();
        return;
    }
    // 管理模式下可保存
    post.title = titleInput.value.trim();
    post.content = contentInput.value.trim();
    post.tags = tagsInput.value.trim().split(',').map(t=>t.trim()).filter(Boolean);
    post.images = images;
    save('blog_posts', posts);
    alert('修改已保存！请刷新主页查看。');
    window.close();
};

// 支持代码块渲染
function renderContent(content) {
    return content.replace(/```([\s\S]*?)```/g, (m, code) => `<pre><code>${code.replace(/</g,'&lt;')}</code></pre>`)
                  .replace(/\n/g, '<br>');
}
function escapeHtml(str) {
    return str.replace(/[&<>"']/g, function(tag) {
        return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;','\'':'&#39;'}[tag]);
    });
}

// 加载博客数据
function loadBlogData() {
    const data = localStorage.getItem('blogData');
    if (data) {
        blogData = JSON.parse(data);
    } else {
        // 默认数据结构
        blogData = {
            profile: {
                name: '博主名称',
                description: '这里是博主的个人简介',
                avatar: 'https://via.placeholder.com/150',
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
    }
    
    // 加载个人资料到表单
    document.getElementById('profileName').value = blogData.profile.name;
    document.getElementById('profileDesc').value = blogData.profile.description;
    document.getElementById('profileAvatar').value = blogData.profile.avatar;
    document.getElementById('profileGithub').value = blogData.profile.github;
    document.getElementById('profileWeibo').value = blogData.profile.weibo;
    document.getElementById('profileEmail').value = blogData.profile.email;
}

// 初始化Markdown渲染器
function initializeMarkdown() {
    marked.setOptions({
        renderer: new marked.Renderer(),
        highlight: function(code, lang) {
            if (lang && hljs.getLanguage(lang)) {
                return hljs.highlight(lang, code).value;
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

// 初始化帖子选择器
function initializePostSelector() {
    const postSelect = document.getElementById('postSelect');
    
    // 清除现有选项（保留"新建帖子"选项）
    while (postSelect.options.length > 1) {
        postSelect.remove(1);
    }
    
    // 添加现有帖子到选择器
    if (blogData && blogData.posts && blogData.posts.length > 0) {
        blogData.posts.forEach(post => {
            const option = document.createElement('option');
            option.value = post.id;
            option.textContent = post.title;
            postSelect.appendChild(option);
        });
    }
}

// 加载帖子
function loadPost(postId) {
    const post = blogData.posts.find(p => p.id === postId);
    if (post) {
        document.getElementById('postTitle').value = post.title;
        document.getElementById('postContent').value = post.content;
        document.getElementById('postTags').value = post.tags.join(', ');
        document.getElementById('contentPreview').innerHTML = marked.parse(post.content);
        
        // 高亮代码
        document.querySelectorAll('#contentPreview pre code').forEach(block => {
            hljs.highlightElement(block);
        });
        
        currentEditId = postId;
    }
}

// 保存数据
function saveData() {
    const editType = document.getElementById('editType').value;
    
    if (editType === 'post') {
        // 保存帖子
        const title = document.getElementById('postTitle').value.trim();
        const content = document.getElementById('postContent').value.trim();
        const tagsInput = document.getElementById('postTags').value.trim();
        const tags = tagsInput ? tagsInput.split(',').map(tag => tag.trim()) : [];
        
        if (!title || !content) {
            alert('标题和内容不能为空！');
            return;
        }
        
        if (currentEditId) {
            // 编辑现有帖子
            const postIndex = blogData.posts.findIndex(p => p.id === currentEditId);
            if (postIndex !== -1) {
                blogData.posts[postIndex] = {
                    ...blogData.posts[postIndex],
                    title,
                    content,
                    tags,
                    lastEdited: new Date().toISOString()
                };
                
                // 添加编辑动态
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
            
            blogData.posts.push(newPost);
            
            // 添加发布动态
            addActivity(`发布了新帖子: ${title}`);
            
            // 更新帖子选择器
            const postSelect = document.getElementById('postSelect');
            const option = document.createElement('option');
            option.value = newPost.id;
            option.textContent = newPost.title;
            postSelect.appendChild(option);
            
            // 选中新帖子
            postSelect.value = newPost.id;
            currentEditId = newPost.id;
        }
    } else {
        // 保存个人资料
        blogData.profile = {
            name: document.getElementById('profileName').value,
            description: document.getElementById('profileDesc').value,
            avatar: document.getElementById('profileAvatar').value,
            github: document.getElementById('profileGithub').value,
            weibo: document.getElementById('profileWeibo').value,
            email: document.getElementById('profileEmail').value
        };
        
        // 添加编辑动态
        addActivity('修改了个人资料');
    }
    
    // 保存到本地存储
    localStorage.setItem('blogData', JSON.stringify(blogData));
    
    alert('保存成功！');
}

// 导出数据
function exportData() {
    // 获取最新数据
    const data = localStorage.getItem('blogData');
    
    // 创建临时文本区域
    const textarea = document.createElement('textarea');
    textarea.value = data;
    textarea.style.position = 'fixed';
    document.body.appendChild(textarea);
    
    // 选择文本
    textarea.select();
    textarea.setSelectionRange(0, 99999);
    
    // 复制到剪贴板
    document.execCommand('copy');
    
    // 移除临时元素
    document.body.removeChild(textarea);
    
    alert('数据已复制到剪贴板！');
    
    // 同时下载文件
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `blog_backup_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

// 导入数据
function importData() {
    const importDataStr = document.getElementById('importData').value.trim();
    
    if (!importDataStr) {
        alert('请输入要导入的数据！');
        return;
    }
    
    try {
        const importedData = JSON.parse(importDataStr);
        
        // 检查数据结构
        if (!importedData.profile || !importedData.posts) {
            throw new Error('数据结构不正确！');
        }
        
        // 应用导入的数据
        blogData = importedData;
        localStorage.setItem('blogData', JSON.stringify(blogData));
        
        // 刷新页面以加载新数据
        location.reload();
    } catch (error) {
        alert('导入失败：' + error.message);
    }
}

// 添加动态
function addActivity(content) {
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
}
