import { Product } from '../types/catalog';

function makeBotanicalPlaceholderSvg(label: string, accent: string, bg: string): string {
  const safeLabel = label.replace(/[&<>"]/g, '');
  const initials = safeLabel
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('');

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 200" width="240" height="200">
    <rect width="240" height="200" fill="#ffffff"/>
    <circle cx="120" cy="96" r="66" fill="${bg}"/>
    <circle cx="120" cy="96" r="54" fill="none" stroke="${accent}" stroke-width="1.5" stroke-dasharray="4 4" opacity="0.45"/>
    <path d="M120 48 C144 62, 146 92, 120 116 C94 92, 96 62, 120 48 Z" fill="${accent}" opacity="0.16"/>
    <path d="M120 56 L120 112" stroke="${accent}" stroke-width="1.6" stroke-linecap="round" opacity="0.4"/>
    <text x="120" y="106" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="26" font-weight="800" fill="${accent}">${initials}</text>
    <text x="120" y="178" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="10" font-weight="600" fill="#6b7f73">SAMPLE ARTWORK</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

interface SeedItem {
  category: string;
  name: string;
  sku: string;
  description: string;
  imagePath: string;
  accent: string;
  bg: string;
  tiers?: { qty: string; price: number; mrp: number | null }[];
  price?: number;
  mrp?: number | null;
  omitPhoto?: boolean;
}

const SAMPLE_SEEDS: SeedItem[] = [
  // Pulses & Lentils (8)
  {
    category: 'Pulses & Lentils',
    name: 'Ballar (Field Beans)',
    sku: 'NS101',
    description: 'Farm-sourced unpolished field beans',
    imagePath: 'ballar.jpg',
    accent: '#174c3b',
    bg: '#eef5f0',
    tiers: [
      { qty: '250g', price: 25, mrp: 30 },
      { qty: '500g', price: 45, mrp: 55 },
      { qty: '1 KG', price: 81, mrp: 95 },
    ],
  },
  {
    category: 'Pulses & Lentils',
    name: 'Black Masur (Whole)',
    sku: 'NS102',
    description: 'Rich protein whole black lentils',
    imagePath: 'black-masur.jpg',
    accent: '#234a3a',
    bg: '#edf4ef',
    tiers: [
      { qty: '250g', price: 26, mrp: 32 },
      { qty: '500g', price: 46, mrp: 58 },
      { qty: '1 KG', price: 82, mrp: 100 },
    ],
  },
  {
    category: 'Pulses & Lentils',
    name: 'Toor Dal (Unpolished)',
    sku: 'NS103',
    description: 'Naturally dried aromatic split pigeon peas',
    imagePath: 'toor-dal.jpg',
    accent: '#8c621b',
    bg: '#faf4e6',
    tiers: [
      { qty: '500g', price: 89, mrp: 108 },
      { qty: '1 KG', price: 172, mrp: 210 },
    ],
  },
  {
    category: 'Pulses & Lentils',
    name: 'Green Moong Whole',
    sku: 'NS104',
    description: 'High germination sprouting grade',
    imagePath: 'green-moong.jpg',
    accent: '#1f6241',
    bg: '#ebf5ee',
    tiers: [
      { qty: '250g', price: 36, mrp: 44 },
      { qty: '500g', price: 68, mrp: 82 },
      { qty: '1 KG', price: 132, mrp: 160 },
    ],
  },
  {
    category: 'Pulses & Lentils',
    name: 'Urad Dal Gota',
    sku: 'NS105',
    description: 'Creamy batter-grade whole black gram',
    imagePath: 'urad-gota.jpg',
    accent: '#3e5347',
    bg: '#eff3f0',
    tiers: [
      { qty: '500g', price: 82, mrp: 98 },
      { qty: '1 KG', price: 158, mrp: 190 },
    ],
  },
  {
    category: 'Pulses & Lentils',
    name: 'Chana Dal Premium',
    sku: 'NS106',
    description: 'Sweet nutty Bengal gram split',
    imagePath: 'chana-dal.jpg',
    accent: '#9a6b1d',
    bg: '#fbf5e8',
    tiers: [
      { qty: '500g', price: 54, mrp: 65 },
      { qty: '1 KG', price: 102, mrp: 125 },
    ],
  },
  {
    category: 'Pulses & Lentils',
    name: 'Kala Chana (Desi)',
    sku: 'NS107',
    description: 'Iron-rich small dark chickpeas',
    imagePath: 'kala-chana.jpg',
    accent: '#6f4e2b',
    bg: '#f6efe8',
    tiers: [
      { qty: '500g', price: 52, mrp: 64 },
      { qty: '1 KG', price: 98, mrp: 120 },
    ],
  },
  {
    category: 'Pulses & Lentils',
    name: 'Rajma Chitra',
    sku: 'NS108',
    description: 'Himalayan speckled kidney beans',
    imagePath: 'rajma-chitra.jpg',
    accent: '#8a3d33',
    bg: '#f9eeec',
    tiers: [
      { qty: '500g', price: 84, mrp: 102 },
      { qty: '1 KG', price: 162, mrp: 195 },
    ],
  },

  // Millets & Grains (6)
  {
    category: 'Millets & Grains',
    name: 'Bajra (Pearl Millet)',
    sku: 'NS201',
    description: 'Whole cleaned pearl millet',
    imagePath: 'bajra.jpg',
    accent: '#596b38',
    bg: '#f1f5ea',
    tiers: [
      { qty: '250g', price: 31, mrp: 38 },
      { qty: '500g', price: 55, mrp: 68 },
      { qty: '1 KG', price: 99, mrp: 120 },
    ],
  },
  {
    category: 'Millets & Grains',
    name: 'Foxtail Millet (Thinai)',
    sku: 'NS202',
    description: 'Unpolished low-GI ancient millet',
    imagePath: 'foxtail-millet.jpg',
    accent: '#8f6d24',
    bg: '#faf5e8',
    tiers: [
      { qty: '500g', price: 68, mrp: 85 },
      { qty: '1 KG', price: 129, mrp: 160 },
    ],
  },
  {
    category: 'Millets & Grains',
    name: 'Little Millet (Samai)',
    sku: 'NS203',
    description: 'High fiber heritage grain',
    imagePath: 'little-millet.jpg',
    accent: '#637141',
    bg: '#f2f5eb',
    tiers: [
      { qty: '500g', price: 74, mrp: 90 },
      { qty: '1 KG', price: 142, mrp: 175 },
    ],
  },
  {
    category: 'Millets & Grains',
    name: 'Ragi Whole (Finger Millet)',
    sku: 'NS204',
    description: 'Calcium-rich whole finger millet',
    imagePath: 'ragi.jpg',
    accent: '#7a3f30',
    bg: '#f7eeec',
    tiers: [
      { qty: '500g', price: 42, mrp: 52 },
      { qty: '1 KG', price: 78, mrp: 96 },
    ],
  },
  {
    category: 'Millets & Grains',
    name: 'Kodo Millet (Varagu)',
    sku: 'NS205',
    description: 'Cleaned whole kodo millet',
    imagePath: 'kodo-millet.jpg',
    accent: '#6f5c3e',
    bg: '#f5f2ec',
    tiers: [
      { qty: '500g', price: 72, mrp: 88 },
      { qty: '1 KG', price: 138, mrp: 168 },
    ],
  },
  {
    category: 'Millets & Grains',
    name: 'Barnyard Millet (Kuthiraivali)',
    sku: 'NS206',
    description: 'Light fasting-friendly millet',
    imagePath: 'barnyard-millet.jpg',
    accent: '#4a6856',
    bg: '#edf4f0',
    tiers: [
      { qty: '500g', price: 79, mrp: 96 },
      { qty: '1 KG', price: 152, mrp: 185 },
    ],
    omitPhoto: true,
  },

  // Fresh Sprouts (4)
  {
    category: 'Fresh Sprouts',
    name: 'Green Gram Fresh Sprouts',
    sku: 'NS301',
    description: 'Hygienically sprouted daily batch',
    imagePath: 'moong-sprouts.jpg',
    accent: '#1b6d42',
    bg: '#eaf6ee',
    price: 38,
    mrp: 45,
  },
  {
    category: 'Fresh Sprouts',
    name: 'Mixed Protein Sprouts',
    sku: 'NS302',
    description: 'Moong, kala chana & moth blend',
    imagePath: 'mixed-sprouts.jpg',
    accent: '#174c3b',
    bg: '#ebf4ee',
    price: 48,
    mrp: 58,
  },
  {
    category: 'Fresh Sprouts',
    name: 'Kala Chana Sprouts',
    sku: 'NS303',
    description: 'Crunchy sprouted brown chickpeas',
    imagePath: 'chana-sprouts.jpg',
    accent: '#7c5328',
    bg: '#f7f0e8',
    price: 42,
    mrp: 50,
  },
  {
    category: 'Fresh Sprouts',
    name: 'Horse Gram Sprouts (Kollu)',
    sku: 'NS304',
    description: 'Traditional sprouted kollu pack',
    imagePath: 'kollu-sprouts.jpg',
    accent: '#684434',
    bg: '#f6efec',
    price: 44,
    mrp: 55,
  },

  // Fresh Greens (Sri Pandurangan Divine Fresh)
  {
    category: 'Fresh Greens',
    name: 'Organic Palak (Spinach)',
    sku: 'DF101',
    description: 'Cleaned farm-fresh tender spinach bunch',
    imagePath: 'fresh-palak.jpg',
    accent: '#15803d',
    bg: '#ecfdf5',
    price: 28,
    mrp: 35,
  },
  {
    category: 'Fresh Greens',
    name: 'Fresh Coriander Bunch',
    sku: 'DF102',
    description: 'Aromatic daily-harvest coriander leaves',
    imagePath: 'fresh-coriander.jpg',
    accent: '#166534',
    bg: '#f0fdf4',
    price: 18,
    mrp: 24,
  },
  {
    category: 'Fresh Greens',
    name: 'Fresh Mint Leaves (Pudina)',
    sku: 'DF103',
    description: 'Crisp hand-sorted garden mint',
    imagePath: 'fresh-mint.jpg',
    accent: '#0f766e',
    bg: '#f0fdfa',
    price: 20,
    mrp: 26,
  },

  // Cut Vegetables (Sri Pandurangan Divine Fresh)
  {
    category: 'Cut Vegetables',
    name: 'Sambar Cut Vegetables Mix',
    sku: 'DF201',
    description: 'Hygienically diced drumstick, carrot, pumpkin & shallots',
    imagePath: 'sambar-cut-mix.jpg',
    accent: '#c2410c',
    bg: '#fff7ed',
    price: 58,
    mrp: 70,
  },
  {
    category: 'Cut Vegetables',
    name: 'Grated Fresh Coconut',
    sku: 'DF202',
    description: 'Ready-to-cook freshly grated tender coconut',
    imagePath: 'grated-coconut.jpg',
    accent: '#475569',
    bg: '#f8fafc',
    price: 45,
    mrp: 55,
  },
  {
    category: 'Cut Vegetables',
    name: 'Diced Carrot & Beans Pack',
    sku: 'DF203',
    description: 'Washed and finely chopped poriyal cut',
    imagePath: 'carrot-beans-cut.jpg',
    accent: '#ea580c',
    bg: '#fff7ed',
    price: 52,
    mrp: 65,
  },

  // Super Seeds (4)
  {
    category: 'Super Seeds',
    name: 'Roasted Flax Seeds',
    sku: 'NS401',
    description: 'Omega-3 rich lightly toasted seeds',
    imagePath: 'flax-seeds.jpg',
    accent: '#7d4f28',
    bg: '#f7f0e9',
    tiers: [
      { qty: '150g', price: 65, mrp: 80 },
      { qty: '300g', price: 118, mrp: 145 },
    ],
  },
  {
    category: 'Super Seeds',
    name: 'Black Chia Seeds',
    sku: 'NS402',
    description: 'Raw nutrient-dense superfood chia',
    imagePath: 'chia-seeds.jpg',
    accent: '#2c3e35',
    bg: '#eef2f0',
    tiers: [
      { qty: '150g', price: 95, mrp: 120 },
      { qty: '300g', price: 178, mrp: 225 },
    ],
  },
  {
    category: 'Super Seeds',
    name: 'Pumpkin Seeds (Raw Green)',
    sku: 'NS403',
    description: 'AAA-grade hulled pepitas',
    imagePath: 'pumpkin-seeds.jpg',
    accent: '#24663c',
    bg: '#ebf5ee',
    tiers: [
      { qty: '150g', price: 112, mrp: 138 },
      { qty: '300g', price: 210, mrp: 260 },
    ],
  },
  {
    category: 'Super Seeds',
    name: 'Sunflower Seeds (Hulled)',
    sku: 'NS404',
    description: 'Vitamin E rich crunchy kernels',
    imagePath: 'sunflower-seeds.jpg',
    accent: '#916c1c',
    bg: '#faf5e8',
    tiers: [
      { qty: '150g', price: 78, mrp: 95 },
      { qty: '300g', price: 145, mrp: 180 },
    ],
    omitPhoto: true,
  },

  // Gramiyyaa Cold Pressed Oil (4)
  {
    category: 'Gramiyyaa Cold Pressed Oil',
    name: 'Wood-Pressed Groundnut Oil',
    sku: 'NS501',
    description: 'Traditional vaagai wood-pressed oil',
    imagePath: 'groundnut-oil.jpg',
    accent: '#9e6b17',
    bg: '#fcf5e6',
    tiers: [
      { qty: '500ml', price: 185, mrp: 215 },
      { qty: '1 LTR', price: 355, mrp: 410 },
    ],
  },
  {
    category: 'Gramiyyaa Cold Pressed Oil',
    name: 'Wood-Pressed Gingelly Oil',
    sku: 'NS502',
    description: 'Aromatic sesame oil with palm jaggery',
    imagePath: 'gingelly-oil.jpg',
    accent: '#7c4c1e',
    bg: '#f9f0e6',
    tiers: [
      { qty: '500ml', price: 235, mrp: 270 },
      { qty: '1 LTR', price: 455, mrp: 520 },
    ],
  },
  {
    category: 'Gramiyyaa Cold Pressed Oil',
    name: 'Wood-Pressed Coconut Oil',
    sku: 'NS503',
    description: 'Sun-dried sulphur-free copra oil',
    imagePath: 'coconut-oil.jpg',
    accent: '#174c3b',
    bg: '#ecf4ef',
    tiers: [
      { qty: '500ml', price: 195, mrp: 225 },
      { qty: '1 LTR', price: 375, mrp: 430 },
    ],
  },
  {
    category: 'Gramiyyaa Cold Pressed Oil',
    name: 'Wood-Pressed Mustard Oil',
    sku: 'NS504',
    description: 'Pungent kachi ghani black mustard',
    imagePath: 'mustard-oil.jpg',
    accent: '#8a6914',
    bg: '#fbf5e4',
    tiers: [
      { qty: '500ml', price: 165, mrp: 195 },
      { qty: '1 LTR', price: 315, mrp: 370 },
    ],
  },

  // Sprouts Meal Combos (5 featured combos -> demonstrates 2+2+1 spotlight pattern)
  {
    category: 'Sprouts Meal Combos',
    name: 'Daily Protein Sprouts Box',
    sku: 'NSC01',
    description: 'Green Moong Sprouts + Kala Chana Sprouts + Roasted Flax Mix · Ready-to-eat fresh morning bowl',
    imagePath: 'combo-daily-protein.jpg',
    accent: '#174c3b',
    bg: '#ebf5ee',
    tiers: [
      { qty: '1 Box (350g)', price: 99, mrp: 125 },
      { qty: 'Weekly (5 Boxes)', price: 465, mrp: 625 },
    ],
  },
  {
    category: 'Sprouts Meal Combos',
    name: 'Millet & Pulses Starter Combo',
    sku: 'NSC02',
    description: 'Foxtail Millet 500g + Little Millet 500g + Unpolished Toor Dal 500g + Green Moong 500g',
    imagePath: 'combo-millet-starter.jpg',
    accent: '#16324f',
    bg: '#eef3f8',
    price: 279,
    mrp: 345,
  },
  {
    category: 'Sprouts Meal Combos',
    name: 'Super Seeds Immunity Trio',
    sku: 'NSC03',
    description: 'Black Chia 150g + Raw Pumpkin Seeds 150g + Roasted Flax Seeds 150g · Rich in Omega-3 & Zinc',
    imagePath: 'combo-super-seeds.jpg',
    accent: '#7c4c1e',
    bg: '#faf3e8',
    price: 245,
    mrp: 310,
  },
  {
    category: 'Sprouts Meal Combos',
    name: 'Cold-Pressed Kitchen Oil Duo',
    sku: 'NSC04',
    description: 'Wood-Pressed Groundnut Oil 1 LTR + Wood-Pressed Gingelly Oil 500ml · Traditional Vaagai press',
    imagePath: 'combo-oil-duo.jpg',
    accent: '#8c621b',
    bg: '#fcf5e6',
    price: 565,
    mrp: 680,
  },
  {
    category: 'Sprouts Meal Combos',
    name: 'NutriStaples Complete Family Wellness Pack',
    sku: 'NSC05',
    description: '5 Heritage Millets + Unpolished Toor & Moong Dal + Cold-Pressed Groundnut Oil + Super Seeds Trio · Monthly pantry bundle',
    imagePath: 'combo-family-wellness.jpg',
    accent: '#3c1e4a',
    bg: '#f3eef7',
    tiers: [
      { qty: 'Standard (6 Items)', price: 899, mrp: 1140 },
      { qty: 'Family (10 Items)', price: 1499, mrp: 1890 },
    ],
  },
];

export function createSampleProducts(): Product[] {
  return SAMPLE_SEEDS.map((seed, index) => {
    const firstTier = seed.tiers?.[0];
    return {
      id: `sample-${index + 1}`,
      row: index + 2,
      category: seed.category,
      name: seed.name,
      sku: seed.sku,
      description: seed.description,
      price: seed.price ?? firstTier?.price ?? null,
      mrp: seed.mrp !== undefined ? seed.mrp : (firstTier?.mrp ?? null),
      tiers: seed.tiers ? seed.tiers.map((t) => ({ ...t })) : [],
      imagePath: seed.imagePath,
      image: seed.omitPhoto ? null : makeBotanicalPlaceholderSvg(seed.name, seed.accent, seed.bg),
      imageSource: seed.omitPhoto ? undefined : 'sample',
      imageSourceName: seed.omitPhoto ? undefined : seed.imagePath,
    };
  });
}
