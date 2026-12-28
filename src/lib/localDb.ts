const LOCAL = new Set(["localhost", "127.0.0.1", "[::1]"]);

/** True only when every host in a MongoDB connection string is this machine. */
export function isLocalDb(uri: string): boolean {
  const hosts = /^mongodb:\/\/(?:[^@/]*@)?([^/?]+)/.exec(uri)?.[1];
  return !!hosts && hosts.split(",").every((h) => LOCAL.has(h.replace(/:\d+$/, "").toLowerCase()));
}
