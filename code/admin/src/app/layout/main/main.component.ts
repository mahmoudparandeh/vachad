import { NgClass } from '@angular/common';
import { Component, inject } from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';
import { SessionService } from '../../core/service/session.service';
import { ConfigStore } from '../../core/store/config.store';
import { HeaderComponent } from '../header/header.component';
import { MobileHeaderComponent } from '../mobile-header/mobile-header.component';

@Component({
  selector: 'app-main',
  imports: [RouterOutlet, HeaderComponent, MobileHeaderComponent, NgClass],
  templateUrl: './main.component.html',
  styleUrl: './main.component.less',
})
export class MainComponent {
  protected readonly sessionService = inject(SessionService);
  protected readonly router = inject(Router);
  protected readonly configStore = inject(ConfigStore);

  // Expose session signals for component usage
  protected readonly isLoggedIn = this.sessionService.loggedInSignal;
  protected readonly currentUser = this.sessionService.user;

}
