// Coordinates only: no assumptions about turns, capture, or how a board is drawn.
export const DIRECTIONS = Object.freeze([
  [-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1],
].map(Object.freeze));

export function createGrid(width, height=width) {
  if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1) throw new RangeError('Invalid grid size');
  const length=width*height;
  const valid=i=>Number.isInteger(i)&&i>=0&&i<length;
  const at=(row,col)=>Number.isInteger(row)&&Number.isInteger(col)&&row>=0&&row<height&&col>=0&&col<width ? row*width+col : -1;
  const step=(i,dr,dc)=>valid(i)?at(Math.floor(i/width)+dr,i%width+dc):-1;
  function ray(i,dr,dc){
    if(!valid(i)||!Number.isInteger(dr)||!Number.isInteger(dc)||(!dr&&!dc))return [];
    const cells=[];
    for(let n=step(i,dr,dc);n!==-1;n=step(n,dr,dc))cells.push(n);
    return cells;
  }
  return Object.freeze({width,height,length,valid,at,step,ray});
}
