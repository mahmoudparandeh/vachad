import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PostActionBar } from './post-action-bar';

describe('PostActionBar', () => {
  let component: PostActionBar;
  let fixture: ComponentFixture<PostActionBar>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PostActionBar],
    }).compileComponents();

    fixture = TestBed.createComponent(PostActionBar);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
