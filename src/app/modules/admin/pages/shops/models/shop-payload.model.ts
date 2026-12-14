export type ShopCreatePayload = {
  name: string;
  description?: string;
  url?: string;
  logo?: string;
};

export type ShopUpdatePayload = {
  name?: string;
  description?: string;
  url?: string;
  logo?: string;
};
