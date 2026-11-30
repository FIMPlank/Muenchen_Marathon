import { create } from 'zustand'
import { useApp } from '../../store/appStore'
import { krampusId } from '../../lib/krampus'

/** current Krampus (last place) while Krampus-Modus is active */
export function useKrampusRole() {
  const active = useApp((s) => s.krampusActive)
  const profiles = useApp((s) => s.profiles)
  const checklist = useApp((s) => s.checklist)
  const me = useApp((s) => s.me)
  const id = active ? krampusId(profiles, checklist) : null
  return { active, krampusId: id, iAmKrampus: !!me && id === me.id }
}

/** open state for the "Strafe verteilen" sheet */
export const useDareSheet = create<{ open: boolean; setOpen: (o: boolean) => void }>((set) => ({
  open: false,
  setOpen: (open) => set({ open }),
}))
