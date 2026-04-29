import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, Validators, ReactiveFormsModule } from '@angular/forms';
import { ProductService } from '../../core/services/product.service';
import { Categorie, AnimalType } from '../../core/models';

@Component({
  selector: 'app-admin-categories',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './admin-categories.component.html',
  styleUrls: ['./admin-categories.component.css']
})
export class AdminCategoriesComponent implements OnInit {
  private service = inject(ProductService);
  private fb = inject(FormBuilder);

  categories = signal<Categorie[]>([]);
  animalTypes = signal<AnimalType[]>([]);
  showModal = signal(false);
  editing = signal<Categorie | null>(null);
  saving = signal(false);
  errorMsg = signal('');
  previewUrl = signal<string>('');   // ✅ déclaration manquante
  selectedFile: File | null = null;

  form = this.fb.group({
    nom: ['', Validators.required],
    animal_type: ['', Validators.required]
  });

  ngOnInit() {
    this.load();
    this.service.adminGetAnimalTypes().subscribe(a => this.animalTypes.set(a));
  }

  load() {
    this.service.adminGetCategories().subscribe(c => this.categories.set(c));
  }

  openModal(cat?: Categorie) {
    this.errorMsg.set('');
    this.selectedFile = null;
    this.previewUrl.set('');
    if (cat) {
      this.editing.set(cat);
      this.form.patchValue({ nom: cat.nom, animal_type: String(cat.animal_type.id) });
    } else {
      this.editing.set(null);
      this.form.reset();
    }
    this.showModal.set(true);
  }

  closeModal() {
    this.showModal.set(false);
    this.form.reset();
  }

  onFileChange(e: Event) {
    const input = e.target as HTMLInputElement;
    if (input.files?.[0]) {
      this.selectedFile = input.files[0];
      this.previewUrl.set(URL.createObjectURL(input.files[0]));
    }
  }

  submit() {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.saving.set(true);
    const fd = new FormData();
    fd.append('nom', this.form.value.nom!);
    fd.append('animal_type', this.form.value.animal_type!);
    if (this.selectedFile) fd.append('image', this.selectedFile);

    const cat = this.editing();
    const req = cat
      ? this.service.adminUpdateCategorie(cat.id, fd)
      : this.service.adminCreateCategorie(fd);

    req.subscribe({
      next: () => { this.saving.set(false); this.closeModal(); this.load(); },
      error: (err) => { this.saving.set(false); this.errorMsg.set(err.error?.detail || 'Erreur'); }
    });
  }

  delete(c: Categorie) {
    if (!confirm(`Supprimer "${c.nom}" ?`)) return;
    this.service.adminDeleteCategorie(c.id).subscribe(() => this.load());
  }
}