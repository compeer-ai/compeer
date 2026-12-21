import { useToast as useCompeerToast } from "@compeer-ai/ui";

export type ToastMessage = { message: string };

export function useToast() {
  return useCompeerToast<ToastMessage>();
}
