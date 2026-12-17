'use client';

import {
  BookOpen,
  Briefcase,
  Car,
  Coffee,
  Gamepad2,
  Gift,
  HeartPulse,
  Home,
  Plane,
  ShoppingBag,
  Smartphone,
  Tag,
  Utensils,
  Wallet,
  Zap,
  type LucideIcon,
} from 'lucide-react';

export const CATEGORY_ICON_OPTIONS: Array<{ name: string; label: string; icon: LucideIcon }> = [
  { name: 'Utensils', label: 'Makan', icon: Utensils },
  { name: 'Coffee', label: 'Kopi', icon: Coffee },
  { name: 'Car', label: 'Transport', icon: Car },
  { name: 'Home', label: 'Rumah', icon: Home },
  { name: 'ShoppingBag', label: 'Belanja', icon: ShoppingBag },
  { name: 'Zap', label: 'Tagihan', icon: Zap },
  { name: 'HeartPulse', label: 'Kesehatan', icon: HeartPulse },
  { name: 'Gamepad2', label: 'Hiburan', icon: Gamepad2 },
  { name: 'Briefcase', label: 'Kerja', icon: Briefcase },
  { name: 'Gift', label: 'Hadiah', icon: Gift },
  { name: 'Wallet', label: 'Uang', icon: Wallet },
  { name: 'Smartphone', label: 'Pulsa', icon: Smartphone },
  { name: 'BookOpen', label: 'Edukasi', icon: BookOpen },
  { name: 'Plane', label: 'Travel', icon: Plane },
  { name: 'Tag', label: 'Lainnya', icon: Tag },
];

export const CATEGORY_COLOR_OPTIONS = [
  '#0F766E',
  '#16A34A',
  '#0EA5E9',
  '#F59E0B',
  '#F97316',
  '#E11D48',
  '#8B5CF6',
  '#EC4899',
  '#14B8A6',
  '#64748B',
] as const;

export function CategoryIcon({
  name,
  className = 'h-4 w-4',
}: {
  name?: string;
  className?: string;
}) {
  const found = CATEGORY_ICON_OPTIONS.find((item) => item.name === name);
  const IconComp = found?.icon ?? Tag;
  return <IconComp className={className} />;
}
