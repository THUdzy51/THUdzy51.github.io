(function () {
  "use strict";

  const data = window.SITE_DATA;
  if (!data) return;

  const THEME_KEY = "thudzy51-theme";
  let activeCategory = "全部";
  let toastTimer = null;
  let lastFocusedEl = null;

  /* ---------------- 主题切换 ---------------- */
  function applyTheme(theme, persist) {
    document.documentElement.setAttribute("data-theme", theme);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", theme === "dark" ? "#0b0c0e" : "#fafafa");
    if (persist) {
      try {
        localStorage.setItem(THEME_KEY, theme);
      } catch (e) {}
    }
  }

  function initThemeToggle() {
    const btn = document.getElementById("theme-toggle");
    if (!btn) return;
    btn.addEventListener("click", function () {
      const current = document.documentElement.getAttribute("data-theme") || "light";
      const next = current === "dark" ? "light" : "dark";
      applyTheme(next, true);
      showToast(next === "dark" ? "已切换到深色模式" : "已切换到浅色模式");
    });
  }

  /* ---------------- 移动端菜单 ---------------- */
  function initMobileMenu() {
    const toggle = document.getElementById("menu-toggle");
    const nav = document.getElementById("mobile-nav");
    if (!toggle || !nav) return;

    function closeMenu() {
      nav.hidden = true;
      toggle.setAttribute("aria-expanded", "false");
    }

    toggle.addEventListener("click", function () {
      const willOpen = nav.hidden;
      nav.hidden = !willOpen;
      toggle.setAttribute("aria-expanded", String(willOpen));
    });

    nav.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", closeMenu);
    });
  }

  /* ---------------- 渲染个人信息 ---------------- */
  function renderProfile() {
    const p = data.profile;
    setText("brand-name", p.handle);
    setText("hero-status", p.status);
    setText("hero-name", p.name);
    setText("hero-headline", p.headline);
    setText("hero-bio", p.bio);
    setText("hero-location", p.location);
    setText("hero-role", p.role);
    setText("footer-name", p.name);
    setText("footer-year", String(new Date().getFullYear()));

    const ghLink = document.getElementById("hero-github");
    if (ghLink && p.githubUrl) ghLink.href = p.githubUrl;

    const nowList = document.getElementById("hero-now-list");
    if (nowList) {
      nowList.innerHTML = "";
      p.now.forEach(function (item) {
        const wrap = document.createElement("div");
        wrap.className = "now-item";
        const dt = document.createElement("dt");
        dt.textContent = item.label;
        const dd = document.createElement("dd");
        dd.textContent = item.value;
        wrap.append(dt, dd);
        nowList.appendChild(wrap);
      });
    }

    const aboutBox = document.getElementById("about-paragraphs");
    if (aboutBox) {
      aboutBox.innerHTML = "";
      p.about.forEach(function (para) {
        const el = document.createElement("p");
        el.textContent = para;
        aboutBox.appendChild(el);
      });
    }

    const skillsBox = document.getElementById("skills-list");
    if (skillsBox) {
      skillsBox.innerHTML = "";
      p.skills.forEach(function (skill) {
        const span = document.createElement("span");
        span.className = "tag";
        span.textContent = skill;
        skillsBox.appendChild(span);
      });
    }

    const emailLink = document.getElementById("contact-email-link");
    if (emailLink) {
      emailLink.textContent = p.email;
      emailLink.href = "mailto:" + p.email;
    }

    const socialBox = document.getElementById("social-links");
    if (socialBox) {
      socialBox.innerHTML = "";
      p.socials.forEach(function (s) {
        const a = document.createElement("a");
        a.className = "social-chip";
        a.href = s.url;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        const strong = document.createElement("strong");
        strong.textContent = s.label;
        const span = document.createElement("span");
        span.textContent = s.value;
        a.append(strong, span);
        socialBox.appendChild(a);
      });
    }
  }

  /* ---------------- 作品筛选与渲染 ---------------- */
  function renderProjectFilters() {
    const container = document.getElementById("project-filters");
    if (!container) return;

    const categories = ["全部"];
    data.projects.forEach(function (item) {
      if (item.category && !categories.includes(item.category)) {
        categories.push(item.category);
      }
    });

    container.innerHTML = "";
    categories.forEach(function (cat) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.role = "tab";
      btn.className = "filter-tab" + (cat === activeCategory ? " is-active" : "");
      btn.setAttribute("aria-selected", String(cat === activeCategory));
      btn.textContent = cat;
      btn.addEventListener("click", function () {
        activeCategory = cat;
        renderProjectFilters();
        renderProjects();
      });
      container.appendChild(btn);
    });
  }

  function renderProjects() {
    const grid = document.getElementById("projects-grid");
    if (!grid) return;

    const filtered =
      activeCategory === "全部"
        ? data.projects
        : data.projects.filter(function (p) {
            return p.category === activeCategory;
          });

    grid.innerHTML = "";
    filtered.forEach(function (project) {
      const card = document.createElement("article");
      card.className = "project-card";

      const top = document.createElement("div");
      top.className = "project-top";
      const cat = document.createElement("span");
      cat.className = "project-category";
      cat.textContent = project.category;
      const year = document.createElement("span");
      year.className = "project-year";
      year.textContent = project.year;
      top.append(cat, year);

      const title = document.createElement("h3");
      title.className = "project-title";
      title.textContent = project.title;

      const desc = document.createElement("p");
      desc.className = "project-desc";
      desc.textContent = project.description;

      const body = document.createElement("div");
      body.append(top, title, desc);

      const footer = document.createElement("div");
      footer.className = "project-footer";

      const tagsWrap = document.createElement("div");
      tagsWrap.className = "project-tags";
      (project.tags || []).forEach(function (t) {
        const tag = document.createElement("span");
        tag.className = "mini-tag";
        tag.textContent = t;
        tagsWrap.appendChild(tag);
      });

      const linksWrap = document.createElement("div");
      linksWrap.className = "project-links";

      if (project.url) {
        const visit = document.createElement("a");
        visit.className = "text-link";
        visit.href = project.url;
        visit.target = "_blank";
        visit.rel = "noopener noreferrer";
        visit.textContent = "访问 ↗";
        linksWrap.appendChild(visit);
      }

      if (project.repo && project.repo !== project.url) {
        const repo = document.createElement("a");
        repo.className = "text-link";
        repo.href = project.repo;
        repo.target = "_blank";
        repo.rel = "noopener noreferrer";
        repo.textContent = "源码";
        linksWrap.appendChild(repo);
      }

      footer.append(tagsWrap, linksWrap);
      card.append(body, footer);
      grid.appendChild(card);
    });
  }

  /* ---------------- 文章列表与站内阅读器 ---------------- */
  function renderPosts() {
    const list = document.getElementById("posts-list");
    if (!list) return;

    list.innerHTML = "";
    data.posts.forEach(function (post) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "post-item";

      const date = document.createElement("span");
      date.className = "post-date";
      date.textContent = post.date;

      const main = document.createElement("div");
      main.className = "post-main";

      const titleRow = document.createElement("div");
      titleRow.className = "post-title-row";

      const title = document.createElement("span");
      title.className = "post-title";
      title.textContent = post.title;

      const cat = document.createElement("span");
      cat.className = "post-category";
      cat.textContent = post.category;

      titleRow.append(title, cat);

      const summary = document.createElement("p");
      summary.className = "post-summary";
      summary.textContent = post.summary;

      main.append(titleRow, summary);

      const arrow = document.createElement("span");
      arrow.className = "post-arrow";
      arrow.textContent = (post.readTime || "阅读") + " →";

      btn.append(date, main, arrow);
      btn.addEventListener("click", function () {
        openPostModal(post);
      });
      list.appendChild(btn);
    });
  }

  function openPostModal(post) {
    const backdrop = document.getElementById("post-modal");
    const contentEl = document.getElementById("modal-content");
    if (!backdrop || !contentEl) return;

    lastFocusedEl = document.activeElement;
    setText("modal-category", post.category);
    setText("modal-date", post.date);
    setText("modal-readtime", post.readTime || "");
    setText("modal-title", post.title);

    contentEl.innerHTML = "";
    (post.content || []).forEach(function (block) {
      if (block.type === "p") {
        const p = document.createElement("p");
        p.textContent = block.text;
        contentEl.appendChild(p);
      } else if (block.type === "h3") {
        const h3 = document.createElement("h3");
        h3.textContent = block.text;
        contentEl.appendChild(h3);
      } else if (block.type === "quote") {
        const q = document.createElement("blockquote");
        q.textContent = block.text;
        contentEl.appendChild(q);
      } else if (block.type === "ul" && Array.isArray(block.items)) {
        const ul = document.createElement("ul");
        block.items.forEach(function (item) {
          const li = document.createElement("li");
          li.textContent = item;
          ul.appendChild(li);
        });
        contentEl.appendChild(ul);
      }
    });

    backdrop.hidden = false;
    backdrop.setAttribute("aria-hidden", "false");
    document.body.classList.add("modal-open");
    const closeBtn = document.getElementById("modal-close");
    if (closeBtn) closeBtn.focus();
  }

  function closePostModal() {
    const backdrop = document.getElementById("post-modal");
    if (!backdrop || backdrop.hidden) return;
    backdrop.hidden = true;
    backdrop.setAttribute("aria-hidden", "true");
    document.body.classList.remove("modal-open");
    if (lastFocusedEl && typeof lastFocusedEl.focus === "function") {
      lastFocusedEl.focus();
    }
  }

  function initModalEvents() {
    const backdrop = document.getElementById("post-modal");
    const closeBtn = document.getElementById("modal-close");
    if (closeBtn) closeBtn.addEventListener("click", closePostModal);
    if (backdrop) {
      backdrop.addEventListener("click", function (e) {
        if (e.target === backdrop) closePostModal();
      });
    }
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") closePostModal();
    });
  }

  /* ---------------- 一键复制邮箱 ---------------- */
  function initCopyEmail() {
    const btn = document.getElementById("copy-email-btn");
    if (!btn) return;
    btn.addEventListener("click", function () {
      const email = data.profile.email;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard
          .writeText(email)
          .then(function () {
            showToast("邮箱已复制：" + email);
          })
          .catch(function () {
            fallbackCopy(email);
          });
      } else {
        fallbackCopy(email);
      }
    });
  }

  function fallbackCopy(text) {
    const input = document.createElement("textarea");
    input.value = text;
    input.style.position = "fixed";
    input.style.opacity = "0";
    document.body.appendChild(input);
    input.select();
    try {
      document.execCommand("copy");
      showToast("邮箱已复制：" + text);
    } catch (e) {
      showToast("请手动复制邮箱：" + text);
    }
    document.body.removeChild(input);
  }

  /* ---------------- 滚动渐入与导航高亮 ---------------- */
  function initRevealAndSpy() {
    const revealEls = document.querySelectorAll(".reveal");
    if ("IntersectionObserver" in window) {
      const observer = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-visible");
              observer.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.12 }
      );
      revealEls.forEach(function (el) {
        observer.observe(el);
      });
    } else {
      revealEls.forEach(function (el) {
        el.classList.add("is-visible");
      });
    }

    const navLinks = Array.from(document.querySelectorAll(".site-nav .nav-link"));
    const sections = navLinks
      .map(function (link) {
        return document.querySelector(link.getAttribute("href"));
      })
      .filter(Boolean);

    if ("IntersectionObserver" in window && sections.length) {
      const spy = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (!entry.isIntersecting) return;
            const id = "#" + entry.target.id;
            navLinks.forEach(function (link) {
              link.classList.toggle("is-active", link.getAttribute("href") === id);
            });
          });
        },
        { rootMargin: "-35% 0px -55% 0px" }
      );
      sections.forEach(function (sec) {
        spy.observe(sec);
      });
    }
  }

  /* ---------------- 工具函数 ---------------- */
  function setText(id, value) {
    const el = document.getElementById(id);
    if (el && value !== undefined) el.textContent = value;
  }

  function showToast(message) {
    const toast = document.getElementById("toast");
    if (!toast) return;
    toast.textContent = message;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toast.hidden = true;
    }, 2400);
  }

  /* ---------------- 启动 ---------------- */
  renderProfile();
  renderProjectFilters();
  renderProjects();
  renderPosts();
  initThemeToggle();
  initMobileMenu();
  initModalEvents();
  initCopyEmail();
  initRevealAndSpy();
})();
