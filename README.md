# 我们的小宇宙

送给宝宝的网页作品总入口。它是一间“月夜信件陈列室”：左边是随当前作品变化的拱形记忆窗，右边是纵向排列的书信目录。

线上地址：<https://qianhesiyuanzhu.github.io/our-little-universe/>

目前五件作品全部放在这一个公开仓库里。总入口把“月亮邮局”的两个版本合并为一个入口，因此目录里共有四件收藏：

```text
our-little-universe/
├─ index.html                 # 月夜信件陈列室总入口
├─ catalog.json               # 作品目录
├─ days-and-seas/             # 晨昏与山海
├─ little-sleeper/            # 小懒虫
├─ starlight-letter/          # 星光情书
├─ love-anniversary/          # 月亮邮局
├─ moon-post-office/          # 月亮邮局 · 珍藏页
├─ moon-post-office.html      # 月亮邮局随机入口
└─ shared/
   ├─ audio/love.m4a          # 两个月亮页面共用的唯一语音文件
   └─ assets/characters/      # 两个月亮页面和总入口共用的角色插画
```

两个月亮页面以前各自维护一份完全相同的录音和插画，现在都改为读取 `shared/` 里的同一份文件。以后替换 `shared/audio/love.m4a` 后，两封语音信会同时更新，不需要在两个目录各放一份。

原来的 `love-anniversary` 和 `moon-post-office` 独立仓库只作为迁移来源，现已设为私有。这个统一仓库是唯一需要维护和公开访问的版本。

## 月亮邮局的唯一入口

总入口目录中只保留一条“月亮邮局”记录，点击后先打开 `moon-post-office.html`。这个轻量入口页不保存偏好，也不加载背景音乐；每次打开都会用 `window.crypto.getRandomValues()` 重新随机选择：

- `love-anniversary/`：月亮邮局的 Web Audio 实时配乐版本。
- `moon-post-office/`：带原创 WAV 配乐的珍藏页版本。

随机入口会在约 260 毫秒后直接跳转，因此日常只会看到“月亮邮局”这一个作品条目。两个版本仍然分别保留完整页面和独立密码门，方便继续修改；如果以后希望调整选项或比例，只需编辑 `moon-post-office.html` 里的 `destinations`。

## 如何新增一件作品

作品数量没有写在页面代码里。总入口只读取 `catalog.json`，因此以后增加第六件、第十件或更多作品时，不需要修改 `index.html`、`styles.css` 或 `app.js`。

### 1. 放入作品

把完整页面放进一个独立文件夹，并确保入口文件叫 `index.html`：

```text
our-little-universe/
├─ catalog.json
├─ index.html
└─ my-new-story/
   ├─ index.html
   └─ 页面需要的其他素材
```

页面可以完全独立地编写样式和脚本。若它引用图片、音频等资源，请使用相对路径，目录整体上传后即可工作。

### 2. 在目录里增加一条记录

打开 `catalog.json`，在 `items` 数组中增加一项。最少只需要 `id`、`title` 和 `url`：

```json
{
  "id": "my-new-story",
  "title": "新写给宝宝的一页",
  "url": "./my-new-story/"
}
```

保存并刷新总入口，新作品会自动出现在目录末尾。显示顺序与 `items` 中的顺序一致。

完整写法可以补上副标题、简介、配色和预览：

```json
{
  "id": "my-new-story",
  "title": "新写给宝宝的一页",
  "tagline": "这一页，也有只想对你说的话",
  "description": "在记忆窗旁边显示的一段简短介绍。",
  "url": "./my-new-story/",
  "theme": {
    "ambient": "#68467d",
    "accent": "#efc88f",
    "accent2": "#d9a8d7",
    "ink": "#fff2e8",
    "sky": "#1a1424",
    "sky2": "#35233f"
  },
  "preview": {
    "motif": "heart",
    "cover": "./my-new-story/cover.webp"
  }
}
```

### 字段说明

| 字段 | 是否必需 | 说明 |
| --- | --- | --- |
| `id` | 是 | 每条记录唯一的英文标识，不能与已有记录重复 |
| `title` | 是 | 目录中显示的作品名 |
| `url` | 是 | 站内相对地址，或完整的 `https://` 外部地址 |
| `tagline` | 否 | 作品名下的一句短文案，同时显示在预览区 |
| `description` | 否 | 当前作品在记忆窗下方的简介 |
| `theme` | 否 | 可分别设置 `ambient`、`accent`、`accent2`、`ink`、`sky`、`sky2` 六个颜色，值使用十六进制色值；缺少的颜色会使用默认值 |
| `preview.motif` | 否 | 没有封面时使用的原生场景，可取 `sunrise`、`cloud`、`heart`、`moon`、`music` |
| `preview.cover` | 否 | 作品封面图路径。设置后会优先显示封面；图片加载失败时自动退回 `motif` |

`cover` 一旦填写且能正常加载，就一定优先于场景图案。推荐使用竖版或方形插画，页面会自动居中裁切；它只作为目录预览，不会改变作品页面本身。

### 组织素材

默认把页面自己的图片、样式、脚本和音乐放在作品文件夹内，例如：

```text
my-new-story/
├─ index.html
├─ styles.css
├─ script.js
└─ assets/
   └─ cover.webp
```

只有确认多个页面会使用完全相同的文件时，才把它放进仓库根目录的 `shared/`，然后从页面里用 `../shared/...` 引用。不要为共用文件在各个作品目录里分别保留副本。

`url` 仍然兼容完整的外部网址，但当前五件作品已经全部本地化，日常新增作品也建议直接放进本仓库。

## 页面边界

- 总入口本身不设置密码，也不会自动播放音乐；点击作品后进入各作品自己的页面。
- 有密码或自动音乐的作品，其交互与总入口相互独立。
- 所有站内作品都从当前目录打开，因此把整个仓库部署到任何静态托管服务时，相对链接仍能正常工作。
- `catalog.json` 不合法、无法访问或没有任何有效记录时，页面会显示温和的错误状态和重试按钮，不会留下空白页。

## 本地预览

页面通过 `fetch()` 读取目录，建议使用本地静态服务器，而不是直接双击 HTML：

```powershell
python -m http.server 8795 --bind 127.0.0.1 --directory .
```

然后打开 <http://127.0.0.1:8795/>。

这个命令需要在 `our-little-universe` 仓库根目录执行。总入口、密码门、背景音乐、语音播放器以及旧页面的所有相对路径都能通过同一个服务器完整验证。

## 发布到 GitHub Pages

仓库的 `main` 分支根目录就是发布目录，`.nojekyll` 会让 GitHub Pages 原样提供所有静态文件。以后更新时提交并推送：

```powershell
git add .
git commit -m "Add a new little page"
git push
```

GitHub Pages 构建完成后，新作品会出现在同一个总入口里。

> 这是公开仓库，所以上传前请确认作品页面和素材本来就可以公开。密码门只能挡住普通浏览，不能代替对敏感信息的保护。
