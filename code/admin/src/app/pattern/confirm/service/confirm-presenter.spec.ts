import { TestBed } from '@angular/core/testing';
import { ConfirmPresenter, ModalConfirmPresenter } from './confirm-presenter';

describe('ConfirmPresenter', () => {
  let service: ConfirmPresenter;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [{ provide: ConfirmPresenter, useExisting: ModalConfirmPresenter }] });
    service = TestBed.inject(ConfirmPresenter);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
