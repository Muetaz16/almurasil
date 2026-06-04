const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  // Clear existing articles
  await prisma.article.deleteMany({});
  console.log('Cleared existing articles.');

  const articles = [
    // 1. MAIN HERO BANNER
    {
      title: 'الذكاء الاصطناعي مستقبل لا حدود له',
      content: 'كيف تعيد تقنيات الذكاء الاصطناعي تشكيل حياتنا اليومية وتفتح آفاقاً جديدة للابتكار في مختلف المجالات. تساهم الأنظمة الذكية اليوم في إحداث ثورة بمجالات الطب، التعليم، البيئة، وإدارة الأعمال، مما يجعل فهمها والتعامل معها ضرورة قصوى لمواكبة العصر الرقمي الحديث.',
      image: '/assets/images/hero_ai.png',
      category: 'تكنولوجيا',
      readTime: 'منذ 3 ساعات',
      isHero: true,
      isFeatured: false,
      views: 1250,
    },
    // 2. LATEST NEWS (4 ITEMS)
    {
      title: 'الطاقة المتجددة مستقبل كوكبنا الأخضر',
      content: 'تسارع وتيرة المشاريع البيئية العالمية لتبني طاقة الرياح والطاقة الشمسية كبديل أساسي ومستدام لحماية المناخ وتوفير طاقة نظيفة للأجيال القادمة.',
      image: '/assets/images/latest_environment.png',
      category: 'بيئة',
      readTime: 'منذ 3 ساعات',
      isHero: false,
      isFeatured: false,
      views: 420,
    },
    {
      title: 'الاقتصاد العالمي.. تحديات وفرص جديدة',
      content: 'قراءة تحليلية في تقلبات الأسواق المالية العالمية والفرص الاستثمارية الناشئة في ظل التحولات التكنولوجية وسلاسل الإمداد الجديدة.',
      image: '/assets/images/latest_economy.png',
      category: 'اقتصاد',
      readTime: 'منذ 6 ساعات',
      isHero: false,
      isFeatured: false,
      views: 310,
    },
    {
      title: 'هواتف المستقبل.. ابتكارات تغير قواعد اللعبة',
      content: 'استعراض لأبرز براءات الاختراع والتقنيات الثورية المنتظرة في عالم الهواتف الذكية من شاشات قابلة للطي وبطاريات خارقة تدوم لأسابيع.',
      image: '/assets/images/latest_technology.png',
      category: 'تكنولوجيا',
      readTime: 'منذ 6 ساعات',
      isHero: false,
      isFeatured: false,
      views: 680,
    },
    {
      title: 'التراث الثقافي: جسر يربطنا بالماضي',
      content: 'أهمية الحفاظ على المعالم التاريخية والتراث الإنساني ودورهما في تشكيل الهوية المجتمعية وتعزيز السياحة الثقافية المستدامة.',
      image: '/assets/images/latest_culture.png',
      category: 'ثقافة',
      readTime: 'منذ 8 ساعات',
      isHero: false,
      isFeatured: false,
      views: 290,
    },
    // 3. FEATURED BANNER (RIGHT SIDE IN MIDDLE ROW)
    {
      title: 'السفر يعزز الصحة النفسية ويمنحك حياة أكثر سعادة',
      content: 'اكتشف كيف يمكن للسفر واستكشاف أماكن جديدة أن يغير مزاجك ويمنحك طاقة إيجابية. يساهم السفر في توسيع المدارك العقلية وتخفيف ضغوط العمل والحياة اليومية المتكررة.',
      image: '/assets/images/featured_travel.png',
      category: 'أسلوب حياة',
      readTime: 'منذ ساعتين',
      isHero: false,
      isFeatured: true,
      views: 940,
    },
    // 4. SELECTED ARTICLES (4 ITEMS)
    {
      title: 'أسرار العقل البشري لا تزال تحير العلماء',
      content: 'دراسات حديثة تكشف عن قدرة الدماغ البشري على التكيف العصبي وتخزين المعلومات بطرق تفوق أقوى أجهزة الكمبيوتر العملاقة في العالم.',
      image: '/assets/images/selected_science.png',
      category: 'علوم',
      readTime: 'منذ 4 ساعات',
      isHero: false,
      isFeatured: false,
      views: 580,
    },
    {
      title: 'أفضل الأطعمة لتعزيز المناعة بشكل طبيعي',
      content: 'دليل شامل للأغذية والفيتامينات الطبيعية التي تدعم جهازك المناعي لمواجهة الفيروسات الموسمية والحفاظ على نشاطك اليومي.',
      image: '/assets/images/selected_health.png',
      category: 'صحة',
      readTime: 'منذ 5 ساعات',
      isHero: false,
      isFeatured: false,
      views: 720,
    },
    {
      title: 'القراءة عادة تصنع الفرق في حياتك',
      content: 'كيف تؤثر القراءة اليومية إيجابياً على التركيز، توسيع الثقافة، وتنمية المهارات اللغوية والتحليلية للفرد في مختلف المراحل العمرية.',
      image: '/assets/images/selected_culture.png',
      category: 'ثقافة',
      readTime: 'منذ 6 ساعات',
      isHero: false,
      isFeatured: false,
      views: 460,
    },
    {
      title: 'تحليل مباراة القمة وأبرز لحظات اللقاء',
      content: 'تغطية رياضية تفصيلية لأداء الفريقين والخطط التكتيكية والقرارات التحكيمية التي حسمت الديربي في الدقائق الأخيرة من المباراة.',
      image: '/assets/images/selected_sports.png',
      category: 'رياضة',
      readTime: 'منذ 7 ساعات',
      isHero: false,
      isFeatured: false,
      views: 890,
    },
    // 5. MOST READ (SIDEBAR LIST - HIGH VIEWS ORDERED)
    {
      title: 'تأثير وسائل التواصل الاجتماعي على الصحة النفسية',
      content: 'كيف يمكن أن تؤثر المنصات الرقمية سلباً وإيجاباً على تقدير الذات والترابط الاجتماعي، وطرق تحقيق التوازن الرقمي.',
      image: '/assets/images/most_read_1.png',
      category: 'صحة',
      readTime: '5 دقائق للقراءة',
      isHero: false,
      isFeatured: false,
      views: 2000,
    },
    {
      title: 'رحلة إلى أعماق المحيطات: اكتشافات مذهلة',
      content: 'أحدث الرحلات الاستكشافية للأعماق السحيقة تكشف عن كائنات بحرية نادرة وتضاريس غريبة لم ترها عين بشرية من قبل.',
      image: '/assets/images/most_read_2.png',
      category: 'علوم',
      readTime: '8 دقائق للقراءة',
      isHero: false,
      isFeatured: false,
      views: 1800,
    },
    {
      title: 'عادات يومية بسيطة لحياة أكثر سعادة',
      content: 'من الاستيقاظ المبكر إلى ممارسة الامتنان والتمارين الخفيفة، خطوات عملية ومجربة لرفع مستوى الرضا اليومي.',
      image: '/assets/images/most_read_3.png',
      category: 'أسلوب حياة',
      readTime: '4 دقائق للقراءة',
      isHero: false,
      isFeatured: false,
      views: 1600,
    },
    {
      title: 'أغرب المكتبات حول العالم.. تصاميم تخطف الأنفاس',
      content: 'جولة مصورة بين أعرق وأغرب مباني المكتبات التاريخية والحديثة التي تجمع بين عبقرية التصميم المعماري وشغف المعرفة.',
      image: '/assets/images/most_read_4.png',
      category: 'ثقافة',
      readTime: '6 دقائق للقراءة',
      isHero: false,
      isFeatured: false,
      views: 1400,
    },
    {
      title: 'مستقبل العمل في عصر الذكاء الاصطناعي',
      content: 'كيف تتغير المهارات المطلوبة في سوق العمل عالمياً، وكيف تستعد للوظائف الجديدة الناتجة عن الأتمتة المتقدمة.',
      image: '/assets/images/most_read_5.png',
      category: 'تكنولوجيا',
      readTime: '7 دقائق للقراءة',
      isHero: false,
      isFeatured: false,
      views: 1200,
    }
  ];

  for (const article of articles) {
    await prisma.article.create({
      data: article,
    });
  }

  console.log('Seeded database with 15 initial articles (PNG formats).');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
