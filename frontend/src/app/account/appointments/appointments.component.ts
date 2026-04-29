import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';

interface Appointment {
  id: number;
  service: string;
  pet: string;
  date: string;
  time: string;
  type: 'grooming' | 'vet' | 'training' | 'boarding';
  status: 'upcoming' | 'completed' | 'cancelled';
  notes?: string;
  price: number;
}

@Component({
  selector: 'app-appointments',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="appts-page">
      <div class="page-header">
        <div>
          <h1>📅 Rendez-vous & Services</h1>
          <p>Gérez vos rendez-vous et réservations</p>
        </div>
        <button class="book-btn" (click)="showBooking.set(true)">
          + Réserver un service
        </button>
      </div>

      <!-- Service Categories Quick Book -->
      <div class="service-cats">
        <div class="service-cat" *ngFor="let s of serviceTypes">
          <div class="sc-icon">{{ s.icon }}</div>
          <div class="sc-info">
            <div class="sc-name">{{ s.name }}</div>
            <div class="sc-price">à partir de {{ s.from }} DT</div>
          </div>
          <button class="sc-book" (click)="showBooking.set(true)">Réserver</button>
        </div>
      </div>

      <!-- Upcoming Appointments -->
      <div class="section">
        <h2>Prochains Rendez-vous</h2>
        <div class="appts-list">
          <div class="appt-card" *ngFor="let a of upcoming()">
            <div class="appt-date-badge" [ngClass]="a.type">
              <span class="appt-day">{{ a.date.split(' ')[0] }}</span>
              <span class="appt-month">{{ a.date.split(' ')[1] }}</span>
            </div>
            <div class="appt-details">
              <div class="appt-title">{{ a.service }}</div>
              <div class="appt-meta">
                <span>🐾 {{ a.pet }}</span>
                <span>🕐 {{ a.time }}</span>
                <span>💰 {{ a.price }} DT</span>
              </div>
              <div class="appt-notes" *ngIf="a.notes">📋 {{ a.notes }}</div>
            </div>
            <div class="appt-actions">
              <span class="appt-status upcoming">Confirmé</span>
              <button class="appt-btn cancel">Annuler</button>
              <button class="appt-btn reschedule">Reporter</button>
            </div>
          </div>
        </div>
      </div>

      <!-- History -->
      <div class="section">
        <h2>Historique</h2>
        <div class="history-list">
          <div class="hist-row" *ngFor="let a of history()">
            <div class="hist-icon" [ngClass]="a.type">{{ typeIcon(a.type) }}</div>
            <div class="hist-info">
              <div class="hist-title">{{ a.service }}</div>
              <div class="hist-meta">{{ a.pet }} · {{ a.date }} à {{ a.time }}</div>
            </div>
            <div class="hist-right">
              <span class="hist-price">{{ a.price }} DT</span>
              <span class="hist-status" [ngClass]="a.status">
                {{ a.status === 'completed' ? '✓ Terminé' : '✕ Annulé' }}
              </span>
            </div>
          </div>
        </div>
      </div>

      <!-- Booking Modal -->
      <div class="modal-overlay" *ngIf="showBooking()" (click)="showBooking.set(false)">
        <div class="modal" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <h2>🗓 Réserver un service</h2>
            <button (click)="showBooking.set(false)">✕</button>
          </div>
          <div class="modal-body">
            <div class="form-group">
              <label>Type de service</label>
              <div class="service-select-grid">
                <button class="service-opt" *ngFor="let s of serviceTypes"
                  [class.active]="selectedService() === s.name"
                  (click)="selectedService.set(s.name)">
                  {{ s.icon }} {{ s.name }}
                </button>
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label>Animal</label>
                <select>
                  <option>Max (Chien)</option>
                  <option>Luna (Chat)</option>
                  <option>Coco (Perroquet)</option>
                </select>
              </div>
              <div class="form-group">
                <label>Date</label>
                <input type="date" />
              </div>
              <div class="form-group">
                <label>Heure préférée</label>
                <select>
                  <option>09:00</option><option>10:00</option><option>11:00</option>
                  <option>14:00</option><option>15:00</option><option>16:00</option>
                </select>
              </div>
            </div>
            <div class="form-group">
              <label>Notes / Instructions spéciales</label>
              <textarea rows="3" placeholder="Informations particulières..."></textarea>
            </div>
            <button class="submit-btn">Confirmer la réservation</button>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    :host {
      --orange: #F97316;
      --orange-dark: #EA580C;
      --orange-glow: rgba(249,115,22,0.12);
      --dark-2: #1A1A1A;
      --dark-3: #242424;
      --dark-4: #2E2E2E;
      --text: #F5F5F5;
      --text-muted: #888;
      font-family: 'Satoshi', sans-serif;
      color: var(--text);
    }

    .appts-page { max-width: 900px; }
    .page-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 24px; }
    .page-header h1 { font-size: 22px; font-weight: 700; margin: 0 0 4px; }
    .page-header p { color: var(--text-muted); font-size: 13px; margin: 0; }

    .book-btn {
      background: var(--orange);
      color: #fff;
      border: none;
      padding: 10px 20px;
      border-radius: 10px;
      font-weight: 600;
      cursor: pointer;
    }
    .book-btn:hover { background: var(--orange-dark); }

    .service-cats {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 14px;
      margin-bottom: 28px;
    }

    .service-cat {
      background: var(--dark-2);
      border: 1px solid var(--dark-4);
      border-radius: 14px;
      padding: 16px;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
      text-align: center;
      transition: border-color 0.2s;
    }
    .service-cat:hover { border-color: var(--orange); }

    .sc-icon { font-size: 36px; }
    .sc-name { font-weight: 700; font-size: 14px; }
    .sc-price { font-size: 11px; color: var(--text-muted); }

    .sc-book {
      background: var(--orange-glow);
      border: 1px solid rgba(249,115,22,0.3);
      color: var(--orange);
      padding: 6px 16px;
      border-radius: 8px;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
      margin-top: 4px;
    }
    .sc-book:hover { background: var(--orange); color: #fff; }

    .section { margin-bottom: 28px; }
    .section h2 { font-size: 16px; font-weight: 700; margin-bottom: 14px; }

    .appts-list { display: flex; flex-direction: column; gap: 12px; }

    .appt-card {
      background: var(--dark-2);
      border: 1px solid var(--dark-4);
      border-radius: 14px;
      padding: 18px;
      display: flex;
      gap: 18px;
      align-items: center;
    }

    .appt-date-badge {
      border-radius: 12px;
      padding: 10px 14px;
      text-align: center;
      min-width: 52px;
      flex-shrink: 0;
    }
    .grooming { background: rgba(168,85,247,0.15); border: 1px solid rgba(168,85,247,0.3); }
    .vet { background: rgba(239,68,68,0.15); border: 1px solid rgba(239,68,68,0.3); }
    .training { background: rgba(34,197,94,0.15); border: 1px solid rgba(34,197,94,0.3); }
    .boarding { background: rgba(59,130,246,0.15); border: 1px solid rgba(59,130,246,0.3); }

    .appt-day { display: block; font-size: 22px; font-weight: 700; }
    .appt-month { display: block; font-size: 11px; color: var(--text-muted); }

    .appt-details { flex: 1; }
    .appt-title { font-weight: 700; font-size: 15px; margin-bottom: 6px; }
    .appt-meta { display: flex; gap: 14px; font-size: 12px; color: var(--text-muted); }
    .appt-notes { font-size: 12px; color: var(--text-muted); margin-top: 6px; }

    .appt-actions { display: flex; flex-direction: column; gap: 6px; align-items: flex-end; }

    .appt-status {
      font-size: 11px;
      font-weight: 600;
      padding: 3px 10px;
      border-radius: 20px;
      margin-bottom: 4px;
    }
    .appt-status.upcoming { background: rgba(34,197,94,0.15); color: #22C55E; }

    .appt-btn {
      padding: 6px 14px;
      border-radius: 8px;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
      border: 1px solid;
    }
    .appt-btn.cancel { background: transparent; border-color: rgba(239,68,68,0.3); color: #EF4444; }
    .appt-btn.reschedule { background: var(--orange-glow); border-color: rgba(249,115,22,0.3); color: var(--orange); }

    /* HISTORY */
    .history-list {
      background: var(--dark-2);
      border: 1px solid var(--dark-4);
      border-radius: 14px;
      overflow: hidden;
    }

    .hist-row {
      display: flex;
      align-items: center;
      gap: 14px;
      padding: 14px 18px;
      border-bottom: 1px solid var(--dark-4);
    }
    .hist-row:last-child { border-bottom: none; }

    .hist-icon {
      width: 36px; height: 36px;
      border-radius: 10px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 18px;
      flex-shrink: 0;
    }

    .hist-info { flex: 1; }
    .hist-title { font-size: 14px; font-weight: 600; }
    .hist-meta { font-size: 12px; color: var(--text-muted); }
    .hist-right { display: flex; flex-direction: column; align-items: flex-end; gap: 4px; }
    .hist-price { font-weight: 700; font-size: 14px; }

    .hist-status {
      font-size: 11px;
      font-weight: 600;
      padding: 2px 8px;
      border-radius: 20px;
    }
    .completed { background: rgba(34,197,94,0.15); color: #22C55E; }
    .cancelled { background: rgba(239,68,68,0.15); color: #EF4444; }

    /* MODAL */
    .modal-overlay {
      position: fixed; inset: 0;
      background: rgba(0,0,0,0.7);
      display: flex; align-items: center; justify-content: center;
      z-index: 1000;
    }

    .modal {
      background: var(--dark-2);
      border: 1px solid var(--dark-4);
      border-radius: 20px;
      width: 100%;
      max-width: 560px;
      padding: 24px;
    }

    .modal-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; }
    .modal-header h2 { margin: 0; font-size: 18px; }
    .modal-header button { background: var(--dark-3); border: 1px solid var(--dark-4); color: var(--text-muted); width: 30px; height: 30px; border-radius: 8px; cursor: pointer; }

    .form-group { display: flex; flex-direction: column; gap: 8px; margin-bottom: 16px; }
    .form-group label { font-size: 12px; color: var(--text-muted); font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; }

    .service-select-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; }
    .service-opt {
      padding: 10px;
      background: var(--dark-3);
      border: 1px solid var(--dark-4);
      border-radius: 10px;
      color: var(--text);
      font-size: 13px;
      cursor: pointer;
      transition: all 0.2s;
    }
    .service-opt.active, .service-opt:hover { border-color: var(--orange); color: var(--orange); background: var(--orange-glow); }

    .form-row { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }

    .form-group select, .form-group input, .form-group textarea {
      background: var(--dark-3);
      border: 1px solid var(--dark-4);
      border-radius: 8px;
      padding: 9px 12px;
      color: var(--text);
      font-size: 13px;
      outline: none;
    }
    .form-group input:focus, .form-group select:focus, .form-group textarea:focus { border-color: var(--orange); }
    .form-group textarea { resize: vertical; font-family: inherit; }

    .submit-btn {
      width: 100%;
      background: var(--orange);
      color: #fff;
      border: none;
      padding: 13px;
      border-radius: 10px;
      font-weight: 700;
      font-size: 15px;
      cursor: pointer;
    }
    .submit-btn:hover { background: var(--orange-dark); }

    @media (max-width: 700px) {
      .service-cats { grid-template-columns: repeat(2, 1fr); }
      .form-row { grid-template-columns: 1fr; }
    }
  `]
})
export class AppointmentsComponent {
  showBooking = signal(false);
  selectedService = signal('');

  serviceTypes = [
    { icon: '✂️', name: 'Toilettage', from: 30 },
    { icon: '🏥', name: 'Vétérinaire', from: 50 },
    { icon: '🎓', name: 'Dressage', from: 40 },
    { icon: '🏠', name: 'Pension', from: 25 },
  ];

  appointments: Appointment[] = [
    { id: 1, service: 'Toilettage complet', pet: 'Max', date: '05 Avr', time: '10:00', type: 'grooming', status: 'upcoming', price: 45, notes: 'Coupe courte style été' },
    { id: 2, service: 'Visite vétérinaire', pet: 'Luna', date: '08 Avr', time: '14:30', type: 'vet', status: 'upcoming', price: 60 },
    { id: 3, service: 'Dressage obéissance', pet: 'Max', date: '15 Avr', time: '09:00', type: 'training', status: 'upcoming', price: 40 },
    { id: 4, service: 'Toilettage bain', pet: 'Max', date: '10 Mar', time: '11:00', type: 'grooming', status: 'completed', price: 35 },
    { id: 5, service: 'Vaccin annuel', pet: 'Luna', date: '15 Feb', time: '16:00', type: 'vet', status: 'completed', price: 55 },
    { id: 6, service: 'Pension weekend', pet: 'Max', date: '01 Feb', time: '08:00', type: 'boarding', status: 'cancelled', price: 80 },
  ];

  upcoming() { return this.appointments.filter(a => a.status === 'upcoming'); }
  history() { return this.appointments.filter(a => a.status !== 'upcoming'); }

  typeIcon(type: string) {
    return { grooming: '✂️', vet: '🏥', training: '🎓', boarding: '🏠' }[type] || '📅';
  }
}
