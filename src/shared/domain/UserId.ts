declare const userIdBrand: unique symbol;
export type UserId = string & { readonly [userIdBrand]: true };

export const UserId = {
  from(value: string): UserId {
    return value as UserId;
  },
};
