import {choose} from './engine.js';
self.onmessage=({data})=>self.postMessage(choose(data.s,data.depth));
