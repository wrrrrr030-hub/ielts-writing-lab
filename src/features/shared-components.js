// Feature functions with explicit live dependencies. No implicit application globals.
export function originals(__lab,e){return e.review.original}

export function latest(__lab,e,b){return e.versions.filter(v=>v.target_band===b).at(-1)}

export function vn(__lab,v){return v?.kind==='personal'?v.title||'我的修改稿':v?.target_band?'目标 Band '+v.target_band.toFixed(1):'我的原文'}

export function key(__lab,v){return v?.localId||'original'}
