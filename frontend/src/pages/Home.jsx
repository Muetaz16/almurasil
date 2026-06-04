import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';

function Home() {
  const navigate = useNavigate();

  // -------------------------------------------------------------
  // STATES
  // -------------------------------------------------------------
  const [allArticles, setAllArticles] = useState([]);
  const [heroArticles, setHeroArticles] = useState([]);
  const [activeHeroIndex, setActiveHeroIndex] = useState(0);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [bookmarkedIds, setBookmarkedIds] = useState(() => {
    return JSON.parse(localStorage.getItem('injaz_bookmarks') || '[]');
  });

  // Modals & Panels Toggles
  const [isBookmarksOpen, setIsBookmarksOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentSearchTitle, setCurrentSearchTitle] = useState('أحدث الأخبار');
  const [activeArticleModal, setActiveArticleModal] = useState(null);

  // Feedback states
  const [toasts, setToasts] = useState([]);
  const [newsletterEmail, setNewsletterEmail] = useState('');

  const heroTimerRef = useRef(null);

  // -------------------------------------------------------------
  // DYNAMIC EFFECT LOADERS
  // -------------------------------------------------------------
  useEffect(() => {
    loadNewsData();
    return () => {
      if (heroTimerRef.current) clearInterval(heroTimerRef.current);
    };
  }, []);

  // Sync Bookmarks to LocalStorage
  useEffect(() => {
    localStorage.setItem('injaz_bookmarks', JSON.stringify(bookmarkedIds));
  }, [bookmarkedIds]);

  // Load News from API
  const loadNewsData = async (searchStr = '', filterCat = '') => {
    try {
      let url = '/api/articles';
      const params = [];
      if (searchStr) params.push(`search=${encodeURIComponent(searchStr)}`);
      if (filterCat && filterCat !== 'all') params.push(`category=${encodeURIComponent(filterCat)}`);

      if (params.length > 0) {
        url += `?${params.join('&')}`;
      }

      const response = await fetch(url);
      const data = await response.json();

      // If loading fresh list without query, set all articles and build hero
      if (!searchStr && !filterCat) {
        setAllArticles(data);

        // Filter Hero articles
        let heroes = data.filter(art => art.isHero);
        if (heroes.length === 0) {
          // fallback to latest
          heroes = [...data].slice(0, 3);
        }
        setHeroArticles(heroes);
        setupHeroTimer(heroes);
      } else {
        // If query search or filter, we update allArticles for the latest news grid
        setAllArticles(data);
      }
    } catch (error) {
      console.error('Error fetching articles:', error);
      showToast('خطأ أثناء تحميل بيانات الأخبار. يرجى التحقق من تشغيل الخادم.', 'error');
    }
  };

  // Auto Rotating Hero timer
  const setupHeroTimer = (heroesList) => {
    if (heroTimerRef.current) clearInterval(heroTimerRef.current);
    if (heroesList.length <= 1) return;

    heroTimerRef.current = setInterval(() => {
      setActiveHeroIndex(prev => (prev + 1) % heroesList.length);
    }, 6000);
  };

  // -------------------------------------------------------------
  // EVENT TRIGGER HANDLERS
  // -------------------------------------------------------------
  const showToast = (message, type = 'success') => {
    const newToast = { id: Date.now(), message, type };
    setToasts(prev => [...prev, newToast]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== newToast.id));
    }, 3500);
  };

  // Toggle Bookmark
  const toggleBookmark = (id, e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }

    if (bookmarkedIds.includes(id)) {
      setBookmarkedIds(prev => prev.filter(bId => bId !== id));
      showToast('تمت إزالة المقال من محفوظاتك.');
    } else {
      setBookmarkedIds(prev => [...prev, id]);
      showToast('تم حفظ المقال في محفوظاتك!', 'success');
    }
  };

  // Handle article view detail clicked
  const handleViewArticle = async (id, e) => {
    if (e) e.preventDefault();
    try {
      const response = await fetch(`/api/articles/${id}`);
      const article = await response.json();
      setActiveArticleModal(article);
    } catch (error) {
      console.error('Error displaying article:', error);
      showToast('تعذر عرض المقال حالياً.', 'error');
    }
  };

  // Search Submit
  const handleSearchSubmit = (e) => {
    if (e) e.preventDefault();
    const query = searchQuery.trim();
    if (!query) return;

    setIsSearchOpen(false);
    setSelectedCategory('all');
    setCurrentSearchTitle(`نتائج البحث عن: "${query}"`);
    loadNewsData(query);
    showToast(`جاري البحث عن المقالات المطابقة...`);
  };

  // Category selection click
  const selectCategoryFilter = (catName) => {
    setSelectedCategory(catName);
    setCurrentSearchTitle(catName === 'all' ? 'أحدث الأخبار' : `القسم: ${catName}`);
    loadNewsData('', catName);
  };

  // Newsletter email submit
  const handleNewsletterSubmit = (e) => {
    e.preventDefault();
    if (!newsletterEmail) return;
    showToast(`رائع! تم تسجيل البريد (${newsletterEmail}) بنجاح في النشرة البريدية!`, 'success');
    setNewsletterEmail('');
  };

  // -------------------------------------------------------------
  // COMPONENT DRAFT SECTIONS
  // -------------------------------------------------------------

  // Hero Slide Active
  const activeHero = heroArticles[activeHeroIndex];

  // Exclude hero slides from latest news
  const heroIds = heroArticles.map(h => h.id);
  // Latest News (Last 4 posted)
  const latestFiltered = allArticles.slice(0, 4);

  // Selected Articles (Scrollable, excluding hero/featured)
  const selectedArticlesList = [...allArticles].filter(art => !art.isHero && !art.isFeatured);

  // News Sidebar List (All news, scrollable)
  const mostReadArticlesList = [...allArticles];

  // Featured Article Banner
  let featuredArticle = allArticles.find(art => art.isFeatured);
  if (!featuredArticle && allArticles.length > 0) {
    featuredArticle = allArticles[1] || allArticles[0];
  }

  return (
    <>
      {/* -------------------------------------------------------------
           HEADER & NAV
           ------------------------------------------------------------- */}
      <header>
        <div className="top-bar">
          <div className="container">

            <div className="social-icons-wrapper">
              <button className="search-trigger-btn" onClick={() => setIsSearchOpen(true)}>
                <i className="fa fa-magnifying-glass"></i>
              </button>
            </div>
          </div>
        </div>

        <nav className="main-nav">
          <div className="container">
            <a href="/" className="logo-wrapper" onClick={(e) => { e.preventDefault(); loadNewsData(); selectCategoryFilter('all'); }}>
              <div className="logo-icon">م</div>
              <div className="logo-text">
                <h1>المراسل</h1>
                <span>منصة إخبارية متكاملة</span>
              </div>
            </a>

            <ul className="nav-menu">
              <li className={`nav-item ${selectedCategory === 'all' ? 'active' : ''}`} onClick={() => selectCategoryFilter('all')}>
                <span className="nav-link">الرئيسية</span>
              </li>
              <li className={`nav-item ${selectedCategory === 'تكنولوجيا' ? 'active' : ''}`} onClick={() => selectCategoryFilter('تكنولوجيا')}>
                <span className="nav-link">تكنولوجيا</span>
              </li>
              <li className={`nav-item ${selectedCategory === 'اقتصاد' ? 'active' : ''}`} onClick={() => selectCategoryFilter('اقتصاد')}>
                <span className="nav-link">اقتصاد</span>
              </li>
              <li className={`nav-item ${selectedCategory === 'صحة' ? 'active' : ''}`} onClick={() => selectCategoryFilter('صحة')}>
                <span className="nav-link">صحة</span>
              </li>
              <li className={`nav-item ${selectedCategory === 'ثقافة' ? 'active' : ''}`} onClick={() => selectCategoryFilter('ثقافة')}>
                <span className="nav-link">ثقافة</span>
              </li>
              <li className={`nav-item ${selectedCategory === 'علوم' ? 'active' : ''}`} onClick={() => selectCategoryFilter('علوم')}>
                <span className="nav-link">علوم</span>
              </li>
              <li className={`nav-item ${selectedCategory === 'رياضة' ? 'active' : ''}`} onClick={() => selectCategoryFilter('رياضة')}>
                <span className="nav-link">رياضة</span>
              </li>
            </ul>


          </div>
        </nav>
      </header>

      {/* -------------------------------------------------------------
           HERO BANNER CAROUSEL
           ------------------------------------------------------------- */}
      {activeHero && (
        <section className="hero-slider-section">
          <div className="container" style={{ position: 'relative' }}>
            <div className="hero-slider-container">
              <div className="hero-content-wrapper">
                <span className="badge badge-tech">{activeHero.category}</span>
                <h2 className="hero-title">{activeHero.title}</h2>
                <p className="hero-description">{activeHero.content.substring(0, 200)}...</p>
                <button className="btn-secondary-light" onClick={(e) => handleViewArticle(activeHero.id, e)}>اقرأ المزيد</button>
              </div>
              <div className="hero-image-wrapper">
                <img src={activeHero.image} alt={activeHero.title} />
              </div>
            </div>

            <button className="slider-arrow slider-arrow-prev" onClick={() => setActiveHeroIndex(prev => (prev - 1 + heroArticles.length) % heroArticles.length)}>
              <i className="fa fa-chevron-right"></i>
            </button>
            <button className="slider-arrow slider-arrow-next" onClick={() => setActiveHeroIndex(prev => (prev + 1) % heroArticles.length)}>
              <i className="fa fa-chevron-left"></i>
            </button>

            <div className="slider-dots">
              {heroArticles.map((_, idx) => (
                <div key={idx} className={`dot ${idx === activeHeroIndex ? 'active' : ''}`} onClick={() => setActiveHeroIndex(idx)}></div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* -------------------------------------------------------------
           MAIN PLATFORM GRIDS
           ------------------------------------------------------------- */}
      <main className="container">

        {/* Latest News Section */}
        <section className="section-wrapper">
          <div className="section-header">
            <h2 className="section-title">{currentSearchTitle}</h2>
            <span className="view-all-link" style={{ cursor: 'pointer' }} onClick={() => selectCategoryFilter('all')}>عرض الكل <i className="fa fa-chevron-left"></i></span>
          </div>
          <div className="articles-grid">
            {latestFiltered.length > 0 ? (
              latestFiltered.map(art => {
                const isBookmarked = bookmarkedIds.includes(art.id);
                return (
                  <article key={art.id} className="article-card">
                    <div className="card-image-wrapper">
                      <img src={art.image} alt={art.title} />
                      <span className="card-badge badge badge-tech">{art.category}</span>
                    </div>
                    <div className="card-content">
                      <h3 className="card-title">
                        <a href="#" onClick={(e) => handleViewArticle(art.id, e)}>{art.title}</a>
                      </h3>
                      <div className="card-footer">
                        <div className="card-meta-time">
                          <span>نشر حديثاً</span>
                        </div>

                      </div>
                    </div>
                  </article>
                );
              })
            ) : (
              <div style={{ gridColumn: 'span 4', textAlign: 'center', padding: '40px', color: 'var(--color-text-muted)' }}>
                <i className="fa fa-folder-open fa-3x" style={{ marginBottom: '15px', opacity: '0.3' }}></i>
                <p>لا توجد مقالات مضافة في هذا القسم حالياً.</p>
              </div>
            )}
          </div>
        </section>

        {/* Split Section: Most Read & Featured */}
        <section className="section-wrapper split-row-grid">
          <aside className="most-read-sidebar">
            <div className="section-header" style={{ marginBottom: '20px', borderRightColor: '#a855f7' }}>
              <h2 className="section-title" style={{ fontSize: '20px' }}>كل الأخبار</h2>
            </div>
            <div className="most-read-list" style={{ maxHeight: '450px', overflowY: 'auto', paddingLeft: '10px' }}>
              {mostReadArticlesList.map((art, index) => (
                <div key={art.id} className="most-read-item">
                  <div className="most-read-number-box">{index + 1}</div>
                  <div className="most-read-info">
                    <h4 className="most-read-title">
                      <a href="#" onClick={(e) => handleViewArticle(art.id, e)}>{art.title}</a>
                    </h4>
                  </div>
                  <div className="most-read-thumbnail">
                    <img src={art.image} alt={art.title} />
                  </div>
                </div>
              ))}
            </div>
          </aside>

          {featuredArticle && (
            <div className="featured-large-banner">
              <div className="featured-banner-bg">
                <img src={featuredArticle.image} alt={featuredArticle.title} />
              </div>
              <div className="featured-banner-content">
                <span className="badge badge-lifestyle">{featuredArticle.category}</span>
                <h3 className="featured-banner-title">{featuredArticle.title}</h3>
                <p className="featured-banner-description">{featuredArticle.content.substring(0, 150)}...</p>
                <button className="btn-secondary-light" onClick={(e) => handleViewArticle(featuredArticle.id, e)}>اقرأ المقال</button>
              </div>
            </div>
          )}
        </section>

        {/* Diverse Topics Bubble Row */}
        <section className="section-wrapper">
          <div className="section-header">
            <h2 className="section-title">مواضيع متنوعة</h2>
            <span className="view-all-link" style={{ cursor: 'pointer' }} onClick={() => selectCategoryFilter('all')}>عرض الكل <i className="fa fa-chevron-left"></i></span>
          </div>
          <div className="topics-row">
            <div className={`topic-bubble ${selectedCategory === 'all' ? 'active' : ''}`} onClick={() => selectCategoryFilter('all')}>
              <div className="topic-icon-box"><i className="fa fa-globe"></i></div>
              <span className="topic-name">الكل</span>
            </div>
            <div className={`topic-bubble ${selectedCategory === 'تكنولوجيا' ? 'active' : ''}`} onClick={() => selectCategoryFilter('تكنولوجيا')}>
              <div className="topic-icon-box"><i className="fa fa-microchip"></i></div>
              <span className="topic-name">تكنولوجيا</span>
            </div>
            <div className={`topic-bubble ${selectedCategory === 'اقتصاد' ? 'active' : ''}`} onClick={() => selectCategoryFilter('اقتصاد')}>
              <div className="topic-icon-box"><i className="fa fa-chart-line"></i></div>
              <span className="topic-name">اقتصاد</span>
            </div>
            <div className={`topic-bubble ${selectedCategory === 'صحة' ? 'active' : ''}`} onClick={() => selectCategoryFilter('صحة')}>
              <div className="topic-icon-box"><i className="fa fa-heart-pulse"></i></div>
              <span className="topic-name">صحة</span>
            </div>
            <div className={`topic-bubble ${selectedCategory === 'أسلوب حياة' ? 'active' : ''}`} onClick={() => selectCategoryFilter('أسلوب حياة')}>
              <div className="topic-icon-box"><i className="fa fa-seedling"></i></div>
              <span className="topic-name">أسلوب حياة</span>
            </div>
            <div className={`topic-bubble ${selectedCategory === 'ثقافة' ? 'active' : ''}`} onClick={() => selectCategoryFilter('ثقافة')}>
              <div className="topic-icon-box"><i className="fa fa-book-open"></i></div>
              <span className="topic-name">ثقافة</span>
            </div>
            <div className={`topic-bubble ${selectedCategory === 'بيئة' ? 'active' : ''}`} onClick={() => selectCategoryFilter('بيئة')}>
              <div className="topic-icon-box"><i className="fa fa-leaf"></i></div>
              <span className="topic-name">بيئة</span>
            </div>
            <div className={`topic-bubble ${selectedCategory === 'علوم' ? 'active' : ''}`} onClick={() => selectCategoryFilter('علوم')}>
              <div className="topic-icon-box"><i className="fa fa-atom"></i></div>
              <span className="topic-name">علوم</span>
            </div>
            <div className={`topic-bubble ${selectedCategory === 'رياضة' ? 'active' : ''}`} onClick={() => selectCategoryFilter('رياضة')}>
              <div className="topic-icon-box"><i className="fa fa-volleyball"></i></div>
              <span className="topic-name">رياضة</span>
            </div>
          </div>
        </section>

        {/* Selected Articles Grid */}
        <section className="section-wrapper">
          <div className="section-header">
            <h2 className="section-title">مقالات مختارة</h2>
            <span className="view-all-link" style={{ cursor: 'pointer' }} onClick={() => selectCategoryFilter('all')}>عرض الكل <i className="fa fa-chevron-left"></i></span>
          </div>
          <div className="articles-grid" style={{ maxHeight: '750px', overflowY: 'auto', paddingRight: '10px' }}>
            {selectedArticlesList.map(art => {
              const isBookmarked = bookmarkedIds.includes(art.id);
              return (
                <article key={art.id} className="article-card">
                  <div className="card-image-wrapper">
                    <img src={art.image} alt={art.title} />
                    <span className="card-badge badge badge-health">{art.category}</span>
                  </div>
                  <div className="card-content">
                    <h3 className="card-title">
                      <a href="#" onClick={(e) => handleViewArticle(art.id, e)}>{art.title}</a>
                    </h3>
                    <div className="card-footer">
                      <div className="card-meta-time">
                        <span>مقال مختار</span>
                      </div>

                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

      </main>

      {/* -------------------------------------------------------------
           PREMIUM EDITORIAL FOOTER
           ------------------------------------------------------------- */}
      <footer className="editorial-footer">
        <div className="container footer-columns-grid">
          <div className="footer-about">
            <div className="logo-wrapper">
              <div className="logo-icon">م</div>
              <div className="logo-text">
                <h1 style={{ color: 'white' }}>المراسل</h1>
                <span>منصة إخبارية متكاملة</span>
              </div>
            </div>
            <p className="footer-about-text">
              بوابة المراسل الإخبارية تقدم تغطية شاملة وحصرية لأحدث المستجدات والابتكارات في العالم الرقمي والتقني، والصحة، والعلوم، والاقتصاد، والثقافة بأسلوب تحليلي راقٍ وموضوعي من قلب ليبيا.
            </p>
          </div>

          <div className="footer-link-col">
            <h3 className="footer-column-title">روابط سريعة</h3>
            <ul className="footer-column-links">
              <li><a href="/" onClick={(e) => { e.preventDefault(); selectCategoryFilter('all'); }}><i className="fa-solid fa-chevron-left footer-link-arrow"></i> الرئيسية</a></li>
              <li><a href="#" onClick={(e) => { e.preventDefault(); selectCategoryFilter('تكنولوجيا'); }}><i className="fa-solid fa-chevron-left footer-link-arrow"></i> تكنولوجيا</a></li>
              <li><a href="#" onClick={(e) => { e.preventDefault(); selectCategoryFilter('اقتصاد'); }}><i className="fa-solid fa-chevron-left footer-link-arrow"></i> اقتصاد</a></li>
              <li><a href="#" onClick={(e) => { e.preventDefault(); selectCategoryFilter('صحة'); }}><i className="fa-solid fa-chevron-left footer-link-arrow"></i> صحة</a></li>
            </ul>
          </div>

          <div className="footer-link-col">
            <h3 className="footer-column-title">أقسام المجلة</h3>
            <ul className="footer-column-links">
              <li><a href="#" onClick={(e) => { e.preventDefault(); selectCategoryFilter('أسلوب حياة'); }}><i className="fa-solid fa-chevron-left footer-link-arrow"></i> أسلوب حياة</a></li>
              <li><a href="#" onClick={(e) => { e.preventDefault(); selectCategoryFilter('ثقافة'); }}><i className="fa-solid fa-chevron-left footer-link-arrow"></i> ثقافة</a></li>
              <li><a href="#" onClick={(e) => { e.preventDefault(); selectCategoryFilter('علوم'); }}><i className="fa-solid fa-chevron-left footer-link-arrow"></i> علوم</a></li>
              <li><a href="#" onClick={(e) => { e.preventDefault(); selectCategoryFilter('رياضة'); }}><i className="fa-solid fa-chevron-left footer-link-arrow"></i> رياضة</a></li>
              <li><a href="#" onClick={(e) => { e.preventDefault(); selectCategoryFilter('بيئة'); }}><i className="fa-solid fa-chevron-left footer-link-arrow"></i> بيئة</a></li>
            </ul>
          </div>



          <div className="footer-contact-col">
            <h3 className="footer-column-title">تواصل معنا</h3>
            <div className="footer-contact-list">
              <div className="footer-contact-item">
                <i className="fa fa-envelope footer-contact-icon"></i>
                <span>info@almorasel.com</span>
              </div>
              <div className="footer-contact-item" style={{ direction: 'ltr', justifyContent: 'flex-end' }}>
                <span>+218 92 817 58 97</span>
                <i className="fa fa-phone footer-contact-icon" style={{ marginLeft: '12px', marginRight: '0' }}></i>
              </div>
              <div className="footer-contact-item">
                <i className="fa fa-location-dot footer-contact-icon"></i>
                <span>بنغازي، ليبيا</span>
              </div>
            </div>
          </div>
        </div>

        <div className="container footer-copyright-bar">
          <p>© 2026 جميع الحقوق محفوظة - بوابة المراسل الرقمية</p>
          <p style={{ fontFamily: 'Outfit', fontSize: '11px', opacity: 0.5 }}>Designed by Antigravity in React</p>
        </div>
      </footer>

      {/* -------------------------------------------------------------
           BOOKMARKS SHELF DRAWER (SLIDE-IN)
           ------------------------------------------------------------- */}
      <div className={`bookmarks-drawer ${isBookmarksOpen ? 'active' : ''}`} id="bookmarksDrawer">
        <div className="drawer-header">
          <h3 className="drawer-title"><i className="fa-regular fa-bookmark" style={{ color: 'var(--color-primary)' }}></i> مقالاتي المحفوظة</h3>
          <button className="drawer-close-btn" onClick={() => setIsBookmarksOpen(false)}><i className="fa fa-times fa-lg"></i></button>
        </div>
        <div className="bookmarks-shelf-items">
          {bookmarkedIds.length > 0 ? (
            allArticles
              .filter(art => bookmarkedIds.includes(art.id))
              .map(art => (
                <div key={art.id} className="most-read-item" style={{ borderBottom: '1px solid rgba(0,0,0,0.05)', paddingBottom: '15px' }}>
                  <div className="most-read-info">
                    <h4 className="most-read-title">
                      <a href="#" onClick={(e) => handleViewArticle(art.id, e)}>{art.title}</a>
                    </h4>
                    <span style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>{art.category}</span>
                  </div>
                  <button className="btn-delete" onClick={() => toggleBookmark(art.id)} style={{ width: '28px', height: '28px', backgroundColor: 'rgba(239,68,68,0.05)', padding: 0, borderRadius: '6px' }} title="إزالة من المحفوظات">
                    <i className="fa fa-trash-can" style={{ fontSize: '12px' }}></i>
                  </button>
                </div>
              ))
          ) : (
            <div className="drawer-empty-msg">
              <i className="fa-regular fa-bookmark fa-3x" style={{ opacity: 0.15, marginBottom: '15px', display: 'block' }}></i>
              <p>لا توجد مقالات محفوظة بعد.</p>
            </div>
          )}
        </div>
      </div>

      {/* -------------------------------------------------------------
           SEARCH SYSTEM PORTAL OVERLAY
           ------------------------------------------------------------- */}
      <div className={`search-overlay ${isSearchOpen ? 'active' : ''}`}>
        <button className="search-overlay-close" onClick={() => setIsSearchOpen(false)}><i className="fa fa-times"></i></button>
        <div className="search-modal-container">
          <form onSubmit={handleSearchSubmit}>
            <input type="text" placeholder="ابحث عن المقالات أو الأخبار..." className="search-modal-input" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
          </form>
          <p className="search-modal-hint">اضغط على Enter للبحث الفوري، أو Esc للخروج.</p>
        </div>
      </div>

      {/* -------------------------------------------------------------
           ARTICLE VIEWER MODAL OVERLAY
           ------------------------------------------------------------- */}
      {activeArticleModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', backgroundColor: 'rgba(11, 14, 20, 0.98)', zIndex: 15000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px', backdropFilter: 'blur(15px)', direction: 'rtl' }}>
          <div style={{ backgroundColor: '#111827', border: '1px solid rgba(255,255,255,0.05)', maxWidth: '800px', width: '100%', maxHeight: '90vh', overflowY: 'auto', borderRadius: '20px', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.5)' }}>
            <div style={{ position: 'relative', aspectRatio: '16/9', overflow: 'hidden', borderRadius: '20px 20px 0 0' }}>
              <img src={activeArticleModal.image} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              <span className="badge" style={{ position: 'absolute', bottom: '20px', right: '20px', backgroundColor: 'var(--color-primary)' }}>{activeArticleModal.category}</span>
              <button onClick={() => { setActiveArticleModal(null); loadNewsData(); }} style={{ position: 'absolute', top: '20px', left: '20px', width: '40px', height: '40px', borderRadius: '50%', border: 'none', backgroundColor: 'rgba(0,0,0,0.6)', color: 'white', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <i className="fa fa-times fa-lg"></i>
              </button>
            </div>
            <div style={{ padding: '40px', color: 'white', textAlign: 'right' }}>
              <h2 style={{ fontSize: '28px', fontWeight: 800, lineHeight: 1.4, marginBottom: '15px' }}>{activeArticleModal.title}</h2>
              {activeArticleModal.videoUrl && (
                <div style={{ marginBottom: '25px', borderRadius: '12px', overflow: 'hidden' }}>
                  <iframe 
                    width="100%" 
                    height="400" 
                    src={activeArticleModal.videoUrl.replace('watch?v=', 'embed/').replace('youtu.be/', 'youtube.com/embed/')} 
                    title="Video player" 
                    frameBorder="0" 
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" 
                    allowFullScreen
                  ></iframe>
                </div>
              )}
              <p style={{ fontSize: '16px', lineHeight: 1.9, color: '#cbd5e1', whiteSpace: 'pre-wrap' }}>{activeArticleModal.content}</p>
            </div>
          </div>
        </div>
      )}

      {/* -------------------------------------------------------------
           TOAST NOTIFICATIONS DISPENSER
           ------------------------------------------------------------- */}
      <div className="toast-container">
        {toasts.map(toast => (
          <div key={toast.id} className={`toast ${toast.type === 'success' ? 'toast-success' : 'toast-error'}`}>
            <i className={toast.type === 'success' ? 'fa fa-circle-check' : 'fa fa-circle-exclamation'} style={{ color: toast.type === 'success' ? 'var(--color-env)' : 'var(--color-sports)' }}></i>
            <span>{toast.message}</span>
          </div>
        ))}
      </div>
    </>
  );
}

export default Home;
