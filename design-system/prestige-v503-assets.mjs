import {ranks} from './prestige-v502.mjs';
const metals=[['#a66b40','#f3c397','#603719'],['#8d9cae','#f4f8ff','#48566b'],['#c69a2f','#fff0ab','#72500e'],['#6bafa9','#e1fffa','#326766'],['#8193dc','#edf6ff','#454a91'],['#ac78ce','#f3d9ff','#623b83'],['#dc965a','#fff0b5','#743d69']];
export function prestigeSVG(index){
 if(!Number.isInteger(index)||index<0||index>=ranks.length)throw Error('Invalid rank');
 const tier=index===17?6:Math.floor(index/3),sub=index===17?1:index%3+1,[metal,light,dark]=metals[tier];
 const chevrons=Array.from({length:Math.min(3,1+Math.floor(tier/2))},(_,j)=>'<path d="M25 '+(29+j*14)+'L50 '+(44+j*14)+'L75 '+(29+j*14)+'V'+(38+j*14)+'L50 '+(53+j*14)+'L25 '+(38+j*14)+'Z" fill="'+light+'" stroke="'+dark+'"/>').join('');
 const dots=Array.from({length:sub},(_,j)=>'<circle cx="'+(50+(j-(sub-1)/2)*10)+'" cy="99" r="3" fill="'+light+'"/>').join('');
 const wings=tier>=3?'<path d="M10 28L1 18L5 55L16 69M90 28L99 18L95 55L84 69" fill="'+metal+'" stroke="'+light+'"/>':'';
 const crown=tier>=5?'<path d="M29 15L26 3L40 9L50 0L60 9L74 3L71 15Z" fill="'+light+'" stroke="'+dark+'"/>':'';
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 106" role="img" aria-label="'+ranks[index]+'"><defs><linearGradient id="p" x2="1" y2="1"><stop stop-color="'+light+'"/><stop offset=".45" stop-color="'+metal+'"/><stop offset="1" stop-color="'+dark+'"/></linearGradient></defs>'+wings+crown+'<path d="M50 8L89 29V65L50 94L11 65V29Z" fill="'+dark+'" stroke="'+metal+'" stroke-width="2"/><path d="M50 16L81 34V61L50 85L19 61V34Z" fill="url(#p)" stroke="'+light+'"/>'+chevrons+dots+'</svg>';
}
