import { Component, inject, signal, OnInit, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, Validators, ReactiveFormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { ProductService } from '../../core/services/product.service';
import { Produit, Categorie, AnimalType } from '../../core/models';

@Component({
  selector: 'app-admin-products',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './admin-products.component.html',
  styleUrls: ['./admin-products.component.css']
})
export class AdminProductsComponent implements OnInit {
  private productService = inject(ProductService);
  private fb             = inject(FormBuilder);
  private http           = inject(HttpClient);

  products       = signal<Produit[]>([]);
  categories     = signal<Categorie[]>([]);
  animalTypes    = signal<AnimalType[]>([]);
  loading        = signal(true);

  groupedCategories = computed(() => {
    const types = this.animalTypes();
    const cats  = this.categories();
    return types.map(t => ({
      type: t,
      cats: cats.filter(c => c.animal_type?.id === t.id),
    })).filter(g => g.cats.length > 0);
  });
  showModal      = signal(false);
  editingProduct = signal<Produit | null>(null);
  saving         = signal(false);
  errorMsg       = signal('');
  selectedFile: File | null = null;

  outOfStock = computed(() => this.products().filter(p => p.stock === 0));

  // SEO panel
  seoExpanded   = signal(false);
  seoGenerating = signal(false);
  seoError      = signal('');

  form = this.fb.group({
    nom:             ['', Validators.required],
    prix:            ['', Validators.required],
    stock:           [0,  Validators.required],
    description:     ['', Validators.required],
    categorie:       ['', Validators.required],
    poids:           [''],
    marque:          [''],
    seo_title:       [''],
    seo_description: [''],
    seo_slug:        [''],
  });

  // ── SEO Score (Yoast-inspired, 0–100) ─────────────────────────────
  get seoScore(): number {
    const title = this.form.value.seo_title || '';
    const desc  = this.form.value.seo_description || '';
    const slug  = this.form.value.seo_slug || '';
    let score = 0;
    // Title: ideal 50-60 chars
    if (title.length >= 50 && title.length <= 60) score += 40;
    else if (title.length >= 30 && title.length <= 70) score += 22;
    else if (title.length > 0) score += 8;
    // Description: ideal 140-160 chars
    if (desc.length >= 140 && desc.length <= 160) score += 40;
    else if (desc.length >= 100 && desc.length <= 170) score += 22;
    else if (desc.length > 0) score += 8;
    // Slug: valid kebab-case
    if (slug && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) score += 20;
    else if (slug.length > 0) score += 10;
    return score;
  }

  get seoScoreLabel(): string {
    const s = this.seoScore;
    if (s >= 70) return 'Excellent';
    if (s >= 40) return 'Moyen';
    return 'Faible';
  }

  get seoScoreColor(): string {
    const s = this.seoScore;
    if (s >= 70) return '#16a34a';
    if (s >= 40) return '#d97706';
    return '#dc2626';
  }

  // ── Google SERP preview ────────────────────────────────────────────
  get serp() {
    const nom   = this.form.value.nom   || 'Nom du produit';
    const title = this.form.value.seo_title || nom;
    const desc  = this.form.value.seo_description || this.form.value.description || '';
    const raw   = this.form.value.seo_slug || nom.toLowerCase().replace(/\s+/g, '-');
    return {
      title: title.length > 60  ? title.slice(0, 57) + '…' : title,
      url:   `petworld.tn/produits/${raw}`,
      desc:  desc.length  > 155 ? desc.slice(0, 152) + '…' : desc,
    };
  }

  // ── Groq AI generation ─────────────────────────────────────────────
  generateSEO() {
    const nom = this.form.value.nom;
    if (!nom) { this.seoError.set("Remplissez d'abord le nom du produit."); return; }
    this.seoError.set('');
    this.seoGenerating.set(true);
    const token = localStorage.getItem('access_token') || '';
    const catId = this.form.value.categorie;
    const catName = this.categories().find(c => String(c.id) === String(catId))?.nom || '';
    this.http.post<any>(
      'http://127.0.0.1:8000/api/products/admin/generate-seo/',
      {
        nom,
        description: this.form.value.description || '',
        marque:      this.form.value.marque       || '',
        categorie:   catName,
      },
      { headers: { Authorization: `Bearer ${token}` } }
    ).subscribe({
      next: (data) => {
        this.form.patchValue({
          seo_title:       data.seo_title       || '',
          seo_description: data.seo_description || '',
          seo_slug:        data.seo_slug        || '',
        });
        this.seoGenerating.set(false);
      },
      error: (err) => {
        this.seoError.set(err?.error?.error || 'Erreur lors de la génération IA.');
        this.seoGenerating.set(false);
      }
    });
  }

  // ── Lifecycle ──────────────────────────────────────────────────────
  ngOnInit() {
    this.loadProducts();
    this.productService.getCategories().subscribe(c => this.categories.set(c));
    this.productService.getAnimalTypes().subscribe(t => this.animalTypes.set(t));
  }

  loadProducts() {
    this.loading.set(true);
    this.productService.adminGetProducts().subscribe({
      next: p => { this.products.set(p); this.loading.set(false); },
      error: ()  => this.loading.set(false)
    });
  }

  openModal(product?: Produit) {
    this.errorMsg.set('');
    this.seoError.set('');
    this.seoExpanded.set(false);
    this.selectedFile = null;
    if (product) {
      this.editingProduct.set(product);
      this.form.patchValue({
        nom:             product.nom,
        prix:            product.prix,
        stock:           product.stock,
        description:     product.description,
        categorie:       String(product.categorie.id),
        poids:           product.poids  || '',
        marque:          product.marque || '',
        seo_title:       (product as any).seo_title       || '',
        seo_description: (product as any).seo_description || '',
        seo_slug:        (product as any).seo_slug        || '',
      });
    } else {
      this.editingProduct.set(null);
      this.form.reset({ stock: 0 });
    }
    this.showModal.set(true);
  }

  closeModal() {
    this.showModal.set(false);
    this.form.reset();
  }

  onFileChange(event: Event) {
    const input = event.target as HTMLInputElement;
    if (input.files?.length) this.selectedFile = input.files[0];
  }

  submit() {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.saving.set(true);
    this.errorMsg.set('');

    const fd  = new FormData();
    const val = this.form.value;
    fd.append('nom',         val.nom!);
    fd.append('prix',        val.prix!);
    fd.append('stock',       String(val.stock));
    fd.append('description', val.description!);
    fd.append('categorie',   val.categorie!);
    if (val.poids)           fd.append('poids',           val.poids);
    if (val.marque)          fd.append('marque',          val.marque);
    if (val.seo_title)       fd.append('seo_title',       val.seo_title);
    if (val.seo_description) fd.append('seo_description', val.seo_description);
    if (val.seo_slug)        fd.append('seo_slug',        val.seo_slug);
    if (this.selectedFile)   fd.append('image',           this.selectedFile);

    const editing = this.editingProduct();
    const req     = editing
      ? this.productService.adminUpdateProduct(editing.id, fd)
      : this.productService.adminCreateProduct(fd);

    req.subscribe({
      next: () => { this.saving.set(false); this.closeModal(); this.loadProducts(); },
      error: (err) => { this.saving.set(false); this.errorMsg.set(err.error?.detail || 'Erreur'); }
    });
  }

  delete(p: Produit) {
    if (!confirm(`Supprimer "${p.nom}" ?`)) return;
    this.productService.adminDeleteProduct(p.id).subscribe(() => this.loadProducts());
  }
}
