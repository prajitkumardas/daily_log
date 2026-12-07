import {
  Award, Bike, Bitcoin, BriefcaseBusiness, Building2, CalendarClock, CarFront, ChartNoAxesCombined, ChartPie,
  CirclePlus, Clapperboard, Coins, Dumbbell, Ellipsis, FileText, Fuel, Gift, GraduationCap, HeartPulse, House,
  Landmark, Laptop, Layers, PawPrint, Percent, Pill, Plane, ReceiptText, Repeat, Scissors, ShieldCheck,
  ShoppingBag, ShoppingBasket, Store, TrendingUp, Umbrella, Undo2, Users, Utensils, Wallet, Wifi, Wrench, Zap,
  type LucideIcon,
} from 'lucide-react'

const icons: Record<string, LucideIcon> = {
  Award, Bike, Bitcoin, BriefcaseBusiness, Building2, CalendarClock, CarFront, ChartNoAxesCombined, ChartPie,
  CirclePlus, Clapperboard, Coins, Dumbbell, Ellipsis, FileText, Fuel, Gift, GraduationCap, HeartPulse, House,
  Landmark, Laptop, Layers, PawPrint, Percent, Pill, Plane, ReceiptText, Repeat, Scissors, ShieldCheck,
  ShoppingBag, ShoppingBasket, Store, TrendingUp, Umbrella, Undo2, Users, Utensils, Wallet, Wifi, Wrench, Zap,
}

export function CategoryIcon({ icon, color, size = 18 }: { icon: string; color: string; size?: number }) {
  const Icon = icons[icon] ?? Ellipsis
  return <span className="category-icon" style={{ color, backgroundColor: `${color}18` }}><Icon size={size} aria-hidden="true" /></span>
}
