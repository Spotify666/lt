export type Platform = "youtube" | "instagram" | "etv" | "link";

export type Item = {
  id: string;
  ltId?: string | null;
  title: string;
  url: string;
  groupId: string;
  platform: Platform;
  thumb?: string | null;
  vertical?: boolean;
  hidden?: boolean;
  source: "linktree" | "manual";
};

export type Group = { id: string; title: string; ltId?: string | null };

export type Profile = {
  name: string;
  role: string;
  intro?: string;
  instagram?: string | null;
  avatar?: string | null;
  linktree?: string | null;
  /** Owner photo (served from /media/...). Shown on pages only when showPhoto is true. */
  photo?: string | null;
  showPhoto?: boolean;
};

/** A shareable ordered view. `groups` lead in this order; the rest follow in default order.
 *  `featured` items are pinned to the top "Selected" row in this order. */
export type View = {
  slug: string;
  label: string;
  note?: string;
  groups: string[];
  featured: string[];
  /** Per section: item ids in the order this view shows them (others follow in default order). */
  itemOrder?: Record<string, string[]>;
  /** Items and whole sections left out of this view. */
  hiddenItems?: string[];
  hiddenGroups?: string[];
  createdAt: string;
  updatedAt: string;
};

export type SiteData = {
  version: 1;
  profile: Profile;
  groups: Group[];
  items: Item[];
  home: { featured: string[] };
  views: View[];
  updatedAt: string | null;
};

export type Arrangement = {
  groups?: string[];
  featured?: string[];
  itemOrder?: Record<string, string[]>;
  hiddenItems?: string[];
  hiddenGroups?: string[];
};

export type Section = { id: string; title: string; items: Item[] };

export type Composed = {
  featured: Item[];
  sections: Section[];
  total: number;
};
