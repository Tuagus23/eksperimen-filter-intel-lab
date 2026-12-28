import { test } from "node:test";
import { periksa } from "./klaim.ts";

test("CU-BEMS: derau tiap sensor dan selisih MA-Butterworth sama dengan Python", () => periksa("cubems", [["even", "even"], ["reflect", "odd9"]]));
