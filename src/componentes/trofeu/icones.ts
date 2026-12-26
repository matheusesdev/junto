import {
  AlarmClock, Banknote, CalendarCheck, CalendarDays, CheckCheck, CircleHelp, CloudRain, Crown, Flag, Flame, Gem, HandCoins, Handshake, Heart, Infinity as Infinito, Landmark, Medal,
  Moon, Mountain, PartyPopper, PiggyBank, Repeat2, Rocket, Shapes, Sparkles, Star, Swords, Target, Trophy, UsersRound, Vault, Wallet, type LucideIcon,
} from "lucide-react";

const ICONES: Record<string, LucideIcon> = {
  primeira: PiggyBank, dez: Flame, colecao: Shapes, cem: Banknote, cinquenta: HandCoins, centena: Medal,
  dias3: CheckCheck, dias7: CalendarCheck, semanas4: CalendarDays, semanas12: Infinito, semanas26: Mountain,
  dia: Crown, dia500: CloudRain, mes500: Wallet, mil: Star, cincomil: Vault, dezmil: Gem,
  metade: Flag, completa: Target, bis: Repeat2,
  vitoria: Swords, goleada: Rocket, tri: Trophy,
  dupla: UsersRound, grude: Heart, time: Landmark, umtime: Handshake, sonho: Sparkles,
  coruja: Moon, cedo: AlarmClock, sexta: PartyPopper,
};
export const iconeDo = (chave: string) => ICONES[chave] ?? CircleHelp;
