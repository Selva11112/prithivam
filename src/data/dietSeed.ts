export type DietPartnerRole = 'Me' | 'Girlfriend';
export type DayOfWeek = 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun';

export interface DietPartnerProfile {
  weightKg: number;
  proteinMultiplier: number;
  fibreTargetG: number;
  waterTargetMl: number;
  goal: string;
}

export interface DietFoodItem {
  id: string;
  name: string;
  serving: string;
  proteinG: number;
  fibreG: number;
}

export interface DietMealItem {
  id: string;
  time: string;
  label: string;
  itemsText: string;
  proteinG: number;
  fibreG: number;
}

export interface DietDayMeta {
  day: DayOfWeek;
  fullName: string;
  focus: string;
  totalProteinG: number;
  totalFibreG: number;
}

export interface RecipeAlternative {
  id: string;
  title: string;
  prepTime: string;
  proteinG: number;
  fibreG: number;
}

export interface DietRecipe {
  id: string;
  title: string;
  prepTime: string;
  proteinG: number;
  fibreG: number;
  ingredients: string[];
  steps: string[];
  alternatives: RecipeAlternative[];
}

export type GroceryCategory =
  | 'Protein-rich foods'
  | 'Fruits and vegetables'
  | 'Grains, nuts and seeds';

export interface DietGroceryItem {
  id: string;
  category: GroceryCategory;
  name: string;
  quantity: string;
  priceInr: number;
  isChecked: boolean;
}

export const DAYS_ORDER: DayOfWeek[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export const PROTEIN_MULTIPLIERS = [1.2, 1.5, 1.6, 1.8, 2.0];

export const DEFAULT_DIET_PROFILES: Record<DietPartnerRole, DietPartnerProfile> = {
  Girlfriend: {
    weightKg: 53,
    proteinMultiplier: 1.5,
    fibreTargetG: 28,
    waterTargetMl: 2500,
    goal: 'Healthy Maintenance',
  },
  Me: {
    weightKg: 70,
    proteinMultiplier: 1.5,
    fibreTargetG: 30,
    waterTargetMl: 3000,
    goal: 'Lean Strength & Maintenance',
  },
};

export const DIET_FOOD_ITEMS: DietFoodItem[] = [
  { id: 'boiled_egg', name: 'Boiled egg', serving: '1 egg', proteinG: 6.3, fibreG: 0.0 },
  { id: 'milk', name: 'Milk', serving: '200 ml', proteinG: 6.4, fibreG: 0.0 },
  { id: 'oats', name: 'Oats', serving: '40 g dry', proteinG: 5.2, fibreG: 4.0 },
  { id: 'paneer', name: 'Paneer', serving: '100 g', proteinG: 18.0, fibreG: 0.0 },
  { id: 'curd', name: 'Curd', serving: '100 g', proteinG: 3.5, fibreG: 0.0 },
  { id: 'cooked_dal', name: 'Cooked dal', serving: '100 g', proteinG: 9.0, fibreG: 6.0 },
  { id: 'cooked_chickpeas', name: 'Cooked chickpeas', serving: '100 g', proteinG: 8.9, fibreG: 7.6 },
  { id: 'soya_chunks', name: 'Soya chunks', serving: '25 g dry', proteinG: 13.0, fibreG: 3.2 },
  { id: 'roasted_chana', name: 'Roasted chana', serving: '25 g', proteinG: 5.5, fibreG: 4.3 },
  { id: 'almonds', name: 'Almonds', serving: '10 g', proteinG: 2.1, fibreG: 1.2 },
  { id: 'guava', name: 'Guava', serving: '100 g', proteinG: 2.6, fibreG: 5.4 },
  { id: 'banana', name: 'Banana', serving: '100 g', proteinG: 1.1, fibreG: 2.6 },
  { id: 'chapati', name: 'Chapati', serving: '30 g atta', proteinG: 3.6, fibreG: 3.2 },
  { id: 'cooked_rice', name: 'Cooked rice', serving: '150 g', proteinG: 4.0, fibreG: 0.6 },
  { id: 'mixed_veg', name: 'Mixed vegetables', serving: '100 g', proteinG: 2.0, fibreG: 3.0 },
  { id: 'cooked_chicken', name: 'Cooked chicken', serving: '100 g', proteinG: 31.0, fibreG: 0.0 },
];

export const EVERYDAY_TIMINGS = [
  { time: '7:30 AM', title: 'Wake up hydration', detail: '300 ml warm or room-temperature water' },
  { time: '5:30 PM', title: 'Evening hydration', detail: 'Water or unsweetened buttermilk' },
];

export const DAY_META: Record<DayOfWeek, DietDayMeta> = {
  Mon: { day: 'Mon', fullName: 'Monday', focus: 'Boiled eggs, oats & simple vegetable lunch', totalProteinG: 84.9, totalFibreG: 39.3 },
  Tue: { day: 'Tue', fullName: 'Tuesday', focus: 'Egg sandwich & chickpea salad', totalProteinG: 88.6, totalFibreG: 39.1 },
  Wed: { day: 'Wed', fullName: 'Wednesday', focus: 'South Indian breakfast & paneer lunch', totalProteinG: 88.7, totalFibreG: 34.9 },
  Thu: { day: 'Thu', fullName: 'Thursday', focus: 'Overnight oats & egg rice', totalProteinG: 83.2, totalFibreG: 42.1 },
  Fri: { day: 'Fri', fullName: 'Friday', focus: 'Paneer sandwich & vegetable dal rice', totalProteinG: 91.0, totalFibreG: 36.4 },
  Sat: { day: 'Sat', fullName: 'Saturday', focus: 'Egg dosa & chickpea salad', totalProteinG: 92.3, totalFibreG: 32.9 },
  Sun: { day: 'Sun', fullName: 'Sunday', focus: 'Relaxed weekend meals', totalProteinG: 97.0, totalFibreG: 32.8 },
};

export const GIRLFRIEND_WEEKLY_PLAN: Record<DayOfWeek, DietMealItem[]> = {
  Mon: [
    { id: 'mon_1', time: '8:30 AM', label: 'Breakfast', itemsText: '2 boiled eggs (100 g), oats 40 g, milk 200 ml, chia seeds 5 g', proteinG: 25.5, fibreG: 5.7 },
    { id: 'mon_2', time: '11:00 AM', label: 'Mid-Morning', itemsText: 'Guava 100 g, almonds 10 g', proteinG: 4.7, fibreG: 6.7 },
    { id: 'mon_3', time: '1:00 PM', label: 'Lunch', itemsText: 'Rice 150 g, dal 150 g, mixed vegetables 100 g, curd 100 g', proteinG: 23.0, fibreG: 15.6 },
    { id: 'mon_4', time: '4:00 PM', label: 'Evening Snack', itemsText: 'Roasted chana 25 g', proteinG: 5.5, fibreG: 4.3 },
    { id: 'mon_5', time: '7:30 PM', label: 'Dinner', itemsText: '2 chapatis (60 g atta), paneer 75 g, cucumber 100 g', proteinG: 21.4, fibreG: 7.0 },
    { id: 'mon_6', time: '10:00 PM', label: 'Bedtime', itemsText: 'Milk 150 ml', proteinG: 4.8, fibreG: 0.0 },
  ],
  Tue: [
    { id: 'tue_1', time: '8:30 AM', label: 'Breakfast', itemsText: '2 boiled eggs, whole wheat bread 60 g, milk 200 ml, tomato 50 g', proteinG: 25.4, fibreG: 4.5 },
    { id: 'tue_2', time: '11:00 AM', label: 'Mid-Morning', itemsText: 'Apple 150 g, peanuts 15 g', proteinG: 4.3, fibreG: 4.9 },
    { id: 'tue_3', time: '1:00 PM', label: 'Lunch', itemsText: 'Boiled chickpeas 100 g, rice 150 g, cucumber 100 g, carrot 50 g, curd 100 g', proteinG: 17.5, fibreG: 10.1 },
    { id: 'tue_4', time: '4:00 PM', label: 'Evening Snack', itemsText: 'Roasted chana 30 g', proteinG: 6.6, fibreG: 5.1 },
    { id: 'tue_5', time: '7:30 PM', label: 'Dinner', itemsText: 'Soya chunks 40 g (dry), 2 chapatis (60 g atta), vegetables 100 g', proteinG: 30.0, fibreG: 14.5 },
    { id: 'tue_6', time: '10:00 PM', label: 'Bedtime', itemsText: 'Milk 150 ml', proteinG: 4.8, fibreG: 0.0 },
  ],
  Wed: [
    { id: 'wed_1', time: '8:30 AM', label: 'Breakfast', itemsText: '3 idlis (150 g), sambar 150 g, 2 boiled eggs', proteinG: 24.6, fibreG: 6.0 },
    { id: 'wed_2', time: '11:00 AM', label: 'Mid-Morning', itemsText: 'Orange 150 g, almonds 15 g', proteinG: 4.5, fibreG: 5.5 },
    { id: 'wed_3', time: '1:00 PM', label: 'Lunch', itemsText: '2 chapatis (60 g atta), paneer 100 g, carrot 50 g, cucumber 50 g', proteinG: 26.0, fibreG: 8.2 },
    { id: 'wed_4', time: '4:00 PM', label: 'Evening Snack', itemsText: 'Curd 150 g, pumpkin seeds 10 g', proteinG: 8.3, fibreG: 0.6 },
    { id: 'wed_5', time: '7:30 PM', label: 'Dinner', itemsText: 'Rice 150 g, dal 150 g, spinach 100 g', proteinG: 20.5, fibreG: 14.6 },
    { id: 'wed_6', time: '10:00 PM', label: 'Bedtime', itemsText: 'Milk 150 ml', proteinG: 4.8, fibreG: 0.0 },
  ],
  Thu: [
    { id: 'thu_1', time: '8:30 AM', label: 'Breakfast', itemsText: 'Oats 40 g, milk 200 ml, banana 100 g, chia seeds 5 g, 2 boiled eggs', proteinG: 26.6, fibreG: 8.3 },
    { id: 'thu_2', time: '11:00 AM', label: 'Mid-Morning', itemsText: 'Papaya 150 g, peanuts 15 g', proteinG: 4.6, fibreG: 3.9 },
    { id: 'thu_3', time: '1:00 PM', label: 'Lunch', itemsText: 'Rice 150 g, 2 boiled eggs, beans 100 g, curd 100 g', proteinG: 22.0, fibreG: 4.6 },
    { id: 'thu_4', time: '4:00 PM', label: 'Evening Snack', itemsText: 'Roasted chana 25 g', proteinG: 5.5, fibreG: 4.3 },
    { id: 'thu_5', time: '7:30 PM', label: 'Dinner', itemsText: '2 chapatis (60 g atta), boiled green gram 150 g, vegetables 100 g', proteinG: 19.7, fibreG: 21.0 },
    { id: 'thu_6', time: '10:00 PM', label: 'Bedtime', itemsText: 'Milk 150 ml', proteinG: 4.8, fibreG: 0.0 },
  ],
  Fri: [
    { id: 'fri_1', time: '8:30 AM', label: 'Breakfast', itemsText: 'Whole wheat bread 60 g, paneer 75 g, tomato 50 g, milk 200 ml', proteinG: 26.3, fibreG: 4.5 },
    { id: 'fri_2', time: '11:00 AM', label: 'Mid-Morning', itemsText: 'Apple 150 g, almonds 10 g', proteinG: 2.5, fibreG: 4.9 },
    { id: 'fri_3', time: '1:00 PM', label: 'Lunch', itemsText: 'Rice 150 g, dal 150 g, beetroot 100 g, curd 100 g', proteinG: 22.6, fibreG: 14.5 },
    { id: 'fri_4', time: '4:00 PM', label: 'Evening Snack', itemsText: '2 boiled eggs', proteinG: 12.6, fibreG: 0.0 },
    { id: 'fri_5', time: '7:30 PM', label: 'Dinner', itemsText: '2 chapatis (60 g atta), soya chunks 25 g (dry), vegetables 100 g', proteinG: 22.2, fibreG: 12.5 },
    { id: 'fri_6', time: '10:00 PM', label: 'Bedtime', itemsText: 'Milk 150 ml', proteinG: 4.8, fibreG: 0.0 },
  ],
  Sat: [
    { id: 'sat_1', time: '8:30 AM', label: 'Breakfast', itemsText: '2 dosas (150 g), 2 eggs, sambar 150 g', proteinG: 25.0, fibreG: 5.5 },
    { id: 'sat_2', time: '11:00 AM', label: 'Mid-Morning', itemsText: 'Guava 100 g, pumpkin seeds 10 g', proteinG: 5.6, fibreG: 6.0 },
    { id: 'sat_3', time: '1:00 PM', label: 'Lunch', itemsText: 'Boiled chickpeas 100 g, 2 chapatis (60 g atta), vegetables 100 g, curd 100 g', proteinG: 21.6, fibreG: 17.0 },
    { id: 'sat_4', time: '4:00 PM', label: 'Evening Snack', itemsText: 'Milk 200 ml, peanuts 15 g', proteinG: 10.3, fibreG: 1.3 },
    { id: 'sat_5', time: '7:30 PM', label: 'Dinner', itemsText: 'Rice 150 g, paneer 100 g, spinach 100 g', proteinG: 25.0, fibreG: 3.1 },
    { id: 'sat_6', time: '10:00 PM', label: 'Bedtime', itemsText: 'Milk 150 ml', proteinG: 4.8, fibreG: 0.0 },
  ],
  Sun: [
    { id: 'sun_1', time: '8:30 AM', label: 'Breakfast', itemsText: '2-egg omelette, oats 40 g, milk 200 ml', proteinG: 24.2, fibreG: 4.0 },
    { id: 'sun_2', time: '11:00 AM', label: 'Mid-Morning', itemsText: 'Banana 100 g, almonds 15 g', proteinG: 4.3, fibreG: 4.5 },
    { id: 'sun_3', time: '1:00 PM', label: 'Lunch', itemsText: 'Rice 150 g, cooked boneless chicken 100 g, vegetables 150 g, curd 100 g', proteinG: 41.5, fibreG: 5.1 },
    { id: 'sun_4', time: '4:00 PM', label: 'Evening Snack', itemsText: 'Roasted chana 25 g', proteinG: 5.5, fibreG: 4.3 },
    { id: 'sun_5', time: '7:30 PM', label: 'Dinner', itemsText: '2 chapatis (60 g atta), dal 100 g, cucumber 100 g', proteinG: 16.7, fibreG: 14.9 },
    { id: 'sun_6', time: '10:00 PM', label: 'Bedtime', itemsText: 'Milk 150 ml', proteinG: 4.8, fibreG: 0.0 },
  ],
};

export const ME_DEFAULT_WEEKLY_PLAN: Record<DayOfWeek, DietMealItem[]> = Object.fromEntries(
  DAYS_ORDER.map((day) => [
    day,
    GIRLFRIEND_WEEKLY_PLAN[day].map((m) => ({
      ...m,
      id: `me_${m.id}`,
      proteinG: Number((m.proteinG * 1.2).toFixed(1)),
    })),
  ])
) as Record<DayOfWeek, DietMealItem[]>;

export const DIET_RECIPES: DietRecipe[] = [
  {
    id: 'overnight_oats',
    title: 'Overnight Oats',
    prepTime: '3 min',
    proteinG: 14.0,
    fibreG: 8.3,
    ingredients: ['Oats 40 g', 'Milk 200 ml', 'Chia seeds 5 g', 'Banana 100 g (sliced)'],
    steps: [
      'Combine oats, milk, and chia seeds in a glass jar.',
      'Stir well and refrigerate overnight.',
      'Top with sliced banana right before eating.',
    ],
    alternatives: [
      { id: 'alt_oo_1', title: 'Besan chilla (2)', prepTime: '10 min', proteinG: 13.5, fibreG: 6.2 },
      { id: 'alt_oo_2', title: 'Oats + curd bowl', prepTime: '3 min', proteinG: 12.0, fibreG: 5.5 },
      { id: 'alt_oo_3', title: 'Boiled egg + whole wheat toast', prepTime: '6 min', proteinG: 15.2, fibreG: 4.0 },
    ],
  },
  {
    id: 'boiled_egg_sandwich',
    title: 'Boiled Egg Sandwich',
    prepTime: '5 min',
    proteinG: 19.0,
    fibreG: 4.5,
    ingredients: ['2 boiled eggs', 'Whole wheat bread 60 g (2 slices)', 'Tomato 50 g', 'Black pepper & salt'],
    steps: [
      'Slice boiled eggs and tomato evenly.',
      'Layer onto whole wheat bread with a pinch of pepper.',
      'Toast lightly if desired and pack in foil.',
    ],
    alternatives: [
      { id: 'alt_es_1', title: 'Paneer bhurji toast', prepTime: '10 min', proteinG: 18.5, fibreG: 4.2 },
      { id: 'alt_es_2', title: 'Egg omelette wrap (chapati)', prepTime: '7 min', proteinG: 17.5, fibreG: 3.5 },
      { id: 'alt_es_3', title: 'Moong dal chilla + curd', prepTime: '12 min', proteinG: 18.0, fibreG: 5.8 },
    ],
  },
  {
    id: 'chickpea_salad',
    title: 'Chickpea Salad',
    prepTime: '5 min',
    proteinG: 10.0,
    fibreG: 9.5,
    ingredients: ['Boiled chickpeas 100 g', 'Cucumber 100 g', 'Carrot 50 g', 'Lemon juice & chaat masala'],
    steps: [
      'Dice cucumber and grate carrot into a lunch box.',
      'Toss in boiled chickpeas.',
      'Squeeze fresh lemon juice to boost plant-iron absorption.',
    ],
    alternatives: [
      { id: 'alt_cs_1', title: 'Sprouted green gram salad', prepTime: '5 min', proteinG: 11.2, fibreG: 8.8 },
      { id: 'alt_cs_2', title: 'Black chana chaat', prepTime: '5 min', proteinG: 10.5, fibreG: 9.0 },
      { id: 'alt_cs_3', title: 'Boiled egg + cucumber bowl', prepTime: '4 min', proteinG: 13.0, fibreG: 2.0 },
    ],
  },
  {
    id: 'paneer_bhurji',
    title: 'Paneer Bhurji',
    prepTime: '10 min',
    proteinG: 19.0,
    fibreG: 1.2,
    ingredients: ['Paneer 100 g (crumbled)', 'Onion & tomato 50 g', 'Turmeric, cumin & 1 tsp oil'],
    steps: [
      'Saute chopped onion and tomato in 1 tsp oil for 3 minutes.',
      'Add crumbled paneer, turmeric, and salt.',
      'Stir on medium heat for 4–5 minutes until soft.',
    ],
    alternatives: [
      { id: 'alt_pb_1', title: 'Egg bhurji (3 eggs)', prepTime: '8 min', proteinG: 19.0, fibreG: 1.0 },
      { id: 'alt_pb_2', title: 'Tofu stir-fry (120 g)', prepTime: '10 min', proteinG: 18.0, fibreG: 2.5 },
      { id: 'alt_pb_3', title: 'Soya keema dry', prepTime: '12 min', proteinG: 21.0, fibreG: 4.5 },
    ],
  },
  {
    id: 'soya_stir_fry',
    title: 'Soya Chunks Stir-Fry',
    prepTime: '15 min',
    proteinG: 23.0,
    fibreG: 8.0,
    ingredients: ['Soya chunks 40 g dry', 'Mixed vegetables 100 g', 'Garlic, soy sauce / spices'],
    steps: [
      'Boil soya chunks in salted water for 5 min, then squeeze dry.',
      'Stir-fry vegetables and garlic on high heat for 4 minutes.',
      'Toss in soya chunks and spices for 3 minutes.',
    ],
    alternatives: [
      { id: 'alt_ss_1', title: 'Grilled paneer cubes (100 g)', prepTime: '10 min', proteinG: 18.5, fibreG: 2.0 },
      { id: 'alt_ss_2', title: 'Shredded chicken sauté (100 g)', prepTime: '12 min', proteinG: 29.0, fibreG: 1.5 },
      { id: 'alt_ss_3', title: 'Masala rajma/chickpea bowl', prepTime: '10 min', proteinG: 16.0, fibreG: 11.0 },
    ],
  },
  {
    id: 'office_protein_snack',
    title: 'Office Protein Snack',
    prepTime: '1 min',
    proteinG: 9.4,
    fibreG: 5.6,
    ingredients: ['Roasted chana 25 g', 'Almonds 10 g', 'Pumpkin seeds 5 g'],
    steps: [
      'Portion into a small reusable snack pouch or zip container.',
      'Keep at your office desk for the 4:00 PM energy dip.',
    ],
    alternatives: [
      { id: 'alt_os_1', title: '100 g curd + 10 g pumpkin seeds', prepTime: '1 min', proteinG: 6.8, fibreG: 0.6 },
      { id: 'alt_os_2', title: '2 boiled eggs', prepTime: '2 min', proteinG: 12.6, fibreG: 0.0 },
      { id: 'alt_os_3', title: 'Handful peanuts + 1 guava', prepTime: '1 min', proteinG: 7.5, fibreG: 7.0 },
    ],
  },
];

export const MEAL_PREP_ROUTINE = [
  { window: 'Previous night (10 min)', task: 'Soak overnight oats, boil chickpeas/green gram, and chop cucumber & carrot for lunch boxes.' },
  { window: 'Morning (15–20 min)', task: 'Boil 2 eggs while preparing tea/coffee, assemble sandwich or pack idli/dosa & fruit box.' },
  { window: 'After office (15 min)', task: 'Quick paneer bhurji or soya stir-fry with 2 chapatis or steamed rice & spinach.' },
];

export const DIET_GROCERY_SEED: DietGroceryItem[] = [
  // Protein-rich foods (10)
  { id: 'g_eggs', category: 'Protein-rich foods', name: 'Eggs', quantity: '18 pcs', priceInr: 130, isChecked: false },
  { id: 'g_milk', category: 'Protein-rich foods', name: 'Milk', quantity: '2.5 L', priceInr: 160, isChecked: false },
  { id: 'g_paneer', category: 'Protein-rich foods', name: 'Paneer', quantity: '350–400 g', priceInr: 170, isChecked: false },
  { id: 'g_curd', category: 'Protein-rich foods', name: 'Curd', quantity: '700–800 g', priceInr: 65, isChecked: false },
  { id: 'g_soya', category: 'Protein-rich foods', name: 'Soya chunks', quantity: '100 g', priceInr: 25, isChecked: false },
  { id: 'g_chana', category: 'Protein-rich foods', name: 'Roasted chana', quantity: '150 g', priceInr: 35, isChecked: false },
  { id: 'g_dal', category: 'Protein-rich foods', name: 'Dal', quantity: '250 g dry', priceInr: 45, isChecked: false },
  { id: 'g_chickpeas', category: 'Protein-rich foods', name: 'Chickpeas', quantity: '100 g dry', priceInr: 20, isChecked: false },
  { id: 'g_green_gram', category: 'Protein-rich foods', name: 'Green gram', quantity: '100 g dry', priceInr: 20, isChecked: false },
  { id: 'g_chicken', category: 'Protein-rich foods', name: 'Chicken', quantity: '150 g raw', priceInr: 50, isChecked: false },

  // Fruits and vegetables (10)
  { id: 'g_bananas', category: 'Fruits and vegetables', name: 'Bananas', quantity: '2–3 pcs', priceInr: 20, isChecked: false },
  { id: 'g_apples', category: 'Fruits and vegetables', name: 'Apples', quantity: '2 pcs', priceInr: 50, isChecked: false },
  { id: 'g_guava', category: 'Fruits and vegetables', name: 'Guava', quantity: '2 pcs', priceInr: 30, isChecked: false },
  { id: 'g_orange', category: 'Fruits and vegetables', name: 'Orange', quantity: '1–2 pcs', priceInr: 25, isChecked: false },
  { id: 'g_papaya', category: 'Fruits and vegetables', name: 'Papaya', quantity: '200 g', priceInr: 20, isChecked: false },
  { id: 'g_mixed_veg', category: 'Fruits and vegetables', name: 'Mixed vegetables', quantity: '1 kg', priceInr: 80, isChecked: false },
  { id: 'g_cucumber', category: 'Fruits and vegetables', name: 'Cucumber', quantity: '500 g', priceInr: 25, isChecked: false },
  { id: 'g_carrot', category: 'Fruits and vegetables', name: 'Carrot', quantity: '250 g', priceInr: 20, isChecked: false },
  { id: 'g_spinach', category: 'Fruits and vegetables', name: 'Spinach', quantity: '300 g', priceInr: 30, isChecked: false },
  { id: 'g_aromatics', category: 'Fruits and vegetables', name: 'Onion / tomato / lemon', quantity: '500 g assorted', priceInr: 40, isChecked: false },

  // Grains, nuts and seeds (9)
  { id: 'g_oats', category: 'Grains, nuts and seeds', name: 'Oats', quantity: '200 g', priceInr: 45, isChecked: false },
  { id: 'g_bread', category: 'Grains, nuts and seeds', name: 'Whole wheat bread', quantity: '1 small pack', priceInr: 45, isChecked: false },
  { id: 'g_rice', category: 'Grains, nuts and seeds', name: 'Rice', quantity: '500 g dry', priceInr: 35, isChecked: false },
  { id: 'g_atta', category: 'Grains, nuts and seeds', name: 'Wheat flour', quantity: '500 g', priceInr: 30, isChecked: false },
  { id: 'g_batter', category: 'Grains, nuts and seeds', name: 'Idli/dosa batter', quantity: '500 g', priceInr: 45, isChecked: false },
  { id: 'g_almonds', category: 'Grains, nuts and seeds', name: 'Almonds', quantity: '100 g', priceInr: 90, isChecked: false },
  { id: 'g_peanuts', category: 'Grains, nuts and seeds', name: 'Peanuts', quantity: '100 g', priceInr: 20, isChecked: false },
  { id: 'g_chia', category: 'Grains, nuts and seeds', name: 'Chia seeds', quantity: '50 g', priceInr: 45, isChecked: false },
  { id: 'g_pumpkin', category: 'Grains, nuts and seeds', name: 'Pumpkin seeds', quantity: '50 g', priceInr: 45, isChecked: false },
];

export const DAILY_NUTRIENT_TARGETS = [
  { nutrient: 'Protein', target: '80–90 g', note: '~1.5 g/kg body weight' },
  { nutrient: 'Fibre', target: '25–30 g', note: 'Gut & satiety support' },
  { nutrient: 'Healthy fats', target: '45–65 g', note: 'Nuts, seeds, eggs & dairy' },
  { nutrient: 'Calcium', target: '1,000 mg', note: 'Milk, curd & paneer' },
  { nutrient: 'Iron', target: '18 mg', note: 'Pair with Vitamin C' },
  { nutrient: 'Vitamin C', target: '75 mg', note: 'Guava, orange & lemon' },
  { nutrient: 'Water', target: '2–2.5 L', note: 'Steady throughout day' },
];

export const KEY_NUTRIENTS = [
  { name: 'Iron', foods: 'Spinach, chickpeas, dal, roasted chana, green gram', benefit: 'Oxygen transport & steady energy' },
  { name: 'Calcium', foods: 'Milk, curd, paneer, chia seeds, almonds', benefit: 'Bone density & muscle function' },
  { name: 'Vitamin C', foods: 'Guava, orange, lemon juice, tomato', benefit: 'Immunity & 3x plant-iron absorption' },
  { name: 'Omega-3 ALA', foods: 'Chia seeds, almonds, peanuts', benefit: 'Heart, brain & skin glow' },
  { name: 'Vitamin B12', foods: 'Eggs, milk, curd, paneer, chicken', benefit: 'Nerve health & red blood cells' },
  { name: 'Magnesium', foods: 'Pumpkin seeds, almonds, oats, spinach', benefit: 'Sleep quality & recovery' },
  { name: 'Folate', foods: 'Spinach, chickpeas, green gram, beetroot', benefit: 'Cell renewal & vitality' },
];
