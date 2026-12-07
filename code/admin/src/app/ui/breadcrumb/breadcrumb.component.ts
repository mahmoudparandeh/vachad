import { NgClass } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, NavigationEnd, Router, RouterLink } from '@angular/router';
import { NzBreadCrumbComponent, NzBreadCrumbItemComponent } from 'ng-zorro-antd/breadcrumb';
import { filter } from 'rxjs';
import { BreadcrumbItem } from '../../core/model/breadcrum-item.interface';

@Component({
  selector: 'app-breadcrumb',
  standalone: true,
  imports: [NzBreadCrumbComponent, NzBreadCrumbItemComponent, RouterLink, NgClass],
  templateUrl: './breadcrumb.component.html',
})
export class BreadcrumbComponent implements OnInit {
  breadcrumbs = signal<BreadcrumbItem[]>([]);
  protected router = inject(Router);
  protected activatedRoute = inject(ActivatedRoute);

  ngOnInit() {
    this.breadcrumbs.set(this.createBreadcrumbs(this.activatedRoute.root));
    this.router.events.pipe(filter((event) => event instanceof NavigationEnd)).subscribe(() => {
      this.breadcrumbs.set(this.createBreadcrumbs(this.activatedRoute.root));
    });
  }

  private createBreadcrumbs(
    route: ActivatedRoute,
    url = '',
    breadcrumbs: BreadcrumbItem[] = [],
  ): BreadcrumbItem[] {
    const children: ActivatedRoute[] = route.children;

    if (children.length === 0) {
      return breadcrumbs;
    }

    for (const child of children) {
      const routeURL: string = child.snapshot.url.map((segment) => segment.path).join('/');
      if (routeURL !== '') {
        url += `/${routeURL}`;
      }
      const queryParams = child.snapshot.queryParams;
      const label = child.snapshot.data['breadcrumb'];
      const disabled = child.snapshot.data['disabled'];
      const breadcrumbExists = breadcrumbs.some((b) => b.label === label && b.url === url);
      if (label && !breadcrumbExists) {
        breadcrumbs.push({ label, url, disabled, queryParams });
      }
      this.createBreadcrumbs(child, url, breadcrumbs);
    }
    return breadcrumbs;
  }
}
