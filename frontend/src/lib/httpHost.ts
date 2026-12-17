/** Http(s) の URL ならホスト名、それ以外（不正な URL や javascript: など）は null */
export const httpHost = (url: string) => {
  const parsed = URL.parse(url);
  return parsed?.protocol === "http:" || parsed?.protocol === "https:" ? parsed.host : null;
};
