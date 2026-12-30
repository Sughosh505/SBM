import type { Targets } from './types';

/** The food guide. Facts about servings, in our own words. */
export type GuideId = 'protein' | 'fiber' | 'starch' | 'milk' | 'fun' | 'water' | 'drinks';

export interface Portion {
  food: string;
  amount: string;
  weight?: string;
}
export interface Guide {
  id: GuideId;
  name: string;
  /** What the list below it means. */
  lead: string;
  portions: Portion[];
  tips: string[];
}

export const GUIDES: readonly Guide[] = [
  {
    id: 'protein',
    name: 'Protein',
    lead: 'One serving is any one of these, cooked.',
    portions: [
      { food: 'Low fat paneer', amount: '½ cup', weight: '100 g' },
      { food: 'Tofu', amount: '½ cup', weight: '100 g' },
      { food: 'Soya chunks', amount: '½ cup', weight: '100 g' },
      { food: 'Tempeh', amount: '½ cup', weight: '100 g' },
      { food: 'Greek yogurt', amount: '1 cup', weight: '200 g' },
      { food: 'High protein milk', amount: '1 cup', weight: '250 ml' },
      { food: 'Protein powder', amount: '1 scoop', weight: '30 g' },
    ],
    tips: [
      'Pick paneer that is low in fat and high in protein.',
      'Grill, sauté, air fry or curry it lightly. Deep fry it rarely.',
      'Greek yogurt has more protein than curd. A sweet one also counts as some fun food.',
      'Powder helps on a busy day, but it does not replace a meal.',
      'Dal, rajma and chole count as starch here.',
    ],
  },
  {
    id: 'fiber',
    name: 'Fiber',
    lead: 'One serving is any one of these.',
    portions: [
      { food: 'Cooked vegetables', amount: '1 cup', weight: '150 g' },
      { food: 'Raw vegetables or salad', amount: '2 cups' },
      { food: 'Whole fruit', amount: '1 medium' },
      { food: 'Cut fruit', amount: '1 cup' },
    ],
    tips: [
      'Leafy greens, gourds, beans, cabbage, cauliflower, broccoli, carrot, cucumber, brinjal, okra and capsicum all count.',
      'Potato, sweet potato, yam, tapioca, arbi, raw banana and corn count as starch.',
      'Sabzi, poriyal, thoran and stir fries count when they are not very oily or creamy.',
      'Eat the fruit whole. Juice leaves most of the fiber behind.',
    ],
  },
  {
    id: 'starch',
    name: 'Starch',
    lead: 'One serving is any one of these, cooked.',
    portions: [
      { food: 'Rice', amount: '¾ cup', weight: '125 g' },
      { food: 'Roti', amount: '1½ regular' },
      { food: 'Bread', amount: '2 small slices' },
      { food: 'Idli', amount: '2 medium' },
      { food: 'Dosa', amount: '1½ regular' },
      { food: 'Adai or pesarattu', amount: '1 medium' },
      { food: 'Upma or poha', amount: '¾ cup', weight: '150 g' },
      { food: 'Pongal', amount: '¾ cup', weight: '100 g' },
      { food: 'Vermicelli', amount: '¾ cup', weight: '125 g' },
      { food: 'Oats', amount: '¾ cup', weight: '200 g' },
      { food: 'Quinoa or couscous', amount: '¾ cup', weight: '150 g' },
      { food: 'Dal', amount: '¾ cup', weight: '150 g' },
      { food: 'Rajma, chole or sprouts', amount: '¾ cup', weight: '125 g' },
      { food: 'Potato', amount: '1 medium', weight: '125 g' },
      { food: 'Sweet potato', amount: '1 medium', weight: '150 g' },
      { food: 'Corn', amount: '1 medium cob', weight: '150 g' },
      { food: 'Plain naan', amount: '½ piece' },
    ],
    tips: [
      'Count a mixed dish by its main starch.',
      'Restaurant portions are bigger, so take less.',
      'Choose bread with more fiber in it.',
      'Boil or roast potatoes more often than you fry them.',
    ],
  },
  {
    id: 'milk',
    name: 'Milk or curd',
    lead: 'One serving is one cup, 240 ml, of any of these.',
    portions: [
      { food: 'Milk', amount: '1 cup', weight: '240 ml' },
      { food: 'Curd', amount: '1 cup', weight: '240 ml' },
      { food: 'Buttermilk or chaas', amount: '1 cup', weight: '240 ml' },
      { food: 'Plant milk', amount: '1 cup', weight: '240 ml' },
    ],
    tips: [
      'Milk in chai, coffee and shakes counts too.',
      'Of the plant milks, soy has the most protein. Choose one without sugar.',
    ],
  },
  {
    id: 'fun',
    name: 'Fun foods',
    lead: 'One serving is about 100 calories. Any one of these.',
    portions: [
      { food: 'Sugar, jaggery or honey', amount: '4 teaspoons' },
      { food: 'Dark chocolate', amount: '2 small squares' },
      { food: 'Biscuits', amount: '2' },
      { food: 'Dates', amount: '2' },
      { food: 'Raisins', amount: '25 to 30' },
      { food: 'Ice cream', amount: '1 scoop', weight: '50 g' },
      { food: 'Makhana or roasted chana', amount: '1 small bowl', weight: '20 g' },
      { food: 'Potato chips', amount: '10 to 12' },
      { food: 'Khakhra', amount: '1' },
      { food: 'Peanuts', amount: '15' },
      { food: 'Sev or mixture', amount: '1 small handful', weight: '25 g' },
    ],
    tips: [
      'These are not bad foods. What matters is knowing how much.',
      'Put a portion in a bowl. Eating from a big pack hides how much you had.',
      'Have them with a meal, not on their own.',
    ],
  },
  {
    id: 'water',
    name: 'Water',
    lead: 'A glass is 250 ml, so 8 glasses make 2 litres.',
    portions: [
      { food: 'Glass', amount: '250 ml' },
      { food: 'Small bottle', amount: '500 ml' },
      { food: 'Large bottle', amount: '1 litre' },
    ],
    tips: [
      'Drink more on hot days and when you sweat.',
      'More protein and fiber need more water. So do tea and coffee.',
    ],
  },
  {
    id: 'drinks',
    name: 'Other drinks',
    lead: 'Fine to have, and never needed.',
    portions: [
      { food: 'Black coffee or tea', amount: 'Does not count' },
      { food: 'Green or herbal tea', amount: 'Does not count' },
      { food: 'Sugar free soda', amount: 'Now and then' },
    ],
    tips: [
      'Milk in a drink counts as milk. Sugar in it counts as fun food.',
      'If you sleep badly, have your last coffee or tea earlier in the day.',
    ],
  },
];

export const guide = (id: GuideId): Guide => GUIDES.find((g) => g.id === id)!;

/** The group a link such as `/food#starch` points at. */
export const guideInHash = (hash: string): GuideId | null => GUIDES.find((g) => `#${g.id}` === hash)?.id ?? null;

type Counted = Pick<Targets, 'protein' | 'fiber' | 'starch' | 'milk' | 'fun' | 'water'>;

export interface SampleMeal {
  name: string;
  items: { food: string; servings: Partial<Counted> }[];
}

/** A day that adds up exactly to the default goals. A test keeps it that way. */
export const SAMPLE_DAY: readonly SampleMeal[] = [
  {
    name: 'Breakfast',
    items: [
      { food: '¾ cup of vegetable upma', servings: { starch: 1 } },
      { food: '1 cup of Greek yogurt', servings: { protein: 1 } },
      { food: 'Chai with ½ cup of milk, no sugar', servings: { milk: 0.5 } },
    ],
  },
  { name: 'Mid morning', items: [{ food: '1 apple', servings: { fiber: 1 } }] },
  {
    name: 'Lunch',
    items: [
      { food: '1½ rotis', servings: { starch: 1 } },
      { food: '¾ cup of tofu', servings: { protein: 1.5 } },
      { food: '½ cup of cooked spinach', servings: { fiber: 0.5 } },
    ],
  },
  {
    name: 'Afternoon',
    items: [
      { food: 'Chai with ½ cup of milk, no sugar', servings: { milk: 0.5 } },
      { food: '2 biscuits', servings: { fun: 1 } },
    ],
  },
  {
    name: 'Dinner',
    items: [
      { food: '¾ cup of rice', servings: { starch: 1 } },
      { food: 'A small bowl of dal', servings: { starch: 0.5 } },
      { food: '½ cup of grilled low fat paneer', servings: { protein: 1 } },
      { food: '1½ cups of cabbage poriyal', servings: { fiber: 1.5 } },
    ],
  },
  { name: 'Through the day', items: [{ food: '8 glasses of water', servings: { water: 2 } }] },
];

export function sampleTotals(): Counted {
  const total: Counted = { protein: 0, fiber: 0, starch: 0, milk: 0, fun: 0, water: 0 };
  for (const meal of SAMPLE_DAY) {
    for (const { servings } of meal.items) {
      for (const [key, n] of Object.entries(servings)) total[key as keyof Counted] += n;
    }
  }
  return total;
}
