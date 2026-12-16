import type { HabitDraftInput } from '../hooks/useTodayData';
import type { NumericalTarget, ScheduleRule } from '../types/models';

export interface TemplateHabitSpec {
  id: string;
  title: string;
  scheduleType: ScheduleRule['type'];
  weeklyTarget?: number;
  target?: NumericalTarget;
  icon?: string;
  color?: string;
  badge: string;
}

export interface StarterTemplatePack {
  id: string;
  name: string;
  description: string;
  accent: string;
  habits: TemplateHabitSpec[];
}

export const STARTER_TEMPLATE_PACKS: StarterTemplatePack[] = [
  {
    id: 'college',
    name: 'College Routine',
    description: 'Stay ahead of lectures, labs, and workouts',
    accent: '#A3BCE6',
    habits: [
      {
        id: 'col-review',
        title: 'Lecture Notes Review',
        scheduleType: 'daily',
        icon: '📝',
        color: '#A3BCE6',
        badge: 'Daily',
      },
      {
        id: 'col-study',
        title: 'Focused Study',
        scheduleType: 'daily',
        target: { targetValue: 60, unit: 'min', step: 15 },
        icon: '📚',
        color: '#C1B3E6',
        badge: '60 min',
      },
      {
        id: 'col-pack',
        title: 'Prep Bag & Tomorrow Plan',
        scheduleType: 'daily',
        icon: '🎒',
        color: '#94CEBC',
        badge: 'Daily',
      },
      {
        id: 'col-gym',
        title: 'Campus Workout',
        scheduleType: 'weekly_quota',
        weeklyTarget: 3,
        icon: '🏃',
        color: '#E4D19E',
        badge: '3x/wk',
      },
    ],
  },
  {
    id: 'exam',
    name: 'Exam Prep Sprint',
    description: 'High-retention practice blocks for finals',
    accent: '#C1B3E6',
    habits: [
      {
        id: 'exam-recall',
        title: 'Active Recall Block',
        scheduleType: 'daily',
        target: { targetValue: 45, unit: 'min', step: 15 },
        icon: '🧠',
        color: '#C1B3E6',
        badge: '45 min',
      },
      {
        id: 'exam-papers',
        title: 'Past Paper Problems',
        scheduleType: 'daily',
        target: { targetValue: 10, unit: 'qs', step: 2 },
        icon: '✍️',
        color: '#A3BCE6',
        badge: '10 qs',
      },
      {
        id: 'exam-cards',
        title: 'Review Flashcards',
        scheduleType: 'daily',
        icon: '🎯',
        color: '#94CEBC',
        badge: 'Daily',
      },
      {
        id: 'exam-mock',
        title: 'Full Timed Mock',
        scheduleType: 'weekly_quota',
        weeklyTarget: 2,
        icon: '⏱️',
        color: '#E8B8A2',
        badge: '2x/wk',
      },
    ],
  },
  {
    id: 'fitness',
    name: 'Fitness & Hydration',
    description: 'Consistent training, steps, and hydration',
    accent: '#94CEBC',
    habits: [
      {
        id: 'fit-water',
        title: 'Drink Water',
        scheduleType: 'daily',
        target: { targetValue: 8, unit: 'glasses', step: 1 },
        icon: '💧',
        color: '#A3BCE6',
        badge: '8 glasses',
      },
      {
        id: 'fit-workout',
        title: 'Training Session',
        scheduleType: 'weekly_quota',
        weeklyTarget: 4,
        icon: '💪',
        color: '#E4D19E',
        badge: '4x/wk',
      },
      {
        id: 'fit-walk',
        title: 'Outdoor Walk',
        scheduleType: 'daily',
        target: { targetValue: 30, unit: 'min', step: 10 },
        icon: '🏃',
        color: '#94CEBC',
        badge: '30 min',
      },
      {
        id: 'fit-stretch',
        title: 'Mobility Stretch',
        scheduleType: 'daily',
        icon: '🧘',
        color: '#E3AFC0',
        badge: 'Daily',
      },
    ],
  },
  {
    id: 'sleep',
    name: 'Sleep & Focus Reset',
    description: 'Calm evenings and deep-focus mornings',
    accent: '#E8B8A2',
    habits: [
      {
        id: 'slp-wind',
        title: 'Screens Off Before Bed',
        scheduleType: 'daily',
        icon: '🛌',
        color: '#C1B3E6',
        badge: 'Daily',
      },
      {
        id: 'slp-sun',
        title: 'Morning Sunlight',
        scheduleType: 'daily',
        icon: '🌤️',
        color: '#E8B8A2',
        badge: 'Daily',
      },
      {
        id: 'slp-read',
        title: 'Read Offline',
        scheduleType: 'daily',
        target: { targetValue: 20, unit: 'pages', step: 5 },
        icon: '📖',
        color: '#94CEBC',
        badge: '20 pages',
      },
      {
        id: 'slp-deep',
        title: 'Deep Focus Block',
        scheduleType: 'daily',
        target: { targetValue: 60, unit: 'min', step: 15 },
        icon: '🎯',
        color: '#A3BCE6',
        badge: '60 min',
      },
    ],
  },
];

export function templateSpecToHabitDraft(
  spec: TemplateHabitSpec,
  effectiveFrom: string,
  weekStart: string
): HabitDraftInput {
  return {
    title: spec.title,
    scheduleRule:
      spec.scheduleType === 'weekly_quota'
        ? {
            effectiveFrom: weekStart,
            type: 'weekly_quota',
            weeklyTarget: spec.weeklyTarget ?? 3,
          }
        : { effectiveFrom, type: 'daily' },
    ...(spec.target ? { target: spec.target } : {}),
    ...(spec.icon ? { icon: spec.icon } : {}),
    ...(spec.color ? { color: spec.color } : {}),
  };
}
