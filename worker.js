import {search,LEVELS} from './search.js?v=20261206.4';
self.onmessage=({data})=>self.postMessage(search(data.s,{...(LEVELS[data.level]||LEVELS[2]),history:data.history||[]}));
