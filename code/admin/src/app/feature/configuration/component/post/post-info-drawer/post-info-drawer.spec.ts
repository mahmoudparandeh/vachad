import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PostInfoDrawer } from './post-info-drawer';

describe('PostInfoDrawer', () => {
  let component: PostInfoDrawer;
  let fixture: ComponentFixture<PostInfoDrawer>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PostInfoDrawer],
    }).compileComponents();

    fixture = TestBed.createComponent(PostInfoDrawer);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
