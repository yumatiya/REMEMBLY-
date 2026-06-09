import { create } from "zustand";
import type { Notification } from "@/types";
import { supabase } from "@/lib/supabase";

interface UIState {
  notifications: Notification[];
  unreadCount: number;
  unreadNotifications: number;
  addNotification: (notification: Notification) => void;
  markAsRead: (id: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  fetchNotifications: (userId: string) => Promise<void>;
}

export const useUIStore = create<UIState>((set, get) => ({
  notifications: [],
  unreadCount: 0,
  unreadNotifications: 0,

  addNotification: (notification) =>
    set((state) => ({
      notifications: [notification, ...state.notifications],
      unreadCount: state.unreadCount + 1,
      unreadNotifications: state.unreadNotifications + 1,
    })),

  markAsRead: async (id: string) => {
    await supabase.from("notifications").update({ is_read: true }).eq("id", id);
    set((state) => ({
      notifications: state.notifications.map((n) =>
        n.id === id ? { ...n, is_read: true } : n
      ),
      unreadCount: Math.max(0, state.unreadCount - 1),
      unreadNotifications: Math.max(0, state.unreadNotifications - 1),
    }));
  },

  markAllAsRead: async () => {
    const { notifications } = get();
    const unreadIds = notifications.filter((n) => !n.is_read).map((n) => n.id);
    if (unreadIds.length === 0) return;
    await supabase.from("notifications").update({ is_read: true }).in("id", unreadIds);
    set((state) => ({
      notifications: state.notifications.map((n) => ({ ...n, is_read: true })),
      unreadCount: 0,
      unreadNotifications: 0,
    }));
  },

  fetchNotifications: async (userId: string) => {
    const { data } = await supabase
      .from("notifications")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(50);
    if (data) {
      const notifs = data as Notification[];
      const unreadCount = notifs.filter((n) => !n.is_read).length;
      set({
        notifications: notifs,
        unreadCount,
        unreadNotifications: unreadCount,
      });
    }
  },
}));
