import { createContext } from 'react';
// FIX: Kasih nilai default biar kalau provider telat render, aplikasi tetep jalan
export const NotifContext = createContext({
  notifications: [],
  deleteNotif: () => {}
});