# Clothing by Asma

Boutique Next.js pour Clothing by Asma : catalogue Supabase, espace admin, upload Storage, panier persistant, commandes avec paiement à la livraison, devis et aperçu 2D.

## Démarrage local

Copie `.env.example` vers `.env.local`, renseigne l’URL et la clé publishable de ton projet Supabase, puis démarre Next.js :

```bash
npm install
npm run dev
```

Ouvre [http://localhost:3000](http://localhost:3000).

## Préparer Supabase

1. Dans **Supabase → SQL Editor**, exécute toutes les migrations du dossier `supabase/migrations` dans l’ordre de leur nom, jusqu’à `202610170001_customer_messages.sql`.
2. Dans **Authentication → Users**, crée ou garde le compte qui doit administrer la boutique.
3. Remplace l’adresse dans cette requête par l’e-mail de ce compte, puis exécute-la dans le SQL Editor :

```sql
update public.profiles p
set role = 'admin'
from auth.users u
where p.user_id = u.id
  and lower(u.email) = lower('TON-EMAIL-ADMIN');
```

Les migrations créent les tables, activent leurs règles RLS, créent les buckets d’images, installent la fonction transactionnelle de commande, maintiennent la compatibilité entre `color` et `color_name`, permettent de joindre une photo privée à une demande de personnalisation et activent la boîte de réception du service client. Le compte d’administration n’est jamais promu automatiquement.

Après la migration, connecte-toi à `/admin/login`, ajoute tes collections et tes hoodies, renseigne les tailles/couleurs/prix/stocks, ajoute les photos, puis publie les produits. Dans **Page d’accueil**, renseigne et confirme les frais réels de livraison (ou confirme la gratuité) avant d’ouvrir le checkout.

## Paiement en ligne

Le checkout conserve le paiement à la livraison et peut aussi rediriger vers Konnect. La passerelle accepte les moyens activés sur le compte marchand, dont e-DINAR. La carte personnelle D17 ne remplace pas un compte marchand Konnect.

Pour activer le paiement, ajoute ces variables côté serveur dans `.env.local` et dans l’environnement de déploiement : `SUPABASE_SERVICE_ROLE_KEY`, `KONNECT_API_KEY` et `KONNECT_RECEIVER_WALLET_ID`. Le bac à sable Konnect sert aux essais. En production, définis explicitement `KONNECT_API_BASE_URL=https://api.konnect.network/api/v2` après validation du compte marchand; le site refuse désormais d’activer Konnect avec l’URL sandbox en production. Garde ces clés privées et ne préfixe aucune d’elles par `NEXT_PUBLIC_`. Le paiement en ligne apparaît au checkout uniquement quand la configuration complète est présente.

Les commandes en ligne réservent le stock pendant 30 minutes. Configure un appel planifié toutes les 5 à 10 minutes vers `/api/payments/konnect/cleanup` avec l’en-tête `Authorization: Bearer <PAYMENT_CLEANUP_SECRET>` afin de libérer le stock des paiements expirés. Définis aussi `PAYMENT_CLEANUP_SECRET` côté serveur.

## Alertes e-mail de la boutique

Pour recevoir une alerte quand une commande, une demande de personnalisation ou un message client arrive, configure `RESEND_API_KEY`, `STORE_ALERT_EMAIL` et `STORE_ALERT_FROM_EMAIL` dans `.env.local` et dans l’environnement du site publié. Crée une clé API chez [Resend](https://resend.com/api-keys), vérifie ton domaine d’expédition dans Resend, puis utilise une adresse de ce domaine comme expéditeur. L’adresse `STORE_ALERT_EMAIL` est la boîte qui recevra les alertes. Les alertes e-mail sont facultatives et ne bloquent pas l’enregistrement des commandes si le fournisseur est indisponible.

## Tests de sécurité SQL

`supabase/tests/security.test.sql` vérifie notamment que les visiteurs anonymes ne voient pas les brouillons, les commandes ou les coordonnées des demandes, et ne peuvent ni ajouter de produit ni commander une variante inexistante. Pour l’exécuter avec Supabase CLI et une base locale :

```bash
# Une seule fois, si le dépôt n’a pas encore de supabase/config.toml
npx supabase init
supabase start
supabase test db
```

## Fonctionnalités

- Connexion Supabase et contrôle admin côté serveur.
- Gestion des produits, variantes, collections, photos et textes de la page d’accueil.
- Panier conservé dans le navigateur, paiement à la livraison et paiement en ligne Konnect/e-DINAR.
- Vérification des prix et décrémentation atomique du stock lors de la commande.
- Demandes de devis avec configurateur visuel 2D.
- Interface française et anglaise, pages responsives, métadonnées, sitemap et robots.txt.
