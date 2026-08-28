/* ============================================================
 * 一舟手记 · 博客核心逻辑
 * 哈希路由 / 主题 / 搜索 / 渲染 / 交互
 * ============================================================ */

"use strict";

const app = document.getElementById("app");
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

/* ---------- 工具函数 ---------- */
const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const fmtDate = (d) => {
  const date = new Date(d + "T00:00:00");
  const now = new Date();
  const diff = Math.floor((now - date) / 86400000);
  if (diff === 0) return "今天";
  if (diff === 1) return "昨天";
  if (diff < 30) return `${diff} 天前`;
  if (date.getFullYear() === now.getFullYear())
    return `${date.getMonth() + 1} 月 ${date.getDate()} 日`;
  return `${date.getFullYear()} 年 ${date.getMonth() + 1} 月`;
};

const fmtFull = (d) => {
  const date = new Date(d + "T00:00:00");
  return `${date.getFullYear()} 年 ${date.getMonth() + 1} 月 ${date.getDate()} 日`;
};

const gradientFor = (article) => article.coverGradient || "linear-gradient(135deg, #ff7a45, #ff5e7e)";

/* ---------- 本地存储（阅读量 / 点赞 / 评论） ---------- */
const store = {
  get(key, def) {
    try {
      const v = JSON.parse(localStorage.getItem(key));
      return v == null ? def : v;
    } catch {
      return def;
    }
  },
  set(key, val) {
    localStorage.setItem(key, JSON.stringify(val));
  },
};

/* 阅读量：本地基数 + 会话增量，保证不重复累计 */
const getViews = (id) => {
  const base = store.get(`blog_views_base_${id}`, (id * 137) % 900 + 180);
  const seen = store.get("blog_views_seen", {});
  if (!seen[id]) {
    seen[id] = true;
    store.set("blog_views_seen", seen);
    return base + 1;
  }
  return base;
};

const getLikes = (id) => store.get(`blog_likes_${id}`, (id * 53) % 60 + 20);
const isLiked = (id) => !!store.get(`blog_liked_${id}`, false);
const toggleLike = (id) => {
  const liked = isLiked(id);
  store.set(`blog_liked_${id}`, !liked);
  store.set(`blog_likes_${id}`, getLikes(id) + (liked ? -1 : 1));
  return !liked;
};
const getComments = (id) => store.get(`blog_comments_${id}`, []);
const addComment = (id, { name, content }) => {
  const list = getComments(id);
  list.unshift({
    name: name.trim() || "匿名读者",
    content: content.trim(),
    time: new Date().toISOString(),
    avatar: `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(name.trim() || "匿")}`,
  });
  store.set(`blog_comments_${id}`, list);
  return list;
};

/* ---------- 主题 ---------- */
const theme = {
  init() {
    const saved = localStorage.getItem("blog_theme") || "light";
    this.apply(saved);
  },
  apply(t) {
    document.documentElement.setAttribute("data-theme", t);
    localStorage.setItem("blog_theme", t);
    this.renderBtn();
  },
  toggle() {
    const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
    this.apply(next);
    toast(next === "dark" ? "已切换到暗色模式 🌙" : "已切换到亮色模式 ☀️");
  },
  renderBtn() {
    const dark = document.documentElement.getAttribute("data-theme") === "dark";
    $("#themeBtn").innerHTML = dark
      ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>`
      : `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"/></svg>`;
  },
};

/* ---------- Toast ---------- */
let toastTimer;
function toast(msg, icon = "✓") {
  const el = $("#toast");
  el.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg><span>${msg}</span>`;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 2200);
}

/* ---------- 导航状态 ---------- */
function setupChrome() {
  const nav = $("#nav");
  const onScroll = () => {
    nav.classList.toggle("scrolled", window.scrollY > 10);
    $("#toTop").classList.toggle("show", window.scrollY > 500);
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  $("#themeBtn").addEventListener("click", () => theme.toggle());
  $("#toTop").addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
  $("#burgerBtn").addEventListener("click", () => {
    $("#mobileMenu").classList.toggle("open");
    $("#burgerBtn").innerHTML = $("#mobileMenu").classList.contains("open")
      ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>`
      : `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>`;
  });

  // 路由导航（含移动端）
  const navHandler = (e) => {
    if (e.target.closest("a[data-route]")) {
      $("#mobileMenu").classList.remove("open");
      $("#burgerBtn").innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>`;
    }
  };
  $("#navLinks").addEventListener("click", navHandler);
  $("#mobileMenu").addEventListener("click", navHandler);

  // 搜索按钮
  $("#searchBtn").addEventListener("click", () => {
    location.hash = "#/search";
  });

  // 键盘 "/" 快速搜索
  document.addEventListener("keydown", (e) => {
    if (e.key === "/" && !/input|textarea/i.test(document.activeElement.tagName)) {
      e.preventDefault();
      location.hash = "#/search";
    }
    if (e.key === "Escape") $("#mobileMenu").classList.remove("open");
  });

  $("#year").textContent = new Date().getFullYear();
  $("#footerBio").textContent = `${BLOG_INFO.author} 的博客。${BLOG_INFO.subtitle}。在喧嚣的网络里，留一块安静的角落给自己。`;
}

/* ---------- 文章卡片组件 ---------- */
function postCardHTML(a, opts = {}) {
  return `
    <article class="post-card reveal" data-delay="${opts.delay || 0}">
      <a href="#/post/${a.id}" class="post-cover" style="background:${gradientFor(a)}">
        <span class="icon">${a.icon}</span>
      </a>
      <div class="post-body">
        <div class="meta">
          <span style="color:var(--accent);font-weight:600">${a.category}</span>
          <span class="dot-sep"></span>
          <span>${fmtDate(a.date)}</span>
          <span class="dot-sep"></span>
          <span>${a.readingTime} 分钟</span>
        </div>
        <h3><a href="#/post/${a.id}">${a.title}</a></h3>
        <p class="excerpt">${a.summary}</p>
        <div class="foot">
          <a href="#/tags?tag=${encodeURIComponent(a.tags[0])}" class="tag"># ${a.tags[0]}</a>
          <span style="font-size:12px;color:var(--text-muted)">👁 ${getViews(a.id)}</span>
        </div>
      </div>
    </article>`;
}

/* ============================================================
 * 页面：首页
 * ============================================================ */
function renderHome() {
  const featured = ARTICLES.find((a) => a.featured) || ARTICLES[0];
  const latest = ARTICLES.filter((a) => a.id !== featured.id).slice(0, 6);
  const words = ARTICLES.reduce((sum, a) => sum + (a.content.length || 0), 0);

  app.innerHTML = `
    <section class="hero">
      <div class="container hero-inner">
        <span class="hero-badge"><span class="dot"></span> 正在更新 · ${fmtDate(ARTICLES[0].date)}</span>
        <h1>你好，我是 <span class="gradient-text">${BLOG_INFO.author}</span><br>欢迎来到我的数字花园</h1>
        <p class="type-line" id="typeLine"></p>
        <p class="hero-desc">${BLOG_INFO.intro}</p>
        <div class="hero-actions">
          <a href="#/blog" class="btn btn-primary">
            阅读文章
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14m-6-6 6 6-6 6"/></svg>
          </a>
          <a href="#/about" class="btn btn-ghost">关于我</a>
        </div>
        <div class="hero-stats">
          <div class="stat"><b>${ARTICLES.length}</b><span>近期文章</span></div>
          <div class="stat"><b>${(words / 1000).toFixed(1)}w</b><span>累计字数</span></div>
          <div class="stat"><b>${TAGS.length}</b><span>话题标签</span></div>
          <div class="stat"><b>${fmtDate(ARTICLES[ARTICLES.length - 1].date).replace(/^(\d+) 月.*$/, "$1")}月</b><span>开始写作</span></div>
        </div>
      </div>
    </section>

    <section class="section container">
      <div class="section-head reveal">
        <div>
          <h2>✨ <em>精选</em> 文章</h2>
          <p class="section-sub">我想先把最好的这几篇摆在你面前</p>
        </div>
      </div>
      <a href="#/post/${featured.id}" class="featured-card reveal">
        <div class="featured-cover" style="background:${gradientFor(featured)}">
          <span class="icon">${featured.icon}</span>
          <span class="cover-label">FEATURED</span>
        </div>
        <div class="featured-body">
          <div class="meta">
            <span class="cat">${featured.category}</span>
            <span>${fmtFull(featured.date)}</span>
            <span>·</span>
            <span>${featured.readingTime} 分钟阅读</span>
            <span>·</span>
            <span>👁 ${getViews(featured.id)}</span>
          </div>
          <h3>${featured.title}</h3>
          <p class="excerpt">${featured.summary}</p>
          <div class="tag-row">
            ${featured.tags.map((t) => `<span class="tag"># ${t}</span>`).join("")}
          </div>
          <span class="read-btn">继续阅读
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14m-6-6 6 6-6 6"/></svg>
          </span>
        </div>
      </a>
    </section>

    <section class="section container">
      <div class="section-head reveal">
        <div>
          <h2>📝 <em>最新</em> 文章</h2>
          <p class="section-sub">随手记下的思考，都在这里</p>
        </div>
        <a href="#/blog" class="link-more">查看全部
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14m-6-6 6 6-6 6"/></svg>
        </a>
      </div>
      <div class="grid">
        ${latest.map((a, i) => postCardHTML(a, { delay: i % 3 })).join("")}
      </div>
    </section>

    <section class="section container">
      <div class="section-head reveal">
        <div>
          <h2>🏷️ <em>热门</em> 标签</h2>
          <p class="section-sub">从你感兴趣的话题开始逛</p>
        </div>
        <a href="#/tags" class="link-more">全部标签
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14m-6-6 6 6-6 6"/></svg>
        </a>
      </div>
      <div class="tags-cloud reveal">
        ${TAGS.slice(0, 10)
          .map(
            (t) => `
          <a href="#/tags?tag=${encodeURIComponent(t.name)}" class="tag" style="font-size:${Math.min(17, 12 + t.count * 2)}px">
            # ${t.name}<span class="count">${t.count}</span>
          </a>`
          )
          .join("")}
      </div>
    </section>`;

  startTypewriter();
}

/* 打字机效果 */
function startTypewriter() {
  const el = $("#typeLine");
  if (!el) return;
  const phrases = [
    "全栈工程师 · 深圳",
    "喜欢代码、咖啡与深夜写作 ☕",
    "Write the code. Change the world.",
    "这里是我的文字角落",
  ];
  let pi = 0, ci = 0, deleting = false;
  function tick() {
    const cur = phrases[pi];
    el.innerHTML = cur.slice(0, ci) + '<span class="caret"></span>';
    if (!deleting) {
      ci++;
      if (ci > cur.length) {
        deleting = true;
        setTimeout(tick, 1800);
        return;
      }
      setTimeout(tick, 90);
    } else {
      ci--;
      if (ci === 0) {
        deleting = false;
        pi = (pi + 1) % phrases.length;
        setTimeout(tick, 400);
        return;
      }
      setTimeout(tick, 45);
    }
  }
  tick();
}

/* ============================================================
 * 页面：文章列表
 * ============================================================ */
let blogState = { category: "全部", keyword: "" };

function renderBlog(params = {}) {
  if (params.category) blogState.category = params.category;
  const cats = ["全部", ...CATEGORIES.map((c) => c.name)];
  const list =
    blogState.category === "全部"
      ? ARTICLES
      : ARTICLES.filter((a) => a.category === blogState.category);

  app.innerHTML = `
    <section class="hero" style="padding:48px 0 20px">
      <div class="container">
        <h1 style="font-size:clamp(28px,4vw,38px);font-weight:800;letter-spacing:-.4px">📚 全部<span class="gradient-text">文章</span></h1>
        <p class="section-sub" style="margin-top:8px">共 ${ARTICLES.length} 篇文章 · ${(ARTICLES.reduce((s, a) => s + a.content.length, 0) / 1000).toFixed(1)}w+ 字</p>
        <div class="filter-tabs" style="margin-top:26px">
          ${cats
            .map(
              (c) => `
            <button class="filter-tab ${c === blogState.category ? "active" : ""}" data-cat="${c}">${c}</button>`
            )
            .join("")}
        </div>
      </div>
    </section>
    <section class="container" style="padding:28px 0 64px">
      <div class="grid" id="blogGrid">
        ${list.map((a, i) => postCardHTML(a, { delay: i % 3 })).join("")}
      </div>
      <div class="empty-state" id="blogEmpty" style="display:none">
        <div class="icon">🗂️</div>
        <p>这个分类下还没有文章，敬请期待</p>
      </div>
    </section>`;

  $$(".filter-tab", app).forEach((btn) =>
    btn.addEventListener("click", () => {
      blogState.category = btn.dataset.cat;
      renderBlog({ category: btn.dataset.cat });
      window.scrollTo({ top: 0, behavior: "smooth" });
    })
  );
}

/* ============================================================
 * 页面：文章详情
 * ============================================================ */
function renderPost(id) {
  const post = ARTICLES.find((a) => a.id === Number(id));
  if (!post) return renderNotFound();

  // 生成目录
  const headings = [];
  const tmp = document.createElement("div");
  tmp.innerHTML = post.content;
  $$("h2, h3", tmp).forEach((h) => {
    const text = h.textContent.trim();
    const anchor = "sec-" + (headings.length + 1);
    h.id = anchor;
    headings.push({ tag: h.tagName, text, anchor });
  });
  const content = tmp.innerHTML;

  const related = ARTICLES.filter((a) => a.id !== post.id && a.tags.some((t) => post.tags.includes(t))).slice(0, 3);
  const fillRelated = related.length ? related : ARTICLES.filter((a) => a.id !== post.id).slice(0, 3);

  const comments = getComments(post.id);

  app.innerHTML = `
    <div class="post-hero">
      <div class="container">
        <div class="crumbs">
          <a href="#/">首页</a>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="m9 18 6-6-6-6"/></svg>
          <a href="#/blog">文章</a>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="m9 18 6-6-6-6"/></svg>
          <span style="max-width:200px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${post.category}</span>
        </div>
        <span class="cat-badge">${post.category}</span>
        <h1>${post.title}</h1>
        <div class="post-meta">
          <span class="author-chip"><img src="${BLOG_INFO.avatar}" alt="${BLOG_INFO.author}">${BLOG_INFO.author}</span>
          <span class="meta-sep"></span>
          <span>${fmtFull(post.date)}</span>
          <span class="meta-sep"></span>
          <span>${post.readingTime} 分钟</span>
          <span class="meta-sep"></span>
          <span>👁 <span id="viewCount">${getViews(post.id)}</span></span>
        </div>
      </div>
    </div>

    <div class="container">
      <div class="post-cover-banner" style="background:${gradientFor(post)}">
        <span class="icon">${post.icon}</span>
      </div>
    </div>

    <div class="post-layout container">
      <article class="post-content fade-up" id="postBody">${content}</article>

      <aside class="toc" id="toc">
        <div class="toc-title">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h10"/></svg>
          本文目录
        </div>
        <ul>
          ${headings
            .map((h) => `<li><a href="#${h.anchor}" class="level-${h.tag === "H3" ? 3 : 2}">${esc(h.text)}</a></li>`)
            .join("") || "<li style='color:var(--text-muted);font-size:13px'>本文暂无小标题</li>"}
        </ul>
      </aside>
    </div>

    <div class="container">
      <div class="post-tags">
        <span class="label">标签：</span>
        ${post.tags.map((t) => `<a href="#/tags?tag=${encodeURIComponent(t)}" class="tag"># ${t}</a>`).join("")}
      </div>

      <div class="post-actions">
        <button class="action-btn ${isLiked(post.id) ? "liked" : ""}" id="likeBtn">
          ${isLiked(post.id)
            ? `<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M19 14c1.5-1.5 3-3.3 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3.4 1-4.5 2.5C10.9 4 9.3 3 7.5 3A5.5 5.5 0 0 0 2 8.5c0 2.2 1.5 4 3 5.5l7 7Z"/></svg>`
            : `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 14c1.5-1.5 3-3.3 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3.4 1-4.5 2.5C10.9 4 9.3 3 7.5 3A5.5 5.5 0 0 0 2 8.5c0 2.2 1.5 4 3 5.5l7 7Z"/></svg>`}
          <span class="num" id="likeCount">${getLikes(post.id)}</span> 喜欢
        </button>
        <button class="action-btn" id="copyBtn">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
          复制链接
        </button>
        <button class="action-btn" id="shareBtn">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/></svg>
          分享
        </button>
        <a class="action-btn" href="#/archive">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="4" width="18" height="5" rx="1.5"/><path d="M5 9v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V9"/></svg>
          归档
        </a>
      </div>

      <div class="author-card">
        <img src="${BLOG_INFO.avatar}" alt="${BLOG_INFO.author}">
        <div class="info">
          <h4>${BLOG_INFO.author} <span style="color:var(--text-muted);font-weight:400;font-size:13px">· ${BLOG_INFO.nickname}</span></h4>
          <p>${BLOG_INFO.bio}</p>
          <div class="social">
            ${BLOG_INFO.social
              .map((s) => `<a href="${s.url}" target="_blank" rel="noopener">${s.name}</a>`)
              .join("")}
          </div>
        </div>
      </div>

      <!-- 评论 -->
      <div class="comments" id="comments">
        <h2>💬 评论（<span id="commentCount">${comments.length}</span>）</h2>
        <div class="comment-form">
          <img src="${BLOG_INFO.avatar}" alt="you">
          <div class="fields">
            <input type="text" id="cName" placeholder="你的昵称（可选）" maxlength="20">
            <textarea id="cText" rows="3" placeholder="写下你的想法……（本地存储，仅你自己可见）"></textarea>
            <button class="submit" id="cSubmit">发表评论</button>
          </div>
        </div>
        <div class="comment-list" id="commentList">
          ${comments
            .map(
              (c) => `
            <div class="comment-item">
              <img src="${esc(c.avatar)}" alt="${esc(c.name)}">
              <div class="c-body">
                <div class="c-head"><b>${esc(c.name)}</b><time>${new Date(c.time).toLocaleString("zh-CN")}</time></div>
                <p class="c-text">${esc(c.content)}</p>
              </div>
            </div>`
            )
            .join("")}
        </div>
        <div class="comments-empty" id="commentEmpty" style="${comments.length ? "display:none" : ""}">还没有评论，来抢个沙发吧～</div>
      </div>

      <!-- 相关推荐 -->
      <div style="margin-top:56px">
        <div class="section-head">
          <div>
            <h2>🔗 <em>相关</em> 推荐</h2>
            <p class="section-sub">也许你也会喜欢</p>
          </div>
        </div>
        <div class="grid cols-2">
          ${fillRelated.map((a, i) => postCardHTML(a, { delay: i })).join("")}
        </div>
      </div>
    </div>`;

  // ---- 阅读进度 ----
  const bar = $("#progressBar");
  const onScroll = () => {
    const h = document.documentElement;
    const total = h.scrollHeight - h.clientHeight;
    bar.style.width = `${(h.scrollTop / total) * 100}%`;
  };
  window.addEventListener("scroll", onScroll, { passive: true });

  // ---- 目录高亮 ----
  const tocLinks = $$("#toc a");
  const spy = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          tocLinks.forEach((l) => l.classList.toggle("active", l.getAttribute("href") === "#" + e.target.id));
        }
      });
    },
    { rootMargin: "-80px 0px -70% 0px" }
  );
  $$("h2, h3", $("#postBody")).forEach((h) => spy.observe(h));

  // ---- 点赞 ----
  $("#likeBtn").addEventListener("click", function () {
    const liked = toggleLike(post.id);
    this.classList.toggle("liked", liked);
    $("#likeCount").textContent = getLikes(post.id);
    this.querySelector("svg").outerHTML = liked
      ? `<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M19 14c1.5-1.5 3-3.3 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3.4 1-4.5 2.5C10.9 4 9.3 3 7.5 3A5.5 5.5 0 0 0 2 8.5c0 2.2 1.5 4 3 5.5l7 7Z"/></svg>`
      : `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 14c1.5-1.5 3-3.3 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3.4 1-4.5 2.5C10.9 4 9.3 3 7.5 3A5.5 5.5 0 0 0 2 8.5c0 2.2 1.5 4 3 5.5l7 7Z"/></svg>`;
    toast(liked ? "感谢你的喜欢 💖" : "已取消喜欢");
  });

  // ---- 复制链接 ----
  $("#copyBtn").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(location.href);
      toast("链接已复制到剪贴板");
    } catch {
      toast("复制失败，请手动复制地址栏", "!");
    }
  });

  // ---- 分享 ----
  $("#shareBtn").addEventListener("click", () => {
    if (navigator.share) {
      navigator.share({ title: post.title, text: post.summary, url: location.href }).catch(() => {});
    } else {
      navigator.clipboard.writeText(`${post.title} —— ${location.href}`);
      toast("文章信息已复制，可以分享给朋友");
    }
  });

  // ---- 评论 ----
  const renderComments = (list) => {
    $("#commentCount").textContent = list.length;
    $("#commentEmpty").style.display = list.length ? "none" : "";
    $("#commentList").innerHTML = list
      .map(
        (c) => `
      <div class="comment-item">
        <img src="${esc(c.avatar)}" alt="${esc(c.name)}">
        <div class="c-body">
          <div class="c-head"><b>${esc(c.name)}</b><time>${new Date(c.time).toLocaleString("zh-CN")}</time></div>
          <p class="c-text">${esc(c.content)}</p>
        </div>
      </div>`
      )
      .join("");
  };
  $("#cSubmit").addEventListener("click", () => {
    const name = $("#cName").value.trim();
    const content = $("#cText").value.trim();
    if (!content) return toast("写点内容再发表吧～", "!");
    const list = addComment(post.id, { name, content });
    renderComments(list);
    $("#cText").value = "";
    toast("评论发表成功 ✨");
  });
  $("#cText").addEventListener("keydown", (e) => {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) $("#cSubmit").click();
  });
}

/* ============================================================
 * 页面：归档（时间轴）
 * ============================================================ */
function renderArchive() {
  const byYear = {};
  ARTICLES.forEach((a) => {
    const y = a.date.slice(0, 4);
    (byYear[y] = byYear[y] || []).push(a);
  });

  app.innerHTML = `
    <section class="hero" style="padding:48px 0 20px">
      <div class="container">
        <h1 style="font-size:clamp(28px,4vw,38px);font-weight:800;letter-spacing:-.4px">🗂️ 文章<span class="gradient-text">归档</span></h1>
        <p class="section-sub" style="margin-top:8px">时光的足迹，一页页翻给你看 · 共 ${ARTICLES.length} 篇</p>
      </div>
    </section>
    <section class="container" style="padding:20px 0 64px">
      <div class="archive">
        ${Object.entries(byYear)
          .sort((a, b) => b[0] - a[0])
          .map(
            ([year, list]) => `
          <div class="archive-group reveal">
            <h3 class="archive-year">${year}<span>${list.length} 篇</span></h3>
            <div class="timeline">
              ${list
                .map(
                  (a) => `
                <div class="timeline-item">
                  <span class="t-date">${fmtFull(a.date)} · ${a.category} · ${a.readingTime} 分钟</span>
                  <a href="#/post/${a.id}">${a.title}</a>
                </div>`
                )
                .join("")}
            </div>
          </div>`
          )
          .join("")}
      </div>
    </section>`;
}

/* ============================================================
 * 页面：标签
 * ============================================================ */
function renderTags(params = {}) {
  const activeTag = params.tag ? decodeURIComponent(params.tag) : null;
  const filtered = activeTag ? ARTICLES.filter((a) => a.tags.includes(activeTag)) : ARTICLES;

  app.innerHTML = `
    <section class="hero" style="padding:48px 0 20px">
      <div class="container">
        <h1 style="font-size:clamp(28px,4vw,38px);font-weight:800;letter-spacing:-.4px">🏷️ 标签<span class="gradient-text">云</span></h1>
        <p class="section-sub" style="margin-top:8px">${activeTag ? `正在浏览：<b style="color:var(--accent)"># ${esc(activeTag)}</b>（${filtered.length} 篇）` : `共 ${TAGS.length} 个标签，点击查看相关文章`}</p>
        <div class="tags-cloud" style="margin-top:28px">
          ${TAGS.map(
            (t) => `
          <a href="#/tags?tag=${encodeURIComponent(t.name)}" class="tag ${t.name === activeTag ? "active" : ""}" style="font-size:${Math.min(17, 12 + t.count * 2)}px">
            # ${t.name}<span class="count">${t.count}</span>
          </a>`
          )
            .join("")}
        </div>
      </div>
    </section>
    <section class="container" style="padding:32px 0 64px">
      <div class="grid" id="tagGrid">
        ${filtered.map((a, i) => postCardHTML(a, { delay: i % 3 })).join("")}
      </div>
    </section>`;
}

/* ============================================================
 * 页面：搜索
 * ============================================================ */
function renderSearch() {
  app.innerHTML = `
    <section class="search-hero">
      <div class="container">
        <div class="search-box fade-up">
          <input type="text" id="searchInput" placeholder="搜索文章标题、摘要或标签……" autocomplete="off" />
          <span class="search-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>
          </span>
        </div>
        <p class="search-hint">支持按标题、摘要、正文、标签检索 · 按 Esc 退出</p>
        <div class="grid" id="searchGrid"></div>
        <div class="search-empty" id="searchEmpty" style="display:none">
          <div class="icon">🔍</div>
          <p id="searchEmptyText">输入关键词开始搜索</p>
        </div>
      </div>
    </section>`;

  const input = $("#searchInput");
  const grid = $("#searchGrid");
  const empty = $("#searchEmpty");

  const doSearch = (kw) => {
    kw = kw.trim().toLowerCase();
    if (!kw) {
      grid.innerHTML = "";
      empty.style.display = "";
      $("#searchEmptyText").textContent = "输入关键词开始搜索";
      return;
    }
    const hits = ARTICLES.filter((a) => {
      const hay = `${a.title} ${a.summary} ${a.content} ${a.tags.join(" ")} ${a.category}`.toLowerCase();
      return hay.includes(kw);
    });
    if (!hits.length) {
      grid.innerHTML = "";
      empty.style.display = "";
      $("#searchEmptyText").textContent = `没有找到与 "${kw}" 相关的文章`;
      return;
    }
    empty.style.display = "none";
    grid.innerHTML = hits.map((a, i) => postCardHTML(a, { delay: i % 3 })).join("");
    observeReveals();
  };

  input.addEventListener("input", () => doSearch(input.value));
  input.focus();
  setTimeout(() => doSearch(input.value), 0);
}

/* ============================================================
 * 页面：关于
 * ============================================================ */
function renderAbout() {
  app.innerHTML = `
    <section class="about">
      <div class="container">
        <div class="about-card reveal">
          <div class="avatar-wrap"><img src="${BLOG_INFO.avatar}" alt="${BLOG_INFO.author}"></div>
          <h2>${BLOG_INFO.author}</h2>
          <div class="role">${BLOG_INFO.nickname} · ${BLOG_INFO.bio}</div>
          <p class="desc">${BLOG_INFO.intro}</p>
          <div class="about-social">
            ${BLOG_INFO.social
              .map(
                (s) => `
              <a href="${s.url}" target="_blank" rel="noopener">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><path d="M15 3h6v6"/><path d="M10 14 21 3"/></svg>
                ${s.name}
              </a>`
              )
              .join("")}
          </div>
        </div>

        <div class="about-sections">
          <div class="reveal">
            <h3>我的技术栈</h3>
            <div class="skill-bars">
              ${[
                ["HTML / CSS / JavaScript", 92],
                ["Vue / React 生态", 86],
                ["Node.js / 服务端", 78],
                ["Python / 脚本工具", 70],
                ["写作 & 表达", 88],
              ]
                .map(
                  ([name, val], i) => `
                <div class="skill-row">
                  <div class="skill-label"><span>${name}</span><span>${val}%</span></div>
                  <div class="skill-bar"><i data-w="${val}" data-delay="${i * 150}"></i></div>
                </div>`
                )
                .join("")}
            </div>
          </div>

          <div class="reveal">
            <h3>一路走来</h3>
            <div class="timeline-mini">
              <div class="tl-item">
                <span class="tl-time">2021</span>
                <b>毕业，来到深圳</b>
                <p>从校园走向职场，成为一枚前端工程师。</p>
              </div>
              <div class="tl-item">
                <span class="tl-time">2023</span>
                <b>开始写博客</b>
                <p>第一篇文章《你好，世界》，从此养成了记录的习惯。</p>
              </div>
              <div class="tl-item">
                <span class="tl-time">2025</span>
                <b>走向全栈</b>
                <p>不再满足于页面，开始折腾服务端、数据库与部署。</p>
              </div>
              <div class="tl-item">
                <span class="tl-time">2026</span>
                <b>手写这个博客</b>
                <p>把"数字家园"握在自己手里，一切刚刚开始。</p>
              </div>
            </div>
          </div>

          <div class="reveal">
            <h3>为什么写博客</h3>
            <p style="color:var(--text-secondary);font-size:15px">写作是一种思考方式。把模糊的想法写成清晰的文字，本身就是在整理自己。这里没有流量焦虑，只有对一个更好的自己的期待。如果你也喜欢写点什么，欢迎常来坐坐。</p>
          </div>
        </div>
      </div>
    </section>`;

  // 技能条动画
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          const bar = e.target;
          setTimeout(() => (bar.style.width = bar.dataset.w + "%"), bar.dataset.delay);
          io.unobserve(bar);
        }
      });
    },
    { threshold: 0.4 }
  );
  $$(".skill-bar i", app).forEach((b) => io.observe(b));
}

/* ============================================================
 * 404
 * ============================================================ */
function renderNotFound() {
  app.innerHTML = `
    <section class="empty-state" style="padding-top:120px">
      <div class="icon">🧭</div>
      <h2 style="font-size:28px;font-weight:800;margin-bottom:8px">页面走丢了</h2>
      <p style="margin-bottom:24px">你访问的页面不存在或已被移动</p>
      <a href="#/" class="btn btn-primary">回到首页</a>
    </section>`;
}

/* ============================================================
 * 路由
 * ============================================================ */
function parseHash() {
  const raw = location.hash.replace(/^#/, "") || "/";
  const [pathPart, queryPart] = raw.split("?");
  const path = pathPart || "/";
  const params = Object.fromEntries(new URLSearchParams(queryPart || ""));
  const segs = path.split("/").filter(Boolean); // ['post','1']
  return { path, params, segs };
}

function router() {
  const { path, params, segs } = parseHash();
  window.scrollTo({ top: 0 });

  if (segs[0] === "post" && segs[1]) {
    renderPost(segs[1]);
  } else {
    switch (path) {
      case "/":
        renderHome();
        break;
      case "/blog":
        renderBlog(params);
        break;
      case "/archive":
        renderArchive();
        break;
      case "/tags":
        renderTags(params);
        break;
      case "/about":
        renderAbout();
        break;
      case "/search":
        renderSearch();
        break;
      default:
        renderNotFound();
    }
  }

  // 高亮当前导航
  const activeKey = path === "/" ? "/" : "/" + (segs[0] || "");
  $$("[data-route]").forEach((a) => a.classList.toggle("active", a.dataset.route === activeKey));

  observeReveals();
  document.title = getPageTitle(path, segs);
}

function getPageTitle(path, segs) {
  if (segs[0] === "post") {
    const p = ARTICLES.find((a) => a.id === Number(segs[1]));
    return p ? `${p.title} · 一舟手记` : "文章 · 一舟手记";
  }
  const map = { "/": "一舟手记 · 记录技术、生活与思考", "/blog": "文章 · 一舟手记", "/archive": "归档 · 一舟手记", "/tags": "标签 · 一舟手记", "/about": "关于 · 一舟手记", "/search": "搜索 · 一舟手记" };
  return map[path] || "一舟手记";
}

/* ---------- Reveal 动画 ---------- */
let revealIO;
function observeReveals() {
  if (!revealIO) {
    revealIO = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("in-view");
            revealIO.unobserve(e.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: "0px 0px -30px 0px" }
    );
  }
  $$(".reveal", app).forEach((el) => revealIO.observe(el));
}

/* ---------- 初始化 ---------- */
function init() {
  theme.init();
  setupChrome();
  window.addEventListener("hashchange", router);
  router();
}

document.addEventListener("DOMContentLoaded", init);
