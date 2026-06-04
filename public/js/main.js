/* -------------------------------------------------------------
   INJAZ News Portal - Main Frontend Engine
   Dynamic DOM compilation, Sliders, Persistent Bookmarks,
   Search and category filter dispatchers.
   ------------------------------------------------------------- */

document.addEventListener('DOMContentLoaded', () => {
  // Global States
  let allArticles = [];
  let heroArticles = [];
  let activeHeroIndex = 0;
  let heroTimer = null;
  let bookmarkedIds = JSON.parse(localStorage.getItem('injaz_bookmarks') || '[]');

  // DOM Elements
  const heroActiveContainer = document.getElementById('heroActiveContainer');
  const heroDotsContainer = document.getElementById('heroDotsContainer');
  const latestNewsGrid = document.getElementById('latestNewsGrid');
  const mostReadList = document.getElementById('mostReadList');
  const featuredBanner = document.getElementById('featuredBanner');
  const selectedNewsGrid = document.getElementById('selectedNewsGrid');
  const toastContainer = document.getElementById('toastContainer');
  const searchOverlay = document.getElementById('searchOverlay');
  const searchInput = document.getElementById('searchInput');

  // Drawer Bookmarks elements
  const bookmarksDrawer = document.getElementById('bookmarksDrawer');
  const bookmarksShelf = document.getElementById('bookmarksShelf');

  // Category Icon Maps
  const categoryIcons = {
    'تكنولوجيا': 'fa-microchip',
    'بيئة': 'fa-leaf',
    'اقتصاد': 'fa-chart-line',
    'ثقافة': 'fa-book-open',
    'رياضة': 'fa-volleyball',
    'علوم': 'fa-atom',
    'صحة': 'fa-heart-pulse',
    'أسلوب حياة': 'fa-seedling'
  };

  // -------------------------------------------------------------
  // INITIAL DATA LOADER
  // -------------------------------------------------------------
  async function loadPortalData() {
    try {
      const response = await fetch('/api/articles');
      allArticles = await response.json();
      
      if (allArticles.length === 0) {
        showToast('لم يتم العثور على مقالات. يرجى إضافة مقالات من لوحة التحكم.', 'error');
        return;
      }

      // Compile Hero slides
      heroArticles = allArticles.filter(art => art.isHero);
      // Fallback: if no article is marked as hero, use the top 3 viewed articles as slides
      if (heroArticles.length === 0) {
        heroArticles = [...allArticles].sort((a,b) => b.views - a.views).slice(0, 3);
      }

      renderHeroSlider();
      renderLatestNews(allArticles);
      renderMostRead();
      renderFeatured();
      renderSelected();
      updateBookmarksShelf();
    } catch (error) {
      console.error('Error loading news data:', error);
      showToast('خطأ أثناء تحميل بيانات الأخبار. تأكد من تشغيل الخادم.', 'error');
    }
  }

  // -------------------------------------------------------------
  // RENDER HERO SLIDER
  // -------------------------------------------------------------
  function renderHeroSlider() {
    if (heroArticles.length === 0) return;
    
    // Clear interval if exists
    if (heroTimer) clearInterval(heroTimer);

    const renderActiveSlide = () => {
      const article = heroArticles[activeHeroIndex];
      heroActiveContainer.innerHTML = `
        <div class="hero-content-wrapper" style="animation: slideIn 0.5s ease;">
          <span class="badge badge-tech">${article.category}</span>
          <h2 class="hero-title">${article.title}</h2>
          <p class="hero-description">${article.content.substring(0, 200)}...</p>
          <button class="btn-secondary-light read-article-btn" data-id="${article.id}">اقرأ المزيد</button>
        </div>
        <div class="hero-image-wrapper" style="animation: slideIn 0.5s ease;">
          <img src="${article.image}" alt="${article.title}">
        </div>
      `;

      // Render dots
      heroDotsContainer.innerHTML = heroArticles.map((_, idx) => `
        <div class="dot ${idx === activeHeroIndex ? 'active' : ''}" data-index="${idx}"></div>
      `).join('');

      // Add dynamic dot clicking
      document.querySelectorAll('.dot').forEach(dot => {
        dot.addEventListener('click', (e) => {
          activeHeroIndex = parseInt(e.target.dataset.index);
          renderActiveSlide();
        });
      });
    };

    renderActiveSlide();

    // Set auto slide interval
    heroTimer = setInterval(() => {
      activeHeroIndex = (activeHeroIndex + 1) % heroArticles.length;
      renderActiveSlide();
    }, 6000);
  }

  // Slider navigation hooks
  document.getElementById('heroPrevBtn').addEventListener('click', () => {
    activeHeroIndex = (activeHeroIndex - 1 + heroArticles.length) % heroArticles.length;
    renderHeroSlider();
  });

  document.getElementById('heroNextBtn').addEventListener('click', () => {
    activeHeroIndex = (activeHeroIndex + 1) % heroArticles.length;
    renderHeroSlider();
  });

  // -------------------------------------------------------------
  // RENDER LATEST NEWS GRID (4 Cards)
  // -------------------------------------------------------------
  function renderLatestNews(articlesList, filterCat = 'all') {
    let filtered = [...articlesList];
    
    // Exclude the currently displayed hero slides to avoid duplication on main view
    const heroIds = heroArticles.map(h => h.id);
    filtered = filtered.filter(a => !heroIds.includes(a.id));

    if (filterCat !== 'all') {
      filtered = filtered.filter(a => a.category === filterCat);
    }

    // Sort by latest publishedAt
    filtered.sort((a,b) => new Date(b.publishedAt) - new Date(a.publishedAt));

    // Slice first 4
    const displayList = filtered.slice(0, 4);

    if (displayList.length === 0) {
      latestNewsGrid.innerHTML = `
        <div style="grid-column: span 4; text-align: center; padding: 40px; color: var(--color-text-muted);">
          <i class="fa fa-folder-open fa-3x" style="margin-bottom: 15px; opacity: 0.3;"></i>
          <p>لا توجد مقالات مضافة في هذا القسم حالياً.</p>
        </div>
      `;
      return;
    }

    latestNewsGrid.innerHTML = displayList.map(art => {
      const isBookmarked = bookmarkedIds.includes(art.id);
      return `
        <article class="article-card">
          <div class="card-image-wrapper">
            <img src="${art.image}" alt="${art.title}">
            <span class="card-badge badge badge-tech">${art.category}</span>
          </div>
          <div class="card-content">
            <h3 class="card-title"><a href="#" class="read-article-btn" data-id="${art.id}">${art.title}</a></h3>
            <div class="card-footer">
              <div class="card-meta-time">
                <i class="fa-regular fa-clock"></i>
                <span>${art.readTime}</span>
              </div>
              <button class="bookmark-btn ${isBookmarked ? 'active' : ''}" data-id="${art.id}">
                <i class="${isBookmarked ? 'fa-solid' : 'fa-regular'} fa-bookmark"></i>
              </button>
            </div>
          </div>
        </article>
      `;
    }).join('');

    attachCardClickListeners();
  }

  // -------------------------------------------------------------
  // RENDER SELECTED ARTICLES GRID (4 Cards)
  // -------------------------------------------------------------
  function renderSelected() {
    // Take articles, sort by views to make them feel editorial, and display 4 of them
    const selected = [...allArticles]
      .filter(art => !art.isHero && !art.isFeatured)
      .slice(0, 4);

    if (selected.length === 0) return;

    selectedNewsGrid.innerHTML = selected.map(art => {
      const isBookmarked = bookmarkedIds.includes(art.id);
      return `
        <article class="article-card">
          <div class="card-image-wrapper">
            <img src="${art.image}" alt="${art.title}">
            <span class="card-badge badge badge-health">${art.category}</span>
          </div>
          <div class="card-content">
            <h3 class="card-title"><a href="#" class="read-article-btn" data-id="${art.id}">${art.title}</a></h3>
            <div class="card-footer">
              <div class="card-meta-time">
                <i class="fa-regular fa-clock"></i>
                <span>${art.readTime}</span>
              </div>
              <button class="bookmark-btn ${isBookmarked ? 'active' : ''}" data-id="${art.id}">
                <i class="${isBookmarked ? 'fa-solid' : 'fa-regular'} fa-bookmark"></i>
              </button>
            </div>
          </div>
        </article>
      `;
    }).join('');

    attachCardClickListeners();
  }

  // -------------------------------------------------------------
  // RENDER MOST READ SIDEBAR (5 Items)
  // -------------------------------------------------------------
  function renderMostRead() {
    // Sort all articles by views descending, take top 5
    const topViews = [...allArticles]
      .sort((a, b) => b.views - a.views)
      .slice(0, 5);

    mostReadList.innerHTML = topViews.map((art, index) => `
      <div class="most-read-item">
        <div class="most-read-number-box">${index + 1}</div>
        <div class="most-read-info">
          <h4 class="most-read-title"><a href="#" class="read-article-btn" data-id="${art.id}">${art.title}</a></h4>
        </div>
        <div class="most-read-thumbnail">
          <img src="${art.image}" alt="${art.title}">
        </div>
      </div>
    `).join('');

    attachCardClickListeners();
  }

  // -------------------------------------------------------------
  // RENDER FEATURED ARTICLE (Right middle row)
  // -------------------------------------------------------------
  function renderFeatured() {
    // Find the article marked as featured
    let featured = allArticles.find(art => art.isFeatured);
    
    // Fallback: if none is explicitly featured, pick the second highest viewed
    if (!featured) {
      const sorted = [...allArticles].sort((a,b) => b.views - a.views);
      featured = sorted[1] || sorted[0];
    }

    if (!featured) return;

    featuredBanner.innerHTML = `
      <div class="featured-banner-bg">
        <img src="${featured.image}" alt="${featured.title}">
      </div>
      <div class="featured-banner-content">
        <span class="badge badge-lifestyle">${featured.category}</span>
        <h3 class="featured-banner-title">${featured.title}</h3>
        <p class="featured-banner-description">${featured.content.substring(0, 150)}...</p>
        <button class="btn-secondary-light read-article-btn" data-id="${featured.id}">اقرأ المقال</button>
      </div>
    `;

    attachCardClickListeners();
  }

  // -------------------------------------------------------------
  // CARD EVENT CLICK HANDLERS (READ & BOOKMARK)
  // -------------------------------------------------------------
  function attachCardClickListeners() {
    // Bookmarking toggle click
    document.querySelectorAll('.bookmark-btn').forEach(btn => {
      btn.onclick = (e) => {
        e.stopPropagation();
        e.preventDefault();
        const id = btn.dataset.id;
        toggleBookmark(id, btn);
      };
    });

    // Clicking Read More / Title to view article
    document.querySelectorAll('.read-article-btn').forEach(btn => {
      btn.onclick = (e) => {
        e.preventDefault();
        const id = btn.dataset.id;
        viewArticleDetails(id);
      };
    });
  }

  // -------------------------------------------------------------
  // ARTICLE DETAILS MODAL / REDIRECT
  // -------------------------------------------------------------
  async function viewArticleDetails(id) {
    try {
      // Hit single endpoint to register view count increase
      const response = await fetch(`/api/articles/${id}`);
      const article = await response.json();
      
      // Since it's a single page news platform, we can display it in a beautiful full-screen overlay or simple elegant alert
      // Let's dynamically create an article viewing modal container
      const modal = document.createElement('div');
      modal.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background-color: rgba(11, 14, 20, 0.98);
        z-index: 15000;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 20px;
        backdrop-filter: blur(15px);
        direction: rtl;
      `;

      modal.innerHTML = `
        <div style="background-color: #111827; border: 1px solid rgba(255,255,255,0.05); max-width: 800px; width: 100%; max-height: 90vh; overflow-y: auto; border-radius: 20px; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.5);">
          <div style="position: relative; aspect-ratio: 16/9; overflow: hidden; border-radius: 20px 20px 0 0;">
            <img src="${article.image}" style="width:100%; height:100%; object-fit:cover;">
            <span class="badge" style="position: absolute; bottom: 20px; right: 20px; background-color: var(--color-primary);">${article.category}</span>
            <button id="closeArticleModal" style="position: absolute; top: 20px; left: 20px; width: 40px; height: 40px; border-radius: 50%; border: none; background-color: rgba(0,0,0,0.6); color: white; cursor: pointer; display: flex; align-items: center; justify-content: center;"><i class="fa fa-times fa-lg"></i></button>
          </div>
          <div style="padding: 40px; color: white;">
            <h2 style="font-size: 28px; font-weight: 800; line-height: 1.4; margin-bottom: 15px;">${article.title}</h2>
            <div style="display: flex; gap: 20px; font-size: 13px; color: #94a3b8; margin-bottom: 25px; border-bottom: 1px solid rgba(255,255,255,0.05); padding-bottom: 15px;">
              <span><i class="fa-regular fa-clock"></i> ${article.readTime}</span>
              <span><i class="fa-regular fa-eye"></i> المشاهدات: ${article.views + 1}</span>
            </div>
            <p style="font-size: 16px; line-height: 1.9; color: #cbd5e1; white-space: pre-wrap;">${article.content}</p>
          </div>
        </div>
      `;

      document.body.appendChild(modal);

      modal.querySelector('#closeArticleModal').onclick = () => {
        modal.remove();
        loadPortalData(); // reload in background to update views counts
      };
    } catch (error) {
      console.error('Error fetching article details:', error);
      showToast('تعذر عرض تفاصيل المقال حالياً.', 'error');
    }
  }

  // -------------------------------------------------------------
  // BOOKMARK MANAGEMENT
  // -------------------------------------------------------------
  function toggleBookmark(id, buttonEl) {
    const index = bookmarkedIds.indexOf(id);
    if (index > -1) {
      // Remove
      bookmarkedIds.splice(index, 1);
      if (buttonEl) {
        buttonEl.classList.remove('active');
        buttonEl.innerHTML = '<i class="fa-regular fa-bookmark"></i>';
      }
      showToast('تمت إزالة المقال من محفوظاتك.');
    } else {
      // Add
      bookmarkedIds.push(id);
      if (buttonEl) {
        buttonEl.classList.add('active');
        buttonEl.innerHTML = '<i class="fa-solid fa-bookmark"></i>';
      }
      showToast('تم حفظ المقال في محفوظاتك!', 'success');
    }
    localStorage.setItem('injaz_bookmarks', JSON.stringify(bookmarkedIds));
    updateBookmarksShelf();
  }

  function updateBookmarksShelf() {
    const saved = allArticles.filter(art => bookmarkedIds.includes(art.id));
    
    if (saved.length === 0) {
      bookmarksShelf.innerHTML = `
        <div class="drawer-empty-msg">
          <i class="fa-regular fa-bookmark fa-3x" style="opacity: 0.15; margin-bottom: 15px; display: block;"></i>
          <p>لا توجد مقالات محفوظة بعد.</p>
        </div>
      `;
      return;
    }

    bookmarksShelf.innerHTML = saved.map(art => `
      <div class="most-read-item" style="border-bottom: 1px solid rgba(0,0,0,0.05); padding-bottom: 15px;">
        <div class="most-read-info">
          <h4 class="most-read-title"><a href="#" class="read-article-btn" data-id="${art.id}">${art.title}</a></h4>
          <span style="font-size: 11px; color: var(--color-text-muted);">${art.category}</span>
        </div>
        <button class="btn-delete" data-id="${art.id}" style="width: 28px; height: 28px; background-color: rgba(239,68,68,0.05); padding:0; border-radius: 6px;" title="إزالة من المحفوظات">
          <i class="fa fa-trash-can" style="font-size: 12px;"></i>
        </button>
      </div>
    `).join('');

    // Attach click handlers inside drawer
    bookmarksShelf.querySelectorAll('.read-article-btn').forEach(btn => {
      btn.onclick = (e) => {
        e.preventDefault();
        viewArticleDetails(btn.dataset.id);
      };
    });

    bookmarksShelf.querySelectorAll('.btn-delete').forEach(btn => {
      btn.onclick = (e) => {
        e.stopPropagation();
        toggleBookmark(btn.dataset.id);
        // Sync outer buttons immediately
        const outerBtn = document.querySelector(`.bookmark-btn[data-id="${btn.dataset.id}"]`);
        if (outerBtn) {
          outerBtn.classList.remove('active');
          outerBtn.innerHTML = '<i class="fa-regular fa-bookmark"></i>';
        }
      };
    });
  }

  // -------------------------------------------------------------
  // TOAST DISPLAY DISPENSER
  // -------------------------------------------------------------
  function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast ${type === 'success' ? 'toast-success' : 'toast-error'}`;
    toast.innerHTML = `
      <i class="${type === 'success' ? 'fa fa-circle-check' : 'fa fa-circle-exclamation'}" style="color: ${type === 'success' ? 'var(--color-env)' : 'var(--color-sports)'};"></i>
      <span>${message}</span>
    `;
    toastContainer.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(-20px) scale(0.9)';
      setTimeout(() => toast.remove(), 350);
    }, 3000);
  }

  // -------------------------------------------------------------
  // SIDEBAR & MODAL INTERACTION HOOKS
  // -------------------------------------------------------------
  
  // Bookmarks Drawer triggers
  document.getElementById('openBookmarksBtn').onclick = () => bookmarksDrawer.classList.add('active');
  document.getElementById('closeBookmarksBtn').onclick = () => bookmarksDrawer.classList.remove('active');

  // Search Modal triggers
  document.getElementById('openSearchBtn').onclick = () => {
    searchOverlay.classList.add('active');
    searchInput.focus();
  };
  document.getElementById('closeSearchBtn').onclick = () => searchOverlay.classList.remove('active');

  // Exit search on ESC key
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && searchOverlay.classList.contains('active')) {
      searchOverlay.classList.remove('active');
    }
  });

  // Search trigger on enter key
  searchInput.addEventListener('keydown', async (e) => {
    if (e.key === 'Enter') {
      const query = searchInput.value.trim();
      if (!query) return;

      searchOverlay.classList.remove('active');
      try {
        const response = await fetch(`/api/articles?search=${encodeURIComponent(query)}`);
        const searchResults = await response.json();
        
        // Populate Latest news section header to reflect search query
        document.querySelector('#latestNewsGrid').previousElementSibling.querySelector('.section-title').textContent = `نتائج البحث عن: "${query}"`;
        renderLatestNews(searchResults);
        showToast(`تم العثور على ${searchResults.length} مقالات تطابق بحثك.`);
      } catch (error) {
        console.error('Search error:', error);
        showToast('فشل البحث في المقالات.', 'error');
      }
    }
  });

  // Category Filtering via Main nav items & diverse bubbles
  function setupCategoryFiltering() {
    const handleCategoryClick = (categoryName) => {
      document.querySelectorAll('.topic-bubble, .nav-item').forEach(el => {
        const cat = el.dataset.category || el.dataset.topic;
        if (cat === categoryName) {
          el.classList.add('active');
        } else {
          el.classList.remove('active');
        }
      });

      // Update Header Text dynamically
      const titleEl = document.querySelector('#latestNewsGrid').previousElementSibling.querySelector('.section-title');
      titleEl.textContent = categoryName === 'all' ? 'أحدث الأخبار' : `القسم: ${categoryName}`;

      renderLatestNews(allArticles, categoryName);
    };

    // Nav bar links clicking
    document.querySelectorAll('.nav-item').forEach(item => {
      item.onclick = (e) => {
        e.preventDefault();
        const cat = item.dataset.category;
        handleCategoryClick(cat);
      };
    });

    // Topic bubbles clicking
    document.querySelectorAll('.topic-bubble').forEach(bubble => {
      bubble.onclick = () => {
        const cat = bubble.dataset.topic;
        handleCategoryClick(cat);
      };
    });

    // Footer links clicking
    document.querySelectorAll('.filter-link').forEach(link => {
      link.onclick = (e) => {
        e.preventDefault();
        const cat = link.dataset.category;
        handleCategoryClick(cat);
        // Scroll to news grid smoothly
        document.querySelector('#latestNewsGrid').scrollIntoView({ behavior: 'smooth' });
      };
    });

    // Reset filtering via view all latest
    const viewAllLatest = document.getElementById('viewAllLatest');
    if (viewAllLatest) {
      viewAllLatest.onclick = (e) => {
        e.preventDefault();
        handleCategoryClick('all');
      };
    }
  }

  // Newsletter Submit Listener
  document.getElementById('newsletterForm').onsubmit = (e) => {
    e.preventDefault();
    const email = document.getElementById('newsletterEmail').value;
    showToast(`رائع! تم تسجيل البريد (${email}) بنجاح في النشرة البريدية!`, 'success');
    document.getElementById('newsletterEmail').value = '';
  };

  // Subscribe Top Header button trigger
  document.getElementById('subscribeBtn').onclick = () => {
    document.querySelector('.newsletter-banner').scrollIntoView({ behavior: 'smooth' });
    document.getElementById('newsletterEmail').focus();
  };

  // -------------------------------------------------------------
  // RUN SYSTEM
  // -------------------------------------------------------------
  loadPortalData();
  setupCategoryFiltering();
});
