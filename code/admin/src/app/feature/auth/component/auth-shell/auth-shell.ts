import { Component, computed, input } from '@angular/core';
import { FEATURES } from '../../model/auth-const';

@Component({
  imports: [],
  selector: 'app-auth-shell',
  templateUrl: './auth-shell.html',
})
export class AuthShell {
  readonly heading = input.required<string>();
  readonly subheading = input<string>();
  /** 1-based current step; omit for pages without a step indicator. */
  readonly step = input<number>();
  readonly totalSteps = input(3);

  protected readonly features = FEATURES;
  protected readonly segments = computed(() =>
    Array.from({ length: this.totalSteps() }, (_, i) => i + 1),
  );
  protected readonly stepLabel = computed(() => {
    const s = this.step();
    if (!s) return null;
    const fa = new Intl.NumberFormat('fa-IR');
    return `مرحله ${fa.format(s)} از ${fa.format(this.totalSteps())}`;
  });
}
