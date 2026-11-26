import assert from 'node:assert/strict';
import test from 'node:test';
import { products, shops } from '../catalog.js';
import { Checkout, denominations, format, generateOrder, makeChange, roundCash, sum } from '../engine.js';

test('catalogue includes 54 groceries and ten toys, with unique EAN-13 codes and artwork', async () => {
  const {readFile}=await import('node:fs/promises');
  const art=await readFile(new URL('../assets/art.svg',import.meta.url),'utf8');
  assert.equal(products.filter(p=>!p.shops.includes('toy')).length,54);
  assert.equal(new Set(products.map(p=>p.barcode)).size,products.length);
  for(const product of products) {
    assert.match(product.barcode,/^\d{13}$/);
    assert.equal(sum([...product.barcode].map((digit,i)=>Number(digit)*(i%2?3:1)))%10,0);
    assert.ok(art.includes(`id="${product.id}"`),product.id);
  }
});
test('cash rounds final totals in sen using Malaysian five-sen rounding',()=>{
  assert.deepEqual(Array.from({length:10},(_,i)=>roundCash(100+i)),[100,100,100,105,105,105,105,105,110,110]);
  assert.equal(roundCash(9998),10000);
  assert.equal(format(5),'RM0.05');
});
test('all 3,000 levels across all six shops, plus 6,000 Free Play orders',()=>{
  const exact={easy:0,medium:0,hard:0,free:0};
  const ids=new Set();
  let repeated=0;
  for(const shop of shops) for(const mode of Object.keys(exact)) {
    const patterns=new Set();
    const tierCounts=[[],[],[],[],[]];
    const tierTotals=[[],[],[],[],[]];
    for(let level=1;level<=1000;level++){
      const order=generateOrder(mode,level,shop.id);
      const {lines,drawer}=order;
      const [min,max]={free:[1,3],easy:[1,3],medium:[2,5],hard:[3,10]}[mode];
      if(new Set(lines.map(line=>line.product.barcode)).size<lines.length) repeated++;
      const tier=Math.floor((level-1)/200);
      tierCounts[tier].push(lines.length);
      tierTotals[tier].push(order.total);
      assert.ok(lines.length>=min&&lines.length<=max,order.id);
      assert.ok(lines.every(line=>line.product.shops.includes(shop.id)&&Number.isSafeInteger(line.price)&&line.price>0));
      if(mode==='easy'||mode==='free') assert.ok(lines.every(line=>line.price%100===0));
      if(mode==='hard') assert.ok(order.payment.length>=2);
      assert.equal(order.total,sum(lines.map(line=>line.price)));
      assert.equal(order.payable,roundCash(order.total));
      assert.equal(sum(order.payment),order.paid);
      assert.equal(order.change,order.paid-order.payable);
      assert.ok(order.paid>=order.payable&&order.payment.every(value=>denominations.includes(value)));
      if(!order.change) exact[mode]++;
      const expected=makeChange(order.change,drawer);
      assert.ok(expected,order.id);
      assert.equal(sum(expected),order.change);
      assert.ok(expected.every(value=>drawer.includes(value)));
      if(shop.id==='mini') ids.add(order.id);
      const cart=lines.map(line=>line.product.id+':'+line.price).sort().join('/');
      patterns.add(`${cart}/${order.payment.join(',')}`);
      const replay=generateOrder(mode,level,shop.id);
      assert.deepEqual(order,replay);
      const checkout=new Checkout(order);
      for(const line of lines) assert.ok(checkout.scan(line.slot));
      assert.equal(checkout.subtotal,order.total);
      assert.ok(checkout.accept());
      for(const value of expected) assert.ok(checkout.add(value));
      assert.equal(checkout.submit(),0);
      for(const line of lines) assert.ok(checkout.pack(line.slot));
      assert.ok(checkout.finish());
    }
    assert.ok(patterns.size>=(mode==='easy'?95:mode==='free'?120:480),`${mode}/${shop.id} only has ${patterns.size} baskets`);
    if (mode==='hard'||mode==='medium'||mode==='easy') {
      assert.ok(sum(tierCounts[4])>sum(tierCounts[0]),mode);
      assert.ok(sum(tierTotals[4])>sum(tierTotals[0]),mode);
    }
  }
  assert.equal(ids.size,4000);
  assert.ok(repeated>100);
  for(const amount of Object.values(exact)) assert.ok(amount>0);
  assert.throws(()=>generateOrder('easy',1001),RangeError);
  assert.equal(generateOrder('free',25000).id,'v1-free-25000');
});
function* compositions(target, options, index=0, selected=[]) {
  if(target===0){yield selected;return;}
  if(index===options.length)return;
  const value=options[index];
  for(let n=0;n*value<=target;n++){
    yield* compositions(target-n*value,options,index+1,[...selected,...Array(n).fill(value)]);
  }
}
test('every combination for 0–200 sen and representative combinations containing each banknote',()=>{
  let combinations=0;
  for(let change=0;change<=200;change+=5) for(const solution of compositions(change,denominations)){
    const checkout=new Checkout({lines:[{}],change,drawer:denominations});
    checkout.scan(0);
    checkout.accept();
    solution.forEach(value=>assert.ok(checkout.add(value)));
    assert.equal(checkout.submit(),0);
    combinations++;
  }
  assert.equal(combinations,3274);
  for(const note of [500,1000,2000,5000,10000]) {
    const alternatives=[[note],Array(note/100).fill(100)];
    for(const solution of alternatives) {
      const checkout=new Checkout({lines:[{}],change:note,drawer:denominations});
      checkout.scan(0);
      checkout.accept();
      solution.forEach(value=>assert.ok(checkout.add(value)));
      assert.equal(checkout.submit(),0);
    }
  }
});
test('checkout rejects duplicate scans, invalid money and wrong totals; remove, undo and reset retain the order',()=>{
  const order=generateOrder('hard',11,'supermarket');
  const checkout=new Checkout(order);
  assert.equal(checkout.accept(),false);
  assert.equal(checkout.scan(-1),false);
  assert.equal(checkout.scan(0),true);
  assert.equal(checkout.scan(0),false);
  for(const line of order.lines.slice(1)) assert.ok(checkout.scan(line.slot));
  assert.equal(checkout.subtotal,order.total);
  assert.equal(checkout.accept(),true);
  assert.equal(checkout.add(1),false);
  assert.equal(checkout.add(100),true);
  assert.equal(checkout.add(100),true);
  assert.equal(checkout.add(5),true);
  checkout.remove(0);
  checkout.undo();
  assert.deepEqual(checkout.tray,[100]);
  checkout.clear();
  assert.equal(checkout.selected,0);
  if (order.change===0) checkout.add(5);
  assert.notEqual(checkout.submit(),0);
  assert.equal(checkout.stage,'change');
  assert.equal(checkout.errors.length,1);
  checkout.clear();
  makeChange(order.change,order.drawer).forEach(value=>checkout.add(value));
  assert.equal(checkout.submit(),0);
  assert.equal(checkout.submit(),null);
  for(const line of order.lines) assert.ok(checkout.pack(line.slot));
  assert.equal(checkout.pack(0),false);
  assert.equal(checkout.finish(),true);
  assert.equal(checkout.finish(),false);
});
