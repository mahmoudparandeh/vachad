import { Component, Input, ViewEncapsulation } from '@angular/core';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { IconColor, IconName, IconSize, IconType } from './icon.types';

@Component({
  selector: 'app-icon',
  imports: [InlineSVGModule],
  templateUrl: './icon.component.html',
  styleUrl: './icon.component.less',
  encapsulation: ViewEncapsulation.None,
})
export class IconComponent {
  @Input({ required: true }) iconName!: IconName;
  @Input() iconSize: IconSize = 'x16';
  @Input() iconType: IconType = 'outline';
  @Input() color?: IconColor;
}
