/* ============================================================
 * 博客文章数据
 * 新增文章：在 ARTICLES 数组里追加一个对象即可
 * ============================================================ */

const BLOG_INFO = {
  author: "林一舟",
  nickname: "Yizhou",
  avatar: "assets/avatar.png",
  title: "一舟手记",
  subtitle: "记录技术、生活与思考",
  bio: "全栈工程师 · 深圳 · 喜欢代码、咖啡与深夜写作",
  intro: "这里记录我关于技术、设计与生活的思考，偶尔也聊聊如何把日子过成喜欢的样子。",
  social: [
    { name: "GitHub", icon: "github", url: "https://github.com/" },
    { name: "掘金", icon: "juejin", url: "https://juejin.cn/" },
    { name: "知乎", icon: "zhihu", url: "https://www.zhihu.com/" },
    { name: "邮箱", icon: "mail", url: "mailto:hello@yizhou.dev" }
  ],
  stats: {
    posts: "38 篇",
    words: "16w+ 字",
    years: "5 年",
    coffee: "∞ 杯"
  }
};

const ARTICLES = [
  {
    id: 1,
    title: "从零搭建个人博客：我为什么放弃现成框架",
    date: "2026-08-20",
    category: "技术",
    tags: ["前端", "写作", "架构"],
    summary: "试过 Hexo、VuePress、Hugo，最后我选择用最朴素的 HTML/CSS/JS 手写一个博客。这篇文章聊聊我的权衡、踩过的坑，以及手写带来的意外收获。",
    readingTime: 8,
    coverGradient: "linear-gradient(135deg, #ff7a45 0%, #ff5e7e 100%)",
    icon: "🏗️",
    featured: true,
    content: `
      <p>很多人问过我：现在博客框架那么多，为什么还要自己造轮子？说实话，我一开始也是老老实实用了三年的 Hexo，后来换到 VuePress，再后来试过 Hugo。每个框架都有它的优点，但最终我都离开了。</p>

      <p>原因很简单：<strong>框架解决的是“能跑”，而我想要的是“属于我”。</strong></p>

      <h2>框架的困境</h2>
      <p>用框架写博客，表面上很省事——一条命令初始化、一条命令部署。但慢慢地你会发现，你被框在了一套固定的设计里：主题换了一个又一个，每一个都差那么一点点意思；想改个细节，要先研究这个主题的模板语法；升级依赖，还要担心某个插件会不会挂掉。</p>

      <blockquote>写作本身已经很累了，我不希望“写一篇东西”还要先跟工具搏斗一番。</blockquote>

      <h3>我真正需要的</h3>
      <p>列一下我的真实需求，其实少得可怜：</p>
      <ul>
        <li>能写 Markdown，或者直接写 HTML 也行</li>
        <li>文章按时间归档，有标签分类</li>
        <li>全站搜索，哪怕简单一点</li>
        <li>好看，且是我想要的那种好看</li>
        <li>加载快、零依赖、不依赖 Node 环境也能跑</li>
      </ul>

      <h2>手写带来的意外收获</h2>
      <p>当我决定用最朴素的 HTML + CSS + JS 手写时，发生了两件意想不到的事。第一，我重新理解了浏览器渲染、路由和状态管理——那些被框架“包办”的概念，此刻变得无比清晰。第二，博客变成了一个完全可定制的东西，每一行 CSS 都是我想要的。</p>

      <p>性能上更是惊喜：整个站点没有任何框架运行时，首屏加载几乎是瞬时的。</p>

      <h2>一点建议</h2>
      <p>如果你追求极致省事，框架依然是好选择。但如果你跟我一样，把博客当作一个长期的“数字家园”，我强烈建议你至少手写一次。你会发现，技术上的收获远比想象中多。</p>

      <p>下一篇我会聊聊这个博客的设计系统是怎么搭出来的。</p>
    `
  },
  {
    id: 2,
    title: "深入理解 JavaScript 事件循环：微任务与宏任务的真相",
    date: "2026-08-12",
    category: "技术",
    tags: ["JavaScript", "前端", "面试"],
    summary: "面试八股常考，但真正理解的人不多。本文用可运行的例子，把事件循环、微任务、宏任务的执行顺序彻底讲透。",
    readingTime: 12,
    coverGradient: "linear-gradient(135deg, #36d1dc 0%, #5b86e5 100%)",
    icon: "⚙️",
    featured: true,
    content: `
      <p>几乎每次前端面试都会遇到这个问题：一段包含 setTimeout、Promise、async/await 的代码，输出顺序是什么？老实说，能一次答对的人不多，因为很多人只记住了结论，没有理解背后的机制。</p>

      <h2>先看一段代码</h2>
      <p>打开控制台跑一下下面这段，先凭直觉猜猜输出：</p>
      <pre><code>console.log("1");
setTimeout(() => console.log("2"), 0);
Promise.resolve().then(() => console.log("3"));
console.log("4");</code></pre>

      <p>答案是 1、4、3、2。出乎意料的是，setTimeout(0) 比 Promise 的 then 还要晚。为什么？</p>

      <h2>事件循环的本质</h2>
      <p>JavaScript 是单线程的，但它靠事件循环（Event Loop）实现了“异步”的假象。浏览器会维护一个任务队列，循环地做三件事：</p>
      <ul>
        <li>从<strong>宏任务队列</strong>取出一个任务执行</li>
        <li>执行过程中产生的<strong>微任务</strong>，全部塞进微任务队列</li>
        <li>宏任务执行完毕后，<strong>清空整个微任务队列</strong>，再进行渲染、再取下一个宏任务</li>
      </ul>

      <blockquote>关键规则：每一个宏任务结束后，都会先把所有微任务清空，才轮到下一个宏任务。</blockquote>

      <h3>async/await 的陷阱</h3>
      <p>async 函数中的 await 其实是个语法糖，它后面的代码相当于被包进一个微任务里。所以：</p>
      <pre><code>async function test() {
  console.log("A");
  await null;
  console.log("B");
}
test();
console.log("C");
// 输出：A C B</code></pre>

      <h2>实用建议</h2>
      <p>理解事件循环不只是为了面试。比如“为什么有些动画用 requestAnimationFrame 而不是 setTimeout”、“为什么在循环里 new Promise 会卡住页面”——这些问题底层都是同一个机制。建议你写个小工具，把常见组合都跑一遍，比背十篇八股文都有用。</p>
    `
  },
  {
    id: 3,
    title: "在深圳的第三个秋天",
    date: "2026-08-05",
    category: "随笔",
    tags: ["生活", "城市", "记录"],
    summary: "深圳的秋天几乎没有存在感，但正因为如此，我才学会了去留意那些细小的变化：晚风、路灯、和一杯刚刚好的冰美式。",
    readingTime: 5,
    coverGradient: "linear-gradient(135deg, #f6d365 0%, #fda085 100%)",
    icon: "🍂",
    content: `
      <p>深圳是没有秋天的。这句话我在来之前就听过无数遍，来了之后才发现，它的“没有秋天”不是指天气，而是指一种氛围——这里的树叶不会黄，风也不会真的凉下来。</p>

      <p>但第三个秋天，我好像慢慢习惯了这种“不存在”。习惯了它用一场台风宣告季节的更替，习惯了九月的晚风里终于有了一丝干爽。</p>

      <h2>晚风与路灯</h2>
      <p>最近常常加班到很晚。出地铁站的时候，看到暖黄色的路灯打在刚下过雨的地面上，忽然觉得这个城市也没那么冷漠。它只是太忙了，忙得顾不上给你一个温柔的季节。</p>

      <blockquote>成年人的浪漫，大概就是在忙碌的间隙里，还能留意到路灯下的倒影。</blockquote>

      <h2>一杯冰美式</h2>
      <p>楼下咖啡店的小哥已经认识我了，不用我开口就知道要“中杯冰美式，少冰”。这种微小的默契，让我在这个“来了就是深圳人”的城市里，有了一点属于自己的锚点。</p>

      <p>秋天还是会来的，只是它来得更含蓄。就像这座城市里那些坚持写博客的人，安静地、倔强地，在自己的角落里慢慢变老。</p>
    `
  },
  {
    id: 4,
    title: "《小王子》重读：重要的东西，眼睛是看不见的",
    date: "2026-07-28",
    category: "读书笔记",
    tags: ["读书", "成长", "文学"],
    summary: "成年后再读《小王子》，才读懂那些被当作童话的句子。狐狸说：正是你为玫瑰花费的时间，才让你的玫瑰变得如此重要。",
    readingTime: 7,
    coverGradient: "linear-gradient(135deg, #a18cd1 0%, #fbc2eb 100%)",
    icon: "🌹",
    content: `
      <p>小时候读《小王子》，记住的是 B-612 小行星、会说话的玫瑰和一只等爱的狐狸。成年后再读，才惊觉这本书通篇都在讲“关系”——和世界的关系，和自己的关系。</p>

      <h2>驯养，就是建立羁绊</h2>
      <p>狐狸对小王子说：“请你驯养我吧。”驯养，在原文里是 apprivoiser，意思是“建立联系”。狐狸说，驯养之后，对我来说你就是世界上唯一的了，对你来说我也是世界上唯一的了。</p>

      <blockquote>正是你为玫瑰花费的时间，才让你的玫瑰变得如此重要。</blockquote>

      <p>这句话放在今天，大概可以用一个词翻译：<strong>投入</strong>。我们为什么珍惜一个人、一个项目、一段经历？不是因为它们本身多特别，而是因为我们投入了时间、精力和感情。</p>

      <h2>大人的世界</h2>
      <p>书里的大人只关心“数字”：一座房子值多少钱，而不是它漂不漂亮。成年人的世界里充满了“数字思维”——年薪、房价、粉丝数、KPI。但小王子提醒我们，重要的东西眼睛是看不见的，要用心去看。</p>

      <h2>写给自己的话</h2>
      <p>重读这本书，我给自己立了三条小约定：<br>
      第一，对重要的人，要舍得花时间；<br>
      第二，保持对世界的惊奇，别让“成熟”变成麻木；<br>
      第三，记得你曾经也是一个孩子。</p>

      <p>如果你很久没读这本书了，建议某个晚上，泡一杯茶，再翻一遍。它很薄，但够你读很久。</p>
    `
  },
  {
    id: 5,
    title: "CSS 现代排版：Grid 与 Flexbox 的相爱相杀",
    date: "2026-07-15",
    category: "技术",
    tags: ["CSS", "前端", "布局"],
    summary: "Grid 适合做整体布局骨架，Flexbox 擅长处理单行内的对齐。搞懂这两者的分工，排版就不再是玄学。",
    readingTime: 9,
    coverGradient: "linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)",
    icon: "🧩",
    content: `
      <p>很多人分不清 Grid 和 Flexbox 到底该用哪个，其实它们的关系一点都不复杂：<strong>Grid 管平面，Flexbox 管直线。</strong></p>

      <h2>一句话记住它们的区别</h2>
      <ul>
        <li><strong>Flexbox</strong>：一维布局。要么横着排，要么竖着排，擅长处理“一个方向上的分配与对齐”。</li>
        <li><strong>Grid</strong>：二维布局。同时处理行和列，擅长搭建“页面骨架”。</li>
      </ul>

      <h2>经典组合拳</h2>
      <p>实际开发中最常见的做法是：外层用 Grid 搭好页面整体结构（头部、侧栏、主体、底部），内部再交给 Flexbox 处理细节。比如一个经典的博客布局：</p>
      <pre><code>.layout {
  display: grid;
  grid-template-columns: 240px 1fr 300px;
  grid-template-areas: "sidebar main widgets";
  gap: 24px;
}
.card {
  display: flex;
  justify-content: space-between;
  align-items: center;
}</code></pre>

      <h2>什么时候别用 Grid</h2>
      <p>如果内容是一串按钮、一排图标、一个导航栏——这些都是“一条线”上排东西，用 Flexbox 就好，用 Grid 反而啰嗦。反过来，如果是一个完整的卡片墙、仪表盘、多栏页面——那就是 Grid 的主场。</p>

      <blockquote>规则很简单：一行排不下，才考虑 Grid；永远只在一条线上对齐，就用 Flexbox。</blockquote>

      <h2>一些进阶技巧</h2>
      <ul>
        <li>用 <code>auto-fit</code> 和 <code>minmax()</code> 做自适应卡片墙，一行代码搞定响应式：<code>grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));</code></li>
        <li>Grid 的 <code>gap</code> 属性也适用于 Flexbox，别再手写 margin 去补间距了</li>
        <li>想垂直水平居中？<code>place-items: center</code> 永远值得背下来</li>
      </ul>

      <p>布局是所有前端的地基，把这两个属性吃透，你会发现写页面真的可以很快。</p>
    `
  },
  {
    id: 6,
    title: "我的极简桌面工作流：少即是多",
    date: "2026-07-02",
    category: "生活",
    tags: ["效率", "极简", "工作流"],
    summary: "半年里我砍掉了 80% 的“效率工具”，只留下几个真正高频使用的。分享我的极简原则与最终留下的小工具集。",
    readingTime: 6,
    coverGradient: "linear-gradient(135deg, #84fab0 0%, #8fd3f4 100%)",
    icon: "🖥️",
    content: `
      <p>有一阵子我陷入了“工具囤积症”：桌面上装了几十个号称能提升效率的软件，浏览器里躺着 200 多个标签页插件，Notion 里建了一堆吃灰的数据库。结果是——效率没提升，焦虑倒是翻倍了。</p>

      <h2>极简的三个原则</h2>
      <ul>
        <li><strong>单一入口</strong>：每类事情只留一个工具，比如笔记只留一个。</li>
        <li><strong>随手可达</strong>：高频操作必须在 3 步以内完成，否则直接砍掉。</li>
        <li><strong>减少决策</strong>：减少“用哪个工具”这种无关紧要的选择，把脑力留给真正重要的事。</li>
      </ul>

      <blockquote>工具的意义是帮你省时间，不是帮你填时间。如果它让你花更多时间维护它自己，那就该扔了。</blockquote>

      <h2>最终留下来的</h2>
      <p>折腾半年，最终留在这个流程里的只有：一个趁手的编辑器、一个笔记软件、一个任务清单、一个日历。没了。就是这四个。</p>
      <p>有意思的是，当我砍掉那些花哨的工具后，我反而更愿意动手去做事了——因为“开始”的成本变低了。</p>

      <h2>给同样焦虑的你</h2>
      <p>如果你也在疯狂收集工具，不妨做个实验：把桌面清理一下，只留下未来 7 天确定会用的。你会发现，真正高频的，一只手数得过来。</p>
    `
  },
  {
    id: 7,
    title: "关于写作：如何持续输出而不焦虑",
    date: "2026-06-18",
    category: "思考",
    tags: ["写作", "成长", "方法论"],
    summary: "三年写了三十多篇文章，我总结出 4 条对抗写作焦虑的方法：降低门槛、先完成再完美、建立素材库、以及接受平庸。",
    readingTime: 6,
    coverGradient: "linear-gradient(135deg, #ff9a9e 0%, #fad0c4 100%)",
    icon: "✍️",
    content: `
      <p>写博客最难的不是写，而是“开始写”。我见过太多人收藏了一堆写作技巧，却一篇文章都没发出来。焦虑的来源通常是：怕写不好、怕没人看、怕写了也没用。</p>

      <h2>方法一：把门槛降到足够低</h2>
      <p>不要一开始就想着写“深度长文”。写 300 字的随笔、一条读书摘抄、一个踩坑记录，都可以。我早期的文章现在看很幼稚，但它们构成了我持续写的习惯。</p>

      <h2>方法二：先完成，再完美</h2>
      <p>初稿可以很烂，烂到只有你自己看得懂。关键是先把它写完。改稿永远比“对着空白页面发呆”容易。</p>

      <blockquote>你不需要写出伟大的文章，你只需要写下去，伟大偶尔会自己找上门。</blockquote>

      <h2>方法三：建立自己的素材库</h2>
      <p>灵感是随机的，但素材库是稳定的。我会用一个简单的文件，随时记下三样东西：看到的金句、发生的细节、突然的念头。写的时候去翻，永远不愁没题材。</p>

      <h2>方法四：接受平庸，然后发出去</h2>
      <p>最反直觉但最有效的一条：写得好不好，先发了再说。读者的反馈、自己的复盘，才是真正让你进步的东西。藏在草稿箱里的文章，永远不会帮你成长。</p>

      <p>三年三十多篇，数量不算多，但每一篇都让我比昨天更会表达一点。这大概就是持续输出的意义。</p>
    `
  },
  {
    id: 8,
    title: "给新手的 Git 使用指南：从入门到日常",
    date: "2026-06-05",
    category: "技术",
    tags: ["Git", "工具", "新手"],
    summary: "别怕 Git 的复杂命令，日常真正高频的只有十来个。本文用最小知识集带你跑通日常协作全流程。",
    readingTime: 10,
    coverGradient: "linear-gradient(135deg, #f5576c 0%, #f093fb 100%)",
    icon: "🌿",
    content: `
      <p>新手学 Git 最容易踩的坑，是把时间花在背命令上。其实日常开发里高频使用的 Git 命令只有十来个，其余都是“遇到再说”。</p>

      <h2>理解三个区域就够了</h2>
      <p>Git 的所有操作，本质是在三个区域之间移动内容：工作区（你改文件的地方）、暂存区（准备提交的清单）、版本库（提交的历史）。</p>
      <ul>
        <li>工作区 → 暂存区：<code>git add</code></li>
        <li>暂存区 → 版本库：<code>git commit</code></li>
        <li>状态总览：<code>git status</code></li>
      </ul>

      <h2>日常协作五步走</h2>
      <pre><code># 1. 拉取最新代码
git pull

# 2. 基于主分支创建自己的分支
git checkout -b feature/xxx

# 3. 改代码，然后提交
git add .
git commit -m "feat: 新增 xxx 功能"

# 4. 推送到远程
git push -u origin feature/xxx

# 5. 回到主分支，合并
git checkout main
git merge feature/xxx</code></pre>

      <h2>遇到问题别慌</h2>
      <ul>
        <li><strong>改坏了想回退？</strong> 还没提交：<code>git checkout -- 文件名</code>；已提交：<code>git revert</code></li>
        <li><strong>提交信息写错了？</strong> <code>git commit --amend</code></li>
        <li><strong>冲突了？</strong> 别怕，冲突标记 &lt;&lt;&lt;&lt; &gt;&gt;&gt;&gt; 会告诉你哪些地方需要手动选择，解决完再 add + commit 即可</li>
      </ul>

      <blockquote>Git 最棒的地方在于：几乎一切操作都是可以撤销的。大胆去试，它的容错能力比你想象中强得多。</blockquote>

      <h2>最后的建议</h2>
      <p>不要背命令，去理解概念。理解了“三个区域”和“分支是指针”这两个核心思想，剩下的命令都是顺理成章的。祝你早日告别“git push 成功但不知道发生了什么”的日子。</p>
    `
  }
];

/* 按日期倒序排列 */
ARTICLES.sort((a, b) => (a.date < b.date ? 1 : -1));

/* 派生数据：标签列表（带计数） */
const TAGS = (() => {
  const map = {};
  ARTICLES.forEach((a) => a.tags.forEach((t) => (map[t] = (map[t] || 0) + 1)));
  return Object.entries(map)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "zh"));
})();

/* 派生数据：分类列表（带计数） */
const CATEGORIES = (() => {
  const map = {};
  ARTICLES.forEach((a) => (map[a.category] = (map[a.category] || 0) + 1));
  return Object.entries(map).map(([name, count]) => ({ name, count }));
})();
