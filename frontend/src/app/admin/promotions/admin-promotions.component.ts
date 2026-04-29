import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { PromotionService, Promotion } from '../../core/services/promotion.service';
import { CommandeService, Produit } from '../../core/services/commande.service';

interface Categorie { id: number; nom: string; animal_type: { nom: string; emoji: string }; }

@Component({
  selector: 'app-admin-promotions',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './admin-promotions.component.html',
  styleUrl: './admin-promotions.component.css',
})
export class AdminPromotionsComponent implements OnInit {
  private svc        = inject(PromotionService);
  private cmdSvc     = inject(CommandeService);

  promotions   = signal<Promotion[]>([]);
  allProducts  = signal<Produit[]>([]);
  loading      = signal(true);
  saving       = signal(false);
  showForm     = signal(false);
  successMsg   = signal('');
  errorMsg     = signal('');
  emailsSent   = signal<number | null>(null);
  prodSearch   = signal('');

  form = {
    titre:            '',
    description:      '',
    type_remise:      'PERCENT' as 'PERCENT' | 'FIXED',
    valeur:           '',
    code_promo:       '',
    date_debut:       '',
    date_fin:         '',
    portee:           'global' as 'global' | 'categorie' | 'produits',
    categorie_id:     '',
    quantite_limitee: false,
    quantite_max:     '',
  };
  selectedImage:    File | null = null;
  selectedProduits: Set<number> = new Set();

  categories = computed<Categorie[]>(() => {
    const seen = new Set<number>();
    const cats: Categorie[] = [];
    for (const p of this.allProducts()) {
      const c = p.categorie;
      if (c && !seen.has(c.id)) {
        seen.add(c.id);
        cats.push(c as unknown as Categorie);
      }
    }
    return cats.sort((a, b) => a.nom.localeCompare(b.nom));
  });

  filteredProducts = computed<Produit[]>(() => {
    const q = this.prodSearch().toLowerCase();
    return this.allProducts().filter(p =>
      !q || p.nom.toLowerCase().includes(q) || (p.marque || '').toLowerCase().includes(q)
    );
  });

  ngOnInit() {
    this.load();
    this.cmdSvc.getCatalogue().subscribe({
      next: p => this.allProducts.set(p),
      error: () => {}
    });
  }

  load() {
    this.svc.getAll().subscribe({
      next:  p => { this.promotions.set(p); this.loading.set(false); },
      error: () => this.loading.set(false),
    });
  }

  onImageChange(e: Event) {
    this.selectedImage = (e.target as HTMLInputElement).files?.[0] ?? null;
  }

  toggleProduit(id: number) {
    const s = new Set(this.selectedProduits);
    s.has(id) ? s.delete(id) : s.add(id);
    this.selectedProduits = s;
  }

  openForm()  { this.showForm.set(true);  this.resetForm(); }
  closeForm() { this.showForm.set(false); this.resetForm(); }

  resetForm() {
    this.form = {
      titre: '', description: '', type_remise: 'PERCENT', valeur: '',
      code_promo: '', date_debut: '', date_fin: '',
      portee: 'global', categorie_id: '', quantite_limitee: false, quantite_max: '',
    };
    this.selectedImage    = null;
    this.selectedProduits = new Set();
    this.prodSearch.set('');
    this.errorMsg.set('');
    this.successMsg.set('');
    this.emailsSent.set(null);
  }

  submit() {
    if (!this.form.titre || !this.form.description || !this.form.date_debut || !this.form.date_fin || !this.form.valeur) {
      this.errorMsg.set('Veuillez remplir les champs obligatoires (titre, description, valeur, dates).');
      return;
    }
    this.saving.set(true);
    this.errorMsg.set('');

    const fd = new FormData();
    fd.append('titre',       this.form.titre);
    fd.append('description', this.form.description);
    fd.append('type_remise', this.form.type_remise);
    fd.append('valeur',      this.form.valeur);
    fd.append('date_debut',  this.form.date_debut);
    fd.append('date_fin',    this.form.date_fin);
    if (this.form.code_promo) fd.append('code_promo', this.form.code_promo.toUpperCase());
    if (this.form.quantite_limitee && this.form.quantite_max) {
      fd.append('quantite_limitee', 'true');
      fd.append('quantite_max', this.form.quantite_max);
    }
    if (this.form.portee === 'categorie' && this.form.categorie_id) {
      fd.append('categorie', this.form.categorie_id);
    }
    if (this.form.portee === 'produits') {
      this.selectedProduits.forEach(id => fd.append('produits', id.toString()));
    }
    if (this.selectedImage) fd.append('image', this.selectedImage, this.selectedImage.name);

    this.svc.create(fd).subscribe({
      next: res => {
        this.saving.set(false);
        this.emailsSent.set(Number(res.emails_envoyes));
        this.successMsg.set(`Promotion créée ! ${res.emails_envoyes} email(s) envoyé(s).`);
        this.load();
        setTimeout(() => this.closeForm(), 3500);
      },
      error: err => {
        this.saving.set(false);
        this.errorMsg.set(err?.error?.detail || JSON.stringify(err?.error) || 'Erreur lors de la création.');
      },
    });
  }

  delete(id: number) {
    if (!confirm('Supprimer cette promotion ?')) return;
    this.svc.delete(id).subscribe({
      next: () => this.promotions.update(list => list.filter(p => p.id !== id)),
      error: () => alert('Erreur lors de la suppression.'),
    });
  }

  formatDate(iso: string) {
    return new Date(iso).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' });
  }

  porteeLabel(p: Promotion): string {
    if (p.categorie_id) return 'Catégorie';
    if (p.produits_ids?.length) return `${p.produits_ids.length} produit(s)`;
    return 'Globale';
  }
}
