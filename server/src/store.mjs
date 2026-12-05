import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const SERVER_DIR = path.join(__dirname, '..');
export const DATA_DIR = path.join(SERVER_DIR, 'data');
export const UPLOAD_DIR = path.join(SERVER_DIR, 'uploads');
export const STORE_PATH = path.join(DATA_DIR, 'store.json');

function sha256(str) {
  return crypto.createHash('sha256').update(String(str)).digest('hex');
}

const ADMIN_PASSWORD_DEFAULT = 'admin123';

export function seedItems() {
// Item categories (display labels are admin-only: server CATEGORY_LABELS + the admin form):
// consumables, soft baby textiles, toys & play gear. Prices are editable SGD placeholders
// used for PayNow caps only — never shown to guests.
  return [
    { id: 'baby-wipes', category: 'stocking-stuffers', title: 'Baby Wipes', image: null,
      priceSGD: 9.90, needed: 10, link: null,
      note: 'Shower staple — soft sheets for quick cleanups.' },
    { id: 'cotton-buds', category: 'stocking-stuffers', title: 'Baby Cotton Buds / Swabs',
      image: 'https://encrypted-tbn0.gstatic.com/shopping?q=tbn:ANd9GcTZ5t02NzsOEavUDTNEDPqxVeYK7AMJ4HHI6Mbi8y-fw6bL4C7l7Ua0Es7-8gW3tuB_YkziGBz671gb9fT0YeYbHxZWgrP91a9EnMnWXEGCQTZ4xaEFhWT6SQ',
      priceSGD: 7.90, needed: 1, link: null, note: 'Gentle little Q-tips for tiny ears.' },
    { id: 'kodomo-bath-moisturiser', category: 'stocking-stuffers', title: 'Kodomo Baby Bath Moisturising (1L)',
      image: 'https://media.nedigital.sg/fairprice/fpol/media/images/product/XL/10964532_XL1_20260121.jpg',
      priceSGD: 24.90, needed: 1, link: 'https://www.fairprice.com.sg/product/kodomo-baby-bath-moisturising-1lt-10964532',
      note: 'For the softest, most dewy baby skin.' },
    { id: 'huggies-platinum-nb', category: 'stocking-stuffers', title: 'Huggies Platinum Naturemade NB Diapers (60s)',
      image: 'https://media.nedigital.sg/fairprice/fpol/media/images/product/XL/13146374_XL1_20230605.jpg',
      priceSGD: 52.90, needed: 1, link: 'https://www.fairprice.com.sg/product/huggies-baby-platinum-naturemade-tape-diapers-newborn-0-5kg-60-per-pack-13146374',
      note: 'One pack of softness per tiny guest.' },
    { id: 'merries-premium-nb', category: 'stocking-stuffers', title: 'Merries First Premium NB Diapers (66s)',
      image: 'https://media.nedigital.sg/fairprice/fpol/media/images/product/XL/13234919_XL1_20260127.jpg',
      priceSGD: 58.90, needed: 1, link: 'https://www.fairprice.com.sg/product/da-merries-first-premium-tpe-nb-66s-13234919',
      note: 'Premium comfort for tiny bottoms.' },
    { id: 'applecrumby-airplus-nb', category: 'stocking-stuffers', title: 'Applecrumby Air Plus NB Diapers (68s)',
      image: 'https://media.nedigital.sg/fairprice/fpol/media/images/product/XL/13280763_XL1_20260219.jpg',
      priceSGD: 49.90, needed: 1, link: 'https://www.fairprice.com.sg/product/applecrumby-air-plus-tape-diapers-new-born-68-per-pack-13280763',
      note: 'Feather-light for tiny noses.' },
    { id: 'baby-bathtub', category: 'sleigh', title: 'Baby Bathtub',
      image: 'https://m.media-amazon.com/images/I/713rAX1usrL._AC_UF350,350_QL80_.jpg',
      priceSGD: 49.90, needed: 1, link: null,
      note: 'The star of bath time — a big-ticket essential.' },
    { id: 'burp-cloths', category: 'cozy-wear', title: 'Burp Cloths', image: null,
      priceSGD: 8.90, needed: 5, link: null, note: 'Soft absorbency for endless drool coverage.' },
    { id: 'kodomo-bottle-cleanser', category: 'stocking-stuffers', title: 'Kodomo Baby Bottle Cleanser (750ml)',
      image: 'https://media.nedigital.sg/fairprice/fpol/media/images/product/XL/11194584_XL1_20260409.jpg',
      priceSGD: 29.90, needed: 1, link: 'https://www.fairprice.com.sg/product/kodomo-baby-bottle-accessories-cleanser-750ml-11194584',
      note: 'Sparkling-clean bottles, fuss-free.' },
    { id: 'avent-125ml', category: 'stocking-stuffers', title: 'Philips Avent Natural Response Bottle (125ml)',
      image: 'https://www.mothercare.com.sg/site/Product%20Images/8720689011501_1.jpg',
      priceSGD: 23.90, needed: 1, link: 'https://www.mothercare.com.sg/philips-avent-natural-response-bottle-with-airfree-vent-125ml-1-pack',
      note: 'Anti-colic magic for tiny tummies.' },
    { id: 'pigeon-softouch', category: 'stocking-stuffers', title: 'Pigeon Softouch Nursing Bottle (160ml)',
      image: 'https://www.mothercare.com.sg/site/Product%20Images/81277_1.jpg',
      priceSGD: 24.90, needed: 1, link: 'https://www.mothercare.com.sg/pigeon-softouch-bpp-nursing-bottle-ppsu-160ml-ocean-dive',
      note: 'Soft-touch teat for ocean-child comfort.' },
    { id: 'hegen-pcto-240ml', category: 'stocking-stuffers', title: 'Hegen PCTO Feeding Bottle (240ml)',
      image: null, priceSGD: 32.90, needed: 1, link: 'https://www.mothercare.com.sg/hegen-pcto-feeding-bottle-ppsu-240ml-assorted-colours',
      note: 'The elegant one — assorted colours included.' },
    { id: 'swaddles', category: 'cozy-wear', title: 'Swaddles',
      image: 'https://www.mothercare.com.sg/site/Product%20Images/L1003232OLVNB2_1.jpg',
      priceSGD: 34.90, needed: 3, link: null, note: 'The classic “wrap like a burrito” zone.' },
    { id: 'tutti-cozee-crib-mattress', category: 'sleigh', title: 'Tutti Bambini Cozee Air Crib Mattress',
      image: 'https://www.mothercare.com.sg/site/Product%20Images/5060335644916_1.jpg',
      priceSGD: 269.00, needed: 1, link: 'https://www.mothercare.com.sg/tutti-bambini-cozee-air-bedside-crib-mesh-mattress-83x52x3cm',
      note: 'The centerpiece of nursery comfort.' },
    { id: 'tutti-fitted-sheets', category: 'cozy-wear', title: 'Tutti Bambini Cozee Fitted Sheets (2-pack)',
      image: 'https://www.mothercare.com.sg/site/Product%20Images/Matrix-241122_Good%20Life_1.jpg',
      priceSGD: 39.90, needed: 1, link: 'https://www.mothercare.com.sg/tutti-bambini-cozee-fitted-sheets-2pk-assorted-colours?location=&quantity=1&color=2010',
      note: 'Cozy layers for the little one.' },
    { id: 'musical-play-gym', category: 'playtime', title: 'Musical Baby Play Gym Mat',
      image: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRlhlgS1c2OvNyqYhSUsM7_bCmKO8NFb5L3TEwNi-9MsQ&s=10',
      priceSGD: 129.00, needed: 1, link: null, note: 'Playtime magic for tiny minds — chip in any amount!' },
    { id: 'toys-surprise', category: 'playtime', title: 'Baby Toys — Surprise Me! 🧸', image: null,
      priceSGD: 34.90, needed: 4, link: null, wildcard: true,
      note: 'Any baby toys, books or clothes are welcome — chip in any amount or bring it along!' }
  ];
}

export function defaultStore() {
  return {
    config: {
      eventName: "Santa's Little Helper is on the Way!",
      subline: 'A baby shower & gender reveal — join us to cheer on the little one!',
      eventDate: '2026-12-20T17:00:00+08:00', // internal record only — never shown publicly
      location: 'Location TBC — check your invite for details 📍',
      contact: '',
      paynowUEN: 'PAYNOW_UEN_PLACEHOLDER',
      adminPasswordHash: sha256(ADMIN_PASSWORD_DEFAULT),
      spoilerMode: false,
      snowfallDefault: true
    },
    items: seedItems(),
    claims: [],
    events: []
  };
}

export function loadStore() {
  try {
    return JSON.parse(fs.readFileSync(STORE_PATH, 'utf8'));
  } catch (err) {
    if (err.code === 'ENOENT') {
      fs.mkdirSync(DATA_DIR, { recursive: true });
      const store = defaultStore();
      saveStore(store);
      console.log('[store] Created fresh store with seeded wishlist. Admin default password: admin123');
      return store;
    }
    throw new Error(`Failed to read store at ${STORE_PATH}: ${err.message}`);
  }
}

export function saveStore(store) {
  const tmp = STORE_PATH + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(store, null, 2));
  fs.renameSync(tmp, STORE_PATH); // atomic swap — readers never see a half-written store
}