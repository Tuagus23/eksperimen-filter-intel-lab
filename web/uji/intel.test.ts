import { test } from "node:test";
import { periksa } from "./klaim.ts";

test("Intel Lab: derau tiap sensor dan selisih MA-Butterworth sama dengan Python", () => periksa("intel", [["even", "even"], ["reflect", "odd9"]]));
