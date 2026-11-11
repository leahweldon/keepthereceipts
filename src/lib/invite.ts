import { toast } from "sonner";
export const inviteUrl = (code: string) => `${window.location.origin}/join/${code}`;
export async function copyInvite(code: string) {
  try { await navigator.clipboard.writeText(inviteUrl(code)); toast.success("Invite link copied"); }
  catch { toast.error("Couldn't copy — your browser blocked it."); }
}
