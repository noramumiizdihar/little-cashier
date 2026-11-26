import { products, shops } from './catalog.js';

export const denominations = Object.freeze([5,10,20,50,100,500,1000,2000,5000,10000]);
export const modes = ['free','easy','medium','hard'];
export const levelLimit = 1000;
export const sum = values => values.reduce((total, value) => total + value, 0);
export const format = sen => `RM${Math.floor(sen / 100)}.${String(sen % 100).padStart(2, '0')}`;
export const roundCash = sen => sen - sen % 5 + (sen % 5 >= 3 ? 5 : 0);

function generator(seed) {
  let state = 2166136261;
  for (const char of seed) state = Math.imul(state ^ char.charCodeAt(0), 16777619);
  return (bound) => {
    state += 0x6d2b79f5;
    let n = Math.imul(state ^ state >>> 15, state | 1);
    n ^= n + Math.imul(n ^ n >>> 7, n | 61);
    return ((n ^ n >>> 14) >>> 0) % bound;
  };
}

export function makeChange(amount, values = denominations) {
  const result = [];
  for (const value of [...values].sort((a,b) => b-a)) {
    while (amount >= value) {
      result.push(value);
      amount -= value;
    }
  }
  return amount === 0 ? result : null;
}

function breakPayment(notes, random, count) {
  const variants = {
    50:[[20,20,10]], 100:[[50,50]], 500:[[100,100,100,100,100]],
    1000:[[500,500]], 2000:[[1000,1000]], 5000:[[2000,2000,1000]],
    10000:[[5000,5000],[5000,2000,2000,1000]]
  };
  for (let step = 0; step < count; step++) {
    const options = notes.map((value, index) => variants[value] ? index : -1).filter(index => index >= 0);
    if (!options.length) break;
    const index = options[random(options.length)];
    const choices = variants[notes[index]];
    notes.splice(index, 1, ...choices[random(choices.length)]);
  }
  return notes.sort((a,b) => b-a);
}

export function generateOrder(mode, level, shop = 'mini') {
  if (!modes.includes(mode) || !Number.isSafeInteger(level) || level < 1 || (mode !== 'free' && level > levelLimit) || !shops.some(item => item.id === shop)) {
    throw new RangeError('Invalid checkout level');
  }
  const id = `v1-${mode}-${level}`;
  const random = generator(`${id}-${shop}`);
  const tier = Math.min(4, Math.floor((level - 1) / 200));
  const guide = mode === 'free' || mode === 'easy';
  const count = mode === 'free' ? 1 + random(3)
    : mode === 'easy' ? 1 + random(Math.min(3, tier + 1))
    : mode === 'medium' ? 2 + random(Math.min(4, tier + 2))
    : 3 + tier + random(Math.min(4, tier + 2));
  const pool = products.filter(product => product.shops.includes(shop));
  const candidates = [...pool];
  const lines = [];
  for (let slot=0; slot<count; slot++) {
    if (slot>0 && tier>=2 && mode!=='free' && random(7)===0) {
      const previous=lines[random(lines.length)];
      lines.push({...previous,slot});
      continue;
    }
    if (!candidates.length) candidates.push(...pool);
    const [product] = candidates.splice(random(candidates.length), 1);
    const price = guide ? Math.min(tier < 2 || mode === 'free' ? 4 : 12, Math.ceil(product.price / 100)) * 100
      : product.price + (mode === 'hard' ? 5 * (1 + tier) * random(25) : 0);
    lines.push({slot,product,price});
  }
  const total = sum(lines.map(line => line.price));
  const payable = roundCash(total);
  const exact = random(9) === 0;
  const drawer = mode === 'free' ? denominations : mode === 'easy'
    ? (tier < 2 ? [100,500] : tier < 4 ? [100,500,1000] : [100,500,1000,2000])
    : mode === 'medium' && tier < 2 ? denominations.slice(0,8) : denominations;
  const step = guide ? (tier < 2 || mode === 'free' ? 500 : 1000) : mode === 'medium' ? (tier < 2 ? 500 : 1000) : 500;
  const coinTopUp = mode==='hard' && !exact ? [0,5,10,20,25,30,45,50,55,65,75,85,95][random(13)] : 0;
  const paid = exact ? payable : Math.ceil(payable / step) * step + step * (mode === 'hard' ? random(5) : random(2)) + coinTopUp;
  const basePayment = makeChange(paid, denominations);
  const payment = mode === 'hard' ? breakPayment(basePayment, random, 1 + tier % 2) : basePayment;
  return {id, mode, level, shop, lines, total, payable, paid, payment, change:paid-payable, drawer, customer:random(8)};
}

export class Checkout {
  constructor(order) {
    this.order = order;
    this.stage = 'scan';
    this.scanned = new Set();
    this.packed = new Set();
    this.tray = [];
    this.errors = [];
  }
  get subtotal() { return sum(this.order.lines.filter(line => this.scanned.has(line.slot)).map(line => line.price)); }
  get selected() { return sum(this.tray); }
  scan(slot) {
    if (this.stage !== 'scan' || !this.order.lines[slot] || this.scanned.has(slot)) return false;
    this.scanned.add(slot);
    if (this.scanned.size === this.order.lines.length) this.stage = 'pay';
    return true;
  }
  accept() {
    if (this.stage !== 'pay') return false;
    this.stage = 'change';
    return true;
  }
  add(value) {
    if (this.stage !== 'change' || !this.order.drawer.includes(value)) return false;
    this.tray.push(value);
    return true;
  }
  remove(index) {
    if (this.stage === 'change' && Number.isInteger(index) && index >= 0 && index < this.tray.length) this.tray.splice(index,1);
  }
  undo() { this.remove(this.tray.length - 1); }
  clear() { if (this.stage === 'change') this.tray.length = 0; }
  submit() {
    if (this.stage !== 'change') return null;
    const difference = this.selected - this.order.change;
    if (difference) this.errors.push({difference, values:[...new Set(this.tray)]});
    else this.stage = 'pack';
    return Math.sign(difference);
  }
  pack(slot) {
    if (this.stage !== 'pack' || !this.scanned.has(slot) || this.packed.has(slot)) return false;
    this.packed.add(slot);
    if (this.packed.size === this.order.lines.length) this.stage = 'receipt';
    return true;
  }
  finish() {
    if (this.stage !== 'receipt') return false;
    this.stage = 'done';
    return true;
  }
}
