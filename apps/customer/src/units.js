// Grocery units. A grocery product's price is for one pack of (unitQty x unitType).
// Whole packs by default. Half / quarter packs only when the shop turns on allowFraction for the product.
const NAMES = { kg: 'kg', g: 'g', l: 'litre', ml: 'ml', pc: 'pc', halli: 'halli', dozen: 'dozen', pack: 'pack' };
const NAMES_BN = { kg: 'কেজি', g: 'গ্রাম', l: 'লিটার', ml: 'মিলি', pc: 'পিস', halli: 'হালি', dozen: 'ডজন', pack: 'প্যাকেট' };

export const isGrocery = (f) => !!(f && f.unitType);
export const isFractional = (f) => !!f && f.allowFraction === true && (f.unitType === 'kg' || f.unitType === 'l');
export const stepOf = (f) => (isFractional(f) ? 0.5 : 1);
export const minQty = (f) => stepOf(f);
export const maxQty = (f) => (f && f.stock != null ? f.stock : 999);
export const outOfStock = (f) => !!f && f.stock != null && f.stock <= 0;

// "1 kg", "500 g", "12 pc"
export function unitText(f, bn) {
  if (!isGrocery(f)) return '';
  const n = (bn ? NAMES_BN : NAMES)[f.unitType] || f.unitType;
  return `${f.unitQty && f.unitQty !== 1 ? f.unitQty + ' ' : '1 '}${n}`;
}
const trim = (n) => String(Math.round(n * 100) / 100);
// Cart line label for the chosen quantity: "1.5 kg" or "2 x 500 g"
export function qtyText(f, qty) {
  if (!isGrocery(f)) return trim(qty);
  if (isFractional(f) && (!f.unitQty || f.unitQty === 1)) return `${trim(qty)} ${NAMES[f.unitType]}`;
  return `${trim(qty)} × ${unitText(f)}`;
}
