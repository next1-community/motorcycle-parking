export const TERMS_VERSION = "機車位管理辦法-20261124-f96df897";
export const TERMS_TEXT = "勝輝 NEXT1 公寓大廈\n機車位抽籤、使用、繳費管理辦法\n文件狀態：修訂草案\n制定及修訂機關：勝輝 NEXT1 公寓大廈管理委員會\n施行日期：民國 113 年 12 月 1 日\n\n第一條　使用資格\n每一戶有一個抽籤權，每一車位只能停放一部機車(含重機)或兩台自行車。\n【每戶一個抽籤權益，合併戶(如 H 戶)兩個抽籤權益】\n第二條　登記及選位方式\n依本次區分所有權人會議規劃，採下列流程辦理：\n1. 線上登記：住戶於公告期間內完成線上登記。\n2. 現場依序選位：完成線上登記之住戶，於區分所有權人會議現場依序選位。\n3. 公布備取順序：完成選位後，公布備取順序。\n第三條　使用期限\n每年重新登記抽籤，以每年 1 月區權會為抽籤日。\n車位使用期限為當年度 4 月 1 日至次年度 3 月 31 日。\n第四條　繳費說明\n繳費單為季繳方式，逾期未繳納會將車位釋出。\n第五條　特別事項\n汽車位44 和 45、46 號住戶，若有車位需求，得先選擇其汽車位旁 03 號及 02 號車位，避免造成不便。\n第六條　餘位處理\n若有餘位，應依區分所有權人會議公布之備取排序，依序遞補。\n第七條　專屬停車位\n本辦法將地下室車位劃分為『專屬停車位』。住戶有機車停放需求時，應於完成車位抽籤後，至管理室繳交車籍資料及費用，所抽中之車位即設定為『專屬停車位』，供該住戶專屬停用，他人不得佔用。\n抽中的車位若不再需要時，由管委員會收回，依本辧法第六項方式處置。\n第八條　使用限制\n機車車位屬勝輝NEXT1 住戶共同擁有，非本社區住戶不得停放，若住戶發現有不明車輛停放，請立即至管理室舉報處理，管理室經查證若確非本社區住戶停放時，應即取消該機車通行條碼。\n第九條　施行\n本修訂辧法經管委會通過後自 113 年 12 月 01 日起實施。";
const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function renderTerms(text, version) {
  const lines = String(text ?? '').split(/\r?\n/).map(s => s.trim()).filter(Boolean);
  let sections = [], intro = [];
  for (const line of lines) {
    if (/^第[一二三四五六七八九十百0-9]+條[\s　]/u.test(line)) sections.push({title:line, paragraphs:[]});
    else if (sections.length) sections[sections.length-1].paragraphs.push(line);
    else intro.push(line);
  }
  return `<div class="rulesbox registration-terms"><details id="registrationTerms"><summary>閱讀機車位抽籤、使用、繳費管理辦法</summary><div class="terms-content"><div class="terms-source">${intro.map(line => `<p>${escape(line)}</p>`).join('')}<p class="terms-version">條款版本：${escape(version)}</p></div>${sections.map(section => `<section class="terms-article"><h3>${escape(section.title)}</h3>${section.paragraphs.map(line => `<p>${escape(line)}</p>`).join('')}</section>`).join('')}</div></details></div>`;
}
export function termsChanged(before, after) {
  return !!before && (before.id !== after.id || before.rules_version !== after.rules_version || before.rules_text !== after.rules_text);
}
