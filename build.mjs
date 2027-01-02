// content/ 의 자료를 읽어 dist/ 에 홈페이지를 만든다. --preview 를 붙이면 한 파일짜리 미리보기도 만든다.
import fs from 'node:fs';
import path from 'node:path';
import { marked } from 'marked';
import YAML from 'yaml';

const root = import.meta.dirname;
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const json = f => JSON.parse(read('content/' + f));
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const day = d => esc(String(d ?? '').slice(0, 10).replaceAll('-', '. '));

const site = json('site.json');
const officers = json('officers.json');
const conferences = json('conferences.json');
const papers = json('papers.json');
const resources = json('resources.json');
const notices = fs.readdirSync(path.join(root, 'content/notices')).filter(f => f.endsWith('.md')).map(f => {
  const m = read('content/notices/' + f).match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!m) throw new Error(`머리말(---)이 없는 공지 파일: ${f}`);
  return { ...YAML.parse(m[1]), body: m[2], page: `notice-${f.replace(/\.md$/, '').replace(/[^\w가-힣-]/g, '-')}.html` };
}).sort((a, b) => String(b.date).localeCompare(String(a.date)));

// 창립 전에 만들면 날짜에 '예정'을 붙인다
const founded = new Date() >= new Date('2027-03-01T00:00:00+09:00');
const tbd = t => `<span class="tbd">${t}</span>`;
const file = (f, label, name) => f ? `<a href="${esc(String(f).replace(/^\//, ''))}" download${name ? `="${esc(name + path.extname(f))}"` : ''}>${label}</a>` : '';
const doc = (title, label) => { const x = resources.find(r => r.title === title); return x ? file(x.file, label, title) : ''; };

const nav = [['about.html', '학회소개'], ['journal.html', '학술지'], ['conference.html', '학술대회'], ['membership.html', '회원안내'], ['notices.html', '공지사항'], ['resources.html', '자료실']];
const aboutTabs = [['about.html', '인사말'], ['purpose.html', '설립목적과 연혁'], ['organization.html', '조직과 임원'], ['charter.html', '정관']];
const links = (items, cur) => items.map(([h, t]) => `<a href="${h}"${h === cur ? ' aria-current="page"' : ''}>${t}</a>`);

const pages = [];
const page = (name, menu, title, body, { tabs, meta = '' } = {}) => pages.push({
  name, menu, title, html: `<div class="title${tabs ? ' sub' : ''}"><div class="wrap"><h1>${tabs ? '학회소개' : esc(title)}</h1>${meta}${tabs ? `<nav class="tabs" aria-label="학회소개 하위 메뉴">${links(aboutTabs, name).join('')}</nav>` : ''}</div></div>
<div class="wrap"><div class="body">${body}</div></div>`
});
const noticeList = items => `<ul class="list">${items.map(n => `<li><a href="${n.page}"><span class="cat">${esc(n.category)}</span><span>${esc(n.title)}</span><time>${day(n.date)}</time></a></li>`).join('')}</ul>`;
const next = conferences[0];
// 소식 묶음: 분류가 '외부 소식', '회원동정'이 아니면 모두 학회 소식이다
const mail = site.email ? `<a href="mailto:${esc(site.email)}">${esc(site.email)}</a>로 ` : '사무국으로 ';
const groups = [['학회 소식', '등록된 학회 소식이 없습니다.'], ['외부 소식', '채용, 공모, 다른 학회의 행사 소식을 싣습니다.'], ['회원동정', `회원의 출간, 수상, 임용 소식을 싣습니다. ${mail}알려 주십시오.`]]
  .map(([name, empty], i) => ({ name, empty, items: notices.filter(n => i ? n.category === name : !['외부 소식', '회원동정'].includes(n.category)) }));
const groupList = (g, max) => g.items.length ? noticeList(g.items.slice(0, max)) : `<p class="none">${g.empty}</p>`;
const quick = [
  [doc('한국법경영학회 입회신청서', '입회신청서') || '<a href="membership.html">입회신청서</a>', '한글 파일 내려받기'],
  ['<a href="journal.html">논문투고</a>', '투고와 심사 안내'],
  ['<a href="conference.html">학술대회</a>', '일정과 발표 신청'],
  ['<a href="resources.html">정관·서식</a>', '자료실에서 내려받기']];

pages.push({
  name: 'index.html', menu: '', title: '', html: `<div class="hero"><div class="wrap">
<h1>법학, 경영학, 금융학 및 보험학의 학제간 융합 연구를 촉진하고, 관련 분야의 학문 발전 및 실무 향상에 기여함을 목적으로 한다.</h1>
<p>한국법경영학회 정관 제2조</p>
<div class="go"><a class="btn" href="membership.html">회원 가입 안내</a><a class="btn line" href="about.html">학회소개</a></div></div></div>
<nav class="quick" aria-label="빠른 메뉴"><ul class="wrap">${quick.map(([a, t]) => `<li>${a}<span>${t}</span></li>`).join('')}</ul></nav>
<div class="wrap home"><section class="news"><div class="more"><h2>소식</h2><a href="notices.html">전체 보기</a></div>
${groups.map((g, i) => `<input type="radio" name="news" id="news-${i}"${i ? '' : ' checked'}><label for="news-${i}">${g.name}</label>`).join('')}
${groups.map(g => `<div class="panel">${groupList(g, 5)}</div>`).join('')}</section>
<section class="side"><h2>학술활동</h2><dl>
${next ? `<div><dt><a href="conference.html">${esc(next.title)}</a></dt><dd>${next.date ? day(next.date) + ' ' + esc(next.place) : '일정 미정'}</dd></div>` : ''}
<div><dt><a href="journal.html">학술지 「법경영연구」</a></dt><dd>${papers.length ? `논문 ${papers.length}편 수록` : '창간호를 준비하고 있습니다'}</dd></div></dl></section></div>`
});

page('about.html', 'about.html', '인사말', `<section class="greet"><img src="images/president.jpg" width="354" height="468" alt="이성남 회장"><div><div class="letter">${marked.parse(read('content/greeting.md'))}</div><p class="sign">한국법경영학회 회장 이성남</p></div></section>`, { tabs: true });

const charter = read('content/charter.txt').trim().split('\n');
const works = charter.slice(charter.findIndex(l => l.startsWith('제4조')) + 1).slice(0, 9).map(l => l.replace(/^\d+\. /, ''));
page('purpose.html', 'about.html', '설립목적과 연혁', `<section><h2>설립목적</h2><p>학회는 법학, 경영학, 금융학 및 보험학의 학제간 융합 연구를 촉진하고, 관련 분야의 학문 발전 및 실무 향상에 기여함을 목적으로 합니다.</p></section>
<section><h2>주요 사업</h2><ol class="steps">${works.map(w => `<li>${esc(w)}</li>`).join('')}</ol></section>
<section><h2>연혁</h2><table><tbody><tr><th scope="row">2027. 3. 1.</th><td>한국법경영학회 창립${founded ? '' : ' 예정'}</td></tr></tbody></table></section>
<section><h2>앞으로의 계획</h2><table><tbody><tr><th scope="row">2027년</th><td>학회 창립, 창립 학술대회 개최(일정 미정), 학술지 「법경영연구」 창간</td></tr><tr><th scope="row">2028년</th><td>학술대회 연 2회 개최, 학술지 연 1회 발간</td></tr><tr><th scope="row">2029년</th><td>비영리법인 전환, KCI 등재후보 신청</td></tr></tbody></table></section>`, { tabs: true });

const n = (t, c = '') => `<div class="n ${c}">${t}</div>`;
page('organization.html', 'about.html', '조직과 임원', `<section><h2>조직도</h2><div class="org">${n('회장', 'm')}${n('부회장', 'm')}${n('감사', 'audit')}${n('사무국', 'office')}${n('이사회', 'm board')}<div class="dirs">${['총무이사', '편집이사', '재무이사', '대외협력이사'].map(t => n(t)).join('')}</div><div class="coms">${['편집위원회', '학술위원회', '연구윤리위원회'].map(t => n(t)).join('')}</div></div></section>
<section><h2>임원진</h2><div class="scroll"><table><thead><tr><th scope="col">직위</th><th scope="col">성명</th><th scope="col">소속</th></tr></thead><tbody>${officers.map(o => `<tr><th scope="row">${esc(o.role)}</th><td>${o.name && o.name !== '○○○' ? esc(o.name) : tbd('○○○')}</td><td>${esc([o.affiliation, o.position].filter(Boolean).join(' '))}</td></tr>`).join('')}</tbody></table></div></section>`, { tabs: true });

let chap = 0, open = false, body = '', toc = [];
const close = () => { if (open) body += '</div></div>'; open = false; };
for (const l of charter) {
  let m;
  if (/^(제\d+장|부칙)/.test(l)) {
    close(); toc.push(`<a href="#ch-${++chap}">${esc(l)}</a>`);
    body += `<h2 class="chap" id="ch-${chap}">${esc(l)}</h2>`;
  } else if ((m = l.match(/^(제\d+조)\((.+?)\) ?(.*)$/))) {
    close(); open = true;
    body += `<div class="art"><h3>${m[1]}<span>${esc(m[2])}</span></h3><div><p>${esc(m[3])}</p>`;
  } else body += `<p${/^(\d+\.|-)/.test(l) ? ' class="i"' : ''}>${esc(l)}</p>`;
}
close();
page('charter.html', 'about.html', '정관', `<p>제정${founded ? '' : ' 예정'} ${esc(site.charterDate)}</p><p>${doc('한국법경영학회 정관', '정관 한글 파일(hwpx) 내려받기')}</p><nav class="toc" aria-label="정관 목차">${toc.join('')}</nav>${body}`, { tabs: true });

page('journal.html', 'journal.html', '학술지 「법경영연구」', `<section><h2>학술지 소개</h2><p>「법경영연구」는 법학, 경영학, 금융학, 보험학을 아우르는 연구 성과를 싣는 한국법경영학회의 학술지입니다.</p><table><tbody>
<tr><th scope="row">발간 주기</th><td>연 1회</td></tr><tr><th scope="row">창간호</th><td>준비 중</td></tr><tr><th scope="row">ISSN</th><td>창간호 발간과 함께 국립중앙도서관에 신청 예정</td></tr></tbody></table></section>
<section><h2>투고와 심사</h2><p>투고 규정과 심사 절차는 편집위원회 구성 후 이사회 의결을 거쳐 이곳에 게시합니다. 논문 양식은 <a href="resources.html">자료실</a>에서 내려받을 수 있도록 준비하고 있습니다.</p></section>
<section><h2>논문 목록</h2>${papers.length ? `<div class="scroll"><table><thead><tr><th scope="col">권호</th><th scope="col">논문</th><th scope="col">쪽</th><th scope="col">원문</th></tr></thead><tbody>${papers.map(p => `<tr><td>${esc(p.issue)}</td><td>${esc(p.title)}<br>${tbd(esc(p.authors))}</td><td>${esc(p.pages)}</td><td>${file(p.file, '내려받기')}</td></tr>`).join('')}</tbody></table></div>` : '<p>창간호가 나오면 수록 논문을 이곳에서 볼 수 있습니다.</p>'}</section>`);

page('conference.html', 'conference.html', '학술대회', `${conferences.map(c => `<section><h2>${esc(c.title)}</h2><p>${esc(c.summary)}</p><table><tbody><tr><th scope="row">일시</th><td>${c.date ? day(c.date) : tbd('미정')}</td></tr><tr><th scope="row">장소</th><td>${c.place ? esc(c.place) : tbd('미정')}</td></tr>${c.file ? `<tr><th scope="row">자료집</th><td>${file(c.file, '내려받기')}</td></tr>` : ''}</tbody></table></section>`).join('')}
<section><h2>발표 신청</h2><p>일정이 확정되면 발표 주제와 신청 방법을 <a href="notices.html">공지사항</a>에 안내합니다.</p></section>`);

const quals = charter.slice(charter.findIndex(l => l.startsWith('제6조')) + 1).slice(0, 6).map(l => l.replace(/^\d+\. /, ''));
page('membership.html', 'membership.html', '회원안내', `<section><h2>회원 종류와 회비</h2><div class="scroll"><table><thead><tr><th scope="col">구분</th><th scope="col">연회비</th><th scope="col">권리</th></tr></thead><tbody><tr><th scope="row">개인회원</th><td>20만 원</td><td>의결권, 선거권, 피선거권</td></tr><tr><th scope="row">단체회원</th><td>100만 원</td><td>의결권, 선거권 (1인의 회원으로 봄)</td></tr></tbody></table></div></section>
<section><h2>가입 자격</h2><h3>개인회원</h3><p>다음 가운데 하나에 해당하면 가입할 수 있습니다.</p><ol class="steps">${quals.map(q => `<li>${esc(q)}</li>`).join('')}</ol><h3>단체회원</h3><p>법학, 경영, 금융 또는 보험과 관련되는 사업을 목적으로 하는 단체</p></section>
<section><h2>가입 절차</h2><ol class="steps"><li>입회신청서 제출</li><li>이사회 입회 승인</li><li>입회비 납부</li></ol><p style="margin-top:28px">${site.joinFormUrl ? `<a class="btn" href="${esc(site.joinFormUrl)}">입회 신청하기</a>` : `${doc('한국법경영학회 입회신청서', '입회신청서 한글 파일(hwpx)') || '입회신청서 파일'}을 내려받아 작성한 뒤 <a href="mailto:${esc(site.email)}">${esc(site.email)}</a>로 보내 주십시오.`}</p></section>`);

page('notices.html', 'notices.html', '공지사항', groups.map(g => `<section><h2>${g.name}</h2>${groupList(g)}</section>`).join(''));
for (const p of notices) page(p.page, 'notices.html', p.title, `${marked.parse(p.body).replace(/(src|href)="\/files\//g, '$1="files/')}<p class="back"><a href="notices.html">공지사항 목록으로</a></p>`, { meta: `<p class="post-meta">${esc(p.category)}, ${day(p.date)}</p>` });

page('resources.html', 'resources.html', '자료실', `<ul class="list">${resources.map(r => `<li><div class="row"><span class="cat">${esc(r.category)}</span><span>${esc(r.title)}</span><span class="state">${r.file ? file(r.file, '내려받기', r.title) : '준비 중'}</span></div></li>`).join('')}</ul><p style="margin-top:24px">정관 전문은 <a href="charter.html">정관</a> 페이지에서 바로 읽을 수 있습니다.</p>`);

const secretary = officers.find(o => o.role === '사무국장');
const contact = [site.phone && `<a href="tel:${esc(site.phone)}">${esc(site.phone)}</a>`, site.email && `<a href="mailto:${esc(site.email)}">${esc(site.email)}</a>`].filter(Boolean).join(', ');
const layout = (title, menu, main, { name = '', style, script = '' }) => `<!DOCTYPE html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title ? esc(title) + ' | ' : ''}${esc(site.name)}</title>
<meta name="description" content="법학, 경영학, 금융학, 보험학의 융합 연구를 위한 학술단체, 한국법경영학회">
${site.draft ? '<meta name="robots" content="noindex">' : site.domain ? `<link rel="canonical" href="https://${esc(site.domain)}/${name === 'index.html' ? '' : name}">` : ''}
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;500;700&family=Noto+Serif+KR:wght@400;600;700&display=swap">
${style}</head><body><a class="skip" href="#main">본문 바로가기</a>
${site.draft ? '<div class="draft"><div class="wrap">검토용 시안입니다.</div></div>' : ''}
<header><div class="wrap"><a class="brand" href="index.html"><b>${esc(site.name)}</b><span>${esc(site.nameEn)}</span></a>
<nav class="main" aria-label="주 메뉴"><ul>${links(nav, menu).map(a => `<li>${a}</li>`).join('')}</ul></nav>
<details class="menu"><summary>메뉴</summary><ul>${links(nav, menu).map(a => `<li>${a}</li>`).join('')}</ul></details></div></header>
<main id="main">${main}</main>
<footer><div class="wrap"><b>${esc(site.name)}</b><p>사무소: ${esc(site.office)}</p><p>${secretary ? `사무국장: ${esc([secretary.affiliation, secretary.name].filter(Boolean).join(' '))}<br>` : ''}문의: ${contact || '준비 중'}</p></div></footer>${script}</body></html>`;

const dist = path.join(root, 'dist');
fs.rmSync(dist, { recursive: true, force: true });
fs.cpSync(path.join(root, 'static'), dist, { recursive: true });
fs.copyFileSync(path.join(root, 'src/style.css'), path.join(dist, 'style.css'));
for (const p of pages) fs.writeFileSync(path.join(dist, p.name), layout(p.title, p.menu, p.html, { name: p.name, style: '<link rel="stylesheet" href="style.css">' }));

if (process.argv.includes('--preview')) {
  const names = new Set(pages.map(p => p.name));
  const main = pages.map(p => `<div data-page="${p.name}" data-menu="${p.menu}"${p.name === 'index.html' ? '' : ' hidden'}>${p.html}</div>`).join('\n');
  const script = `<script>
const P=[...document.querySelectorAll('[data-page]')];
function go(){const h=decodeURIComponent(location.hash.slice(1));let t=P.find(p=>p.dataset.page===h),el=null;
if(!t&&h){el=document.getElementById(h);t=el&&el.closest('[data-page]');if(!t)return}
t=t||P[0];P.forEach(p=>p.hidden=p!==t);
document.querySelectorAll('header li a').forEach(a=>a.getAttribute('href')==='#'+t.dataset.menu?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
document.querySelector('.menu').open=false;el?el.scrollIntoView():scrollTo(0,0)}
addEventListener('hashchange',go);go()</script>`;
  const html = layout('', '', main, { style: `<style>${read('src/style.css').replace('images/hero.svg', 'data:image/svg+xml;base64,' + Buffer.from(read('static/images/hero.svg')).toString('base64'))}</style>`, script })
    .replace('src="images/president.jpg"', () => 'src="data:image/jpeg;base64,' + fs.readFileSync(path.join(root, 'static/images/president.jpg')).toString('base64') + '"')
    .replace(/href="([^"#:]+\.html)"/g, (m, f) => names.has(f) ? `href="#${f}"` : m);
  fs.writeFileSync(path.join(root, '홈페이지_미리보기.html'), html);
}
console.log(`${pages.length}개 페이지 생성`);
