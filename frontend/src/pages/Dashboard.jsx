import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

function Dashboard() {
  const navigate = useNavigate();

  // -------------------------------------------------------------
  // STATES
  // -------------------------------------------------------------
  const [articles, setArticles] = useState([]);

  // Form publishing states
  const [newsTitle, setNewsTitle] = useState('');
  const [newsCategory, setNewsCategory] = useState('');
  const [newsVideoUrl, setNewsVideoUrl] = useState('');
  const [newsImage, setNewsImage] = useState('');
  const [newsIsHero, setNewsIsHero] = useState(false);
  const [newsIsFeatured, setNewsIsFeatured] = useState(false);
  const [newsContent, setNewsContent] = useState('');

  // Editing and Uploading States
  const [editingArticleId, setEditingArticleId] = useState(null);
  const [isUploading, setIsUploading] = useState(false);

  // Dashboard notifications
  const [toasts, setToasts] = useState([]);

  // -------------------------------------------------------------
  // AUTH & USER STATES
  // -------------------------------------------------------------
  const [currentUser, setCurrentUser] = useState(() => {
    const saved = localStorage.getItem('injazAdminUser');
    return saved ? JSON.parse(saved) : null;
  });

  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // User management states
  const [users, setUsers] = useState([]);
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserPassword, setNewUserPassword] = useState('');
  const [newUserRole, setNewUserRole] = useState('Writer');

  // Navigation tab
  const [dashboardTab, setDashboardTab] = useState('content'); // 'content' | 'users'

  // -------------------------------------------------------------
  // LIFE CYCLE METHOD EFFECTS
  // -------------------------------------------------------------
  useEffect(() => {
    if (currentUser) {
      loadDashboardData();
      if (currentUser.role === 'Admin') {
        loadUsersData();
      }
    }
  }, [currentUser]);

  const loadDashboardData = async () => {
    try {
      const response = await fetch('/api/articles');
      const data = await response.json();
      setArticles(data);
    } catch (error) {
      console.error('Error fetching dashboard statistics:', error);
      showToast('خطأ أثناء الاتصال بالخادم الرئيسي لإحصائيات لوحة التحكم.', 'error');
    }
  };

  const loadUsersData = async () => {
    try {
      const response = await fetch('/api/users');
      const data = await response.json();
      setUsers(data);
    } catch (error) {
      console.error('Error fetching users list:', error);
      showToast('خطأ أثناء تحميل قائمة أعضاء لوحة التحكم.', 'error');
    }
  };

  // -------------------------------------------------------------
  // AUTH & USER ACTION HANDLERS
  // -------------------------------------------------------------
  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginEmail, password: loginPassword })
      });
      const data = await response.json();
      
      if (response.ok && data.success) {
        localStorage.setItem('injazAdminUser', JSON.stringify(data.user));
        setCurrentUser(data.user);
        showToast('تم تسجيل الدخول بنجاح! مرحباً بك في لوحة تحكم المراسل.');
      } else {
        showToast(data.error || 'فشل تسجيل الدخول. يرجى التحقق من البيانات.', 'error');
      }
    } catch (error) {
      console.error('Login submit error:', error);
      showToast('حدث خطأ في الاتصال بالخادم الرئيسي.', 'error');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('injazAdminUser');
    setCurrentUser(null);
    setDashboardTab('content');
    showToast('تم تسجيل الخروج بنجاح.');
  };

  const handleAddUserSubmit = async (e) => {
    e.preventDefault();
    if (!newUserEmail || !newUserPassword || !newUserRole) {
      showToast('يرجى تعبئة كافة الحقول المطلوبة للعضو الجديد.', 'error');
      return;
    }
    
    try {
      const response = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: newUserEmail,
          password: newUserPassword,
          role: newUserRole
        })
      });
      const data = await response.json();
      
      if (response.ok) {
        showToast('تم إضافة العضو الجديد بنجاح إلى النظام!');
        setNewUserEmail('');
        setNewUserPassword('');
        setNewUserRole('Writer');
        loadUsersData();
      } else {
        showToast(data.error || 'تعذر إضافة المستخدم الجديد.', 'error');
      }
    } catch (error) {
      console.error('Add user error:', error);
      showToast('خطأ أثناء إرسال بيانات العضو الجديد.', 'error');
    }
  };

  const handleDeleteUser = async (id, email) => {
    if (email === 'motaz@gmail.com') {
      showToast('لا يمكن حذف الحساب الإداري الرئيسي للمنصة!', 'error');
      return;
    }
    if (!confirm(`هل أنت متأكد من رغبتك في حذف المستخدم: "${email}" نهائياً من النظام؟`)) {
      return;
    }
    
    try {
      const response = await fetch(`/api/users/${id}`, {
        method: 'DELETE'
      });
      const result = await response.json();
      
      if (response.ok) {
        showToast('تم إزالة وحذف حساب العضو بنجاح من قاعدة البيانات.');
        loadUsersData();
      } else {
        showToast(result.error || 'تعذر إتمام عملية الحذف.', 'error');
      }
    } catch (error) {
      console.error('Delete user error:', error);
      showToast('خطأ أثناء حذف حساب المستخدم.', 'error');
    }
  };

  const showToast = (message, type = 'success') => {
    const newToast = { id: Date.now(), message, type };
    setToasts(prev => [...prev, newToast]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== newToast.id));
    }, 4000);
  };

  // Delete Article
  const handleDeleteArticle = async (id, title) => {
    if (!confirm(`هل أنت متأكد من رغبتك في حذف المقال: "${title}" نهائياً من قاعدة البيانات؟`)) {
      return;
    }

    try {
      const response = await fetch(`/api/articles/${id}`, {
        method: 'DELETE'
      });
      const result = await response.json();

      if (response.ok) {
        showToast('تم حذف المقال والخبر بنجاح من قاعدة البيانات.');
        loadDashboardData();
      } else {
        showToast(result.error || 'تعذر إتمام عملية الحذف.', 'error');
      }
    } catch (error) {
      console.error('Error deleting article:', error);
      showToast('خطأ أثناء الاتصال بالخادم الرئيسي لحذف المقال.', 'error');
    }
  };

  // Handle File Upload
  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      showToast('حجم الملف كبير جداً! الحد الأقصى هو 5 ميجابايت.', 'error');
      return;
    }

    const formData = new FormData();
    formData.append('image', file);

    setIsUploading(true);
    try {
      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData
      });
      const data = await response.json();
      if (response.ok) {
        setNewsImage(data.imageUrl);
        showToast('تم تحميل وصقل الصورة بنجاح على الخادم الرئيسي.');
      } else {
        showToast(data.error || 'تعذر تحميل الصورة.', 'error');
      }
    } catch (error) {
      console.error('Upload error:', error);
      showToast('خطأ أثناء إرسال الصورة للخادم.', 'error');
    } finally {
      setIsUploading(false);
    }
  };

  // Load Article into Form for Editing
  const handleEditSelect = (art) => {
    setEditingArticleId(art.id);
    setNewsTitle(art.title);
    setNewsCategory(art.category);
    setNewsVideoUrl(art.videoUrl || '');
    setNewsImage(art.image || '');
    setNewsIsHero(art.isHero || false);
    setNewsIsFeatured(art.isFeatured || false);
    setNewsContent(art.content);

    // Scroll smoothly to form container
    const formPanel = document.querySelector('.news-form');
    if (formPanel) {
      formPanel.scrollIntoView({ behavior: 'smooth' });
    }
    showToast(`تم تحميل مقال: "${art.title.substring(0, 20)}..." لإجراء التعديلات.`);
  };

  // Cancel Editing
  const handleCancelEdit = () => {
    setEditingArticleId(null);
    setNewsTitle('');
    setNewsCategory('');
    setNewsVideoUrl('');
    setNewsImage('');
    setNewsIsHero(false);
    setNewsIsFeatured(false);
    setNewsContent('');
    showToast('تم إلغاء وضع التعديل والعودة لوضع النشر.');
  };

  // Publish / Save Article Changes Submit
  const handlePublishSubmit = async (e) => {
    e.preventDefault();

    if (!newsTitle.trim() || !newsCategory || !newsContent.trim()) {
      showToast('يرجى ملء جميع الحقول الإلزامية المميزة بنجمة (*)', 'error');
      return;
    }

    const payload = {
      title: newsTitle.trim(),
      category: newsCategory,
      content: newsContent.trim(),
      isHero: newsIsHero,
      isFeatured: newsIsFeatured
    };

    if (newsVideoUrl.trim()) payload.videoUrl = newsVideoUrl.trim();
    if (newsImage) payload.image = newsImage;

    const isEditMode = !!editingArticleId;
    const url = isEditMode ? `/api/articles/${editingArticleId}` : '/api/articles';
    const method = isEditMode ? 'PUT' : 'POST';

    try {
      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });
      const result = await response.json();

      if (response.ok) {
        showToast(isEditMode ? 'تم تحديث وحفظ بيانات الخبر بنجاح!' : 'تم نشر وتحميل الخبر الجديد بنجاح على منصة إنجاز!', 'success');

        // Reset states
        setEditingArticleId(null);
        setNewsTitle('');
        setNewsCategory('');
        setNewsVideoUrl('');
        setNewsImage('');
        setNewsIsHero(false);
        setNewsIsFeatured(false);
        setNewsContent('');

        loadDashboardData();
      } else {
        showToast(result.error || 'تعذر معالجة الخبر.', 'error');
      }
    } catch (error) {
      console.error('Error processing article:', error);
      showToast('خطأ أثناء إرسال الخبر لقاعدة البيانات.', 'error');
    }
  };

  // -------------------------------------------------------------
  // METRICS CALCULATIONS
  // -------------------------------------------------------------
  const totalArticles = articles.length;
  const totalViews = articles.reduce((sum, art) => sum + art.views, 0);
  const activeCategoriesCount = new Set(articles.map(art => art.category)).size || 8;
  const pinnedBannersCount = articles.filter(art => art.isHero || art.isFeatured).length;

  const sortedArticles = [...articles].sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt));

  if (!currentUser) {
    return (
      <div className="login-wrapper-layout" style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(135deg, #f8fafc, #f1f5f9)',
        fontFamily: 'system-ui, -apple-system, sans-serif',
        direction: 'rtl',
        padding: '20px'
      }}>
        <div style={{
          backgroundColor: 'white',
          borderRadius: '16px',
          padding: '40px',
          width: '100%',
          maxWidth: '440px',
          boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.05), 0 8px 10px -6px rgba(0, 0, 0, 0.05)',
          border: '1px solid #e2e8f0',
          textAlign: 'center'
        }}>
          {/* Logo Icon */}
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '64px',
            height: '64px',
            borderRadius: '16px',
            backgroundColor: '#5a1bf2',
            color: 'white',
            fontSize: '32px',
            fontWeight: 'bold',
            marginBottom: '20px',
            boxShadow: '0 10px 15px -3px rgba(90, 27, 242, 0.25)'
          }}>م</div>
          
          <h2 style={{ fontSize: '24px', fontWeight: 'bold', color: '#0f172a', marginBottom: '8px' }}>لوحة التحكم لمنصة المراسل</h2>
          <p style={{ fontSize: '14px', color: '#64748b', marginBottom: '30px' }}>قم بتسجيل الدخول لمتابعة نشر المقالات وإدارة الأعضاء</p>
          
          <form onSubmit={handleLoginSubmit} style={{ textAlign: 'right' }}>
            <div className="form-group" style={{ marginBottom: '20px' }}>
              <label htmlFor="loginEmail" style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#475569', marginBottom: '8px' }}>البريد الإلكتروني</label>
              <input type="email" id="loginEmail" className="form-input" style={{ width: '100%' }} placeholder="motaz@gmail.com" required value={loginEmail} onChange={(e) => setLoginEmail(e.target.value)} />
            </div>
            
            <div className="form-group" style={{ marginBottom: '30px' }}>
              <label htmlFor="loginPassword" style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#475569', marginBottom: '8px' }}>كلمة المرور</label>
              <input type="password" id="loginPassword" className="form-input" style={{ width: '100%' }} placeholder="••••••••" required value={loginPassword} onChange={(e) => setLoginPassword(e.target.value)} />
            </div>
            
            <button type="submit" className="btn-submit" style={{ width: '100%', margin: 0, padding: '12px 24px', fontSize: '15px', fontWeight: '700' }}>
              تسجيل الدخول الفوري
            </button>
          </form>
          
          <div style={{ marginTop: '25px', fontSize: '12px', color: '#94a3b8' }}>
            حساب المدير الرئيسي: <strong style={{ color: '#64748b' }}>motaz@gmail.com</strong> كـلمة المرور: <strong style={{ color: '#64748b' }}>motaz123</strong>
          </div>
        </div>
        
        {/* Toast Notifier Panel */}
        <div className="toast-container">
          {toasts.map(toast => (
            <div key={toast.id} style={{
              backgroundColor: '#111827',
              color: 'white',
              padding: '16px 24px',
              borderRadius: '12px',
              boxShadow: '0 10px 30px rgba(0,0,0,0.4)',
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              fontWeight: '600',
              fontSize: '14px',
              borderRight: `4px solid ${toast.type === 'success' ? '#10b981' : '#ef4444'}`,
              marginBottom: '10px',
              animation: 'slideIn 0.3s ease',
              minWidth: '280px',
              direction: 'rtl'
            }}>
              <i className={toast.type === 'success' ? 'fa fa-circle-check' : 'fa fa-circle-exclamation'} style={{ color: toast.type === 'success' ? '#10b981' : '#ef4444' }}></i>
              <span>{toast.message}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-wrapper-layout">

      {/* -------------------------------------------------------------
           SIDEBAR PANEL
           ------------------------------------------------------------- */}
      <aside className="dashboard-sidebar">
        <div className="sidebar-logo">
          <div className="sidebar-logo-icon">م</div>
          <div className="sidebar-logo-text">
            <h2>المراسل</h2>
            <span>غرفة إدارة المحتوى</span>
          </div>
        </div>

        <ul className="sidebar-menu">
          <li className={`sidebar-menu-item ${dashboardTab === 'content' ? 'active' : ''}`} onClick={() => setDashboardTab('content')}>
            <a href="#" onClick={(e) => e.preventDefault()}><i className="fa fa-chart-pie"></i> لوحة التحكم والمحتوى</a>
          </li>
          
          {currentUser.role === 'Admin' && (
            <li className={`sidebar-menu-item ${dashboardTab === 'users' ? 'active' : ''}`} onClick={() => setDashboardTab('users')}>
              <a href="#" onClick={(e) => e.preventDefault()}><i className="fa fa-users-gear"></i> إدارة المستخدمين ({users.length})</a>
            </li>
          )}
          
          <li className="sidebar-menu-item">
            <a href="#" onClick={(e) => { e.preventDefault(); navigate('/'); }}><i className="fa fa-globe"></i> عرض الموقع الفوري</a>
          </li>
        </ul>

        <div className="sidebar-footer" style={{ borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '20px' }}>
          <button className="sidebar-btn-back" style={{ backgroundColor: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', borderColor: 'rgba(239, 68, 68, 0.2)', marginBottom: '10px' }} onClick={handleLogout}>
            <i className="fa fa-sign-out-alt"></i> تسجيل الخروج
          </button>
          <button className="sidebar-btn-back" onClick={() => navigate('/')}>
            <i className="fa fa-arrow-right"></i> الانتقال للموقع الرئيسي
          </button>
        </div>
      </aside>

      {/* -------------------------------------------------------------
           MAIN CONTENT AREA
           ------------------------------------------------------------- */}
      <main className="dashboard-main">
        <header className="dashboard-header">
          <div className="dashboard-header-title">
            <h1>
              {dashboardTab === 'content' ? 'لوحة التحكم وإدارة المحتوى' : 'إدارة الأعضاء والصلاحيات (Permissions)'}
            </h1>
            <p>
              {dashboardTab === 'content' 
                ? 'مرحباً بك في غرفة نشر وإدارة المقالات الصحفية لمنصة إنجاز الإخبارية.' 
                : 'تحكم في حسابات الكتاب والمحررين ووزع الصلاحيات والـ permissions بكل أمان.'}
            </p>
          </div>
          <div className="admin-profile">
            <div className="admin-avatar" style={{
              backgroundColor: currentUser.role === 'Admin' ? 'var(--color-primary)' : currentUser.role === 'Editor' ? '#10b981' : '#a855f7',
              color: 'white',
              fontWeight: '700'
            }}>
              {currentUser.email[0].toUpperCase()}
            </div>
            <div style={{ fontSize: '13px', textAlign: 'right' }}>
              <strong style={{ display: 'block', color: '#0f172a' }}>{currentUser.email}</strong>
              <span style={{ opacity: 0.6, fontSize: '11px', color: '#475569' }}>
                {currentUser.role === 'Admin' ? 'مدير النظام (Admin)' : currentUser.role === 'Editor' ? 'محرر (Editor)' : 'كاتب (Writer)'}
              </span>
            </div>
          </div>
        </header>

        {dashboardTab === 'content' ? (
          <>
            {/* Analytics card metrics grid */}
            <section className="metrics-grid">
              <div className="metric-card">
                <div className="metric-info">
                  <h3>إجمالي الأخبار</h3>
                  <div className="metric-value">{totalArticles}</div>
                </div>
                <div className="metric-icon-box"><i className="fa fa-newspaper"></i></div>
              </div>

              <div className="metric-card success">
                <div className="metric-info">
                  <h3>قراءات المقالات</h3>
                  <div className="metric-value">{totalViews.toLocaleString('en-US')}</div>
                </div>
                <div className="metric-icon-box"><i className="fa fa-eye"></i></div>
              </div>

              <div className="metric-card">
                <div className="metric-info">
                  <h3>الأقسام النشطة</h3>
                  <div className="metric-value">{activeCategoriesCount}</div>
                </div>
                <div className="metric-icon-box"><i className="fa fa-folder-tree"></i></div>
              </div>

              <div className="metric-card danger">
                <div className="metric-info">
                  <h3>الأخبار المثبتة</h3>
                  <div className="metric-value">{pinnedBannersCount}</div>
                </div>
                <div className="metric-icon-box"><i className="fa fa-thumbtack"></i></div>
              </div>
            </section>

            {/* Form publishing split grid */}
            <section className="dashboard-split-grid">

              {/* Form publisher (Right) */}
              <article className="panel-card">
                <h2 className="panel-title">
                  {editingArticleId ? `تعديل الخبر: ${newsTitle.substring(0, 30)}${newsTitle.length > 30 ? '...' : ''}` : 'نشر خبر جديد'}
                </h2>
                <form className="news-form" onSubmit={handlePublishSubmit}>

                  <div className="form-group">
                    <label htmlFor="newsTitle">عنوان الخبر *</label>
                    <input type="text" id="newsTitle" className="form-input" placeholder="اكتب عنواناً جذاباً ومختصراً..." required value={newsTitle} onChange={(e) => setNewsTitle(e.target.value)} />
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                    <div className="form-group">
                      <label htmlFor="newsCategory">قسم الخبر *</label>
                      <select id="newsCategory" className="form-input" style={{ cursor: 'pointer' }} required value={newsCategory} onChange={(e) => setNewsCategory(e.target.value)}>
                        <option value="" disabled>اختر قسم الخبر...</option>
                        <option value="تكنولوجيا">تكنولوجيا</option>
                        <option value="اقتصاد">اقتصاد</option>
                        <option value="صحة">صحة</option>
                        <option value="أسلوب حياة">أسلوب حياة</option>
                        <option value="ثقافة">ثقافة</option>
                        <option value="بيئة">بيئة</option>
                        <option value="علوم">علوم</option>
                        <option value="رياضة">رياضة</option>
                      </select>
                    </div>

                    <div className="form-group">
                      <label htmlFor="newsVideoUrl">رابط فيديو (اختياري)</label>
                      <input type="url" id="newsVideoUrl" className="form-input" placeholder="مثال: https://youtube.com/..." value={newsVideoUrl} onChange={(e) => setNewsVideoUrl(e.target.value)} dir="ltr" />
                    </div>
                  </div>

                  <div className="form-group">
                    <label htmlFor="newsImage">الصورة المرفقة</label>
                    <select id="newsImage" className="form-input" style={{ cursor: 'pointer' }} value={newsImage} onChange={(e) => setNewsImage(e.target.value)}>
                      <option value="">تلقائي حسب القسم المختار (موصى به)</option>
                      <option value="/assets/images/hero_ai.png">تكنولوجيا - ذكاء اصطناعي وطبيعة رقمية</option>
                      <option value="/assets/images/latest_environment.png">بيئة - طاقة خضراء وتوربينات</option>
                      <option value="/assets/images/latest_economy.png">اقتصاد - مخططات تداول وأسهم</option>
                      <option value="/assets/images/latest_technology.png">تكنولوجيا - هواتف ذكية ومستقبلية</option>
                      <option value="/assets/images/latest_culture.png">ثقافة - أعمدة يونانية عتيقة وغروب</option>
                      <option value="/assets/images/featured_travel.png">أسلوب حياة - بحيرة وجبال وسفر</option>
                      <option value="/assets/images/selected_sports.png">رياضة - ملعب كرة قدم وأضواء</option>
                      <option value="/assets/images/selected_culture.png">ثقافة - مكتبة خشبية وكتب دافئة</option>
                      <option value="/assets/images/selected_health.png">صحة - طبق سلطة صحية متكاملة</option>
                      <option value="/assets/images/selected_science.png">علوم - دماغ بشري ومسارات عصبية</option>
                    </select>

                    {/* Upload local image field */}
                    <div style={{
                      marginTop: '12px',
                      padding: '16px',
                      border: '1px dashed rgba(90, 27, 242, 0.25)',
                      borderRadius: '10px',
                      backgroundColor: 'rgba(90, 27, 242, 0.03)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '10px'
                    }}>
                      <label style={{ fontSize: '13px', display: 'flex', alignItems: 'center', gap: '8px', color: '#475569', cursor: 'pointer' }}>
                        <i className="fa fa-cloud-arrow-up" style={{ color: 'var(--color-accent)', fontSize: '16px' }}></i>
                        <strong>تحميل صورة من جهازك (اختياري)</strong>
                      </label>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                        <input type="file" id="dashboard-image-upload" accept="image/*" onChange={handleFileUpload} style={{ display: 'none' }} />
                        <label htmlFor="dashboard-image-upload" style={{
                          backgroundColor: isUploading ? '#cbd5e1' : 'var(--color-accent)',
                          color: 'white',
                          padding: '10px 20px',
                          borderRadius: '8px',
                          fontSize: '13px',
                          fontWeight: '700',
                          cursor: isUploading ? 'not-allowed' : 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '8px',
                          transition: 'all 0.2s ease',
                          boxShadow: '0 4px 12px rgba(90, 27, 242, 0.2)'
                        }}>
                          {isUploading ? <i className="fa fa-spinner fa-spin"></i> : <i className="fa fa-image"></i>}
                          {isUploading ? 'جاري التحميل...' : 'اختر ملف الصورة'}
                        </label>

                        {newsImage && (
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <img src={newsImage} alt="Preview" style={{ width: '42px', height: '42px', borderRadius: '6px', objectFit: 'cover', border: '2px solid rgba(0,0,0,0.05)' }} />
                            <span style={{ fontSize: '11px', color: '#64748b', maxWidth: '140px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {newsImage}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="form-checkbox-group">
                    <label className="checkbox-label">
                      <input type="checkbox" id="newsIsHero" checked={newsIsHero} onChange={(e) => setNewsIsHero(e.target.checked)} />
                      <span>تثبيت كخبر رئيسي أعلى الصفحة (Hero Slider)</span>
                    </label>
                    <label className="checkbox-label">
                      <input type="checkbox" id="newsIsFeatured" checked={newsIsFeatured} onChange={(e) => setNewsIsFeatured(e.target.checked)} />
                      <span>تثبيت كخبر مميز في المنتصف (Featured Banner)</span>
                    </label>
                  </div>

                  <div className="form-group">
                    <label htmlFor="newsContent">نص المقال والخبر *</label>
                    <textarea id="newsContent" className="form-input" placeholder="اكتب نص الخبر والتحليلات بالتفصيل هنا..." required value={newsContent} onChange={(e) => setNewsContent(e.target.value)}></textarea>
                  </div>

                  <div style={{ display: 'flex', gap: '12px', marginTop: '20px' }}>
                    <button type="submit" className="btn-submit" style={{ flexGrow: 1, margin: 0 }}>
                      {editingArticleId ? 'حفظ التعديلات وعرضها فورياً' : 'نشر الخبر على الموقع الفوري'}
                    </button>
                    {editingArticleId && (
                      <button type="button" onClick={handleCancelEdit} className="btn-submit" style={{
                        backgroundColor: '#374151',
                        color: '#cbd5e1',
                        flexShrink: 0,
                        margin: 0,
                        padding: '0 24px',
                        border: '1px solid #4b5563'
                      }}>
                        إلغاء
                      </button>
                    )}
                  </div>
                </form>
              </article>

              {/* Manage Articles shelf (Left) */}
              <article className="panel-card">
                <h2 className="panel-title">إدارة الأخبار المنشورة ({articles.length})</h2>
                <div className="articles-shelf">
                  {sortedArticles.length > 0 ? (
                    sortedArticles.map(art => (
                      <div key={art.id} className="shelf-item" id={`shelf-item-${art.id}`}>
                        <img src={art.image} alt={art.title} className="shelf-img" />
                        <div className="shelf-details">
                          <h4 className="shelf-title">{art.title}</h4>
                          <div className="shelf-meta">
                            <span><i className="fa-regular fa-folder"></i> {art.category}</span>
                            {art.isHero && <span className="badge-outline" style={{ color: 'var(--color-accent)', borderColor: 'rgba(99,102,241,0.3)' }}>رئيسي Hero</span>}
                            {art.isFeatured && <span className="badge-outline" style={{ color: 'var(--color-success)', borderColor: 'rgba(16,185,129,0.3)' }}>مميز Middle</span>}
                          </div>
                        </div>
                        <div style={{ display: 'flex', gap: '8px' }}>
                          <button className="btn-edit" onClick={() => handleEditSelect(art)} title="تعديل المقال" style={{
                            background: 'rgba(99, 102, 241, 0.15)',
                            color: 'var(--color-accent)',
                            border: '1px solid rgba(99, 102, 241, 0.3)',
                            padding: '8px 12px',
                            borderRadius: '8px',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '14px',
                            transition: 'all 0.2s ease'
                          }}>
                            <i className="fa fa-pencil-alt"></i>
                          </button>
                          <button className="btn-delete" onClick={() => handleDeleteArticle(art.id, art.title)} title="حذف المقال نهائياً">
                            <i className="fa fa-trash-can"></i>
                          </button>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div style={{ textAlign: 'center', padding: '40px', color: 'var(--color-text-dim)' }}>
                      <i className="fa fa-folder-open fa-3x" style={{ marginBottom: '15px', opacity: '0.15' }}></i>
                      <p>لا توجد مقالات منشورة حالياً.</p>
                    </div>
                  )}
                </div>
              </article>

            </section>
          </>
        ) : (
          /* User management split grid (Visible to Admins only) */
          <section className="dashboard-split-grid">
            
            {/* Add User panel (Right) */}
            <article className="panel-card">
              <h2 className="panel-title">إضافة عضو جديد وصلاحياته</h2>
              <form className="news-form" onSubmit={handleAddUserSubmit}>
                <div className="form-group">
                  <label htmlFor="newUserEmail">البريد الإلكتروني للعضو *</label>
                  <input type="email" id="newUserEmail" className="form-input" placeholder="example@gmail.com" required value={newUserEmail} onChange={(e) => setNewUserEmail(e.target.value)} />
                </div>
                
                <div className="form-group">
                  <label htmlFor="newUserPassword">كلمة المرور المؤقتة *</label>
                  <input type="password" id="newUserPassword" className="form-input" placeholder="اكتب كلمة مرور قوية للمستقبل..." required value={newUserPassword} onChange={(e) => setNewUserPassword(e.target.value)} />
                </div>

                <div className="form-group">
                  <label htmlFor="newUserRole">الصلاحيات والـ Permission *</label>
                  <select id="newUserRole" className="form-input" style={{ cursor: 'pointer' }} required value={newUserRole} onChange={(e) => setNewUserRole(e.target.value)}>
                    <option value="Admin">مدير النظام (Admin)</option>
                    <option value="Editor">محرر أخبار (Editor)</option>
                    <option value="Writer">كاتب محتوى (Writer)</option>
                  </select>
                </div>

                <button type="submit" className="btn-submit" style={{ width: '100%', margin: '20px 0 0 0' }}>
                  تسجيل وإضافة العضو الجديد
                </button>
              </form>
            </article>

            {/* Manage active users list (Left) */}
            <article className="panel-card">
              <h2 className="panel-title">أعضاء لوحة التحكم المسجلين ({users.length})</h2>
              <div className="articles-shelf">
                {users.length > 0 ? (
                  users.map(usr => (
                    <div key={usr.id} className="shelf-item" style={{ padding: '16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid #f1f5f9' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                        {/* User avatar indicator */}
                        <div style={{
                          width: '42px',
                          height: '42px',
                          borderRadius: '50%',
                          backgroundColor: usr.role === 'Admin' ? '#e0f2fe' : usr.role === 'Editor' ? '#f0fdf4' : '#faf5ff',
                          color: usr.role === 'Admin' ? '#0369a1' : usr.role === 'Editor' ? '#15803d' : '#7e22ce',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontWeight: 'bold',
                          fontSize: '18px'
                        }}>
                          {usr.email[0].toUpperCase()}
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <h4 style={{ margin: 0, fontSize: '15px', color: '#0f172a', fontWeight: '600' }}>{usr.email}</h4>
                          <span style={{ fontSize: '12px', color: '#64748b', display: 'flex', gap: '8px', marginTop: '4px' }}>
                            <span className="badge-outline" style={{
                              color: usr.role === 'Admin' ? '#0284c7' : usr.role === 'Editor' ? '#22c55e' : '#a855f7',
                              borderColor: usr.role === 'Admin' ? '#bae6fd' : usr.role === 'Editor' ? '#bbf7d0' : '#e9d5ff',
                              fontSize: '11px',
                              padding: '2px 8px'
                            }}>
                              {usr.role === 'Admin' ? 'مدير (Admin)' : usr.role === 'Editor' ? 'محرر (Editor)' : 'كاتب (Writer)'}
                            </span>
                            <span>مسجل في: {new Date(usr.createdAt).toLocaleDateString('ar-EG')}</span>
                          </span>
                        </div>
                      </div>
                      <div>
                        {usr.email !== 'motaz@gmail.com' && (
                          <button className="btn-delete" onClick={() => handleDeleteUser(usr.id, usr.email)} title="حذف حساب العضو نهائياً">
                            <i className="fa fa-trash-can"></i>
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                ) : (
                  <div style={{ textAlign: 'center', padding: '40px', color: 'var(--color-text-dim)' }}>
                    <i className="fa className-slash fa-3x" style={{ marginBottom: '15px', opacity: '0.15' }}></i>
                    <p>لا يوجد مستخدمين مسجلين حالياً.</p>
                  </div>
                )}
              </div>
            </article>
          </section>
        )}
      </main>

      {/* Admin dashboard feedback toast panel */}
      <div className="toast-container">
        {toasts.map(toast => (
          <div key={toast.id} style={{
            backgroundColor: '#111827',
            color: 'white',
            padding: '16px 24px',
            borderRadius: '12px',
            boxShadow: '0 10px 30px rgba(0,0,0,0.4)',
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            fontWeight: '600',
            fontSize: '14px',
            borderRight: `4px solid ${toast.type === 'success' ? '#10b981' : '#ef4444'}`,
            marginBottom: '10px',
            animation: 'slideIn 0.3s ease',
            minWidth: '280px',
            direction: 'rtl'
          }}>
            <i className={toast.type === 'success' ? 'fa fa-circle-check' : 'fa fa-circle-exclamation'} style={{ color: toast.type === 'success' ? '#10b981' : '#ef4444' }}></i>
            <span>{toast.message}</span>
          </div>
        ))}
      </div>

    </div>
  );
}

export default Dashboard;
