import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, Validators, ReactiveFormsModule } from '@angular/forms';
import { ProductService } from '../../core/services/product.service';
import { Produit, Categorie } from '../../core/models';

@Component({
  selector: 'app-admin-products',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
templateUrl: './admin-products.component.html',
  styleUrls: ['./admin-products.component.css']
})
export class AdminProductsComponent implements OnInit {
  private productService = inject(ProductService);
  private fb = inject(FormBuilder);

  products = signal<Produit[]>([]);
  categories = signal<Categorie[]>([]);
  loading = signal(true);
  showModal = signal(false);
  editingProduct = signal<Produit | null>(null);
  saving = signal(false);
  errorMsg = signal('');
  selectedFile: File | null = null;

  form = this.fb.group({
    nom: ['', Validators.required],
    prix: ['', Validators.required],
    stock: [0, Validators.required],
    description: ['', Validators.required],
    categorie: ['', Validators.required],
    poids: [''],
    marque: ['']
  });

  ngOnInit() {
    this.loadProducts();
    this.productService.getCategories().subscribe(c => this.categories.set(c));
  }

  loadProducts() {
    this.loading.set(true);
    this.productService.adminGetProducts().subscribe({
      next: p => { this.products.set(p); this.loading.set(false); },
      error: () => this.loading.set(false)
    });
  }

  openModal(product?: Produit) {
    this.errorMsg.set('');
    this.selectedFile = null;
    if (product) {
      this.editingProduct.set(product);
      this.form.patchValue({
        nom: product.nom,
        prix: product.prix,
        stock: product.stock,
        description: product.description,
        categorie: String(product.categorie.id),
        poids: product.poids || '',
        marque: product.marque || ''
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

    const fd = new FormData();
    const val = this.form.value;
    fd.append('nom', val.nom!);
    fd.append('prix', val.prix!);
    fd.append('stock', String(val.stock));
    fd.append('description', val.description!);
    fd.append('categorie', val.categorie!);
    if (val.poids) fd.append('poids', val.poids);
    if (val.marque) fd.append('marque', val.marque);
    if (this.selectedFile) fd.append('image', this.selectedFile);

    const editing = this.editingProduct();
    const req = editing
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
