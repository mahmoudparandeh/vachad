import { signalStore, withState, withComputed, withMethods } from '@ngrx/signals';
import { patchState } from '@ngrx/signals';
import { computed } from '@angular/core';

interface CounterState {
  count: number;
}

const INITIAL_STATE: CounterState = {
  count: 0,
};

export const CounterStore = signalStore(
  { providedIn: 'root' },
  withState<CounterState>(INITIAL_STATE),
  withComputed((state) => ({
    isEven: computed(() => state.count() % 2 === 0),
    countText: computed(() => `مقدار شمارنده: ${state.count()}`),
  })),
  withMethods((state) => ({
    increment() {
      patchState(state, { count: state.count() + 1 });
    },
    decrement() {
      patchState(state, { count: Math.max(0, state.count() - 1) });
    },
    reset() {
      patchState(state, { count: 0 });
    },
  })),
);

export type CounterStoreType = InstanceType<typeof CounterStore>;
