import { create } from "zustand";
import { LocalMedia } from "./database";

type PlayerQueueState = {
  queue: LocalMedia[];
  currentIndex: number;
  setQueue: (items: LocalMedia[], selectedId: string) => void;
  next: () => void;
  previous: () => void;
  clearQueue: () => void;
};

export const usePlayerStore = create<PlayerQueueState>((set) => ({
  queue: [],
  currentIndex: 0,
  setQueue: (items, selectedId) => {
    const index = items.findIndex((item) => item.id === selectedId);
    set({ queue: items, currentIndex: index >= 0 ? index : 0 });
  },
  next: () => set((state) => ({
    currentIndex: Math.min(state.currentIndex + 1, Math.max(0, state.queue.length - 1))
  })),
  previous: () => set((state) => ({
    currentIndex: Math.max(0, state.currentIndex - 1)
  })),
  clearQueue: () => set({ queue: [], currentIndex: 0 })
}));
