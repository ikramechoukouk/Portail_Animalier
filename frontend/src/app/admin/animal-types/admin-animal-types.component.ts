import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, Validators, ReactiveFormsModule } from '@angular/forms';
import { ProductService } from '../../core/services/product.service';
import { AnimalType } from '../../core/models';

@Component({
  selector: 'app-admin-animal-types',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './admin-animal-types.component.html',
  styleUrls: ['./admin-animal-types.component.css']
})
export class AdminAnimalTypesComponent implements OnInit {
  private service = inject(ProductService);
  private fb = inject(FormBuilder);

  types = signal<AnimalType[]>([]);
  showModal = signal(false);
  editing = signal<AnimalType | null>(null);
  saving = signal(false);
  errorMsg = signal('');

  form = this.fb.group({
    nom: ['', Validators.required],
    emoji: ['🐾']
  });

  ngOnInit() { this.load(); }

  load() {
    this.service.adminGetAnimalTypes().subscribe(t => this.types.set(t));
  }

  openModal(type?: AnimalType) {
    this.errorMsg.set('');
    if (type) {
      this.editing.set(type);
      this.form.patchValue({ nom: type.nom, emoji: type.emoji });
    } else {
      this.editing.set(null);
      this.form.reset({ emoji: '🐾' });
    }
    this.showModal.set(true);
  }

  closeModal() { this.showModal.set(false); this.form.reset(); }

  submit() {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.saving.set(true);
    const data = { nom: this.form.value.nom!, emoji: this.form.value.emoji! };
    const type = this.editing();
    const req = type ? this.service.adminUpdateAnimalType(type.id, data) : this.service.adminCreateAnimalType(data);
    req.subscribe({
      next: () => { this.saving.set(false); this.closeModal(); this.load(); },
      error: (err) => { this.saving.set(false); this.errorMsg.set(err.error?.detail || JSON.stringify(err.error) || 'Erreur'); }
    });
  }

  delete(t: AnimalType) {
    if (!confirm(`Supprimer "${t.nom}" ? Cela supprimera aussi ses catégories !`)) return;
    this.service.adminDeleteAnimalType(t.id).subscribe(() => this.load());
  }
}
