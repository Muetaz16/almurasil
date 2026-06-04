/* -------------------------------------------------------------
   INJAZ News Portal - Admin Dashboard Engine
   Stats calculations, Article publishing form validations,
   and dynamic item deletions shelf.
   ------------------------------------------------------------- */

document.addEventListener('DOMContentLoaded', () => {
  // Global States
  let dashboardArticles = [];

  // DOM Elements
  const statTotalArticles = document.getElementById('statTotalArticles');
  const statTotalViews = document.getElementById('statTotalViews');
  const statActiveCategories = document.getElementById('statActiveCategories');
  const statPinnedArticles = document.getElementById('statPinnedArticles');
  
  const adminArticlesShelf = document.getElementById('adminArticlesShelf');
  const newsPublisherForm = document.getElementById('newsPublisherForm');
  const toastContainer = document.getElementById('toastContainer');

  // -------------------------------------------------------------
  // LOAD ARTICLES & STATS
  // -------------------------------------------------------------
  async function loadDashboardData() {
    try {
      const response = await fetch('/api/articles');
      dashboardArticles = await response.json();
      
      calculateMetrics();
      renderArticlesShelf();
    } catch (error) {
      console.error('Error loading dashboard data:', error);
      showToast('خطأ أثناء الاتصال بالخادم الرئيسي.', 'error');
    }
  }

  // -------------------------------------------------------------
  // CALCULATE & RENDER METRICS
  // -------------------------------------------------------------
  function calculateMetrics() {
    // Total Articles count
    statTotalArticles.textContent = dashboardArticles.length;

    // Total Views
    const totalViews = dashboardArticles.reduce((sum, art) => sum + art.views, 0);
    statTotalViews.textContent = totalViews.toLocaleString('en-US'); // elegant formatted

    // Unique Categories
    const categoriesSet = new Set(dashboardArticles.map(art => art.category));
    statActiveCategories.textContent = categoriesSet.size || 8;

    // Pinned Banners
    const pinnedCount = dashboardArticles.filter(art => art.isHero || art.isFeatured).length;
    statPinnedArticles.textContent = pinnedCount;
  }

  // -------------------------------------------------------------
  // RENDER ARTICLES SHELF
  // -------------------------------------------------------------
  function renderArticlesShelf() {
    if (dashboardArticles.length === 0) {
      adminArticlesShelf.innerHTML = `
        <div style="text-align: center; padding: 40px; color: var(--color-text-dim);">
          <i class="fa fa-folder-open fa-3x" style="margin-bottom: 15px; opacity: 0.15;"></i>
          <p>لا توجد مقالات منشورة حالياً.</p>
        </div>
      `;
      return;
    }

    // Sort by latest publishedAt first
    const sorted = [...dashboardArticles].sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt));

    adminArticlesShelf.innerHTML = sorted.map(art => {
      // Build Pinned badge details
      let pinText = '';
      if (art.isHero) pinText = '<span class="badge-outline" style="color: var(--color-accent); border-color: rgba(99,102,241,0.3);">رئيسي Hero</span>';
      else if (art.isFeatured) pinText = '<span class="badge-outline" style="color: var(--color-success); border-color: rgba(16,185,129,0.3);">مميز Middle</span>';

      return `
        <div class="shelf-item" id="shelf-item-${art.id}">
          <img src="${art.image}" alt="${art.title}" class="shelf-img">
          <div class="shelf-details">
            <h4 class="shelf-title">${art.title}</h4>
            <div class="shelf-meta">
              <span><i class="fa-regular fa-folder"></i> ${art.category}</span>
              <span><i class="fa-regular fa-eye"></i> ${art.views} مشاهدة</span>
              ${pinText}
            </div>
          </div>
          <button class="btn-delete" data-id="${art.id}" title="حذف المقال نهائياً">
            <i class="fa fa-trash-can"></i>
          </button>
        </div>
      `;
    }).join('');

    // Attach deletion listeners
    adminArticlesShelf.querySelectorAll('.btn-delete').forEach(btn => {
      btn.onclick = async (e) => {
        e.preventDefault();
        const id = btn.dataset.id;
        
        if (confirm('هل أنت متأكد من رغبتك في حذف هذا الخبر نهائياً من الموقع وقاعدة البيانات؟')) {
          await deleteArticle(id);
        }
      };
    });
  }

  // -------------------------------------------------------------
  // DELETE ARTICLE CONTROLLER
  // -------------------------------------------------------------
  async function deleteArticle(id) {
    try {
      const response = await fetch(`/api/articles/${id}`, {
        method: 'DELETE'
      });

      const result = await response.json();

      if (response.ok) {
        showToast('تم حذف المقال والخبر بنجاح من قاعدة البيانات.');
        loadDashboardData(); // reload stats and list
      } else {
        showToast(result.error || 'تعذر إتمام عملية الحذف.', 'error');
      }
    } catch (error) {
      console.error('Deletion error:', error);
      showToast('خطأ أثناء الاتصال بالخادم لإتمام الحذف.', 'error');
    }
  }

  // -------------------------------------------------------------
  // POST CREATE ARTICLE CONTROLLER
  // -------------------------------------------------------------
  newsPublisherForm.onsubmit = async (e) => {
    e.preventDefault();

    const title = document.getElementById('newsTitle').value.trim();
    const category = document.getElementById('newsCategory').value;
    const readTime = document.getElementById('newsReadTime').value.trim();
    const image = document.getElementById('newsImage').value;
    const isHero = document.getElementById('newsIsHero').checked;
    const isFeatured = document.getElementById('newsIsFeatured').checked;
    const content = document.getElementById('newsContent').value.trim();

    if (!title || !category || !content) {
      showToast('يرجى ملء جميع الحقول الإلزامية المميزة بنجمة (*)', 'error');
      return;
    }

    const payload = {
      title,
      category,
      content,
      isHero,
      isFeatured
    };

    if (readTime) payload.readTime = readTime;
    if (image) payload.image = image;

    try {
      const response = await fetch('/api/articles', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });

      const result = await response.json();

      if (response.ok) {
        showToast('تم نشر وتحميل الخبر الجديد بنجاح على منصة إنجاز!', 'success');
        newsPublisherForm.reset();
        loadDashboardData(); // reload stats and shelf
      } else {
        showToast(result.error || 'تعذر نشر الخبر.', 'error');
      }
    } catch (error) {
      console.error('Publishing error:', error);
      showToast('خطأ أثناء إرسال الخبر لقاعدة البيانات.', 'error');
    }
  };

  // -------------------------------------------------------------
  // TOAST DISPLAY DISPENSER
  // -------------------------------------------------------------
  function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.style.cssText = `
      background-color: #111827;
      color: white;
      padding: 16px 24px;
      border-radius: 12px;
      box-shadow: 0 10px 30px rgba(0,0,0,0.4);
      display: flex;
      align-items: center;
      gap: 12px;
      font-weight: 600;
      font-size: 14px;
      border-right: 4px solid ${type === 'success' ? '#10b981' : '#ef4444'};
      margin-bottom: 10px;
      animation: slideIn 0.3s ease;
      min-width: 280px;
    `;

    toast.innerHTML = `
      <i class="${type === 'success' ? 'fa fa-circle-check' : 'fa fa-circle-exclamation'}" style="color: ${type === 'success' ? '#10b981' : '#ef4444'};"></i>
      <span>${message}</span>
    `;
    toastContainer.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(-20px) scale(0.9)';
      setTimeout(() => toast.remove(), 350);
    }, 4000);
  }

  // -------------------------------------------------------------
  // RUN SYSTEM
  // -------------------------------------------------------------
  loadDashboardData();
});
