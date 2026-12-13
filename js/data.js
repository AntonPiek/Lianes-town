// Game data: characters, jobs, shops.
export const DEFAULT_CHARS = [
  { name: 'Liane', skin: 0, hair: 3, style: 2, shirt: 1, pants: 4, shoes: 11, outfit: 0, girl: 1 },
  { name: 'Mia', skin: 2, hair: 0, style: 1, shirt: 3, pants: 12, shoes: 0, outfit: 1, girl: 1 },
  { name: 'Sam', skin: 1, hair: 1, style: 0, shirt: 6, pants: 5, shoes: 12, outfit: 2, girl: 0 },
  { name: 'Baby Rosie', skin: 0, hair: 2, style: 3, shirt: 8, pants: 11, shoes: 1, outfit: 3, girl: 1, small: 1 },
  { name: 'Grandpa Joe', skin: 3, hair: 7, style: 0, shirt: 9, pants: 13, shoes: 12, outfit: 0, girl: 0 },
];
export const JOBS = [
  { id: 'happy', n: 'Happy Life Store Worker', at: 'Happy Life Store', hat: 'cap', hatColor: '#7a4cff', coat: '#c9a8ff', car: 'golf' },
  { id: 'fire', n: 'Firefighter', at: 'Fire Station', hat: 'helmet', hatColor: '#d32f2f', coat: '#c8a165', car: 'fire' },
  { id: 'police', n: 'Police Officer', at: 'Police', hat: 'cap', hatColor: '#1d3e8a', coat: '#1d3e8a', car: 'police' },
  { id: 'doctor', n: 'Doctor', at: 'Hospital', coat: '#ffffff', car: 'amb' },
  { id: 'swim', n: 'Swimming Coach', at: 'Pool', hat: 'cap', hatColor: '#0ea5e9', coat: '#0ea5e9' },
  { id: 'teacher', n: 'Teacher', at: 'High School', coat: '#8e6c4a', car: 'bus' },
  { id: 'daycare', n: 'Daycare Teacher', at: 'Daycare', coat: '#ffd23f' },
  { id: 'life', n: 'Lifeguard', at: 'Beach', hat: 'cap', hatColor: '#e53950', coat: '#e53950', car: 'jetski' },
  { id: 'icecream', n: 'Ice Cream Seller', at: 'Park', hat: 'cap', hatColor: '#ff9ec9', coat: '#ffffff', car: 'icecream' },
  { id: 'vet', n: 'Animal Carer', at: 'Animal Shelter', hat: 'cap', hatColor: '#ff7a3d', coat: '#1a9e4b', car: 'van' },
  { id: 'taxi', n: 'Taxi Driver', at: 'Car Place', hat: 'cap', hatColor: '#ffc400', coat: '#2a1b3d', car: 'taxi' },
];
export const SHOPS = {
  grocery: { n: 'Grocery Store', items: [['Apples', 5], ['Bread', 4], ['Milk', 3], ['Pizza', 12], ['Ice cream', 6], ['Birthday cake', 25], ['Baby bottle', 8], ['Watermelon', 9], ['Dog treats', 4], ['Cat food', 4]] },
  squishy: { n: 'Squishy Store', items: [['Unicorn squishy', 15], ['Strawberry squishy', 10], ['Cat squishy', 12], ['Rainbow cake squishy', 18], ['Giant panda squishy', 40], ['Mini squishy pack', 8], ['Glitter bunny squishy', 22], ['Avocado squishy', 11]] },
  happy: { n: 'Happy Life Store', items: [['Happy Life backpack', 30], ['Glitter pencil case', 12], ['Sparkly phone case', 20], ['Happy Life plushie', 35], ['Sticker book', 8], ['Squishy keychain', 6], ['Rainbow water bottle', 14], ['Heart sunglasses', 10]] },
  cars: { n: 'Car Place', items: [['Gold paint', 400, '#d4af37'], ['Rose gold paint', 300, '#e8a3a3'], ['Galaxy purple paint', 250, '#3b1f6e'], ['Mint glitter paint', 150, '#7fe0c0'], ['Candy red paint', 120, '#ff1744'], ['Midnight black paint', 100, '#0b0b0f']] },
};

// furniture and building pieces from the Hardware Store: [id, name, price]
export const BUILD = [
  ['sofa', 'Sofa', 120], ['armchair', 'Armchair', 60], ['bed', 'Big bed', 150], ['bunk', 'Bunk bed', 140], ['tv', 'TV', 200],
  ['dining', 'Table and chairs', 110], ['shelf', 'Bookshelf', 70], ['fridge', 'Fridge', 180], ['counter', 'Kitchen with stove', 220],
  ['wardrobe', 'Cupboard', 90], ['desk', 'Desk', 80], ['tub', 'Bath', 160], ['washer', 'Washing machine', 130], ['lamp', 'Lamp', 25],
  ['plant', 'Plant', 15], ['rug', 'Rug', 30], ['toys', 'Toys', 20], ['broom', 'Broom', 10], ['wall', 'Wall piece', 40], ['fence', 'Fence piece', 20],
];
export const RECIPES = [['Pancakes', 'pancakes'], ['Pizza', 'pizza'], ['Vegetable soup', 'soup'], ['Cupcakes', 'cupcakes'], ['Toasted sandwich', 'a toasted sandwich']];
export function housePrice(h) { return h.name.startsWith('Beach') ? 3000 : h.floors >= 4 ? 8000 : h.floors >= 2 ? 1800 : 1000; }
