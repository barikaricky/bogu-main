/* ═══════════════════════════════════════════════════════════════
   seoSchemas.js — Structured Data (JSON-LD) schemas for SEO
   Separated from SEO.jsx to support Vite fast refresh.
   ═══════════════════════════════════════════════════════════════ */

const SITE_NAME = 'BOGU Diagnostics Medical Diagnostic Center';
const BASE_URL = 'https://www.BOGUDiagnostics.com';
const DEFAULT_IMAGE = `${BASE_URL}/og-image.jpg`;

export const homePageSchema = {
  '@context': 'https://schema.org',
  '@type': 'MedicalBusiness',
  name: SITE_NAME,
  image: DEFAULT_IMAGE,
  url: BASE_URL,
  telephone: '+234-916-997-0038',
  email: 'info@BOGUDiagnostics.com',
  address: {
    '@type': 'PostalAddress',
    streetAddress: '85 Aker road, Off Iwore',
    addressLocality: 'Port Harcourt',
    addressRegion: 'Rivers State',
    postalCode: '500001',
    addressCountry: 'NG',
  },
  geo: {
    '@type': 'GeoCoordinates',
    latitude: 4.8156,
    longitude: 7.0498,
  },
  openingHoursSpecification: [
    {
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
      opens: '08:00',
      closes: '18:00',
    },
  ],
  priceRange: '$$',
  aggregateRating: {
    '@type': 'AggregateRating',
    ratingValue: '4.8',
    bestRating: '5',
    worstRating: '1',
    reviewCount: '150',
  },
  sameAs: [
    'https://www.facebook.com/BOGUDiagnostics',
    'https://www.instagram.com/BOGUDiagnostics',
    'https://twitter.com/BOGUDiagnostics',
  ],
  description:
    'BOGU Diagnostics Medical Diagnostic Center provides comprehensive laboratory testing, ultrasound imaging, obstetric scans, and pharmaceutical services in Port Harcourt, Rivers State, Nigeria. Accredited laboratory with rapid turnaround and affordable pricing.',
  medicalSpecialty: ['Diagnostic Imaging', 'Laboratory Medicine', 'Obstetrics', 'Pharmaceutical Services'],
  hasOfferCatalog: {
    '@type': 'OfferCatalog',
    name: 'Medical Diagnostic Services',
    itemListElement: [
      {
        '@type': 'Offer',
        itemOffered: {
          '@type': 'MedicalTest',
          name: 'Full Blood Count (FBC)',
          description: 'Complete blood count including haemoglobin, WBC, platelets, and differential',
          usedToDiagnose: { '@type': 'MedicalCondition', name: 'Anaemia, Infections, Blood disorders' },
        },
      },
      {
        '@type': 'Offer',
        itemOffered: {
          '@type': 'MedicalTest',
          name: 'Liver Function Test (LFT)',
          description: 'Comprehensive liver enzyme panel including ALT, AST, bilirubin, albumin',
        },
      },
      {
        '@type': 'Offer',
        itemOffered: {
          '@type': 'MedicalTest',
          name: 'Kidney Function Test (KFT)',
          description: 'Renal profile including creatinine, BUN, electrolytes, eGFR',
        },
      },
      {
        '@type': 'Offer',
        itemOffered: {
          '@type': 'ImagingTest',
          name: 'Obstetric Ultrasound',
          description: 'Pregnancy ultrasound with fetal biometry, anatomy survey, amniotic fluid assessment',
          imagingTechnique: 'Ultrasound',
          bodyLocation: { '@type': 'AnatomicalStructure', name: 'Abdomen' },
        },
      },
      {
        '@type': 'Offer',
        itemOffered: {
          '@type': 'ImagingTest',
          name: 'Abdominal Ultrasound',
          description: 'Complete abdominal organ assessment including liver, kidneys, spleen, gallbladder',
          imagingTechnique: 'Ultrasound',
        },
      },
      {
        '@type': 'Offer',
        itemOffered: {
          '@type': 'ImagingTest',
          name: 'Pelvic Ultrasound',
          description: 'Female pelvic organ assessment including uterus, ovaries, and endometrium',
          imagingTechnique: 'Ultrasound',
        },
      },
      {
        '@type': 'Offer',
        itemOffered: {
          '@type': 'Service',
          name: 'Pharmaceutical Services',
          description: 'Quality pharmaceutical products and expert medication consultation',
        },
      },
    ],
  },
};

export const servicesPageSchema = {
  '@context': 'https://schema.org',
  '@type': 'ItemList',
  name: 'BOGU Diagnostics Medical Services',
  description: 'Complete list of diagnostic services offered at BOGU Diagnostics Medical Diagnostic Center',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Full Blood Count (FBC / CBC)', description: 'Comprehensive blood analysis' },
    { '@type': 'ListItem', position: 2, name: 'Liver Function Test (LFT)', description: 'Hepatic enzyme and protein panel' },
    { '@type': 'ListItem', position: 3, name: 'Kidney Function Test (KFT)', description: 'Renal profile and electrolytes' },
    { '@type': 'ListItem', position: 4, name: 'Lipid Profile', description: 'Cholesterol and cardiovascular risk panel' },
    { '@type': 'ListItem', position: 5, name: 'Blood Glucose Panel', description: 'Fasting, random, and HbA1c testing' },
    { '@type': 'ListItem', position: 6, name: 'Thyroid Function Test', description: 'TSH, T3, T4 hormone analysis' },
    { '@type': 'ListItem', position: 7, name: 'Obstetric Ultrasound', description: 'Pregnancy imaging and fetal assessment' },
    { '@type': 'ListItem', position: 8, name: 'Abdominal Ultrasound', description: 'Full abdominal organ scan' },
    { '@type': 'ListItem', position: 9, name: 'Pelvic Ultrasound', description: 'Gynaecological imaging' },
    { '@type': 'ListItem', position: 10, name: 'Follicular Tracking', description: 'Ovulation monitoring scans' },
    { '@type': 'ListItem', position: 11, name: 'Breast Ultrasound', description: 'Breast screening and BI-RADS assessment' },
    { '@type': 'ListItem', position: 12, name: 'Thyroid Ultrasound', description: 'Thyroid gland imaging and TI-RADS' },
    { '@type': 'ListItem', position: 13, name: 'Prostate Ultrasound', description: 'Prostate volume and post-void residual' },
  ],
};

export const breadcrumbSchema = (items) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: items.map((item, i) => ({
    '@type': 'ListItem',
    position: i + 1,
    name: item.name,
    item: `${BASE_URL}${item.path}`,
  })),
});

export const faqSchema = (questions) => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: questions.map((q) => ({
    '@type': 'Question',
    name: q.question,
    acceptedAnswer: {
      '@type': 'Answer',
      text: q.answer,
    },
  })),
});
