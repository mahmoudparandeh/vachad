import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PermissionsTree } from './permissions-tree';

describe('PermissionsTree', () => {
  let component: PermissionsTree;
  let fixture: ComponentFixture<PermissionsTree>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PermissionsTree],
    }).compileComponents();

    fixture = TestBed.createComponent(PermissionsTree);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
