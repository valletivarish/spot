import { expect, it } from "vitest";
import { isLocalDb } from "./localDb";

it("only this machine counts as local", () => {
  for (const u of ["mongodb://localhost:27017/spot", "mongodb://127.0.0.1/spot", "mongodb://u:p@localhost:27017/spot", "mongodb://[::1]:27017/spot"]) expect(isLocalDb(u)).toBe(true);
  for (const u of ["mongodb+srv://u:p@cluster0.x.mongodb.net/spot", "mongodb://localhost:27017,db.example.com:27017/spot", "mongodb://localhost@db.example.com/spot", "mongodb://localhost.example.com/spot", ""]) expect(isLocalDb(u)).toBe(false);
});
