// 03 只在指定戶別的選位回合手動開放，不計入一般池或自動代排。
export function thirdTurn(s){
 return s.event.phase==='selecting'&&s.lots[s.event.current_rank-1]?.household==='225-14F'
}
export function thirdFree(s){
 return thirdTurn(s)&&!s.lots.some(x=>x.spot===3)
}
