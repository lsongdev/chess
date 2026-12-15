// Keep history policy independent of rules, including automatic Reversi passes.
export function undoHistory(history, human=null){
  if(history.length<=1)return history;
  let i=history.length-2;
  while(human!==null && i>0 && history[i].turn!==human)i--;
  return history.slice(0,i+1);
}

// One-shot worker, with explicit cancellation usable by every game.
export function openSearch(url, request, onResult, onError){
  const worker=new Worker(url,{type:'module'}); let open=true;
  const terminate=()=>{
    if(!open)return;
    open=false;worker.onmessage=null;worker.onerror=null;worker.terminate();
  };
  worker.onmessage=e=>{if(!open)return;terminate();onResult(e.data);};
  worker.onerror=e=>{if(!open)return;terminate();onError(e);};
  try{worker.postMessage(request);}catch(e){terminate();throw e;}
  return {terminate};
}
