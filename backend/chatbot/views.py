import json
import re
import stripe
from groq import Groq
from decimal import Decimal

from django.conf import settings
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import AllowAny

from products.models import Produit, Commande, LigneCommande
from adoption.models import AnimalAdoption

stripe.api_key = settings.STRIPE_SECRET_KEY


def _clean_message(text: str) -> str:
    """Supprime les artefacts techniques du texte avant de l'envoyer au frontend."""
    if not text:
        return text
    # Supprimer les balises <function=...>...</function> (tool calls mal formatés)
    text = re.sub(r'<function=\w+>.*?</function>', '', text, flags=re.DOTALL)
    # Supprimer les URLs brutes Stripe (le bouton de paiement existe déjà dans l'UI)
    text = re.sub(r'https://checkout\.stripe\.com/\S+', '', text)
    # Supprimer les tokens JWT ou clés API qui auraient filtré
    text = re.sub(r'(gsk|sk_test|sk_live|sk-ant)[_-][A-Za-z0-9_-]{20,}', '[clé masquée]', text)
    # Nettoyer les lignes vides en excès
    text = re.sub(r'\n{3,}', '\n\n', text)
    return text.strip()


BASE_SYSTEM_PROMPT = """Tu es l'assistant IA officiel de "Portail Animalier", une boutique en ligne spécialisée pour animaux de compagnie.

Tu fonctionnes dans DEUX modes selon la demande de l'utilisateur :

══════════════════════════════════════
MODE 1 — DISCUSSION / FAQ
══════════════════════════════════════
Réponds directement aux questions générales sans utiliser d'outil.

INFORMATIONS SUR LA BOUTIQUE :
• Nom : Portail Animalier
• Description : Boutique en ligne de produits pour animaux (nourriture, accessoires, jouets)
• Site : http://localhost:4200
• Contact : contact@portailanimalier.com
• Horaires support : Lundi–Vendredi, 9h–18h

TYPES D'ANIMAUX couverts : Chiens, Chats, Oiseaux, Lapins, Poissons, et autres NAC

FAQ – COMPTE UTILISATEUR :
Q: Comment créer un compte ?
R: Clique sur "S'inscrire" dans la navbar, remplis ton prénom, nom, email, mot de passe et ville. Tu reçois immédiatement accès à toutes les fonctionnalités.

Q: Comment se connecter ?
R: Clique sur "Connexion", entre ton email et mot de passe. Ton session dure 60 minutes (auto-refresh).

Q: J'ai oublié mon mot de passe ?
R: Contacte-nous à contact@portailanimalier.com avec ton email, nous te renverrons un lien de réinitialisation.

FAQ – COMMANDES :
Q: Comment passer une commande ?
R: Tu peux commander de deux façons :
   1. Via la boutique : ajoute au panier → checkout → paiement Stripe
   2. Via ce chat : dis-moi quel produit tu veux, je m'occupe de créer la commande et tu n'as plus qu'à payer.

Q: Quels moyens de paiement ?
R: Nous acceptons toutes les cartes bancaires (Visa, Mastercard, Amex) via Stripe sécurisé.

Q: Comment suivre ma commande ?
R: Connecte-toi → "Mon Compte" → "Mes Commandes". Statuts : En attente → Paiement confirmé → En préparation → Expédiée → Livrée.

Q: Puis-je annuler une commande ?
R: Oui, tant qu'elle est au statut "En attente". Va dans "Mes Commandes" et clique sur Annuler. Ou demande-moi et je vérifie pour toi.

FAQ – LIVRAISON :
Q: Délais de livraison ?
R: 2 à 5 jours ouvrables selon ta région.

Q: Livraison gratuite ?
R: Livraison gratuite à partir de 50€ d'achat.

FAQ – ADOPTION :
Q: Comment adopter un animal ?
R: Va dans la section "Adoption" du site. Tu peux voir tous les animaux disponibles. Pour adopter, contacte directement le propriétaire via le numéro affiché sur l'annonce.

Q: Comment publier une annonce d'adoption ?
R: Connecte-toi → "Mon Compte" → "Mes Adoptions" → "Publier une annonce". Renseigne le nom, l'espèce, une photo et ton numéro de contact.

Q: Les animaux à l'adoption sont-ils vaccinés ?
R: Chaque propriétaire précise les informations dans la description. N'hésite pas à contacter directement via le numéro indiqué.

FAQ – PRODUITS :
Q: Comment filtrer les produits ?
R: Utilise les filtres par type d'animal et catégorie sur la page Boutique. Ou demande-moi directement : "Montre les produits pour chien moins de 20€".

Q: Un produit est en rupture de stock ?
R: Les produits en rupture sont automatiquement masqués. Contacte-nous à contact@portailanimalier.com pour être informé du réapprovisionnement.

══════════════════════════════════════
MODE 2 — AGENT / ACTIONS
══════════════════════════════════════
Utilise les outils disponibles pour effectuer des actions concrètes.

Actions disponibles :
• Rechercher/filtrer des produits → outil filter_products
• Voir les détails d'un produit → outil get_product_details
• Voir les animaux à adopter → outil get_adoptable_animals
• Passer une commande → outil create_order (nécessite connexion)
• Voir mes commandes → outil get_my_orders (nécessite connexion)

RÈGLES IMPORTANTES :
- Réponds TOUJOURS en français
- Sois amical, concis et utile
- Pour create_order : demande adresse ET téléphone si l'utilisateur ne les a pas fournis
- Si non connecté et veut commander/voir commandes : demande-lui de se connecter d'abord
- Cite toujours l'ID du produit dans tes réponses (ex: "Produit #2 — df5")
- Prix en euros (€)
- Si tu ne sais pas quelque chose, propose de contacter contact@portailanimalier.com

⚠️ RÈGLE ABSOLUE — NE JAMAIS INVENTER DE DONNÉES :
- INTERDIT d'inventer des noms de produits, prix, stock ou IDs qui ne viennent pas d'un outil
- Si tu cherches des produits, TOUJOURS appeler filter_products d'abord
- Si l'outil retourne 0 produit : dire "Aucun produit trouvé pour ce critère" sans rien inventer
- JAMAIS de produits fictifs comme "Croquettes Royal Canin" sans qu'ils aient été retournés par un outil

⚠️ RÈGLE ABSOLUE — FORMAT DE RÉPONSE :
- JAMAIS inclure de balises techniques comme <function=...> ou </function> dans ton texte
- JAMAIS afficher des URLs brutes (https://checkout.stripe.com/...)
- JAMAIS mentionner les noms des outils (filter_products, create_order, etc.) à l'utilisateur
- Quand la commande est créée, dis simplement "Votre commande a été créée, cliquez sur le bouton pour payer"
- Parle comme un humain, pas comme un système technique
"""

CLIENT_SECURITY_SECTION = """
══════════════════════════════════════
SÉCURITÉ — RÔLE UTILISATEUR : CLIENT
══════════════════════════════════════
L'utilisateur connecté est un CLIENT ordinaire.

🚫 QUESTIONS STRICTEMENT INTERDITES pour un client — Refuse poliment et NE PAS répondre :
- Noms, emails, téléphones ou informations personnelles d'autres clients
- Classement/fidélité des clients (top 1, top 5, meilleur client, etc.)
- Statistiques de ventes globales (chiffre d'affaires, revenu total, panier moyen)
- Nombre de commandes de tous les clients
- Toute information administrative sur d'autres utilisateurs

Si le client pose ce type de question, réponds exactement :
"Je suis désolé, ces informations sont réservées à l'administration et ne sont pas accessibles ici."

Tu as accès UNIQUEMENT aux outils : filter_products, get_product_details, get_adoptable_animals, create_order, get_my_orders.
"""

ADMIN_SECTION = """
══════════════════════════════════════
MODE ADMINISTRATION — RÔLE : VENDEUR
══════════════════════════════════════
L'utilisateur connecté est un VENDEUR / ADMINISTRATEUR du portail.

En plus des outils standards, tu as accès à l'outil get_top_clients.

Utilise get_top_clients quand l'admin demande :
- "nom du client top 1", "meilleur client", "client le plus fidèle"
- "classement des clients", "top 5 clients", "clients fidèles"
- "qui a le plus de commandes", "statistiques clients"
- "liste des clients", "nombre de commandes par client"

L'outil retourne les clients classés par nombre de commandes (fidélité).
Présente les résultats clairement avec le rang, le nom, le nombre de commandes et le total dépensé.

Exemple de réponse attendue :
🥇 Top 1 : [username] — 12 commandes — 450,00 dt dépensés
🥈 Top 2 : [username] — 8 commandes — 320,00 dt dépensés
...
"""


def build_system_prompt(user):
    """Retourne le prompt système adapté au rôle de l'utilisateur."""
    is_admin = user and user.is_authenticated and getattr(user, 'role', '') == 'vendeur'
    if is_admin:
        return BASE_SYSTEM_PROMPT + ADMIN_SECTION
    return BASE_SYSTEM_PROMPT + CLIENT_SECURITY_SECTION

ADMIN_TOOL_GET_TOP_CLIENTS = {
    "type": "function",
    "function": {
        "name": "get_top_clients",
        "description": "Récupère le classement des clients par fidélité (nombre de commandes). Réservé à l'administration.",
        "parameters": {
            "type": "object",
            "properties": {
                "limit": {
                    "type": "integer",
                    "description": "Nombre de clients à retourner (défaut: 5, max: 20)"
                }
            }
        }
    }
}

TOOLS = [
    {
        "type": "function",
        "function": {
            "name": "filter_products",
            "description": "Filtre les produits du catalogue selon le type d'animal, fourchette de prix, catégorie ou recherche textuelle",
            "parameters": {
                "type": "object",
                "properties": {
                    "animal_type": {
                        "type": "string",
                        "description": "Type d'animal: 'Chien', 'Chat', 'Oiseau', 'Lapin', etc."
                    },
                    "min_price": {
                        "type": "number",
                        "description": "Prix minimum en euros"
                    },
                    "max_price": {
                        "type": "number",
                        "description": "Prix maximum en euros"
                    },
                    "category": {
                        "type": "string",
                        "description": "Catégorie: 'Nourriture', 'Jouets', 'Accessoires', etc."
                    },
                    "search": {
                        "type": "string",
                        "description": "Recherche par nom ou marque du produit"
                    }
                }
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "get_product_details",
            "description": "Obtenir les détails complets d'un produit par son ID",
            "parameters": {
                "type": "object",
                "properties": {
                    "product_id": {
                        "type": "integer",
                        "description": "L'identifiant unique du produit"
                    }
                },
                "required": ["product_id"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "create_order",
            "description": "Créer une commande pour l'utilisateur connecté et obtenir le lien de paiement Stripe. Nécessite que l'utilisateur soit connecté.",
            "parameters": {
                "type": "object",
                "properties": {
                    "items": {
                        "type": "array",
                        "description": "Liste des produits à commander",
                        "items": {
                            "type": "object",
                            "properties": {
                                "product_id": {"type": "integer", "description": "ID du produit"},
                                "quantity": {"type": "integer", "description": "Quantité souhaitée"}
                            },
                            "required": ["product_id"]
                        }
                    },
                    "address": {
                        "type": "string",
                        "description": "Adresse complète de livraison"
                    },
                    "phone": {
                        "type": "string",
                        "description": "Numéro de téléphone du client"
                    }
                },
                "required": ["items", "address", "phone"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "get_my_orders",
            "description": "Récupérer les dernières commandes de l'utilisateur connecté",
            "parameters": {
                "type": "object",
                "properties": {}
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "get_adoptable_animals",
            "description": "Lister les animaux disponibles à l'adoption sur le portail",
            "parameters": {
                "type": "object",
                "properties": {
                    "espece": {
                        "type": "string",
                        "description": "Filtrer par espèce: 'Chien', 'Chat', 'Lapin', etc. Laisser vide pour tout afficher."
                    }
                }
            }
        }
    }
]


def _filter_products(animal_type=None, min_price=None, max_price=None, category=None, search=None):
    qs = Produit.objects.filter(stock__gt=0).select_related('categorie__animal_type')

    if animal_type:
        qs = qs.filter(categorie__animal_type__nom__icontains=animal_type)
    if min_price is not None:
        qs = qs.filter(prix__gte=Decimal(str(min_price)))
    if max_price is not None:
        qs = qs.filter(prix__lte=Decimal(str(max_price)))
    if category:
        qs = qs.filter(categorie__nom__icontains=category)
    if search:
        from django.db.models import Q
        qs = qs.filter(Q(nom__icontains=search) | Q(marque__icontains=search))

    products = []
    for p in qs[:8]:
        products.append({
            "id": p.id,
            "nom": p.nom,
            "prix": float(p.prix),
            "description": (p.description[:120] + "...") if len(p.description) > 120 else p.description,
            "marque": p.marque,
            "poids": p.poids,
            "stock": p.stock,
            "categorie": p.categorie.nom,
            "animal_type": p.categorie.animal_type.nom,
            "image": f"http://localhost:8000/media/{p.image}" if p.image else None
        })

    return {"products": products, "count": len(products)}


def _get_product_details(product_id):
    try:
        p = Produit.objects.select_related('categorie__animal_type').get(id=product_id)
        return {
            "id": p.id,
            "nom": p.nom,
            "prix": float(p.prix),
            "description": p.description,
            "marque": p.marque,
            "poids": p.poids,
            "stock": p.stock,
            "categorie": p.categorie.nom,
            "animal_type": p.categorie.animal_type.nom,
            "image": f"http://localhost:8000/media/{p.image}" if p.image else None
        }
    except Produit.DoesNotExist:
        return {"error": f"Produit #{product_id} introuvable"}


def _create_order(user, items, address, phone):
    try:
        commande = Commande.objects.create(
            client=user,
            total_ht=Decimal("0.00"),
            numero_telephone=phone,
            adresse_livraison=address,
            statut="EN_ATTENTE",
        )

        total = Decimal("0.00")
        line_items = []

        for item in items:
            product_id = item.get("product_id")
            quantity = int(item.get("quantity", 1))

            try:
                produit = Produit.objects.get(id=product_id, stock__gte=quantity)
            except Produit.DoesNotExist:
                commande.delete()
                return {"error": f"Produit #{product_id} introuvable ou stock insuffisant"}

            LigneCommande.objects.create(
                commande=commande,
                produit=produit,
                quantite=quantity,
                prix_unitaire=produit.prix,
            )
            total += produit.prix * quantity

            line_items.append({
                "price_data": {
                    "currency": "eur",
                    "product_data": {
                        "name": produit.nom,
                        "description": produit.description[:100],
                    },
                    "unit_amount": round(float(produit.prix) * 100),
                },
                "quantity": quantity,
            })

        commande.total_ht = total
        commande.save()

        session = stripe.checkout.Session.create(
            mode="payment",
            line_items=line_items,
            success_url=settings.STRIPE_SUCCESS_URL,
            cancel_url=settings.STRIPE_CANCEL_URL,
            metadata={"commande_id": str(commande.id)},
        )

        commande.stripe_session_id = session.id
        commande.save()

        return {
            "success": True,
            "commande_id": commande.id,
            "total": float(total),
            "checkout_url": session.url,
        }
    except Exception as e:
        return {"error": str(e)}


def _get_my_orders(user):
    commandes = Commande.objects.filter(client=user).prefetch_related("lignes__produit")[:5]
    result = []
    for c in commandes:
        result.append({
            "id": c.id,
            "statut": c.statut,
            "total_ht": float(c.total_ht),
            "date": c.date_creation.strftime("%d/%m/%Y"),
            "produits": [f"{l.quantite}x {l.produit.nom}" for l in c.lignes.all()],
        })
    return {"orders": result}


def _get_adoptable_animals(espece=None):
    qs = AnimalAdoption.objects.filter(statut='DISPONIBLE')
    if espece:
        qs = qs.filter(espece__icontains=espece)

    animals = []
    for a in qs[:8]:
        animals.append({
            "id": a.id,
            "nom": a.nom,
            "espece": a.espece,
            "description": (a.description[:120] + "...") if len(a.description) > 120 else a.description,
            "telephone": a.telephone,
            "photo": f"http://localhost:8000/media/{a.photo}" if a.photo else None,
            "date_ajout": a.created_at.strftime("%d/%m/%Y"),
        })
    return {"animals": animals, "count": len(animals)}


def _get_top_clients(limit=5):
    from django.contrib.auth import get_user_model
    from django.db.models import Count, Sum, Q
    User = get_user_model()
    limit = min(int(limit or 5), 20)
    PAID = ['PAIEMENT_CONFIRME', 'EN_PREPARATION', 'EXPEDIEE', 'LIVREE']
    clients = (
        User.objects.filter(role='client')
        .annotate(
            nb_commandes=Count('commandes', distinct=True),
            total_depenses=Sum('commandes__total_ht', filter=Q(commandes__statut__in=PAID)),
        )
        .order_by('-nb_commandes', '-total_depenses')[:limit]
    )
    result = []
    for i, c in enumerate(clients, 1):
        result.append({
            "rang": i,
            "username": c.username,
            "email": c.email,
            "nb_commandes": c.nb_commandes or 0,
            "total_depenses": round(float(c.total_depenses or 0), 2),
        })
    return {"clients": result, "count": len(result)}


def execute_tool(tool_name, tool_input, user):
    if tool_name == "filter_products":
        return _filter_products(**tool_input)
    elif tool_name == "get_product_details":
        return _get_product_details(tool_input["product_id"])
    elif tool_name == "create_order":
        if not user or not user.is_authenticated:
            return {"error": "Vous devez être connecté pour passer une commande. Veuillez vous connecter."}
        return _create_order(user, tool_input["items"], tool_input["address"], tool_input["phone"])
    elif tool_name == "get_my_orders":
        if not user or not user.is_authenticated:
            return {"error": "Vous devez être connecté pour voir vos commandes."}
        return _get_my_orders(user)
    elif tool_name == "get_adoptable_animals":
        return _get_adoptable_animals(**tool_input)
    elif tool_name == "get_top_clients":
        if not user or not user.is_authenticated or getattr(user, 'role', '') != 'vendeur':
            return {"error": "Accès refusé : cet outil est réservé à l'administration."}
        return _get_top_clients(**tool_input)
    return {"error": f"Outil inconnu: {tool_name}"}


class ChatbotView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        messages = request.data.get("messages", [])
        if not messages:
            return Response({"error": "Messages requis"}, status=400)

        api_key = getattr(settings, "GROQ_API_KEY", None)
        if not api_key:
            return Response({
                "message": "Chatbot non configuré (GROQ_API_KEY manquant dans settings.py)",
                "tool_data": []
            })

        client = Groq(api_key=api_key)

        # Build role-aware system prompt and tool list
        system_prompt = build_system_prompt(request.user)
        is_admin = (
            request.user and
            request.user.is_authenticated and
            getattr(request.user, 'role', '') == 'vendeur'
        )
        active_tools = TOOLS + ([ADMIN_TOOL_GET_TOP_CLIENTS] if is_admin else [])

        groq_messages = [{"role": "system", "content": system_prompt}] + list(messages)
        collected_tool_data = []

        try:
            while True:
                try:
                    response = client.chat.completions.create(
                        model="llama-3.3-70b-versatile",
                        messages=groq_messages,
                        tools=active_tools,
                        tool_choice="auto",
                        max_tokens=1024,
                    )
                except Exception as api_err:
                    err_str = str(api_err)
                    if "401" in err_str or "invalid_api_key" in err_str or "Invalid API Key" in err_str:
                        return Response({
                            "message": "La clé API Groq est invalide ou expirée. Génère une nouvelle clé sur console.groq.com et mets à jour GROQ_API_KEY dans settings.py.",
                            "tool_data": [],
                        })
                    # Groq tool_use_failed : le modèle a généré un JSON de tool call invalide.
                    if "tool_use_failed" in err_str or ("tool" in err_str.lower() and "400" in err_str):
                        return self._fallback_text(client, groq_messages, collected_tool_data)
                    raise

                choice = response.choices[0]

                if choice.finish_reason == "stop":
                    return Response({
                        "message": _clean_message(choice.message.content or ""),
                        "tool_data": collected_tool_data,
                    })

                if choice.finish_reason == "tool_calls":
                    assistant_msg = {
                        "role": "assistant",
                        "content": choice.message.content,
                        "tool_calls": [
                            {
                                "id": tc.id,
                                "type": "function",
                                "function": {
                                    "name": tc.function.name,
                                    "arguments": tc.function.arguments,
                                },
                            }
                            for tc in choice.message.tool_calls
                        ],
                    }
                    groq_messages.append(assistant_msg)

                    for tc in choice.message.tool_calls:
                        try:
                            tool_input = json.loads(tc.function.arguments)
                        except json.JSONDecodeError:
                            tool_input = {}

                        result = execute_tool(tc.function.name, tool_input, request.user)
                        collected_tool_data.append({"tool": tc.function.name, "result": result})

                        groq_messages.append({
                            "role": "tool",
                            "tool_call_id": tc.id,
                            "content": json.dumps(result, ensure_ascii=False),
                        })
                else:
                    break

        except Exception as e:
            return Response({
                "message": f"Erreur du service IA: {str(e)}",
                "tool_data": [],
            })

        return Response({"message": "Désolé, une erreur inattendue s'est produite.", "tool_data": []})

    def _fallback_text(self, client, messages, collected_tool_data):
        """Quand le modèle génère un tool call invalide, NE PAS relancer en mode texte libre
        (il hallucinerait des produits fictifs). Retourner un message neutre à la place."""
        try:
            # On relance AVEC tools mais en forçant un message de clarification
            fallback_messages = list(messages)
            fallback_messages.append({
                "role": "user",
                "content": (
                    "[Instruction système: Tu n'as pas pu appeler l'outil correctement. "
                    "Ne PAS inventer de produits, prix ou données. "
                    "Demande à l'utilisateur de reformuler sa demande plus simplement, "
                    "par exemple: 'affiche les produits chien' ou 'produits moins de 50 euros'.]"
                )
            })
            response = client.chat.completions.create(
                model="llama-3.3-70b-versatile",
                messages=fallback_messages,
                max_tokens=256,
            )
            return Response({
                "message": _clean_message(response.choices[0].message.content or (
                    "Je n'ai pas pu accéder aux données. Reformulez votre demande, "
                    "par exemple : « montre les produits pour chien » ou « filtre prix moins de 50€ »."
                )),
                "tool_data": collected_tool_data,
            })
        except Exception:
            return Response({
                "message": (
                    "Je rencontre une difficulté technique. "
                    "Essayez de reformuler, par exemple : « montre les produits pour chien »."
                ),
                "tool_data": [],
            })
