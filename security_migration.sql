-- ==========================================
-- SCRIPT DE MIGRATION DE SÉCURITÉ (VEETAA)
-- ==========================================
-- Ce script convertit les IDs de commande en UUID et active la protection RLS.

-- 1. MIGRATION DES IDS DE COMMANDE (BIGINT -> UUID)
-- Note: Cela peut supprimer les commandes existantes si elles ne sont pas converties manuellement.
-- Supprimer la contrainte de clé étrangère existante
ALTER TABLE IF EXISTS public.order_items DROP CONSTRAINT IF EXISTS order_items_order_id_fkey;

-- Sauvegarder/Convertir les IDs existants ou vider les tables (plus sûr pour une migration complexe)
-- Ici, on modifie simplement le type. Les données existantes seront perdues si elles ne sont pas converties.
ALTER TABLE public.orders ALTER COLUMN id DROP DEFAULT;
ALTER TABLE public.orders ALTER COLUMN id TYPE uuid USING (uuid_generate_v4());
ALTER TABLE public.orders ALTER COLUMN id SET DEFAULT uuid_generate_v4();

ALTER TABLE public.order_items ALTER COLUMN order_id TYPE uuid USING (uuid_generate_v4());

-- Restaurer la contrainte de clé étrangère
ALTER TABLE public.order_items 
ADD CONSTRAINT order_items_order_id_fkey 
FOREIGN KEY (order_id) REFERENCES public.orders(id) ON DELETE CASCADE;

-- 2. ACTIVATION DE LA SÉCURITÉ (RLS)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.favorites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ribs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.support_info ENABLE ROW LEVEL SECURITY;

-- 3. POLITIQUES DE SÉCURITÉ (POLICIES)

-- Profiles: Chaque utilisateur ne peut voir/modifier que son propre profil
CREATE POLICY "Les utilisateurs peuvent voir leur propre profil" 
ON public.profiles FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Les utilisateurs peuvent modifier leur propre profil" 
ON public.profiles FOR UPDATE USING (auth.uid() = id);

-- Orders: Seul le propriétaire peut voir ses commandes
CREATE POLICY "Les utilisateurs peuvent voir leurs propres commandes" 
ON public.orders FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Les utilisateurs peuvent créer des commandes" 
ON public.orders FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Order Items: Liés à la commande
CREATE POLICY "Les utilisateurs peuvent voir les items de leurs commandes" 
ON public.order_items FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM public.orders 
    WHERE orders.id = order_items.order_id AND orders.user_id = auth.uid()
  )
);

-- Favorites: Liés à l'utilisateur
CREATE POLICY "Les utilisateurs peuvent gérer leurs favoris" 
ON public.favorites FOR ALL USING (auth.uid() = user_id);

-- RIBs & Support Info: Lecture seule pour tous les utilisateurs authentifiés
CREATE POLICY "Lecture des RIBs par les utilisateurs authentifiés" 
ON public.ribs FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Lecture support_info par les utilisateurs authentifiés" 
ON public.support_info FOR SELECT USING (auth.role() = 'authenticated');

-- Admin: Donner accès complet aux profils ayant is_admin = true (exemple simplifié)
-- Note: En production, utilisez des rôles ou des claims personnalisés.
CREATE POLICY "Admin full access profiles" ON public.profiles FOR ALL USING (
  (SELECT is_admin FROM public.profiles WHERE id = auth.uid()) = true
);
