import {choose} from './engine.js?v=20261206.3';
self.onmessage=({data})=>self.postMessage(choose(data.s,data.depth));
