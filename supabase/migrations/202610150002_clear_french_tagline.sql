-- Replace the unclear transliterated slogan in existing homepage settings.
alter table public.site_settings
  alter column announcement set default 'Créé en Tunisie · Ton style, à ta façon.',
  alter column hero_tagline set default 'Ton style. À ta façon.',
  alter column hero_description set default 'Des hoodies et des T-shirts inspirés par ton style.',
  alter column custom_cta set default 'Personnaliser mon hoodie';

update public.site_settings
set announcement = case
      when announcement = 'Made in Tunisia · Labstek, 3la kifek.'
        then 'Créé en Tunisie · Ton style, à ta façon.'
      else announcement
    end,
    hero_tagline = case
      when hero_tagline = 'Labstek, 3la kifek.'
        then 'Ton style. À ta façon.'
      else hero_tagline
    end,
    hero_description = case
      when hero_description = 'Hoodies, T-shirts w designs ta3ber 3lik.'
        then 'Des hoodies et des T-shirts inspirés par ton style.'
      else hero_description
    end,
    custom_cta = case
      when custom_cta = 'Personnalise kifek'
        then 'Personnaliser mon hoodie'
      else custom_cta
    end,
    updated_at = now()
where id = 1
  and (
    announcement = 'Made in Tunisia · Labstek, 3la kifek.'
    or hero_tagline = 'Labstek, 3la kifek.'
    or hero_description = 'Hoodies, T-shirts w designs ta3ber 3lik.'
    or custom_cta = 'Personnalise kifek'
  );
