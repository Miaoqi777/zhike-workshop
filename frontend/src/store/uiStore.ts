/** UI状态 */

import { create } from 'zustand';

interface UIState {
  sidebarOpen: boolean;
  explanationPanelOpen: boolean;
  chatPanelOpen: boolean;
  mobileMenuOpen: boolean;
  toggleSidebar: () => void;
  openExplanationPanel: () => void;
  closeExplanationPanel: () => void;
  toggleChatPanel: () => void;
  setMobileMenu: (open: boolean) => void;
}

export const useUIStore = create<UIState>((set) => ({
  sidebarOpen: true,
  explanationPanelOpen: false,
  chatPanelOpen: false,
  mobileMenuOpen: false,

  toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
  openExplanationPanel: () => set({ explanationPanelOpen: true }),
  closeExplanationPanel: () => set({ explanationPanelOpen: false }),
  toggleChatPanel: () => set((s) => ({ chatPanelOpen: !s.chatPanelOpen })),
  setMobileMenu: (open) => set({ mobileMenuOpen: open }),
}));
