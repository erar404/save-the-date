import assert from "node:assert/strict";
import test from "node:test";
import { autoAssign, parsePlan, peopleOf, reconcile, splitParties } from "../src/lib/seating.ts";

const guest = (id: string, plusOnes: string[], attending = true, role: string | null = null) =>
  ({ id, name: id, special_role: role, reply: { attending, plusOnes } });
const tables = (...sizes: number[]) => parsePlan({ tables: sizes.map((seats, i) => ({ id: `t${i}`, name: `Table ${i}`, seats })) });

test("plus-ones each need a chair, and only those coming", () => {
  const people = peopleOf([guest("ana", ["Ben", "Cel"]), guest("dee", [], false), { ...guest("eve", []), reply: null }]);
  assert.deepEqual(people.map((p) => [p.name, p.host]), [["ana", null], ["Ben", "ana"], ["Cel", "ana"]]);
});

test("auto assignment keeps parties together and never double books", () => {
  const people = peopleOf([guest("a", ["a1"]), guest("b", ["b1", "b2", "b3"]), guest("c", []), guest("d", ["d1"])]);
  const plan = autoAssign(tables(4, 3, 2), people);
  assert.equal(Object.keys(plan.seats).length, 9);
  assert.equal(new Set(Object.values(plan.seats).map((p) => `${p.table}#${p.seat}`)).size, 9);
  assert.deepEqual(splitParties(plan, people), []);
});

test("a party splits only when no table can hold it, and extras stay unseated", () => {
  const people = peopleOf([guest("a", ["a1", "a2", "a3", "a4"])]);
  const plan = autoAssign(tables(3, 1), people);
  assert.equal(Object.keys(plan.seats).length, 4);
  assert.deepEqual(splitParties(plan, people), ["a"]);
});

test("seats already chosen are kept unless starting over", () => {
  const people = peopleOf([guest("a", []), guest("b", [])]);
  const chosen = { ...tables(4), seats: { "a:0": { table: "t0", seat: 3 } } };
  assert.deepEqual(autoAssign(chosen, people).seats["a:0"], { table: "t0", seat: 3 });
  assert.deepEqual(autoAssign(chosen, people, { fromScratch: true }).seats["a:0"], { table: "t0", seat: 1 });
  assert.deepEqual(reconcile(chosen, peopleOf([guest("b", [])])).seats, {});
});

test("a submitted plan is checked", () => {
  const plan = parsePlan({
    mode: "x",
    tables: [{ id: "t", name: "n".repeat(99), seats: 2 }, { id: "u", seats: 99 }, { id: "<", seats: 2 }],
    seats: { "a:0": { table: "t", seat: 1 }, "b:0": { table: "t", seat: 1 }, "c:0": { table: "t", seat: 3 }, "d:0": { table: "u", seat: 1 }, nope: { table: "t", seat: 2 } },
  });
  assert.equal(plan.mode, "auto");
  assert.deepEqual(plan.tables.map((t) => [t.id, t.name.length]), [["t", 40]]);
  assert.deepEqual(Object.keys(plan.seats), ["a:0"]);
});
