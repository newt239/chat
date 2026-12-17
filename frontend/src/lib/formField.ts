/** FormData の文字列の値。フィールドがなければ空文字 */
export const formField = (data: FormData, name: string) => {
  const value = data.get(name);
  return typeof value === "string" ? value : "";
};
