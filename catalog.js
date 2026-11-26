// Artwork sizes, packaging labels and shelf prices belong to the shared catalogue.
const stock = [
  ['milk','Fresh milk','Susu segar','SUSU',409,'carton','#78bee8','mini supermarket'],
  ['bread','White bread','Roti putih','ROTI',325,'bread','#f9ac54','mini bakery supermarket'],
  ['eggs','Eggs','Telur','TELUR',788,'eggs','#d3a07a','mini supermarket'],
  ['rice','Fragrant rice','Beras wangi','BERAS',1249,'sack','#fb915f','mini supermarket'],
  ['noodles','Curry noodles','Mi kari','MI KARI',197,'pouch','#fdd14d','mini supermarket'],
  ['biscuits','Butter biscuits','Biskut mentega','BISKUT',383,'box','#f4bc54','mini bakery supermarket'],
  ['chocolate','Milk chocolate','Coklat susu','COKLAT',487,'bar','#ab7ac7','mini bakery supermarket'],
  ['cereal','Corn flakes','Emping jagung','JAGUNG',1048,'box','#fc995f','supermarket'],
  ['water','Mineral water','Air mineral','AIR',129,'bottle','#78c7e7','mini supermarket'],
  ['juice','Orange juice','Jus oren','JUS OREN',346,'carton','#ffa549','mini fruit supermarket'],
  ['oil','Cooking oil','Minyak masak','MINYAK',859,'oil','#ffd452','mini supermarket'],
  ['sardines','Sardines','Sardin','SARDIN',597,'can','#fa8267','mini supermarket'],
  ['apple','Red apple','Epal merah','EPAL',151,'apple','#ef6660','mini fruit supermarket'],
  ['banana','Bananas','Pisang','PISANG',376,'banana','#f9d24f','mini fruit supermarket'],
  ['orange','Orange','Oren','OREN',223,'citrus','#ff9f49','mini fruit supermarket'],
  ['carrot','Carrots','Lobak merah','LOBAK',266,'carrot','#f89038','fruit supermarket'],
  ['lettuce','Lettuce','Selada','SELADA',347,'leaf','#8bc15c','fruit supermarket'],
  ['yogurt','Strawberry yogurt','Yogurt strawberi','YOGURT',286,'cup','#f88da0','mini ice supermarket'],
  ['cheese','Sliced cheese','Keju keping','KEJU',687,'bar','#f9c264','mini supermarket'],
  ['vanilla','Vanilla ice cream','Aiskrim vanila','VANILA',656,'tub','#ffe39c','mini ice supermarket'],
  ['chips','Potato chips','Kerepek kentang','KEREPEK',372,'pouch','#70b787','mini supermarket'],
  ['soy','Soy milk','Susu soya','SOYA',296,'carton','#8ccdb4','mini supermarket'],
  ['coconut','Coconut milk','Santan','SANTAN',267,'carton','#93c46f','mini supermarket'],
  ['tea','Jasmine tea','Teh melur','TEH',174,'bottle','#78bd86','mini supermarket'],
  ['lychee','Lychee drink','Minuman laici','LAICI',219,'can','#f1a4bc','mini supermarket'],
  ['coffee','Iced coffee','Kopi ais','KOPI',358,'bottle','#b38a73','mini supermarket'],
  ['beans','Baked beans','Kacang panggang','KACANG',425,'can','#7ecac4','supermarket'],
  ['corn','Sweet corn','Jagung manis','JAGUNG',392,'can','#f3d45c','supermarket'],
  ['flour','Wheat flour','Tepung gandum','TEPUNG',471,'sack','#9cc4ea','bakery supermarket'],
  ['sugar','Cane sugar','Gula tebu','GULA',323,'sack','#daace2','bakery supermarket'],
  ['crackers','Rice crackers','Biskut beras','KEROPOK',284,'pouch','#facb65','mini bakery supermarket'],
  ['roll','Pandan bun','Roti pandan','PANDAN',239,'bread','#9ccd82','bakery supermarket'],
  ['muffin','Blueberry muffin','Mufin beri biru','MUFIN',352,'muffin','#aa8dc7','bakery supermarket'],
  ['croissant','Butter croissant','Kroisan mentega','KROISAN',418,'croissant','#edaa59','bakery supermarket'],
  ['cookies','Chocolate cookies','Biskut coklat','COOKIES',529,'box','#ba8b77','bakery supermarket'],
  ['cake','Pandan cake','Kek pandan','KEK',836,'cake','#97c470','bakery supermarket'],
  ['wafer','Strawberry wafers','Wafer strawberi','WAFER',317,'bar','#f19fb8','bakery ice supermarket'],
  ['honey','Flower honey','Madu bunga','MADU',1194,'jar','#e6a348','bakery supermarket'],
  ['jam','Pineapple jam','Jem nanas','JEM',579,'jar','#fbba56','bakery fruit supermarket'],
  ['melon','Watermelon','Tembikai','TEMBIKAI',489,'melon','#f77777','fruit supermarket'],
  ['mango','Mango','Mangga','MANGGA',367,'mango','#f6bd48','fruit ice supermarket'],
  ['pear','Pear','Pir','PIR',314,'pear','#afcb5f','fruit supermarket'],
  ['lime','Lime','Limau nipis','LIMAU',116,'citrus','#8ec455','fruit supermarket'],
  ['grapes','Purple grapes','Anggur ungu','ANGGUR',689,'grapes','#a883c3','fruit supermarket'],
  ['dragon','Dragon fruit','Buah naga','BUAH NAGA',532,'dragon','#e875a6','fruit supermarket'],
  ['pineapple','Pineapple','Nanas','NANAS',691,'pineapple','#e7bb51','fruit supermarket'],
  ['tomato','Tomatoes','Tomato','TOMATO',259,'tomato','#ed735c','fruit supermarket'],
  ['cucumber','Cucumber','Timun','TIMUN',194,'cucumber','#72ab56','fruit supermarket'],
  ['chocice','Chocolate ice cream','Aiskrim coklat','COKLAT',745,'tub','#c79780','ice supermarket'],
  ['berryice','Strawberry ice cream','Aiskrim strawberi','STRAWBERI',669,'tub','#f49db8','ice supermarket'],
  ['pandanice','Pandan ice cream','Aiskrim pandan','PANDAN',673,'tub','#a1cf87','ice supermarket'],
  ['pop','Orange ice pop','Aiskrim batang oren','OREN',185,'pop','#faa45c','ice supermarket'],
  ['cone','Waffle cone','Kon wafel','KON WAFEL',426,'cone','#f5abc1','ice supermarket'],
  ['sandwich','Ice cream sandwich','Sandwic aiskrim','SANDWIC',368,'sandwich','#c78d65','ice supermarket'],
  ['bear','Teddy bear','Beruang mainan','BERUANG',1789,'bear','#d6a06d','toy'],
  ['blocks','Building blocks','Blok binaan','BLOK',1296,'blocks','#72bdca','toy'],
  ['ball','Toy ball','Bola mainan','BOLA',549,'ball','#f487a8','toy'],
  ['car','Toy car','Kereta mainan','KERETA',876,'car','#ed8070','toy'],
  ['duck','Rubber duck','Itik mainan','ITIK',623,'duck','#f5cb58','toy'],
  ['kite','Rainbow kite','Layang-layang','LAYANG',917,'kite','#ac93d4','toy'],
  ['puzzle','Animal puzzle','Puzel haiwan','PUZEL',1493,'box','#9cd2aa','toy'],
  ['train','Toy train','Kereta api mainan','KERETA API',1647,'train','#7abeca','toy'],
  ['doll','Rag doll','Anak patung','PATUNG',1285,'doll','#f28da9','toy'],
  ['drum','Little drum','Dram kecil','DRAM',1130,'drum','#e2836f','toy'],
];

function barcode(index) {
  const digits = `2906017${String(index + 1).padStart(5, '0')}`;
  const sum = [...digits].reduce((total, digit, i) => total + Number(digit) * (i % 2 ? 3 : 1), 0);
  return digits + (10 - sum % 10) % 10;
}

export const products = stock.map(([id, en, ms, label, price, shape, colour, shops], index) => ({
  id, en, ms, label, price, shape, colour, shops: shops.split(' '), barcode: barcode(index)
}));

export const shops = [
  {id:'mini', en:'Mini Market', ms:'Pasar Mini', colour:'#7ab595', wall:'#f1e3cf', stars:0},
  {id:'bakery', en:'Bakery', ms:'Kedai Roti', colour:'#cc9967', wall:'#f9e3c3', stars:3},
  {id:'ice', en:'Ice Cream Shop', ms:'Kedai Aiskrim', colour:'#ba9ad6', wall:'#f4ddeb', stars:6},
  {id:'fruit', en:'Fruit Shop', ms:'Kedai Buah', colour:'#98b66c', wall:'#f0e8c6', stars:9},
  {id:'toy', en:'Toy Shop', ms:'Kedai Mainan', colour:'#6caec5', wall:'#f5e1c8', stars:12},
  {id:'supermarket', en:'Supermarket', ms:'Pasar Raya', colour:'#da9588', wall:'#f5e0cc', stars:15}
];

export const people = [
  {id:'maya', name:'Maya', skin:'#c48359', hair:'#533332', shirt:'#e9a1a5', scarf:'#b26982', style:'hijab'},
  {id:'afiq', name:'Afiq', skin:'#d99464', hair:'#3d3335', shirt:'#73b5a2', style:'crop'},
  {id:'mei', name:'Mei', skin:'#efb78f', hair:'#493338', shirt:'#edaf62', style:'buns'},
  {id:'dev', name:'Dev', skin:'#97573f', hair:'#332e34', shirt:'#8b9ccf', style:'curls'},
  {id:'nina', name:'Nina', skin:'#ecab80', hair:'#754337', shirt:'#ef9c88', style:'bob'},
  {id:'iman', name:'Iman', skin:'#a96951', hair:'#44393a', shirt:'#f1bc68', scarf:'#77a990', style:'hijab'},
  {id:'jo', name:'Jo', skin:'#e8a373', hair:'#674840', shirt:'#87b4ce', style:'crop'},
  {id:'sara', name:'Sara', skin:'#c98b68', hair:'#423339', shirt:'#b899cd', style:'buns'}
];
