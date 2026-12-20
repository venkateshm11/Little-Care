import { Apple, Coffee, Cookie, Droplets, Moon, Sparkles, Sunrise, Utensils } from 'lucide-react';

const ICON_MAP = {
  sunrise: { Icon: Sunrise, bg: 'bg-[#FFF0DB]', color: 'text-[#D88A3B]' },
  utensils: { Icon: Utensils, bg: 'bg-[#FFE4EC]', color: 'text-[#DE6D95]' },
  cookie: { Icon: Cookie, bg: 'bg-[#F5E9DF]', color: 'text-[#A06F4E]' },
  moon: { Icon: Moon, bg: 'bg-[#ECE7FF]', color: 'text-[#7C68B8]' },
  strawberry: { Icon: Sparkles, bg: 'bg-[#FFE0EA]', color: 'text-[#EC6B99]' },
  apple: { Icon: Apple, bg: 'bg-[#E5F7EA]', color: 'text-[#5AA471]' },
  coffee: { Icon: Coffee, bg: 'bg-[#EFE6DF]', color: 'text-[#8F6851]' },
  water: { Icon: Droplets, bg: 'bg-[#DCEFFF]', color: 'text-[#4B9FD3]' },
};

export function MealIcon({ iconKey = 'utensils', size = 20, boxSize = 40, className = '' }) {
  const entry = ICON_MAP[iconKey] || ICON_MAP.utensils;
  const { Icon, bg, color } = entry;
  return (
    <div
      style={{ width: boxSize, height: boxSize }}
      className={`rounded-2xl flex items-center justify-center shrink-0 ${bg} ${color} ${className}`}
    >
      <Icon size={size} strokeWidth={2.2} />
    </div>
  );
}

export function getIconKeyForMeal(mealType) {
  switch (mealType) {
    case 'breakfast':
      return 'sunrise';
    case 'lunch':
      return 'utensils';
    case 'snack':
      return 'cookie';
    case 'dinner':
      return 'moon';
    case 'fruit':
      return 'apple';
    case 'milk_tea':
      return 'coffee';
    case 'water':
      return 'water';
    default:
      return 'strawberry';
  }
}

export function formatMealLabel(activity, mealSchedule = []) {
  if (!activity) return '';
  if (activity.type === 'water') return 'Water';
  if (activity.customMealLabel) return activity.customMealLabel;
  const found = mealSchedule.find((m) => m.id === activity.mealType);
  if (found) return found.label;
  switch (activity.mealType) {
    case 'breakfast':
      return 'Breakfast';
    case 'lunch':
      return 'Lunch';
    case 'snack':
      return 'Evening Snack';
    case 'dinner':
      return 'Dinner';
    case 'fruit':
      return 'Fruits';
    case 'milk_tea':
      return 'Milk / Tea / Juice';
    default:
      return 'Other food';
  }
}
