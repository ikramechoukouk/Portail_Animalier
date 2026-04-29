from django.core.mail import send_mail
from django.conf import settings
from django.contrib.auth import get_user_model
from django.utils import timezone
from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Promotion
from .serializers import PromotionSerializer
from products.permissions import IsProprietaire

User = get_user_model()


def _send_promo_emails(promotion):
    """Envoie l'email de promotion à tous les abonnés."""
    recipients = list(
        User.objects.filter(accept_emails=True, is_active=True)
        .exclude(email='')
        .values_list('email', flat=True)
    )
    if not recipients:
        return 0

    remise_ligne = ''
    if promotion.remise_pct:
        remise_ligne = f'<p style="font-size:28px;font-weight:800;color:#702582;margin:0">{promotion.remise_pct}% de remise</p>'

    code_ligne = ''
    if promotion.code_promo:
        code_ligne = f'''
        <div style="margin:20px 0;padding:16px 24px;background:#f5eefa;border:2px dashed #702582;border-radius:12px;text-align:center">
            <p style="margin:0 0 6px;font-size:12px;color:#888;text-transform:uppercase;letter-spacing:.1em">Code promo</p>
            <p style="margin:0;font-size:24px;font-weight:900;letter-spacing:.2em;color:#702582">{promotion.code_promo}</p>
        </div>'''

    html = f'''
    <!DOCTYPE html>
    <html>
    <head><meta charset="utf-8"></head>
    <body style="margin:0;padding:0;background:#f4f4f4;font-family:'Helvetica Neue',Arial,sans-serif">
      <table width="100%" cellpadding="0" cellspacing="0">
        <tr><td align="center" style="padding:40px 20px">
          <table width="580" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:20px;overflow:hidden;box-shadow:0 4px 30px rgba(0,0,0,.1)">

            <!-- Header -->
            <tr><td style="background:linear-gradient(135deg,#5a1d6a,#9b3dbe);padding:36px;text-align:center">
              <p style="margin:0 0 6px;font-size:13px;color:rgba(255,255,255,.7);letter-spacing:.1em;text-transform:uppercase">🐾 PetWorld</p>
              <h1 style="margin:0;color:#fff;font-size:26px;font-weight:700">{promotion.titre}</h1>
            </td></tr>

            <!-- Body -->
            <tr><td style="padding:36px 40px;text-align:center">
              {remise_ligne}
              <p style="font-size:15px;color:#444;line-height:1.7;margin:16px 0 20px">{promotion.description}</p>
              {code_ligne}
              <p style="font-size:13px;color:#999;margin:20px 0 0">
                Valable du <strong style="color:#333">{promotion.date_debut.strftime('%d/%m/%Y')}</strong>
                au <strong style="color:#333">{promotion.date_fin.strftime('%d/%m/%Y')}</strong>
              </p>
            </td></tr>

            <!-- CTA -->
            <tr><td style="padding:0 40px 36px;text-align:center">
              <a href="http://localhost:4200/promotions"
                 style="display:inline-block;background:linear-gradient(135deg,#702582,#9b3dbe);color:#fff;
                        text-decoration:none;padding:14px 36px;border-radius:50px;
                        font-size:15px;font-weight:700;letter-spacing:.03em">
                Découvrir l'offre →
              </a>
            </td></tr>

            <!-- Footer -->
            <tr><td style="background:#f9f9f9;padding:20px 40px;text-align:center;border-top:1px solid #eee">
              <p style="margin:0;font-size:11px;color:#bbb">
                Vous recevez cet email car vous êtes abonné aux promotions PetWorld.<br>
                © {promotion.date_debut.year} PetWorld — Tous droits réservés
              </p>
            </td></tr>

          </table>
        </td></tr>
      </table>
    </body>
    </html>
    '''

    text = f"{promotion.titre}\n\n{promotion.description}\n\nValable du {promotion.date_debut} au {promotion.date_fin}"

    sent = 0
    batch_size = 50
    for i in range(0, len(recipients), batch_size):
        batch = recipients[i:i + batch_size]
        try:
            send_mail(
                subject=f'🐾 Promotion PetWorld — {promotion.titre}',
                message=text,
                from_email=settings.DEFAULT_FROM_EMAIL,
                recipient_list=batch,
                html_message=html,
                fail_silently=False,
            )
            sent += len(batch)
        except Exception:
            pass

    return sent


class PromotionListView(generics.ListAPIView):
    queryset = Promotion.objects.all()
    serializer_class = PromotionSerializer
    permission_classes = [AllowAny]


class PromotionCreateView(APIView):
    permission_classes = [IsProprietaire]

    def post(self, request):
        from products.models import Categorie, Produit as ProduitModel
        serializer = PromotionSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        promotion = serializer.save()

        # Portée catégorie
        categorie_id = request.data.get('categorie') or request.data.get('categorie_id')
        if categorie_id:
            try:
                promotion.categorie = Categorie.objects.get(pk=categorie_id)
            except Categorie.DoesNotExist:
                pass

        # Portée produits spécifiques
        produit_ids = request.data.getlist('produits') or request.data.getlist('produits[]')
        if produit_ids:
            prods = ProduitModel.objects.filter(pk__in=[int(x) for x in produit_ids if str(x).isdigit()])
            promotion.produits.set(prods)

        # Sync remise_pct pour email template
        if promotion.type_remise == 'PERCENT' and promotion.valeur:
            promotion.remise_pct = promotion.valeur

        promotion.save()

        nb_sent = _send_promo_emails(promotion)
        promotion.emails_envoyes = True
        promotion.save(update_fields=['emails_envoyes'])

        return Response({
            **PromotionSerializer(promotion).data,
            'emails_envoyes': nb_sent,
        }, status=status.HTTP_201_CREATED)


class PromotionDeleteView(generics.DestroyAPIView):
    queryset = Promotion.objects.all()
    serializer_class = PromotionSerializer
    permission_classes = [IsProprietaire]


class PromoValidateView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        code = request.query_params.get('code', '').strip()
        if not code:
            return Response({'valid': False, 'message': 'Code manquant'}, status=status.HTTP_400_BAD_REQUEST)
        today = timezone.now().date()
        try:
            promo = Promotion.objects.get(
                code_promo=code,
                date_debut__lte=today,
                date_fin__gte=today,
            )
            return Response({
                'valid':      True,
                'id':         promo.id,
                'titre':      promo.titre,
                'remise_pct': float(promo.remise_pct) if promo.remise_pct else None,
                'code_promo': promo.code_promo,
            })
        except Promotion.DoesNotExist:
            return Response({'valid': False, 'message': 'Code invalide ou expiré'}, status=status.HTTP_404_NOT_FOUND)
