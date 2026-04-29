import shutil
from pathlib import Path

from django.conf import settings
from django.core.management.base import BaseCommand

from products.models import AnimalType, Categorie, Produit

# ─── Données produits ─────────────────────────────────────────────────────────
# image_src : chemin relatif depuis frontend/src/app/images/
# image_dest: nom du fichier dans backend/produits/

PRODUITS = [

    # ══════════════ CHIEN — Nourriture ══════════════
    {
        "animal": "Chien", "emoji": "🐶",
        "categorie": "Nourriture",
        "nom": "Royal Canin Medium Adult",
        "marque": "Royal Canin", "poids": "4 kg", "prix": 34.99, "stock": 40,
        "description": "Croquettes complètes pour chiens adultes de taille moyenne (11–25 kg). "
                       "Formule adaptée pour maintenir un poids idéal et une digestion optimale.",
        "image_src": "chien/food/1.webp",
        "image_dest": "chien_food_1.webp",
    },
    {
        "animal": "Chien", "emoji": "🐶",
        "categorie": "Nourriture",
        "nom": "Purina Pro Plan Sensitive Skin",
        "marque": "Purina Pro Plan", "poids": "3 kg", "prix": 28.50, "stock": 35,
        "description": "Nourriture sèche pour chiens adultes à peau sensible. "
                       "Contient du saumon comme source principale de protéines et sans gluten.",
        "image_src": "chien/food/2.webp",
        "image_dest": "chien_food_2.webp",
    },
    {
        "animal": "Chien", "emoji": "🐶",
        "categorie": "Nourriture",
        "nom": "Hill's Science Plan Adult Large",
        "marque": "Hill's", "poids": "6 kg", "prix": 44.99, "stock": 25,
        "description": "Croquettes vétérinaires pour chiens adultes de grande taille. "
                       "Riche en protéines de poulet de qualité supérieure, soutient les articulations.",
        "image_src": "chien/food/3.webp",
        "image_dest": "chien_food_3.webp",
    },
    {
        "animal": "Chien", "emoji": "🐶",
        "categorie": "Nourriture",
        "nom": "Pedigree Vitality+ Adulte",
        "marque": "Pedigree", "poids": "3 kg", "prix": 18.99, "stock": 60,
        "description": "Nourriture complète pour chiens adultes. Enrichie en vitamines, "
                       "minéraux et Oméga-6 pour un pelage brillant et une bonne santé globale.",
        "image_src": "chien/food/4.webp",
        "image_dest": "chien_food_4.webp",
    },
    {
        "animal": "Chien", "emoji": "🐶",
        "categorie": "Nourriture",
        "nom": "Eukanuba Adult Maintenance",
        "marque": "Eukanuba", "poids": "3 kg", "prix": 24.99, "stock": 30,
        "description": "Croquettes premium pour chiens adultes toutes races. "
                       "Formule DentaDefense pour des dents propres et un système immunitaire renforcé.",
        "image_src": "chien/food/5.webp",
        "image_dest": "chien_food_5.webp",
    },

    # ══════════════ CHIEN — Jouets ══════════════
    {
        "animal": "Chien", "emoji": "🐶",
        "categorie": "Jouets",
        "nom": "Kong Classic Rouge Taille L",
        "marque": "Kong", "poids": "200 g", "prix": 16.99, "stock": 50,
        "description": "Le jouet à mâcher incontournable en caoutchouc naturel ultra-résistant. "
                       "Peut être rempli de friandises pour stimuler l'activité mentale du chien.",
        "image_src": "chien/Jouets/1.jpg",
        "image_dest": "chien_jouets_1.jpg",
    },
    {
        "animal": "Chien", "emoji": "🐶",
        "categorie": "Jouets",
        "nom": "Frisbee Chuckit! Ultra Ring",
        "marque": "Chuckit!", "poids": "150 g", "prix": 12.99, "stock": 45,
        "description": "Disque de jeu résistant et flexible pour chiens actifs. "
                       "Flotte sur l'eau, idéal pour les jeux en plein air et à la plage.",
        "image_src": "chien/Jouets/2.jpg",
        "image_dest": "chien_jouets_2.jpg",
    },
    {
        "animal": "Chien", "emoji": "🐶",
        "categorie": "Jouets",
        "nom": "Balle Squeaky Interactive",
        "marque": "ZippyPaws", "poids": "120 g", "prix": 8.50, "stock": 70,
        "description": "Balle sonore en caoutchouc naturel avec couineur intégré. "
                       "Parfaite pour les jeux de récupération, taille M convient à toutes races.",
        "image_src": "chien/Jouets/3.jpg",
        "image_dest": "chien_jouets_3.jpg",
    },
    {
        "animal": "Chien", "emoji": "🐶",
        "categorie": "Jouets",
        "nom": "Corde de Jeu Tressée Trixie",
        "marque": "Trixie", "poids": "300 g", "prix": 11.99, "stock": 55,
        "description": "Jouet de traction en coton naturel tressé résistant. "
                       "Idéal pour les jeux interactifs maître-chien, nettoie les dents en jouant.",
        "image_src": "chien/Jouets/4.jpg",
        "image_dest": "chien_jouets_4.jpg",
    },

    # ══════════════ CHIEN — Accessoires ══════════════
    {
        "animal": "Chien", "emoji": "🐶",
        "categorie": "Accessoires",
        "nom": "Harnais Julius-K9 Taille M",
        "marque": "Julius-K9", "poids": "350 g", "prix": 32.99, "stock": 30,
        "description": "Harnais de marche professionnel avec poignée dorsale. "
                       "Entièrement réglable, sécurisé, idéal pour les chiens actifs taille M (15–25 kg).",
        "image_src": "chien/Supplies/1.webp",
        "image_dest": "chien_supplies_1.webp",
    },
    {
        "animal": "Chien", "emoji": "🐶",
        "categorie": "Accessoires",
        "nom": "Laisse Flexi New Comfort 5m",
        "marque": "Flexi", "poids": "250 g", "prix": 22.99, "stock": 40,
        "description": "Laisse extensible ergonomique jusqu'à 5 mètres avec frein et blocage. "
                       "Poignée confortable antidérapante, convient aux chiens jusqu'à 25 kg.",
        "image_src": "chien/Supplies/2.webp",
        "image_dest": "chien_supplies_2.webp",
    },
    {
        "animal": "Chien", "emoji": "🐶",
        "categorie": "Accessoires",
        "nom": "Collier Réglable Trixie Premium",
        "marque": "Trixie", "poids": "100 g", "prix": 14.99, "stock": 50,
        "description": "Collier en nylon résistant avec boucle de sécurité en plastique robuste. "
                       "Entièrement réglable, disponible en plusieurs couleurs, taille M.",
        "image_src": "chien/Supplies/3.webp",
        "image_dest": "chien_supplies_3.webp",
    },
    {
        "animal": "Chien", "emoji": "🐶",
        "categorie": "Accessoires",
        "nom": "Brosse FURminator Poils Courts",
        "marque": "FURminator", "poids": "200 g", "prix": 28.50, "stock": 25,
        "description": "Brosse désemmelante professionnelle réduit les poils tombants jusqu'à 90%. "
                       "Acier inoxydable, idéale pour chiens à poils courts, taille M.",
        "image_src": "chien/Supplies/4.webp",
        "image_dest": "chien_supplies_4.webp",
    },
    {
        "animal": "Chien", "emoji": "🐶",
        "categorie": "Accessoires",
        "nom": "Shampooing Virbac Allermyl 250ml",
        "marque": "Virbac", "poids": "300 g", "prix": 14.99, "stock": 35,
        "description": "Shampooing dermatologique pour chiens à peau sensible ou allergique. "
                       "Formule douce sans parfum, respecte le film hydrolipidique naturel.",
        "image_src": "chien/Supplies/5.webp",
        "image_dest": "chien_supplies_5.webp",
    },
    {
        "animal": "Chien", "emoji": "🐶",
        "categorie": "Accessoires",
        "nom": "Gamelle Inox Double Antidérapante",
        "marque": "Trixie", "poids": "500 g", "prix": 18.99, "stock": 40,
        "description": "Double gamelle en inox 2×750ml sur support antidérapant en caoutchouc. "
                       "Facile à nettoyer, hygiénique, idéale pour chiens moyens et grands.",
        "image_src": "chien/Supplies/6.webp",
        "image_dest": "chien_supplies_6.webp",
    },

    # ══════════════ CHAT — Nourriture ══════════════
    {
        "animal": "Chat", "emoji": "🐱",
        "categorie": "Nourriture",
        "nom": "Royal Canin Indoor Adult",
        "marque": "Royal Canin", "poids": "2 kg", "prix": 22.99, "stock": 45,
        "description": "Croquettes spécialement formulées pour les chats d'intérieur adultes. "
                       "Contrôle du poids, réduction des boules de poils et des odeurs de litière.",
        "image_src": "chat/food/1.webp",
        "image_dest": "chat_food_1.webp",
    },
    {
        "animal": "Chat", "emoji": "🐱",
        "categorie": "Nourriture",
        "nom": "Whiskas Adulte Poulet en Sauce x12",
        "marque": "Whiskas", "poids": "1.2 kg", "prix": 12.99, "stock": 80,
        "description": "Sachets en sauce multipack x12 au poulet pour chats adultes. "
                       "Recette appétissante en sauce onctueuse, apport optimal en protéines.",
        "image_src": "chat/food/2.webp",
        "image_dest": "chat_food_2.webp",
    },
    {
        "animal": "Chat", "emoji": "🐱",
        "categorie": "Nourriture",
        "nom": "Hill's Science Diet Chat Stérilisé",
        "marque": "Hill's", "poids": "1.6 kg", "prix": 26.99, "stock": 30,
        "description": "Nourriture vétérinaire pour chats stérilisés adultes. "
                       "Contrôle calorique précis, soutient la santé urinaire et maintient le poids idéal.",
        "image_src": "chat/food/3.webp",
        "image_dest": "chat_food_3.webp",
    },
    {
        "animal": "Chat", "emoji": "🐱",
        "categorie": "Nourriture",
        "nom": "Purina One Chat Adulte 3kg",
        "marque": "Purina One", "poids": "3 kg", "prix": 24.50, "stock": 50,
        "description": "Croquettes premium au poulet pour chats adultes. "
                       "Formule DualDefense pour immunité renforcée, pelage brillant et muscles forts.",
        "image_src": "chat/food/4.webp",
        "image_dest": "chat_food_4.webp",
    },
    {
        "animal": "Chat", "emoji": "🐱",
        "categorie": "Nourriture",
        "nom": "Felix Sensations Sauce x40",
        "marque": "Felix", "poids": "1.6 kg", "prix": 19.99, "stock": 65,
        "description": "Barquettes variétés en sauce onctueuse pour chats adultes. "
                       "Mélange de saveurs poulet, bœuf et poisson, pack économique de 40 sachets.",
        "image_src": "chat/food/5.webp",
        "image_dest": "chat_food_5.webp",
    },
    {
        "animal": "Chat", "emoji": "🐱",
        "categorie": "Nourriture",
        "nom": "Sheba Select Slices Multipack x8",
        "marque": "Sheba", "poids": "680 g", "prix": 14.99, "stock": 55,
        "description": "Barquettes premium en lamelles tendres pour chats adultes. "
                       "Recettes gourmet poulet et bœuf sans colorants ni conservateurs artificiels.",
        "image_src": "chat/food/6.webp",
        "image_dest": "chat_food_6.webp",
    },
    {
        "animal": "Chat", "emoji": "🐱",
        "categorie": "Nourriture",
        "nom": "Iams Proactive Chat Adulte Stérilisé",
        "marque": "Iams", "poids": "2 kg", "prix": 17.50, "stock": 40,
        "description": "Croquettes pour chats adultes stérilisés avec poulet comme ingrédient n°1. "
                       "Contient des prébiotiques pour une meilleure digestion et santé urinaire.",
        "image_src": "chat/food/7.webp",
        "image_dest": "chat_food_7.webp",
    },

    # ══════════════ CHAT — Jouets ══════════════
    {
        "animal": "Chat", "emoji": "🐱",
        "categorie": "Jouets",
        "nom": "Canne à Pêche Da Bird Deluxe",
        "marque": "Go Cat", "poids": "80 g", "prix": 9.99, "stock": 60,
        "description": "Canne à pêche avec plumes naturelles tournoyantes pour chat. "
                       "Simule les mouvements d'un oiseau, idéale pour stimuler l'instinct de chasse.",
        "image_src": "chat/Jouets/1.jpg",
        "image_dest": "chat_jouets_1.jpg",
    },
    {
        "animal": "Chat", "emoji": "🐱",
        "categorie": "Jouets",
        "nom": "Balle LED Interactive Automatique",
        "marque": "Petgeek", "poids": "100 g", "prix": 12.99, "stock": 45,
        "description": "Balle lumineuse à mouvement aléatoire automatique pour chat. "
                       "Roule seule, stimule l'activité physique, fonctionne sur piles.",
        "image_src": "chat/Jouets/2.jpg",
        "image_dest": "chat_jouets_2.jpg",
    },
    {
        "animal": "Chat", "emoji": "🐱",
        "categorie": "Jouets",
        "nom": "Tunnel de Jeu Pliable 3 Sorties",
        "marque": "SmartyKat", "poids": "400 g", "prix": 18.99, "stock": 35,
        "description": "Tunnel d'activité pliable en tissu résistant avec 3 entrées/sorties. "
                       "Crinkle intégré pour stimuler l'ouïe, balle suspendue incluse.",
        "image_src": "chat/Jouets/3.jpg",
        "image_dest": "chat_jouets_3.jpg",
    },
    {
        "animal": "Chat", "emoji": "🐱",
        "categorie": "Jouets",
        "nom": "Souris Électronique Hexbug",
        "marque": "Hexbug", "poids": "150 g", "prix": 22.99, "stock": 30,
        "description": "Souris robotique télécommandée avec capteur de mouvement. "
                       "Se déplace de façon aléatoire pour simuler une vraie proie, stimule l'instinct.",
        "image_src": "chat/Jouets/4.jpg",
        "image_dest": "chat_jouets_4.jpg",
    },
    {
        "animal": "Chat", "emoji": "🐱",
        "categorie": "Jouets",
        "nom": "Arbre à Chat Griffoir Feandrea 60cm",
        "marque": "Feandrea", "poids": "2.5 kg", "prix": 38.99, "stock": 20,
        "description": "Tour d'activité 60cm avec perchoir, griffoir en sisal naturel et jouets suspendus. "
                       "Idéal pour gratter, grimper et se reposer, base stable lestée.",
        "image_src": "chat/Jouets/5.jpg",
        "image_dest": "chat_jouets_5.jpg",
    },
    {
        "animal": "Chat", "emoji": "🐱",
        "categorie": "Jouets",
        "nom": "Circuit à Billes Catit Sense 2.0",
        "marque": "Catit", "poids": "600 g", "prix": 16.99, "stock": 40,
        "description": "Piste de jeu à billes modulable avec LED pour chat. "
                       "Stimule les sens visuels et tactiles, circuit extensible à volonté.",
        "image_src": "chat/Jouets/6.jpg",
        "image_dest": "chat_jouets_6.jpg",
    },

    # ══════════════ CHAT — Litière ══════════════
    {
        "animal": "Chat", "emoji": "🐱",
        "categorie": "Litière",
        "nom": "Litière Cristaux Silice Fresh Step 3.8L",
        "marque": "Fresh Step", "poids": "2 kg", "prix": 12.99, "stock": 55,
        "description": "Litière en cristaux de silice ultra-absorbante. "
                       "Contrôle des odeurs pendant 30 jours, ne colle pas aux pattes, faible poussière.",
        "image_src": "chat/Litière/1.jpg",
        "image_dest": "chat_litiere_1.jpg",
    },
    {
        "animal": "Chat", "emoji": "🐱",
        "categorie": "Litière",
        "nom": "Catsan Ultra Plus Agglomérante 10L",
        "marque": "Catsan", "poids": "4.5 kg", "prix": 9.99, "stock": 70,
        "description": "Litière minérale agglomérante à haute absorption. "
                       "Forme des grumeaux compacts faciles à retirer, neutre et sans parfum ajouté.",
        "image_src": "chat/Litière/2.jpg",
        "image_dest": "chat_litiere_2.jpg",
    },
    {
        "animal": "Chat", "emoji": "🐱",
        "categorie": "Litière",
        "nom": "Biokat's Classic Végétale 6L",
        "marque": "Biokat's", "poids": "3 kg", "prix": 11.50, "stock": 45,
        "description": "Litière naturelle biodégradable à base de fibres végétales. "
                       "Écologique, 100% compostable, excellente absorption, légère et peu poussiéreuse.",
        "image_src": "chat/Litière/3.jpg",
        "image_dest": "chat_litiere_3.jpg",
    },
    {
        "animal": "Chat", "emoji": "🐱",
        "categorie": "Litière",
        "nom": "Dr. Elsey's Precious Cat Ultra 5kg",
        "marque": "Dr. Elsey's", "poids": "5 kg", "prix": 14.99, "stock": 40,
        "description": "Litière argile agglomérante premium anti-odeurs hyper-efficace. "
                       "Faible poussière, résistante aux odeurs d'ammoniac, recommandée par vétérinaires.",
        "image_src": "chat/Litière/4.jpg",
        "image_dest": "chat_litiere_4.jpg",
    },
]


class Command(BaseCommand):
    help = "Importe tous les produits depuis les images frontend vers la base de données"

    def add_arguments(self, parser):
        parser.add_argument(
            "--clear",
            action="store_true",
            help="Supprimer les produits existants avant d'importer (sauf IDs 1 et 2)",
        )

    def handle(self, *args, **options):
        base_dir = Path(settings.BASE_DIR)
        frontend_images = base_dir.parent / "frontend" / "src" / "app" / "images"
        media_produits = base_dir / "produits"
        media_produits.mkdir(parents=True, exist_ok=True)

        if not frontend_images.exists():
            self.stderr.write(self.style.ERROR(f"Dossier images introuvable : {frontend_images}"))
            return

        created = skipped = copied_images = 0

        for data in PRODUITS:
            # ── Animal type ──────────────────────────────────────────────
            animal_type, _ = AnimalType.objects.get_or_create(
                nom=data["animal"],
                defaults={"emoji": data["emoji"]},
            )

            # ── Catégorie ────────────────────────────────────────────────
            categorie, _ = Categorie.objects.get_or_create(
                nom=data["categorie"],
                animal_type=animal_type,
            )

            # ── Copier l'image ───────────────────────────────────────────
            src = frontend_images / data["image_src"]
            dest = media_produits / data["image_dest"]

            if src.exists():
                if not dest.exists():
                    shutil.copy2(str(src), str(dest))
                    copied_images += 1
                image_field = f"produits/{data['image_dest']}"
            else:
                self.stdout.write(self.style.WARNING(f"  [WARN] Image manquante : {src}"))
                image_field = None

            # ── Produit ──────────────────────────────────────────────────
            if Produit.objects.filter(nom=data["nom"]).exists():
                skipped += 1
                self.stdout.write(f"  — ignoré (existe déjà) : {data['nom']}")
                continue

            Produit.objects.create(
                nom=data["nom"],
                categorie=categorie,
                prix=data["prix"],
                stock=data["stock"],
                description=data["description"],
                marque=data["marque"],
                poids=data["poids"],
                image=image_field,
            )
            created += 1
            self.stdout.write(self.style.SUCCESS(
                f"  [OK] {data['nom']} ({data['animal']} / {data['categorie']}) - {data['prix']} EUR"
            ))

        self.stdout.write("")
        self.stdout.write(self.style.SUCCESS(
            f"DONE: {created} produits crees, {skipped} ignores, {copied_images} images copiees."
        ))
        self.stdout.write(self.style.SUCCESS(
            f"Total produits en base : {Produit.objects.count()}"
        ))
