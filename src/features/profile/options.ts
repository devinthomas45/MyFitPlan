/** Option lists (labels, descriptions, icons) for profile fields. */
import type { Option } from '@/components/OptionGroup';
import type {
  ActivityLevel,
  EquipmentAccess,
  ExperienceLevel,
  FitnessGoal,
  SessionLength,
  Sex,
} from '@/types/models';

export const GOAL_OPTIONS: Option<FitnessGoal>[] = [
  { value: 'lose_fat', label: 'Lose fat', description: 'Higher reps, shorter rests, conditioning finishers', icon: 'flame' },
  { value: 'build_muscle', label: 'Build muscle', description: 'Moderate reps with progressive overload', icon: 'barbell' },
  { value: 'general_fitness', label: 'General fitness', description: 'A balanced mix of strength and conditioning', icon: 'heart' },
  { value: 'endurance', label: 'Endurance', description: 'High reps, short rests, more stamina', icon: 'bicycle' },
];

export const LEVEL_OPTIONS: Option<ExperienceLevel>[] = [
  { value: 'beginner', label: 'Beginner', description: 'New to training or returning after a long break', icon: 'leaf' },
  { value: 'intermediate', label: 'Intermediate', description: 'Training consistently for 6+ months', icon: 'trending-up' },
  { value: 'advanced', label: 'Advanced', description: 'Several years of structured training', icon: 'trophy' },
];

export const EQUIPMENT_OPTIONS: Option<EquipmentAccess>[] = [
  { value: 'none', label: 'No equipment', description: 'Bodyweight only – train anywhere', icon: 'body' },
  { value: 'dumbbells', label: 'Dumbbells', description: 'A pair of dumbbells and a bench or chair', icon: 'barbell-outline' },
  { value: 'full_gym', label: 'Full gym', description: 'Barbells, machines and cables', icon: 'business' },
];

export const SESSION_OPTIONS: Option<SessionLength>[] = [
  { value: 20, label: '20 min' },
  { value: 30, label: '30 min' },
  { value: 45, label: '45 min' },
  { value: 60, label: '60+ min' },
];

export const ACTIVITY_OPTIONS: Option<ActivityLevel>[] = [
  { value: 'sedentary', label: 'Sedentary', description: 'Desk job, little walking' },
  { value: 'light', label: 'Lightly active', description: 'On your feet some of the day' },
  { value: 'moderate', label: 'Moderately active', description: 'Active job or daily walks' },
  { value: 'active', label: 'Very active', description: 'Physical job or lots of movement' },
  { value: 'very_active', label: 'Extremely active', description: 'Hard physical labour or athlete' },
];

export const SEX_OPTIONS: Option<Sex>[] = [
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
  { value: 'unspecified', label: 'Prefer not to say' },
];
