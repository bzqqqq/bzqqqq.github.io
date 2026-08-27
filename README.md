# 个人博客项目

这是一个使用纯前端技术构建的个人博客系统，可部署到GitHub Pages等静态网站托管服务。

## 功能特点

- 个人信息区：展示博主信息，支持在线编辑
- 导航栏：首页、帖子列表、动态记录
- 发帖与留言：支持游客和管理员模式
- 内容审核：管理员可审核游客发布的内容
- 标签筛选：通过标签快速筛选相关内容
- 现代UI设计：响应式布局，适配各种设备
- 本地存储：使用localStorage保存所有数据
- Markdown支持：帖子内容支持Markdown语法
- 代码高亮：自动识别并高亮显示代码块
- 内容分享：可分享帖子到社交媒体

## 使用说明

### 基本使用

1. 直接在浏览器中打开`index.html`文件即可使用
2. 所有数据存储在浏览器的localStorage中
3. 定期导出数据备份，防止数据丢失

### 管理员登录

- 点击侧边栏的"管理员登录"按钮
- 默认密码：`888888`
- 登录后可直接发布帖子、审核内容

### 编辑工具

项目包含一个离线编辑器（edit.html），支持：

- 离线编辑帖子内容
- 管理个人资料
- 导入/导出博客数据

### 部署到GitHub Pages

1. 创建一个新的GitHub仓库
2. 上传项目所有文件到仓库
3. 在仓库设置中启用GitHub Pages
4. 访问`https://<你的用户名>.github.io/<仓库名>`查看博客

## 数据结构

所有数据存储在localStorage的`blogData`键中，包含以下结构：

```json
{
  "profile": {
    "name": "博主名称",
    "description": "个人简介",
    "avatar": "头像URL",
    "github": "GitHub链接",
    "weibo": "微博链接",
    "email": "电子邮件"
  },
  "posts": [
    {
      "id": "唯一ID",
      "title": "帖子标题",
      "content": "帖子内容(Markdown)",
      "tags": ["标签1", "标签2"],
      "date": "发布日期",
      "author": "作者(可选)"
    }
  ],
  "pendingPosts": [], // 待审核帖子
  "comments": [], // 已审核评论
  "pendingComments": [], // 待审核评论
  "activities": [] // 动态记录
}
```

## 技术栈

- HTML5 + CSS3 + JavaScript
- Bootstrap 5：UI框架
- Marked.js：Markdown解析
- Highlight.js：代码高亮
- LocalStorage：数据存储

## 注意事项

- 由于使用localStorage存储，数据容量有限，建议定期备份
- 不支持图片上传，需使用外部图床
- 管理员密码存储在前端，仅适用于个人使用场景

## 自定义扩展

你可以通过修改以下文件来自定义博客：

- `style.css`：修改样式和主题
- `index.js`：添加或修改功能
- `index.html`：调整页面结构 