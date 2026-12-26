// ---------------------------------------------------------------------------
// Royal Food Hub - Starter Data (Seed)
// This file creates the starting categories, food items and admin account.
// The items and prices below are EDITABLE SAMPLE PRICES for the project demo.
// They are not official prices of any real restaurant.
// ---------------------------------------------------------------------------
import { hashPassword } from './auth.js';

export const SETTINGS = {
  restaurantName: 'Royal Food Hub',
  gstRate: 0.16, // 16% General Sales Tax
  deliveryFee: 150, // flat delivery charge in PKR
  currency: 'PKR'
};

function cat(id, slug, name, description) {
  return { id, slug, name, description, image: `/images/${slug}.jpg` };
}

export const CATEGORIES = [
  cat('C01', 'chicken-biryani', 'Chicken Biryani', 'Slow-cooked chicken layered with fragrant basmati rice and royal spices.'),
  cat('C02', 'beef-biryani', 'Beef Biryani', 'Tender beef cooked with long-grain basmati rice and desi spices.'),
  cat('C03', 'pulao', 'Chicken Pulao', 'Light and aromatic pulao with tender chicken pieces and whole spices.'),
  cat('C04', 'pizza', 'Pizza', 'Hand-tossed dough, rich pizza sauce and generous mozzarella cheese.'),
  cat('C05', 'chicken-burger', 'Chicken Burger', 'Juicy chicken patty burgers with fresh salad and sauces.'),
  cat('C06', 'beef-burger', 'Beef Burger', 'Grilled beef patties with cheese, onion and burger sauce.'),
  cat('C07', 'zinger-burger', 'Zinger Burger', 'Crispy fried chicken fillet with spicy mayo in a toasted bun.'),
  cat('C08', 'bbq', 'BBQ', 'Charcoal grilled seekh kababs and BBQ platters served with naan.'),
  cat('C09', 'chicken-tikka', 'Chicken Tikka', 'Clay oven chicken tikka marinated in yoghurt and spices.'),
  cat('C10', 'malai-boti', 'Malai Boti', 'Creamy malai boti grilled soft, juicy and full of flavour.'),
  cat('C11', 'chinese-rice', 'Chinese Rice', 'Wok fried rice with vegetables, egg and chicken.'),
  cat('C12', 'chow-mein', 'Chow Mein', 'Stir fried noodles with fresh vegetables and chicken strips.'),
  cat('C13', 'fries', 'Fries', 'Golden crispy fries with dips and toppings.'),
  cat('C14', 'sandwiches', 'Sandwiches', 'Freshly made club and grilled sandwiches for a quick bite.'),
  cat('C15', 'cold-drinks', 'Cold Drinks', 'Chilled soft drinks and water bottles.'),
  cat('C16', 'fresh-juices', 'Fresh Juices', 'Freshly squeezed seasonal juices with no added water.'),
  cat('C17', 'desserts', 'Desserts', 'Sweet desi and bakery desserts to finish your meal.'),
  cat('C18', 'family-deals', 'Family Deals', 'Complete family feasts with savings for the whole family.')
];

// Helper that builds one food item in a short, readable way.
function food(id, name, description, categorySlug, price, extra = {}) {
  return {
    id,
    name,
    description,
    categorySlug,
    price,
    available: true,
    image: `/images/${categorySlug}.jpg`,
    isDeal: categorySlug === 'family-deals',
    ...extra
  };
}

export const FOODS = [
  // 1. Chicken Biryani
  food('F101', 'Chicken Biryani (Single)', 'One person serving of chicken biryani with raita and salad.', 'chicken-biryani', 380, { featured: true }),
  food('F102', 'Chicken Biryani (Full)', 'Full plate chicken biryani, enough for two persons.', 'chicken-biryani', 700),
  food('F103', 'Chicken Biryani (Family Pack)', 'Family pack chicken biryani with raita and two salads.', 'chicken-biryani', 1350),
  // 2. Beef Biryani
  food('F111', 'Beef Biryani (Single)', 'One person serving of beef biryani with raita.', 'beef-biryani', 450),
  food('F112', 'Beef Biryani (Full)', 'Full plate beef biryani with tender beef chunks.', 'beef-biryani', 820, { featured: true }),
  food('F113', 'Beef Biryani (Family Pack)', 'Family pack beef biryani with raita and salad.', 'beef-biryani', 1550),
  // 3. Chicken Pulao
  food('F121', 'Chicken Pulao (Single)', 'Light chicken pulao with one chicken piece.', 'pulao', 320),
  food('F122', 'Chicken Pulao (Full)', 'Full plate chicken pulao with two chicken pieces.', 'pulao', 600),
  // 4. Pizza
  food('F131', 'Chicken Fajita Pizza (Small)', 'Small chicken fajita pizza with onion, capsicum and cheese.', 'pizza', 750),
  food('F132', 'Chicken Fajita Pizza (Medium)', 'Medium chicken fajita pizza, perfect for two people.', 'pizza', 1150, { featured: true }),
  food('F133', 'Chicken Tikka Pizza (Large)', 'Large chicken tikka pizza with extra mozzarella.', 'pizza', 1750),
  // 5. Chicken Burger
  food('F141', 'Chicken Patty Burger', 'Crispy chicken patty with lettuce, mayo and ketchup.', 'chicken-burger', 350),
  food('F142', 'Double Chicken Burger', 'Two chicken patties in one bun with cheese slice.', 'chicken-burger', 520),
  // 6. Beef Burger
  food('F151', 'Beef Cheese Burger', 'Grilled beef patty with cheddar cheese and fresh salad.', 'beef-burger', 480),
  food('F152', 'Double Beef Burger', 'Double beef patties with cheese and burger sauce.', 'beef-burger', 650),
  // 7. Zinger Burger
  food('F161', 'Zinger Burger', 'Crispy fried chicken fillet with spicy mayo in a bun.', 'zinger-burger', 430, { featured: true }),
  food('F162', 'Double Zinger Burger', 'Double crispy fillet zinger burger for big appetites.', 'zinger-burger', 600),
  // 8. BBQ
  food('F171', 'Chicken Seekh Kabab (4 pcs)', 'Four charcoal grilled chicken seekh kababs with naan.', 'bbq', 480),
  food('F172', 'Beef Seekh Kabab (4 pcs)', 'Four charcoal grilled beef seekh kababs with naan.', 'bbq', 550),
  food('F173', 'BBQ Platter', 'Tikka, seekh kabab, malai boti and naan on one platter.', 'bbq', 1250, { featured: true }),
  // 9. Chicken Tikka
  food('F181', 'Chicken Leg Tikka (1 pc)', 'One piece chicken leg tikka from the clay oven.', 'chicken-tikka', 350),
  food('F182', 'Chicken Tikka (Half)', 'Half chicken tikka with mint chutney and naan.', 'chicken-tikka', 700),
  food('F183', 'Chicken Tikka (Full)', 'Full chicken tikka with naan and mint chutney.', 'chicken-tikka', 1350),
  // 10. Malai Boti
  food('F191', 'Chicken Malai Boti (Half)', 'Half portion of creamy grilled malai boti.', 'malai-boti', 650),
  food('F192', 'Chicken Malai Boti (Full)', 'Full portion of creamy grilled malai boti with naan.', 'malai-boti', 1200, { featured: true }),
  // 11. Chinese Rice
  food('F201', 'Chicken Egg Fried Rice', 'Wok fried rice with egg, chicken and vegetables.', 'chinese-rice', 450),
  food('F202', 'Chicken Manchurian Rice', 'Spicy chicken manchurian served with fried rice.', 'chinese-rice', 650),
  // 12. Chow Mein
  food('F211', 'Chicken Chow Mein', 'Stir fried noodles with chicken and fresh vegetables.', 'chow-mein', 420),
  food('F212', 'Special Chow Mein', 'Chow mein with extra chicken, egg and vegetables.', 'chow-mein', 550),
  // 13. Fries
  food('F221', 'French Fries (Regular)', 'Golden crispy french fries with ketchup.', 'fries', 220),
  food('F222', 'Masala Fries', 'Fries tossed in our special desi masala.', 'fries', 260),
  food('F223', 'Loaded Cheese Fries', 'Fries topped with cheese sauce and chicken chunks.', 'fries', 380),
  // 14. Sandwiches
  food('F231', 'Chicken Club Sandwich', 'Three layer club sandwich with chicken, egg and salad.', 'sandwiches', 450),
  food('F232', 'Grilled Cheese Sandwich', 'Toasted sandwich loaded with melted cheese.', 'sandwiches', 350),
  food('F233', 'Chicken Cheesy Sandwich', 'Grilled chicken sandwich with cheese and mayo.', 'sandwiches', 420),
  // 15. Cold Drinks
  food('F241', 'Soft Drink (Regular)', 'Chilled regular soft drink bottle.', 'cold-drinks', 100),
  food('F242', 'Soft Drink (1.5 Litre)', 'Chilled 1.5 litre soft drink bottle.', 'cold-drinks', 200),
  food('F243', 'Chilled Water Bottle', 'Small chilled mineral water bottle.', 'cold-drinks', 60),
  // 16. Fresh Juices
  food('F251', 'Fresh Orange Juice', 'Freshly squeezed orange juice without added water.', 'fresh-juices', 250),
  food('F252', 'Fresh Apple Juice', 'Fresh apple juice served chilled.', 'fresh-juices', 250),
  food('F253', 'Mint Margarita', 'Fresh mint and lemon margarita with ice.', 'fresh-juices', 220),
  // 17. Desserts
  food('F261', 'Kheer (Rice Pudding)', 'Traditional rice kheer with milk and dry fruits.', 'desserts', 220),
  food('F262', 'Gulab Jamun (2 pcs)', 'Two soft gulab jamuns in sweet syrup.', 'desserts', 180),
  food('F263', 'Chocolate Lava Cake', 'Warm chocolate cake with a melting centre.', 'desserts', 350),
  // 18. Family Deals
  food('F271', 'Family Deal 1 - Biryani + BBQ', 'Family pack biryani, 4 seekh kababs, naan, raita and 1.5 litre drink.', 'family-deals', 2500),
  food('F272', 'Family Deal 2 - Pizza + Fries + Drink', 'Large chicken tikka pizza, loaded fries and 1.5 litre drink.', 'family-deals', 2800),
  food('F273', 'Biryani Family Feast', 'Family pack biryani, chicken tikka half, naan, salad and 2 drinks.', 'family-deals', 3200)
];

export function seedDatabase() {
  return {
    settings: { ...SETTINGS },
    categories: CATEGORIES.map((c) => ({ ...c })),
    foods: FOODS.map((f) => ({ ...f })),
    customers: [],
    admins: [
      {
        id: 'A01',
        name: 'Restaurant Admin',
        email: 'admin@royalfoodhub.pk',
        passwordHash: hashPassword('admin123'),
        createdAt: new Date().toISOString()
      }
    ],
    orders: [],
    deliveries: [],
    bookings: [],
    sessions: [],
    messages: [],
    counters: { customer: 0, food: 300, order: 1000, invoice: 0, delivery: 0, booking: 0, category: 100, admin: 1 }
  };
}
