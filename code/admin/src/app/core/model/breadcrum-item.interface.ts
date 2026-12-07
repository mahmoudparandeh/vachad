export interface BreadcrumbItem {
  label?: string;
  disabled?: boolean;
  url: string;
  queryParams: Record<string, string>;
}
