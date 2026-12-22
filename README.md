# 我们的小宇宙

送给宝宝的网页作品总入口。它是一间“月夜信件陈列室”：左边是随当前作品变化的拱形记忆窗，右边是纵向排列的书信目录。

线上地址：<https://qianhesiyuanzhu.github.io/our-little-universe/>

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
    "cover": "./assets/my-new-cover.webp"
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

### 链接其他仓库里的页面

已经部署在别处的页面不必搬进来，直接把 `url` 写成完整网址：

```json
{
  "id": "another-place",
  "title": "另一颗小星球",
  "url": "https://example.github.io/another-story/"
}
```

当前“月亮邮局”两件作品就是这样接入的，原有仓库和旧地址都不受影响。

## 页面边界

- 总入口本身不设置密码，也不会自动播放音乐；点击作品后进入各作品自己的页面。
- 有密码或自动音乐的作品，其交互与总入口相互独立。
- 所有站内作品都从当前目录打开，因此把整个仓库部署到任何静态托管服务时，相对链接仍能正常工作。
- `catalog.json` 不合法、无法访问或没有任何有效记录时，页面会显示温和的错误状态和重试按钮，不会留下空白页。

## 本地预览

页面通过 `fetch()` 读取目录，建议使用本地静态服务器，而不是直接双击 HTML：

```powershell
python -m http.server 8795 --bind 127.0.0.1 --directory .\our-little-universe
```

然后打开 <http://127.0.0.1:8795/>。

## 发布到 GitHub Pages

仓库的 `main` 分支根目录就是发布目录，`.nojekyll` 会让 GitHub Pages 原样提供所有静态文件。以后更新时提交并推送：

```powershell
git add .
git commit -m "Add a new little page"
git push
```

GitHub Pages 构建完成后，新作品会出现在同一个总入口里。

> 这是公开仓库，所以上传前请确认作品页面和素材本来就可以公开。密码门只能挡住普通浏览，不能代替对敏感信息的保护。
