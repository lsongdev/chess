import test from 'node:test';
import assert from 'node:assert/strict';
import { createGrid } from '../shared/grid.js';
test('grid offsets and rays respect rectangular edges and alternate board sizes',()=>{
  const g=createGrid(15,19);
  assert.equal(g.at(18,14),284);
  assert.equal(g.step(14,0,1),-1);
  assert.equal(g.step(14,1,0),29);
  assert.deepEqual(g.ray(0,1,1).slice(0,4),[16,32,48,64]);
  assert.equal(g.ray(0,1,1).length,14);
  assert.deepEqual(g.ray(0,0,0),[]);
});
