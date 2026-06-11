import { toast, type ExternalToast } from "sonner";

const base: ExternalToast = { duration: 3000 };

export const notify = {
  info: (message: string, opts?: ExternalToast) =>
    toast(message, { ...base, ...opts, className: "miliki-toast miliki-toast-info" }),
  success: (message: string, opts?: ExternalToast) =>
    toast(message, { ...base, ...opts, className: "miliki-toast miliki-toast-success" }),
  warning: (message: string, opts?: ExternalToast) =>
    toast(message, { ...base, ...opts, className: "miliki-toast miliki-toast-warning" }),
  comingSoon: (feature: string) =>
    toast(`✦ ${feature} — Coming in Version 2`, {
      ...base,
      className: "miliki-toast miliki-toast-info",
    }),
};

export { toast };
