import { snapshot, restore } from "./db-snapshot";
export default async function globalSetup() {
  await snapshot();
  return async () => restore();
}
