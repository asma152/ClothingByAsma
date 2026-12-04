import { createSupabaseServerClient } from "@/lib/supabase-server";

export type SiteSettings = {
  announcement: string;
  announcement_en: string;
  hero_eyebrow: string;
  hero_eyebrow_en: string;
  hero_title: string;
  hero_title_en: string;
  hero_tagline: string;
  hero_tagline_en: string;
  hero_description: string;
  hero_description_en: string;
  primary_cta: string;
  primary_cta_en: string;
  custom_cta: string;
  custom_cta_en: string;
  delivery_fee_tnd: number;
  delivery_fee_confirmed: boolean;
};

export const defaultSiteSettings: SiteSettings = {
  announcement: "Créé en Tunisie · à porter à ta façon.",
  announcement_en: "Made in Tunisia · wear it your way.",
  hero_eyebrow: "Streetwear tunisien · Collection 001",
  hero_eyebrow_en: "Tunisian streetwear · Drop 001",
  hero_title: "YOUR STYLE. YOUR RULES.",
  hero_title_en: "YOUR STYLE. YOUR RULES.",
  hero_tagline: "Ton style. À ta façon.",
  hero_tagline_en: "Wear it your way.",
  hero_description: "Des hoodies et des T-shirts inspirés par ton style.",
  hero_description_en: "Hoodies, T-shirts and designs that tell your story.",
  primary_cta: "Découvrir la collection",
  primary_cta_en: "Explore the collection",
  custom_cta: "Personnaliser mon hoodie",
  custom_cta_en: "Make it your own",
  delivery_fee_tnd: 0,
  delivery_fee_confirmed: false,
};

type CopySettingKey =
  | "announcement"
  | "hero_eyebrow"
  | "hero_tagline"
  | "hero_description"
  | "primary_cta"
  | "custom_cta";

const legacyDefaultCopy: Record<CopySettingKey, string[]> = {
  announcement: [
    "Made in Tunisia · Labstek, 3la kifek.",
    "Créé en Tunisie · Ton style, à ta façon.",
  ],
  hero_eyebrow: ["Streetwear tounsi · Drop 001"],
  hero_tagline: ["Labstek, 3la kifek."],
  hero_description: ["Hoodies, T-shirts w designs ta3ber 3lik."],
  primary_cta: ["Ektachef collection"],
  custom_cta: ["Personnalise kifek"],
};

export async function getSiteSettings(): Promise<SiteSettings> {
  try {
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase
      .from("site_settings")
      .select("*")
      .eq("id", 1)
      .maybeSingle();
    if (!data) return defaultSiteSettings;

    const settings = { ...defaultSiteSettings, ...data };
    for (const key of Object.keys(legacyDefaultCopy) as CopySettingKey[]) {
      if (legacyDefaultCopy[key].includes(settings[key])) {
        settings[key] = defaultSiteSettings[key];
      }
    }
    return settings;
  } catch {
    return defaultSiteSettings;
  }
}
