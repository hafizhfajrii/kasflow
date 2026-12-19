'use client';

import {
  Baby,
  Banknote,
  Bike,
  BookOpen,
  Briefcase,
  Bus,
  Car,
  Coffee,
  Coins,
  CreditCard,
  Droplets,
  Dumbbell,
  Film,
  Fuel,
  Gamepad2,
  Gift,
  GraduationCap,
  HeartPulse,
  Home,
  Landmark,
  Laptop,
  MoreHorizontal,
  Music,
  PawPrint,
  PiggyBank,
  Pizza,
  Plane,
  QrCode,
  Receipt,
  ShieldCheck,
  Shirt,
  ShoppingBag,
  ShoppingCart,
  Smartphone,
  Sparkles,
  Tag,
  TrendingUp,
  Utensils,
  Wallet,
  Wifi,
  Wrench,
  Zap,
  type LucideIcon,
} from 'lucide-react';

export const CATEGORY_ICON_OPTIONS: Array<{ name: string; label: string; icon: LucideIcon }> = [
  { name: 'Utensils', label: 'Makan', icon: Utensils },
  { name: 'Coffee', label: 'Kopi', icon: Coffee },
  { name: 'Pizza', label: 'Jajan', icon: Pizza },
  { name: 'ShoppingBag', label: 'Belanja', icon: ShoppingBag },
  { name: 'ShoppingCart', label: 'Groceries', icon: ShoppingCart },
  { name: 'Car', label: 'Mobil', icon: Car },
  { name: 'Bike', label: 'Motor', icon: Bike },
  { name: 'Fuel', label: 'Bensin', icon: Fuel },
  { name: 'Bus', label: 'Transportasi', icon: Bus },
  { name: 'Plane', label: 'Travel', icon: Plane },
  { name: 'Home', label: 'Rumah', icon: Home },
  { name: 'Zap', label: 'Listrik', icon: Zap },
  { name: 'Droplets', label: 'Air', icon: Droplets },
  { name: 'Wifi', label: 'Internet', icon: Wifi },
  { name: 'Smartphone', label: 'Pulsa', icon: Smartphone },
  { name: 'Wrench', label: 'Servis', icon: Wrench },
  { name: 'HeartPulse', label: 'Kesehatan', icon: HeartPulse },
  { name: 'Dumbbell', label: 'Olahraga', icon: Dumbbell },
  { name: 'Gamepad2', label: 'Hiburan', icon: Gamepad2 },
  { name: 'Film', label: 'Nonton', icon: Film },
  { name: 'Music', label: 'Musik', icon: Music },
  { name: 'Shirt', label: 'Pakaian', icon: Shirt },
  { name: 'Sparkles', label: 'Perawatan', icon: Sparkles },
  { name: 'BookOpen', label: 'Edukasi', icon: BookOpen },
  { name: 'GraduationCap', label: 'Kuliah', icon: GraduationCap },
  { name: 'Baby', label: 'Keluarga', icon: Baby },
  { name: 'PawPrint', label: 'Hewan', icon: PawPrint },
  { name: 'Gift', label: 'Hadiah', icon: Gift },
  { name: 'Briefcase', label: 'Gaji / Kerja', icon: Briefcase },
  { name: 'Laptop', label: 'Freelance', icon: Laptop },
  { name: 'TrendingUp', label: 'Investasi', icon: TrendingUp },
  { name: 'Landmark', label: 'Bank', icon: Landmark },
  { name: 'PiggyBank', label: 'Tabungan', icon: PiggyBank },
  { name: 'Coins', label: 'Bonus', icon: Coins },
  { name: 'Wallet', label: 'Uang', icon: Wallet },
  { name: 'CreditCard', label: 'Kartu', icon: CreditCard },
  { name: 'Receipt', label: 'Tagihan', icon: Receipt },
  { name: 'ShieldCheck', label: 'Asuransi', icon: ShieldCheck },
  { name: 'Tag', label: 'Lainnya', icon: Tag },
];

export const CATEGORY_COLOR_OPTIONS = [
  '#0F766E',
  '#14B8A6',
  '#10B981',
  '#16A34A',
  '#84CC16',
  '#EAB308',
  '#F59E0B',
  '#F97316',
  '#EF4444',
  '#E11D48',
  '#EC4899',
  '#D946EF',
  '#A855F7',
  '#8B5CF6',
  '#6366F1',
  '#3B82F6',
  '#0EA5E9',
  '#06B6D4',
  '#64748B',
  '#475569',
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

const PAYMENT_METHOD_ICONS: Record<string, LucideIcon> = {
  Cash: Banknote,
  'QRIS / E-Wallet': QrCode,
  'Transfer Bank': Landmark,
  Kartu: CreditCard,
  Lainnya: MoreHorizontal,
};

export function PaymentMethodBadge({ metode }: { metode?: string | null }) {
  if (!metode) return null;
  const Icon = PAYMENT_METHOD_ICONS[metode] ?? Wallet;
  return (
    <span className="inline-flex items-center gap-1 rounded-md border border-[var(--color-border)]/70 bg-[var(--color-bg)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--color-text-muted)] shrink-0">
      <Icon className="h-2.5 w-2.5 shrink-0" />
      <span>{metode}</span>
    </span>
  );
}
