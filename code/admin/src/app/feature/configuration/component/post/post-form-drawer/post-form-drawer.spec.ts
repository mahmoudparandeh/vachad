import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PostFormDrawer } from './post-form-drawer';

describe('PostFormDrawer', () => {
  let component: PostFormDrawer;
  let fixture: ComponentFixture<PostFormDrawer>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PostFormDrawer],
    }).compileComponents();

    fixture = TestBed.createComponent(PostFormDrawer);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
