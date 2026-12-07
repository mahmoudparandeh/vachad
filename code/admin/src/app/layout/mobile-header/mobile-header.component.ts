import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { HeaderCommonComponent } from '../header-common/header-common.component';

@Component({
  selector: 'app-mobile-header',
  imports: [HeaderCommonComponent],
  templateUrl: './mobile-header.component.html',
  styleUrl: './mobile-header.component.less',
})
export class MobileHeaderComponent {
  protected readonly router = inject(Router);
}
