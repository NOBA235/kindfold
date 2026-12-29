export const origins = {
  owner: process.env.OWNER_ORIGIN || "http://localhost:4100",
  helper: process.env.HELPER_ORIGIN || "http://localhost:4101",
  alder: process.env.ALDER_ORIGIN || "http://localhost:4102",
};
export type Site = keyof typeof origins;
export const sites = Object.keys(origins) as Site[];
for (const value of Object.values(origins)) {
  const url = new URL(value);
  if (
    url.origin !== value ||
    (url.protocol !== "https:" &&
      (process.env.NODE_ENV === "production" || !["localhost", "127.0.0.1"].includes(url.hostname)))
  )
    throw Error("Use a bare HTTPS origin or a local development port");
}
if (new Set(Object.values(origins)).size !== 3) throw Error("Use three distinct origins");
