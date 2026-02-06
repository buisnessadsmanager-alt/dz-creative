
export enum AlgerianContext {
  MODERN_ALGIERS = "Appartement moderne à Alger (vibe urbaine)",
  CASBAH_TRADITION = "Patrimoine Casbah (pierre, cuivre, authenticité)",
  SAHARA_GOLD = "Désert du Sahara (lumière dorée, dunes)",
  MEDITERRANEAN_ORAN = "Bord de mer Oran/Annaba (lumineux, bleu et blanc)",
  STUDIO_MINIMALIST = "Studio professionnel minimaliste (fond neutre)",
  RETAIL_STORE = "Intérieur Boutique / Magasin de luxe (étagères, LED)",
  PHARMACY = "Pharmacie / Parapharmacie moderne (propre, médical)"
}

export enum ModelType {
  NONE = "Produit Seul",
  FEMALE_FULL = "Femme (Corps)",
  MALE_FULL = "Homme (Corps)",
  FEMALE_FEET = "Pieds Femme",
  MALE_FEET = "Pieds Homme",
  FEMALE_HANDS = "Mains Femme",
  MALE_HANDS = "Mains Homme"
}

export interface MarketingSuggestion {
  angle: string;
  description: string;
  context_visual: string;
  adCopyAr: string;
  adCopyFr: string;
}

export interface ShootConfig {
  productName: string;
  targetAudience: string;
  context: AlgerianContext;
  modelType: ModelType;
  vibe: "Luxe" | "Populaire" | "Jeune" | "Traditionnel";
  additionalPrompt: string;
  storeName: string;
  marketingText: string;
  selectedSuggestion?: string;
}

export interface GeneratedShoot {
  id: string;
  imageUrl: string;
  prompt: string;
  timestamp: number;
}

// Define missing types used for user authentication and management
export type SubscriptionTier = 'Free' | 'Starter' | 'Pro' | 'Agency';
export type UserRole = 'Admin' | 'Client' | 'Agency';
export type UserStatus = 'Active' | 'Inactive' | 'Pending';

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  tier: SubscriptionTier;
  role: UserRole;
  status: UserStatus;
  credits: number;
  maxCredits: number;
}
