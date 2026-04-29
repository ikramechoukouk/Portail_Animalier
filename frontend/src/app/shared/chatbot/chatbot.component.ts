import {
  Component,
  ElementRef,
  ViewChild,
  AfterViewChecked,
  signal,
  inject,
  effect,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ChatbotService, ChatMessage, ProductResult, AnimalResult } from '../../core/services/chatbot.service';
import { AuthService } from '../../core/services/auth.service';

interface DisplayMessage {
  role: 'user' | 'assistant';
  text: string;
  products?: ProductResult[];
  animals?: AnimalResult[];
  checkoutUrl?: string;
  orderId?: number;
  orderTotal?: number;
  orders?: { id: number; statut: string; total_ht: number; date: string; produits: string[] }[];
  error?: string;
  loading?: boolean;
}

const WELCOME_MSG: DisplayMessage = {
  role: 'assistant',
  text: 'Bonjour! Je suis votre assistant Portail Animalier 🐾\nJe peux vous aider à trouver des produits, passer une commande ou consulter vos achats. Comment puis-je vous aider?',
};

@Component({
  selector: 'app-chatbot',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './chatbot.component.html',
  styleUrls: ['./chatbot.component.css'],
})
export class ChatbotComponent implements AfterViewChecked {
  @ViewChild('messagesContainer') private messagesContainer!: ElementRef;

  private auth           = inject(AuthService);
  private chatbotService = inject(ChatbotService);

  isOpen    = signal(false);
  userInput = '';
  isLoading = signal(false);

  private history: ChatMessage[] = [];

  displayMessages = signal<DisplayMessage[]>([{ ...WELCOME_MSG }]);

  constructor() {
    // Reset every time the user logs out
    effect(() => {
      if (!this.auth.isLoggedIn()) {
        this.resetChat();
      }
    });
  }

  private resetChat() {
    this.history = [];
    this.displayMessages.set([{ ...WELCOME_MSG }]);
    this.isOpen.set(false);
    this.userInput = '';
  }

  ngAfterViewChecked(): void {
    this.scrollToBottom();
  }

  toggleChat(): void {
    this.isOpen.update(v => !v);
  }

  sendMessage(): void {
    const text = this.userInput.trim();
    if (!text || this.isLoading()) return;

    this.userInput = '';
    this.displayMessages.update(msgs => [...msgs, { role: 'user', text }]);
    this.history.push({ role: 'user', content: text });
    this.displayMessages.update(msgs => [...msgs, { role: 'assistant', text: '', loading: true }]);
    this.isLoading.set(true);

    this.chatbotService.chat([...this.history]).subscribe({
      next: (res) => {
        this.displayMessages.update(msgs => msgs.filter(m => !m.loading));

        const displayMsg: DisplayMessage = { role: 'assistant', text: res.message };

        for (const td of res.tool_data) {
          if ((td.tool === 'filter_products' || td.tool === 'get_product_details') && td.result.products) {
            displayMsg.products = td.result.products;
          }
          if (td.tool === 'get_product_details' && td.result.id && !td.result.products) {
            displayMsg.products = [td.result as unknown as ProductResult];
          }
          if (td.tool === 'get_adoptable_animals' && td.result.animals) {
            displayMsg.animals = td.result.animals;
          }
          if (td.tool === 'create_order' && td.result.checkout_url) {
            displayMsg.checkoutUrl = td.result.checkout_url;
            displayMsg.orderId     = td.result.commande_id;
            displayMsg.orderTotal  = td.result.total;
          }
          if (td.tool === 'get_my_orders' && td.result.orders) {
            displayMsg.orders = td.result.orders;
          }
        }

        this.history.push({ role: 'assistant', content: res.message });
        this.displayMessages.update(msgs => [...msgs, displayMsg]);
        this.isLoading.set(false);
      },
      error: () => {
        this.displayMessages.update(msgs => msgs.filter(m => !m.loading));
        this.displayMessages.update(msgs => [
          ...msgs,
          { role: 'assistant', text: "Désolé, une erreur s'est produite. Veuillez réessayer." },
        ]);
        this.history.pop();
        this.isLoading.set(false);
      },
    });
  }

  onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      this.sendMessage();
    }
  }

  openPayment(url: string): void {
    window.open(url, '_blank');
  }

  private scrollToBottom(): void {
    try {
      if (this.messagesContainer) {
        this.messagesContainer.nativeElement.scrollTop =
          this.messagesContainer.nativeElement.scrollHeight;
      }
    } catch {}
  }

  getStatutLabel(statut: string): string {
    const labels: Record<string, string> = {
      EN_ATTENTE:          'En attente',
      PAIEMENT_CONFIRME:   'Payé',
      EN_PREPARATION:      'En préparation',
      EXPEDIEE:            'Expédiée',
      LIVREE:              'Livrée',
      ANNULEE:             'Annulée',
    };
    return labels[statut] ?? statut;
  }
}
