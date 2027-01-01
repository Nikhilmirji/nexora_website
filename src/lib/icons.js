import {
  Award, BookOpen, Bot, BrainCircuit, Camera, Cloud, CodeXml, Coins, Cpu, Database, Gamepad2, Globe, GraduationCap,
  Handshake, Heart, Leaf, Lightbulb, Megaphone, Mic, Music, Palette, PenLine, Rocket, Settings, Shield, Smartphone,
  Star, Trophy, Users, Video, Wrench, Zap,
} from 'lucide-react';

/** Icons an admin can choose for domains and event tracks. */
export const icons = {
  code: CodeXml, settings: Settings, palette: Palette, pen: PenLine, megaphone: Megaphone, handshake: Handshake,
  heart: Heart, coins: Coins, leaf: Leaf, cpu: Cpu, lightbulb: Lightbulb, brain: BrainCircuit, bot: Bot, rocket: Rocket,
  shield: Shield, cloud: Cloud, database: Database, phone: Smartphone, globe: Globe, game: Gamepad2, video: Video,
  camera: Camera, mic: Mic, music: Music, book: BookOpen, graduation: GraduationCap, users: Users, wrench: Wrench,
  zap: Zap, star: Star, award: Award, trophy: Trophy,
};

export const iconFor = (name) => icons[name] || CodeXml;
