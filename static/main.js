// 전역 설정
let currentYear = 2025;
let currentMonth = 11; 

// 3. 안전보건센터 메뉴 데이터
const centerMenuData = {
    "안전문서": ["위험성평가", "TBM", "작업절차서"],
    "교육": ["정기안전보건교육", "관리감독자교육", "사무직교육", "기타교육"],
    "점검": ["점검결과 보고서", "부서장 점검", "포스코 합동점검", "특별점검"],
    "협의체": ["산업안전보건위원회", "포스코 협의체", "삼척협의체"],
    "내부자료": ["안전예산", "안전지표", "실행운영전략", "운영회의"],
    "대외기관": ["P-행정지원", "P-삼척", "P-홀딩스", "P-기타"]
};

// 🌍 지도 좌표
const nationalSites = [
    { name: "삼척", lat: 37.4295, lng: 129.1580, type: "site" }, 
    { name: "인천", lat: 37.3805, lng: 126.6570, type: "site" }, 
    { name: "백암", lat: 36.7118, lng: 129.3333, type: "site" }, 
    { name: "포항(확대하기)", lat: 36.0100, lng: 129.3800, type: "hub" } 
];
const pohangSites = [
    { name: "본사", lat: 35.998765, lng: 129.382450 },
    { name: "동촌", lat: 35.996213, lng: 129.386450 },
    { name: "기술", lat: 36.000492, lng: 129.386758 },
    { name: "압연", lat: 36.007344, lng: 129.391932 },
    { name: "파이넥스", lat: 36.029974, lng: 129.392084 },
    { name: "월포", lat: 36.1965, lng: 129.3812 }, 
    { name: "구룡포", lat: 35.9893, lng: 129.5572 }, 
    { name: "청송대", lat: 36.0255, lng: 129.3385 }, 
    { name: "영일대", lat: 36.0248, lng: 129.3352 }, 
    { name: "한마당", lat: 36.0205, lng: 129.3298 }, 
    { name: "웰빙", lat: 36.0125, lng: 129.3395 }
];

const tasks = [
    { title: "위험성 평가 절차서 개정", start: 1, end: 7, status: "progress", note: "검토 중" },
    { title: "동절기 현장 점검", start: 10, end: 12, status: "progress", note: "현장 확인" },
    { title: "안전 목표 워크샵", start: 25, end: 31, status: "scheduled", note: "본사" },
    { title: "ISO 45001 인증 심사", start: 5, end: 5, status: "completed", note: "심사 완료" },
    { title: "관리감독자 교육", start: 15, end: 18, status: "completed", note: "이수율 100%" },
    { title: "신규 입사자 교육", start: 2, end: 4, status: "completed", note: "3명 이수" }
];

let map = null;
let markers = [];

document.addEventListener('DOMContentLoaded', () => {
    // 스플래시 로직
    const splashScreen = document.getElementById('splash-screen');
    const textContainer = document.getElementById('splash-text-container');
    const textSlide = document.getElementById('text-slide');
    const mainContent = document.querySelector('.main-content');

    if (splashScreen && textContainer && textSlide && mainContent) {
        setTimeout(() => { textContainer.style.display = 'flex'; setTimeout(() => { textSlide.style.opacity = '1'; textSlide.style.transform = 'translateX(0)'; }, 100); }, 500);
        setTimeout(() => { splashScreen.style.opacity = '0'; setTimeout(() => { splashScreen.style.display = 'none'; mainContent.style.opacity = '1'; }, 1000); }, 2500);
    } else {
        if (splashScreen) splashScreen.style.display = 'none';
        if (mainContent) mainContent.style.opacity = '1';
    }
    
    // 초기화
    renderCalendar(currentYear, currentMonth, 'calendar-body');
    renderCalendar(currentYear, currentMonth, 'general-calendar-body');
    renderCalendar(currentYear, currentMonth, 'site-calendar-body');
    renderCalendar(currentYear, currentMonth, 'center-calendar-body');
    
    switchTaskTab('completed', 'general'); 
    renderPopularSearches();
    loadLawsData();
    loadEduData();
    generatePohangQuickMenu(); 

    const searchInput = document.getElementById('main-search-input');
    const searchBtn = document.getElementById('search-btn');
    if(searchInput) searchInput.onkeypress = (e) => { if (e.key === 'Enter') runSearch(); };
    if(searchBtn) searchBtn.onclick = runSearch;
});

// --- 🚀 1. 사업그룹 팝업 로직 ---
function openBusinessModal() { document.getElementById('business-modal').classList.remove('hidden'); }
function closeBusinessModal() { document.getElementById('business-modal').classList.add('hidden'); }

// --- 🚀 2. 안전보건센터 팝업 로직 (수정됨) ---
function openSafetyCenter() {
    goToPage('center-page');
    // 메뉴 초기화 (선택 효과 제거)
    document.querySelectorAll('#center-main-menu li').forEach(li => li.classList.remove('active'));
}
function openCenterModal(category) {
    const modal = document.getElementById('center-modal');
    const title = document.getElementById('center-modal-title');
    const grid = document.getElementById('center-modal-grid');
    
    // 메뉴 활성화 표시
    document.querySelectorAll('#center-main-menu li').forEach(li => {
        if(li.innerText.includes(category)) li.classList.add('active');
        else li.classList.remove('active');
    });

    title.innerText = category + " 업무 문서";
    let html = "";
    centerMenuData[category].forEach(item => {
        html += `<div class="sub-menu-btn" onclick="openDocViewer('${item}')"><span style="font-size:24px; margin-bottom:10px;">📄</span>${item}</div>`;
    });
    grid.innerHTML = html;
    modal.classList.remove('hidden');
}
function closeCenterModal() { document.getElementById('center-modal').classList.add('hidden'); }

// --- 🚀 3. 문서 뷰어 로직 ---
function openDocViewer(docName) {
    const modal = document.getElementById('doc-viewer-modal');
    document.getElementById('doc-title').innerText = docName + " - 문서 뷰어";
    modal.classList.remove('hidden');
}
function closeDocViewer() { document.getElementById('doc-viewer-modal').classList.add('hidden'); }

// --- 지도 로직 (구글 어스 복구) ---
function initMap() {
    const mapContainer = document.getElementById('map-container');
    if(!mapContainer) return;
    if (map !== null) { map.remove(); map = null; }
    
    mapContainer.style.height = "700px"; // 높이 강제 확보

    map = L.map('map-container').setView([36.5, 128.0], 7);
    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', { attribution: 'Tiles &copy; Esri' }).addTo(map);
    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}').addTo(map);
    showNationalMarkers();
}
function showNationalMarkers() {
    clearMarkers();
    nationalSites.forEach(site => {
        const marker = L.marker([site.lat, site.lng]).addTo(map);
        if (site.type === 'hub') { marker.bindPopup(`<div style="text-align:center"><b>${site.name}</b><br><button class="custom-map-btn" onclick="zoomToPohang()">🌏 포항시 진입 (확대)</button></div>`).openPopup(); }
        else { marker.bindPopup(`<div style="text-align:center"><b>${site.name} 사업장</b><br><button class="custom-map-btn" onclick="goToDashboard('${site.name}')">📊 대시보드 이동</button></div>`); }
        markers.push(marker);
    });
}
function generatePohangQuickMenu() {
    const container = document.getElementById('pohang-quick-buttons');
    if(!container) return;
    let html = "";
    const quickList = ["본사", "동촌", "기술", "압연", "파이넥스", "월포", "구룡포", "청송대", "영일대", "한마당", "웰빙"];
    quickList.forEach(name => {
        const site = pohangSites.find(s => s.name === name);
        if (site) { html += `<button class="quick-btn" onclick="goToDashboard('${site.name}')">${site.name}</button>`; }
    });
    container.innerHTML = html;
}
function zoomToPohang() { map.flyTo([36.0050, 129.3850], 13, { duration: 2.0 }); map.once('moveend', function() { showPohangMarkers(); }); }
function showPohangMarkers() {
    clearMarkers();
    pohangSites.forEach(site => {
        const marker = L.marker([site.lat, site.lng]).addTo(map);
        marker.bindPopup(`<div style="text-align:center"><b>${site.name}</b><br><button class="custom-map-btn" onclick="goToDashboard('${site.name}')">📊 대시보드 이동</button></div>`);
        markers.push(marker);
    });
}
function resetMap() { map.flyTo([36.5, 128.0], 7, { duration: 1.5 }); map.once('moveend', function() { showNationalMarkers(); }); }
function clearMarkers() { markers.forEach(m => map.removeLayer(m)); markers = []; }

// --- 기본 페이지 로직 ---
function goToPage(pageId) {
    document.querySelectorAll('main').forEach(m => m.classList.add('hidden'));
    document.getElementById(pageId).classList.remove('hidden');
    window.scrollTo(0, 0);
}
function goHome() {
    document.querySelectorAll('main').forEach(m => m.classList.add('hidden'));
    document.getElementById('main-page').classList.remove('hidden');
    document.getElementById('expanded-panel')?.classList.add('hidden');
}
function goToMapPage() { 
    goToPage('map-page'); 
    setTimeout(() => { initMap(); map.invalidateSize(); }, 200); // 딜레이 약간 증가
}
// 1. 일반 대시보드 (사이드바 없음)
function goToGeneralDashboard(title) {
    goToPage('general-dashboard-page');
    document.getElementById('general-dash-title').innerText = title + " 대시보드";
    // 차트 및 데이터 리셋
    renderAccidentStats('general-accident-tbody', 'general-bar-chart-area');
    closeBusinessModal();
}
// 2. 사업장 대시보드 (사이드바 있음)
function goToDashboard(title) {
    goToPage('site-dashboard-page');
    document.getElementById('site-dash-title').innerText = title + " 대시보드";
    renderAccidentStats('site-accident-tbody', 'bar-chart-area');
    closeBusinessModal();
}

// ... (기타 데이터 로드, 달력, 검색 등) ...
function loadLawsData() {
    const list = document.getElementById('laws-list-container');
    if(!list) return;
    const pdfs = ["산업안전보건기준에 관한 규칙.pdf", "산업안전보건법 시행규칙.pdf", "산업안전보건법 시행령.pdf", "산업안전보건법 질의회시집.pdf", "산업안전보건법.pdf", "중대재해 처벌 시행령.pdf", "중대재해 처벌법.pdf"];
    let html = "";
    pdfs.forEach(pdf => { html += `<li><span>📄 ${pdf}</span><button class="card-btn" style="font-size:12px; padding:5px 10px;" onclick="window.open('/static/${pdf}', '_blank')">열기</button></li>`; });
    list.innerHTML = html;
}
function loadEduData() {
    const list = document.getElementById('edu-list-container');
    if(!list) return;
    const courses = ["밀폐공간 작업 안전", "화학물질 취급 주의", "심폐소생술 실습", "지게차 운전 안전", "고소작업대 추락 방지", "TBM 리더 양성 과정"];
    let html = "";
    courses.forEach(c => { html += `<div class="card" style="padding:20px;"><h3>🎓 ${c}</h3><p>소요시간: ${Math.floor(Math.random()*60)+30}분</p><button class="card-btn" onclick="alert('${c} 수강신청 완료!')">수강신청</button></div>`; });
    list.innerHTML = html;
}
function switchTaskTab(type, scope) {
    // scope: general, site, center (각각의 id prefix)
    let containerId = scope ? `${scope}-task-list-container` : 'task-list-container';
    if(!scope && document.getElementById('general-dashboard-page').classList.contains('hidden') === false) containerId = 'general-task-list-container';
    
    const con = document.getElementById(containerId);
    if(!con) return;

    // 버튼 활성화 (해당 영역 안에서만)
    const btns = document.querySelectorAll(`#${scope}-dashboard-page .tab-btn, #dashboard-page .tab-btn`); // 좀 더 정교한 선택자 필요하지만 간단히 처리
    // 여기선 간단히 텍스트만 바꿈
    
    const filtered = tasks.filter(t => t.status === type);
    if (filtered.length === 0) { con.innerHTML = `<div style="text-align:center; color:#999; padding:20px;">데이터가 없습니다.</div>`; } 
    else { 
        let html = ""; 
        filtered.forEach(t => { 
            let dateStr = t.start === t.end ? `12.${t.start}` : `12.${t.start}~${t.end}`; 
            let badgeText = type === 'scheduled' ? "예정" : (type === 'completed' ? "완료" : "진행중"); 
            html += `<div class="task-item"><div><strong>${t.title}</strong><br><span style="font-size:12px; color:#888;">${t.note}</span></div><div style="text-align:right;"><span class="date-badge ${type}">${badgeText}</span><br><span style="font-size:11px; color:#aaa;">${dateStr}</span></div></div>`; 
        }); 
        con.innerHTML = html; 
    }
}

// 🚀 달력 렌더링 (타겟 ID 필수)
function renderCalendar(y, m, targetId) {
    const bod = document.getElementById(targetId);
    if(!bod) return; 
    
    // 타이틀 업데이트 (ID 규칙에 따라)
    let titleId = targetId.replace('calendar-body', 'cal-month-title');
    const title = document.getElementById(titleId);
    if(title) title.innerText = `${y}. ${m+1}`;

    const days = ['일','월','화','수','목','금','토'];
    let html = "";
    days.forEach(d => html += `<div style="font-size:12px; color:#666; margin-bottom:5px;">${d}</div>`);
    const f = new Date(y, m, 1).getDay();
    const l = new Date(y, m+1, 0).getDate();
    for(let i=0; i<f; i++) html += `<div></div>`;
    for(let i=1; i<=l; i++) {
        let cls = "cal-day";
        let d = (f+i-1)%7;
        if(d===0 || (m===11 && i===25)) cls += " holiday";
        let barsHtml = "";
        tasks.forEach(t => { 
            if (i >= t.start && i <= t.end) { 
                let text = t.title; // 모든 날짜에 텍스트 표시
                barsHtml += `<div class="cal-task-bar ${t.status}" title="${t.title}">${text}</div>`; 
            } 
        });
        html += `<div class="${cls}"><span>${i}</span><div style="width:100%; display:flex; flex-direction:column; align-items:center;">${barsHtml}</div></div>`;
    }
    bod.innerHTML = html;
}
function changeMonth(s, scope) { 
    currentMonth += s; 
    if(currentMonth>11){currentMonth=0; currentYear++} 
    if(currentMonth<0){currentMonth=11; currentYear--} 
    // 해당 scope의 달력만 리렌더링
    renderCalendar(currentYear, currentMonth, `${scope}-calendar-body`);
}

function triggerSearch(keyword) { const input = document.getElementById('main-search-input'); if(input) { input.value = keyword; runSearch(); } }
function renderPopularSearches() {
    const list = document.getElementById('popular-list');
    if(!list) return;
    const keywords = ["중대재해처벌법", "위험성평가", "작업중지권", "보호구 지급 기준", "밀폐공간"];
    let html = "";
    keywords.forEach((k, i) => { html += `<li onclick="triggerSearch('${k}')"><span class="rank">${i+1}</span> ${k}</li>`; });
    list.innerHTML = html;
}
function openChimeModal() { document.getElementById('chime-modal')?.classList.remove('hidden'); }
function closeChimeModal() { document.getElementById('chime-modal')?.classList.add('hidden'); }
function submitChime() { alert("저장되었습니다.\n(관리자만 열람 가능합니다)"); closeChimeModal(); }
function toggleSection(type) { /* ... (생략, 기존과 동일) ... */ }
function toggleGeneralSection(type) { /* 일반 대시보드용 토글 (구현 필요시 추가) */ }
function toggleSiteSection(type) { /* 사업장 대시보드용 토글 (구현 필요시 추가) */ }

// 차트 렌더링 (ID 파라미터화)
function renderAccidentStats(tbodyId = 'accident-tbody', chartId = 'bar-chart-area') {
    const tbody = document.getElementById(tbodyId);
    const chartArea = document.getElementById(chartId);
    if (!tbody || !chartArea) return;
    const names = ["홍길동", "이순신", "강감찬", "유관순", "안중근"];
    const tps = ["베임", "화상", "낙상", "협착"];
    let html = "";
    for(let i=0; i<4; i++) { const siteName = pohangSites[Math.floor(Math.random()*pohangSites.length)].name; html += `<tr><td>${names[Math.floor(Math.random()*names.length)]}</td><td>${siteName}</td><td>${Math.floor(Math.random()*899999)+100000}</td><td><span style="color:red; font-weight:bold;">${tps[Math.floor(Math.random()*tps.length)]}</span></td><td>${Math.floor(Math.random()*50)+10}일</td></tr>`; }
    tbody.innerHTML = html;
    let cHtml = "";
    const years = [2021,2022,2023,2024,2025];
    const vals = years.map(()=>Math.floor(Math.random()*10)+1);
    const max = Math.max(...vals);
    vals.forEach((v, i) => { cHtml += `<div class="bar-group"><div class="bar" style="height:${(v/max)*80}%"><div class="bar-val">${v}건</div></div><div class="bar-label">${years[i]}</div></div>`; });
    chartArea.innerHTML = cHtml;
}
async function runSearch() {
    const queryInput = document.getElementById('main-search-input');
    const responseArea = document.getElementById('ai-response-area');
    const responseText = document.getElementById('response-text');
    if (!queryInput || !responseArea || !responseText) return;
    const query = queryInput.value;
    if (!query) { alert("질문을 입력해주세요!"); return; }
    responseArea.classList.remove('hidden');
    responseText.innerHTML = '<div style="text-align:center;">AI가 문서를 분석 중입니다... ⏳</div>';
    try {
        const res = await fetch('/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ user_query: query }) });
        if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
        const data = await res.json();
        if (data.status === 'success') responseText.innerHTML = data.response.replace(/\n/g, '<br>'); else responseText.innerHTML = `<span style="color:red;">오류: ${data.message}</span>`;
    } catch (e) { console.error("검색 오류:", e); responseText.innerHTML = `<span style="color:red;">서버 연결 실패.<br>서버 터미널에 에러가 떴는지 확인해주세요.</span>`; }
}
function closeResponse() { document.getElementById('ai-response-area')?.classList.add('hidden'); }