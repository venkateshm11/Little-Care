export const DEFAULT_MEAL_SCHEDULE = [
  {
    id: 'breakfast',
    label: 'Breakfast',
    time: '08:30',
    enabled: true,
    iconKey: 'sunrise',
    isCustom: false,
  },
  {
    id: 'lunch',
    label: 'Lunch',
    time: '13:00',
    enabled: true,
    iconKey: 'utensils',
    isCustom: false,
  },
  {
    id: 'snack',
    label: 'Evening Snack',
    time: '17:00',
    enabled: true,
    iconKey: 'cookie',
    isCustom: false,
  },
  {
    id: 'dinner',
    label: 'Dinner',
    time: '20:30',
    enabled: true,
    iconKey: 'moon',
    isCustom: false,
  },
];

export const EXTRA_MEAL_OPTIONS = [
  { id: 'other', label: 'Other food', iconKey: 'strawberry' },
  { id: 'snack', label: 'Extra snack', iconKey: 'cookie' },
  { id: 'fruit', label: 'Fruits', iconKey: 'apple' },
  { id: 'milk_tea', label: 'Milk / Tea / Juice', iconKey: 'coffee' },
];

export const DEFAULT_WATER_PRESETS_ML = [100, 150, 200, 250, 300];

export const DEFAULT_PREFERENCES = {
  mealSchedule: DEFAULT_MEAL_SCHEDULE,
  defaultGlassSizeMl: 250,
  waterPresetsMl: DEFAULT_WATER_PRESETS_ML,
  dailyWaterGoalMl: 2000,
  theme: 'baby-pink',
  bubuDisplayName: 'Bubu',
  duduDisplayName: 'Dudu',
  soundEnabled: false,
  animationsEnabled: true,
  showPlaceholderLabels: true,
  bubuReminders: {
    enabled: false,
    breakfast: true,
    lunch: true,
    snack: true,
    dinner: true,
    waterIntervalMin: 120,
    quietStart: '22:30',
    quietEnd: '07:30',
  },
};

export const DEFAULT_DUDU_PREFERENCES = {
  notificationsEnabled: false,
  notifyFood: true,
  notifyWater: true,
  notifyMessages: true,
  notifyDailySummary: true,
  quietStart: '23:00',
  quietEnd: '07:30',
  soundEnabled: false,
  animationsEnabled: true,
};
