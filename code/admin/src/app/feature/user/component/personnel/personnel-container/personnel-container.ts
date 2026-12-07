import { RelatedPersonnelService } from '../../../service/related-personnel';
import { PersonnelService } from '../../../service/personnel';
import { SessionService } from '../../../../../core/service/session.service';
import { mapApiError } from '../../../../../core/api/api-error';
import {
  afterNextRender,
  Component,
  DestroyRef,
  inject,
  Injector,
  signal,
  TemplateRef,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NzDividerComponent } from 'ng-zorro-antd/divider';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalRef, NzModalService } from 'ng-zorro-antd/modal';
import { filter, finalize, takeUntil } from 'rxjs';
import { Action } from '../../../../../core/model/action';
import { ConfirmService } from '../../../../../pattern/confirm/service/confirm';
import { ImportExport } from '../../../../../pattern/export/component/import-export/import-export';
import {
  ImportExportData,
  ImportExportResult,
} from '../../../../../pattern/export/model/import-export.model';
import { FilterService } from '../../../../../pattern/filter/services/filter.service';
import {
  PersonnelActionEvent,
  PersonnelDto,
  PersonnelFormValue,
  PersonnelRequest,
} from '../../../model/personnel.model';
import {
  RelatedPersonnelActionEvent,
  RelatedPersonnelDto,
  RelatedPersonnelFormValue,
} from '../../../model/related-personnel.model';
import { localImportConfirmationMessage } from '../../user-import-export';
import { PersonnelActionBar } from '../personnel-action-bar/personnel-action-bar';
import { PersonnelFormDrawer } from '../personnel-form-drawer/personnel-form-drawer';
import { personnelImportExportData, PersonnelSpreadsheetRow } from '../personnel-import-export';
import { PersonnelInfoDrawer } from '../personnel-info-drawer/personnel-info-drawer';
import { PersonnelList } from '../personnel-list/personnel-list';
import { RelationFormDrawer } from '../relation-form-drawer/relation-form-drawer';
import { RelationInfoDrawer } from '../relation-info-drawer/relation-info-drawer';

@Component({
  selector: 'app-personnel-container',
  imports: [
    NzDividerComponent,
    PersonnelActionBar,
    PersonnelFormDrawer,
    PersonnelInfoDrawer,
    PersonnelList,
    RelationFormDrawer,
    RelationInfoDrawer,
  ],
  providers: [FilterService],
  templateUrl: './personnel-container.html',
})
export class PersonnelContainer {
  protected readonly session = inject(SessionService);
  readonly detailLoading = signal(false);
  readonly detailError = signal('');
  private detailVersion = 0;
  private readonly service = inject(PersonnelService);
  private readonly companions = inject(RelatedPersonnelService);

  readonly personnelListRef = viewChild(PersonnelList);
  readonly newDrawerOpen = signal(false);
  readonly infoDrawerOpen = signal(false);
  readonly relatedInfoDrawerOpen = signal(false);
  readonly relationDrawerOpen = signal(false);
  readonly selectedPersonnel = signal<PersonnelDto[]>([]);
  readonly selectedPerson = signal<PersonnelFormValue | undefined>(undefined);
  readonly selectedRelatedPerson = signal<RelatedPersonnelFormValue | undefined>(undefined);
  readonly parentId = signal<string | number | undefined>(undefined);
  readonly viewedPerson = signal<PersonnelDto | undefined>(undefined);
  readonly viewedRelatedPerson = signal<RelatedPersonnelDto | undefined>(undefined);
  readonly importedPersonnel = signal<PersonnelSpreadsheetRow[]>([]);
  readonly importExportOpen = signal(false);
  request: Partial<PersonnelRequest> = {};
  private readonly confirmService = inject(ConfirmService);
  private readonly modals = inject(NzModalService);
  private readonly messages = inject(NzMessageService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly injector = inject(Injector);
  private readonly fileTitle =
    viewChild.required<TemplateRef<Record<string, never>>>('personnelFileTitle');
  private activeImportExport?: NzModalRef<
    ImportExport<PersonnelSpreadsheetRow>,
    ImportExportResult<PersonnelSpreadsheetRow>
  >;

  constructor() {
    this.session.contextChanged$.pipe(takeUntilDestroyed()).subscribe(() => {
      this.detailVersion++; this.detailLoading.set(false); this.detailError.set(''); this.newDrawerOpen.set(false); this.infoDrawerOpen.set(false);
      this.relationDrawerOpen.set(false); this.relatedInfoDrawerOpen.set(false); this.selectedPerson.set(undefined); this.selectedRelatedPerson.set(undefined); this.selectedPersonnel.set([]);
    });
    this.destroyRef.onDestroy(() => this.activeImportExport?.destroy());
  }

  openImportExport(event: MouseEvent): void {
    const trigger = event.currentTarget;
    if (
      !(trigger instanceof HTMLButtonElement) ||
      this.importExportOpen() ||
      this.personnelListRef()?.loading()
    )
      return;
    const modal = this.modals.create<
      ImportExport<PersonnelSpreadsheetRow>,
      ImportExportData<PersonnelSpreadsheetRow>,
      ImportExportResult<PersonnelSpreadsheetRow>
    >({
      nzTitle: this.fileTitle(),
      nzContent: ImportExport,
      nzData: personnelImportExportData(this.personnelListRef()?.data() ?? []),
      nzDirection: 'rtl',
      nzFooter: null,
      nzWidth: 'min(720px, calc(100vw - 32px))',
      nzCentered: true,
    });
    this.activeImportExport = modal;
    this.importExportOpen.set(true);
    modal.afterClose.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((result) => {
      this.activeImportExport = undefined;
      this.importExportOpen.set(false);
      afterNextRender(
        {
          write: () => {
            if (trigger.isConnected && !trigger.disabled) trigger.focus({ preventScroll: true });
          },
        },
        { injector: this.injector },
      );
      if (result?.action === 'import') {
        this.importedPersonnel.set(result.result.data);
        this.messages.info(localImportConfirmationMessage(result.result.data.length, 'پرسنل'), {
          nzDuration: 6000,
        });
      }
    });
  }

  onPersonnelAction(event: PersonnelActionEvent, resolved = false): void {
    const permission = event.action === 'view' ? 'personnel.read' : event.action === 'edit' ? 'personnel.update' : event.action === 'delete' ? 'personnel.delete' : 'personnel-companions.create';
    if (!this.session.hasPermission(permission)) return;
    if ((event.action === 'view' || event.action === 'edit') && !resolved) {
      const version = ++this.detailVersion; this.detailLoading.set(true); this.detailError.set('');
      this.service.get(event.personnel.id).pipe(takeUntil(this.session.requestsCancelled$), takeUntilDestroyed(this.destroyRef), finalize(() => { if (version === this.detailVersion) this.detailLoading.set(false); })).subscribe({
        next: detail => { if (version === this.detailVersion) this.onPersonnelAction({ ...event, personnel: detail }, true); },
        error: (error: unknown) => this.detailError.set(mapApiError(error).message),
      }); return;
    }

    const person = event.personnel;
    switch (event.action) {
      case 'edit':
        this.selectedPerson.set({
          id: person.id,
          person: person.person,
          name: person.name,
          lastName: person.lastName ?? '',
          fieldId: person.fieldId,
          personnelCode: person.personnelCode ?? '',
          mobileNumber: person.mobileNumber,
          nationalId: person.nationalId ?? '',
          fatherName: person.fatherName ?? '',
          positionId: person.positionId ?? null,
          unitId: person.unitId ?? null,
          gender: person.gender ?? null,
          cityId: person.cityId ?? null,
          companyId: person.companyId ?? null,
          birthDate: person.birthdate?.slice(0, 10) ?? '',
          orgStatus: person.orgStatus ?? null,
          avatar: person.avatar,
          status: person.status,
        });
        this.newDrawerOpen.set(true);
        break;
      case 'view':
        this.viewedPerson.set(person);
        this.infoDrawerOpen.set(true);
        break;
      case 'relation':
        this.selectedRelatedPerson.set(undefined);
        this.parentId.set(person.id);
        this.relationDrawerOpen.set(true);
        break;
      case 'delete':
        this.confirmService
          .confirm({
            title: 'حذف پرسنل',
            message: `آیا از حذف پرسنل "${person.name} ${person.lastName}" اطمینان دارید؟`,
            variant: 'danger',
          })
          .pipe(filter(Boolean), takeUntilDestroyed(this.destroyRef))
          .subscribe(() => this.personnelListRef()?.delete(person));
        break;
    }
  }

  onRelatedPersonnelAction(event: RelatedPersonnelActionEvent, resolved = false): void {
    const permission = event.action === 'view' ? 'read' : event.action === 'edit' ? 'update' : 'delete';
    if (!this.session.hasPermission('personnel-companions.' + permission)) return;
    if (event.action !== 'delete' && !resolved) {
      const version = ++this.detailVersion; this.detailLoading.set(true); this.detailError.set('');
      this.companions.get(event.relatedPersonnel.id).pipe(takeUntil(this.session.requestsCancelled$), takeUntilDestroyed(this.destroyRef), finalize(() => { if (version === this.detailVersion) this.detailLoading.set(false); })).subscribe({ next: detail => { if (version === this.detailVersion) this.onRelatedPersonnelAction({ ...event, relatedPersonnel: detail }, true); }, error: (error: unknown) => this.detailError.set(mapApiError(error).message) }); return;
    }
    this.parentId.set(event.relatedPersonnel.parentId);

    const person = event.relatedPersonnel;
    switch (event.action) {
      case 'edit':
        this.selectedRelatedPerson.set({
          id: person.id,
          name: person.name,
          lastName: person.lastName ?? '',
          mobileNumber: person.mobileNumber,
          nationalId: person.nationalId ?? '',
          fatherName: person.fatherName ?? '',
          cityId: person.cityId ?? null,
          birthDate: person.birthdate?.slice(0, 10) ?? '',
          orgStatus: person.orgStatus ?? null,
          avatar: person.avatar,
          status: person.status,
          relation: person.relationWithParent ?? 'child',
          gender: person.gender ?? 'Male',
        });
        this.relationDrawerOpen.set(true);
        break;
      case 'view':
        this.viewedRelatedPerson.set(person);
        this.relatedInfoDrawerOpen.set(true);
        break;
      case 'delete':
        this.confirmService
          .confirm({
            title: 'حذف همراه پرسنل',
            message: `آیا از حذف همراه پرسنل "${person.name} ${person.lastName}" اطمینان دارید؟`,
            variant: 'danger',
          })
          .pipe(filter(Boolean), takeUntilDestroyed(this.destroyRef))
          .subscribe(() => this.personnelListRef()?.deleteRelatedPersonnel(person));
        break;
    }
  }

  onNewPersonnel(): void {
    if (!this.session.hasPermission('personnel.create') || !this.session.hasPermission('persons.read')) return;
    this.selectedPerson.set(undefined);
    this.newDrawerOpen.set(true);
  }

  filter(value: Partial<PersonnelRequest>): void {
    this.request = { ...this.request, ...value };
  }
  onUpsert(action: Action): void {
    this.personnelListRef()?.refreshList(action);
  }
  onUpsertRelated(id: string | number): void {
    this.personnelListRef()?.getRelatedPersonnel(id);
  }
  onClearAll(): void {
    this.personnelListRef()?.clearAllSelected();
  }
}
