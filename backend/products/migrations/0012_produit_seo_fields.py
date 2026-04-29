from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('products', '0011_add_remise_promo_commande'),
    ]

    operations = [
        migrations.AddField(
            model_name='produit',
            name='seo_title',
            field=models.CharField(blank=True, max_length=70),
        ),
        migrations.AddField(
            model_name='produit',
            name='seo_description',
            field=models.CharField(blank=True, max_length=200),
        ),
        migrations.AddField(
            model_name='produit',
            name='seo_slug',
            field=models.SlugField(blank=True, max_length=120),
        ),
    ]
