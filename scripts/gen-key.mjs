// يولّد مفتاح تشفير 32 بايت لمتغير APP_ENCRYPTION_KEY
import { randomBytes } from "node:crypto";
console.log(randomBytes(32).toString("base64"));
