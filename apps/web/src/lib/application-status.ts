export const APPLICATION_STATUSES = ["kit_ready", "applied", "interviewing", "offer", "rejected"] as const;
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

export const STATUS_LABEL: Record<ApplicationStatus, string> = {
  kit_ready: "Kit ready",
  applied: "Applied",
  interviewing: "Interviewing",
  offer: "Offer",
  rejected: "Not this time",
};

export const STATUS_TONE: Record<ApplicationStatus, string> = {
  kit_ready: "bg-surface-2 text-foreground/70",
  applied: "bg-brand-wash text-brand",
  interviewing: "bg-[#e4eefc] text-[#1f4fa3]",
  offer: "bg-[#fbf5d9] text-[#7a5d00]",
  rejected: "bg-black/[0.05] text-muted-foreground",
};
