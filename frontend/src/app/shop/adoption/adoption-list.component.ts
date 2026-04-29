import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink, Router } from '@angular/router';
import { AdoptionService } from '../../core/services/adoption.service';
import { AuthService } from '../../core/services/auth.service';
import { AnimalAdoption, AnimalComment } from '../../core/models';
import { NavbarComponent } from '../../home/navbar/navbar.component';

@Component({
  selector: 'app-adoption-list',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, NavbarComponent],
  templateUrl: './adoption-list.component.html',
  styleUrl: './adoption-list.component.css'
})
export class AdoptionListComponent implements OnInit {
  private svc    = inject(AdoptionService);
  private auth   = inject(AuthService);
  private router = inject(Router);

  animals   = signal<AnimalAdoption[]>([]);
  loading   = signal(true);
  error     = signal('');
  search    = signal('');
  filterEspece = signal('');

  // Detail panel
  selected        = signal<AnimalAdoption | null>(null);
  comments        = signal<AnimalComment[]>([]);
  newComment      = signal('');
  replyingTo      = signal<AnimalComment | null>(null);
  commentLoading  = signal(false);
  expandedReplies = signal<Set<number>>(new Set());
  likesMap       = signal<Record<number, number>>({});
  likedSet       = signal<Set<number>>(new Set());

  isLoggedIn    = this.auth.isLoggedIn;
  showAuthDialog = signal(false);

  especes = signal<string[]>([]);

  ngOnInit() {
    this.svc.getAnimalsDisponibles().subscribe({
      next: (data) => {
        this.animals.set(data);
        const unique = [...new Set(data.map(a => a.espece))];
        this.especes.set(unique);

        const likesMap: Record<number, number> = {};
        const likedSet = new Set<number>();
        data.forEach((a: any) => {
          likesMap[a.id] = a.likes_count ?? 0;
          if (a.user_liked) likedSet.add(a.id);
        });
        this.likesMap.set(likesMap);
        this.likedSet.set(likedSet);

        this.loading.set(false);
      },
      error: () => { this.error.set('Impossible de charger les annonces.'); this.loading.set(false); }
    });
  }

  get filtered(): AnimalAdoption[] {
    const q = this.search().toLowerCase();
    const e = this.filterEspece();
    return this.animals().filter(a =>
      (!q || a.nom.toLowerCase().includes(q) || a.espece.toLowerCase().includes(q) || (a.description || '').toLowerCase().includes(q)) &&
      (!e || a.espece === e)
    );
  }

  photoUrl(a: AnimalAdoption): string {
    if (!a.photo) return '';
    if (a.photo.startsWith('http')) return a.photo;
    return `http://127.0.0.1:8000${a.photo}`;
  }

  openDetail(animal: AnimalAdoption) {
    this.selected.set(animal);
    this.newComment.set('');
    this.svc.getComments(animal.id).subscribe({
      next: (data) => this.comments.set(data),
      error: () => this.comments.set([])
    });
  }

  closeDetail() { this.selected.set(null); }

  toggleLike(animal: AnimalAdoption) {
    if (!this.isLoggedIn()) return;
    const liked = this.likedSet();
    if (liked.has(animal.id)) {
      this.svc.unlikeAnimal(animal.id).subscribe({
        next: (r) => {
          this.likesMap.update(m => ({ ...m, [animal.id]: r.likes_count }));
          const s = new Set(this.likedSet()); s.delete(animal.id); this.likedSet.set(s);
        }
      });
    } else {
      this.svc.likeAnimal(animal.id).subscribe({
        next: (r) => {
          this.likesMap.update(m => ({ ...m, [animal.id]: r.likes_count }));
          const s = new Set(this.likedSet()); s.add(animal.id); this.likedSet.set(s);
        }
      });
    }
  }

  startReply(comment: AnimalComment) {
    this.replyingTo.set(comment);
    this.newComment.set(`@${comment.username} `);
    const s = new Set(this.expandedReplies()); s.add(comment.id); this.expandedReplies.set(s);
  }

  cancelReply() { this.replyingTo.set(null); this.newComment.set(''); }

  toggleReplies(id: number) {
    const s = new Set(this.expandedReplies());
    s.has(id) ? s.delete(id) : s.add(id);
    this.expandedReplies.set(s);
  }

  isExpanded(id: number) { return this.expandedReplies().has(id); }

  submitComment() {
    const sel = this.selected();
    const content = this.newComment().trim();
    if (!sel || !content) return;
    this.commentLoading.set(true);
    const parentId = this.replyingTo()?.id;
    this.svc.addComment(sel.id, content, parentId).subscribe({
      next: (c) => {
        if (parentId) {
          this.comments.update(arr => arr.map(cm =>
            cm.id === parentId
              ? { ...cm, replies: [...(cm.replies ?? []), { id: c.id, user: c.user, username: c.username, content: c.content, created_at: c.created_at }] }
              : cm
          ));
        } else {
          this.comments.update(arr => [c, ...arr]);
        }
        this.newComment.set('');
        this.replyingTo.set(null);
        this.commentLoading.set(false);
      },
      error: () => this.commentLoading.set(false)
    });
  }

  handlePostAnnonce() {
    if (this.isLoggedIn()) {
      this.router.navigate(['/account/my-adoptions']);
    } else {
      this.showAuthDialog.set(true);
    }
  }

  goToLogin() {
    this.showAuthDialog.set(false);
    this.router.navigate(['/login'], { queryParams: { next: '/account/my-adoptions' } });
  }

  formatDate(d: string) {
    return new Date(d).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' });
  }

  getLikes(id: number) { return this.likesMap()[id] ?? 0; }
  isLiked(id: number)  { return this.likedSet().has(id); }
}
