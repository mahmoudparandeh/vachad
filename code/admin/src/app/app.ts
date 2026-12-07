import { Component, inject, OnInit } from '@angular/core';
import { ConfigStore } from './core/store/config.store';
import { MainComponent } from './layout/main/main.component';

@Component({
  imports: [MainComponent],
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App implements OnInit {
  private readonly configStore = inject(ConfigStore);
  ngOnInit(): void {
    this.configStore.initDevice();
  }
}
