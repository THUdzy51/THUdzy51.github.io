/**
 * THUdzy51.github.io 站点配置文件
 * --------------------------------------------------
 * 以后想修改个人简介、联系方式、新增作品或写新文章，
 * 只需要编辑这一个文件即可，无需改动页面布局代码。
 */

window.SITE_DATA = {
  profile: {
    handle: "THUdzy51",
    name: "THUdzy51",
    role: "探索者 · 创作者 · 终身学习者",
    status: "持续折腾中 · 欢迎交流",
    headline: "用简洁的设计与好奇心，记录值得留下的作品与思考。",
    bio: "你好，欢迎来到我的个人空间。这里汇总了我的个人项目、日常笔记与正在关注的事物。我相信好东西往往克制、清晰且经得起时间检验。",
    location: "中国",
    email: "hello@thudzy51.example", // 替换为你自己的常用邮箱
    githubUrl: "https://github.com/THUdzy51",
    about: [
      "这里是 THUdzy51 的数字自留地。相比分散在不同平台的信息流，我更希望拥有一个完全属于自己、安静且可控的小站，用来安放长期沉淀下来的作品与文字。",
      "如果你对我的某个项目感兴趣，或者只是路过想打个招呼，欢迎通过下方的邮箱或 GitHub 找到我。"
    ],
    now: [
      { label: "正在搭建", value: "完善 thudzy51.github.io 个人主页与文章归档" },
      { label: "近期关注", value: "极简网页设计、效率工具与 AI 辅助创作" },
      { label: "日常习惯", value: "保持阅读、拆解好产品、记录灵光一闪" }
    ],
    skills: [
      "网页设计与前端",
      "产品思考",
      "效率工作流",
      "技术写作",
      "摄影与视觉",
      "AI 工具探索"
    ],
    socials: [
      {
        label: "GitHub",
        value: "@THUdzy51",
        url: "https://github.com/THUdzy51"
      },
      {
        label: "站点地址",
        value: "thudzy51.github.io",
        url: "https://thudzy51.github.io"
      }
      // 你可以按需继续添加，例如：
      // { label: "知乎 / 小红书 / 微博", value: "@你的昵称", url: "https://..." }
    ]
  },

  /**
   * 作品 / 项目列表
   * category 可选值："网站" | "工具" | "实验"（也可以自定义，筛选栏会自动生成）
   */
  projects: [
    {
      title: "THUdzy51.github.io",
      year: "2026",
      category: "网站",
      featured: true,
      description: "我的第一个个人主页。采用零依赖纯静态架构，内置浅色/深色主题切换、作品筛选与沉浸式文章阅读器。",
      tags: ["HTML / CSS", "Vanilla JS", "GitHub Pages"],
      url: "https://thudzy51.github.io",
      repo: "https://github.com/THUdzy51/THUdzy51.github.io"
    },
    {
      title: "极简番茄专注计时器",
      year: "2026",
      category: "工具",
      featured: false,
      description: "示例项目占位：一个没有广告、打开即用的网页专注计时小工具，帮助你替换成自己的真实作品。",
      tags: ["效率工具", "Web App"],
      url: "https://github.com/THUdzy51",
      repo: "https://github.com/THUdzy51"
    },
    {
      title: "每日灵感卡片集",
      year: "2025",
      category: "实验",
      featured: false,
      description: "示例项目占位：收集平时读到的好句子、配色方案与界面微交互灵感，整理成可检索的个人素材库。",
      tags: ["设计收集", "创意实验"],
      url: "https://github.com/THUdzy51",
      repo: "https://github.com/THUdzy51"
    },
    {
      title: "个人知识库模板",
      year: "2025",
      category: "工具",
      featured: false,
      description: "示例项目占位：围绕“输入—消化—输出”整理的一套轻量级笔记目录与复盘模板。",
      tags: ["知识管理", "Markdown"],
      url: "https://github.com/THUdzy51",
      repo: "https://github.com/THUdzy51"
    }
  ],

  /**
   * 文章 / 笔记列表
   * 点击首页文章即可在站内抽屉式阅读器中展开全文。
   */
  posts: [
    {
      id: "hello-world",
      title: "你好，世界：我的个人网站正式上线了",
      date: "2026-11-25",
      category: "随笔",
      readTime: "2 分钟阅读",
      summary: "为什么我想拥有一个属于自己的网站，以及我对 thudzy51.github.io 这个小空间的期待。",
      content: [
        { type: "p", text: "今天，thudzy51.github.io 终于有了第一版属于自己的样子。" },
        { type: "p", text: "在社交媒体信息流越来越快的今天，拥有一个独立、安静的个人主页像是在互联网上给自己留了一张干净的书桌：没有算法推荐打扰，也没有版式限制，可以按照自己喜欢的方式展示作品、写下想法。" },
        { type: "h3", text: "这里未来会放些什么？" },
        { type: "ul", items: [
          "我做过的小项目、网页实验与实用工具；",
          "学习过程中的笔记、踩坑记录和阶段性复盘；",
          "一些值得反复回看的生活片段与阅读摘录。"
        ]},
        { type: "p", text: "网站不需要一开始就十全十美，先上线，再一点点打磨，本身就是一件很有成就感的事。欢迎常来看看。" }
      ]
    },
    {
      id: "how-to-customize-this-site",
      title: "如何 3 分钟把这里改成完全属于你的内容",
      date: "2026-11-25",
      category: "指南",
      readTime: "3 分钟阅读",
      summary: "一份写给自己的快速维护备忘：如何修改个人简介、添加新作品和发布新文章。",
      content: [
        { type: "p", text: "为了让维护尽可能轻松，这个网站的所有文字数据都集中存放在根目录的 data.js 文件中。以后更新内容时，只需要修改这一个文件，再同步到 GitHub 仓库即可自动生效。" },
        { type: "h3", text: "常见修改位置" },
        { type: "ul", items: [
          "修改个人昵称、简介与邮箱：编辑 data.js 中的 profile 区域；",
          "新增或替换作品卡片：在 projects 数组中增删对象；",
          "发布一篇新文章：在 posts 数组最前面追加一条新记录。"
        ]},
        { type: "quote", text: "把工具变简单，更新才能坚持下去。先写下第一篇真实的记录，再把示例内容慢慢替换掉。" },
        { type: "p", text: "如果以后你买了自己的独立域名（例如 .com 或 .me），也可以直接在 GitHub 仓库的 Settings → Pages 中绑定，完全不需要重写网站。" }
      ]
    },
    {
      id: "notes-on-minimalism",
      title: "我喜欢的网页设计：克制、留白与呼吸感",
      date: "2026-11-20",
      category: "设计",
      readTime: "3 分钟阅读",
      summary: "关于极简现代风格的一些小观察：清晰的层级、舒适的字距，以及对深色模式的细心照顾。",
      content: [
        { type: "p", text: "好的极简并不等于空白和简陋，而是把注意力还给真正重要的内容。" },
        { type: "p", text: "当页面去掉多余的装饰线、花哨的弹窗与刺眼的高饱和度色块后，文字本身的节奏、对齐关系和留白比例就会自然地浮现出来。" },
        { type: "h3", text: "三个很实用的小原则" },
        { type: "ul", items: [
          "控制视觉焦点：同一屏里只保留一个最显眼的行动按钮；",
          "照顾夜间阅读：深色模式不是纯黑配纯白，而是用柔和的炭黑底搭配低刺激灰白文字；",
          "细节反馈要克制：轻微的位移、清晰的悬停边界和即时的复制提示，就足以让页面显得精致。"
        ]}
      ]
    }
  ]
};
