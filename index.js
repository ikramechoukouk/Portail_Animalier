// Rugby Team Sheet Generator
// Constants
const POS7_NAMES = ['Prop', 'Hooker', 'Prop', 'Lock', 'Lock', 'Flanker', 'Flanker'];
const POS15_NAMES = ['Loosehead Prop', 'Hooker', 'Tighthead Prop', 'Lock', 'Lock', 'Blindside Flanker', 'Openside Flanker', 'No.8', 'Scrum Half', 'Fly Half', 'Left Wing', 'Inside Centre', 'Outside Centre', 'Right Wing', 'Fullback'];

// Variables
let rugbyFormat = '15s';
let currentMode = 'team';
let currentFormat = 'post';
let deviceMode = 'desktop';
let layoutStyle = 'list';
let styleOptions = {
    headerSize: 32,
    nameSize: 24,
    spacing: 52,
    circleRadius: 30,
    overlay: 70,
    shadow: 2,
    showGrid: false
};
let players = [];
let subs = [];
let bgImage = new Image();
let logoImage = new Image();
let defaultLogoImage = new Image();
let bgLoaded = false;
let logoLoaded = false;
let defaultLogoLoaded = false;
let useDefaultLogo = false;
let canvas, ctx;
let showResult = false;
let resultText = 'WIN';

// Layouts
let layouts = buildLayouts();

function buildLayouts() {
    // This function would build the layout objects for different formats
    // For brevity, I'll assume it's defined elsewhere
    return {};
}

// Get players
function getPlayers() {
    if (players.length === 0) {
        const pc = getPlayerCount();
        for (let i = 0; i < pc; i++) {
            players.push({ name: '', role: 'none' });
        }
    }
    return players;
}

// Get subs
function getSubs() {
    if (subs.length === 0) {
        const sc = getSubCount();
        for (let i = 0; i < sc; i++) {
            subs.push('');
        }
    }
    return subs;
}

// Get player count
function getPlayerCount() {
    return rugbyFormat === '7s' ? 7 : 15;
}

// Get sub count
function getSubCount() {
    return rugbyFormat === '7s' ? 5 : 8;
}

// Get sub start
function getSubStart() {
    return rugbyFormat === '7s' ? 8 : 16;
}

// Hex to RGBA
function hexToRgba(hex, alpha) {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

// Build player input rows
function buildPlayerRows(){
    const c = document.getElementById('playersContainer');
    c.innerHTML = '';
    const players = getPlayers();
    const n = getPlayerCount();
    const is7 = rugbyFormat === '7s';
    for(let i=0; i<n; i++){
        const d = document.createElement('div');
        d.className = 'flex gap-2 items-center group h-7 player-row';
        const ph = is7 ? POS7_NAMES[i] : POS15_NAMES[i];
        const p = players[i];
        d.innerHTML = '<div class="w-5 text-center font-bold text-slate-500 font-mono" style="font-size:10px">' + String(i+1).padStart(2,'0') + '</div>' +
            '<input type="text" data-index="' + i + '" class="player-input flex-1 h-full px-2 rounded font-bold uppercase placeholder-slate-600" style="font-size:10px" placeholder="' + ph + '" value="' + p.name + '">' +
            '<div class="flex h-full rounded border border-slate-700 overflow-hidden">' +
                '<button class="role-btn role-c w-6 hover:z-10' + (p.role==='C' ? ' active-c' : '') + '" onclick="toggleRole(' + i + ',\'C\',this)">C</button>' +
                '<button class="role-btn role-vc w-6 border-l border-slate-700 hover:z-10' + (p.role==='VC' ? ' active-vc' : '') + '" onclick="toggleRole(' + i + ',\'VC\',this)">VC</button>' +
            '</div>';
        c.appendChild(d);
    }
    c.querySelectorAll('.player-input').forEach(inp => {
        inp.addEventListener('input', e => {
            getPlayers()[+e.target.dataset.index].name = e.target.value;
            drawCanvas();
        });
    });
}

// Build sub input rows
function buildSubRows(){
    const c = document.getElementById('subsContainer');
    c.innerHTML = '';
    const subs = getSubs();
    const n = getSubCount();
    const start = getSubStart();
    for(let i=0; i<n; i++){
        const d = document.createElement('div');
        d.className = 'flex gap-2 items-center h-7 sub-row';
        d.innerHTML = '<div class="w-5 text-center font-bold text-slate-500 font-mono" style="font-size:10px">' + (start+i) + '</div>' +
            '<input type="text" data-sub-index="' + i + '" class="sub-input flex-1 h-full px-2 rounded font-bold uppercase placeholder-slate-600" style="font-size:10px" placeholder="Sub Name" value="' + subs[i] + '">';
        c.appendChild(d);
    }
    c.querySelectorAll('.sub-input').forEach(inp => {
        inp.addEventListener('input', e => {
            getSubs()[+e.target.dataset.subIndex] = e.target.value;
            drawCanvas();
        });
    });
}

// Switch rugby format
function switchRugbyFormat(fmt){
    rugbyFormat = fmt;
    document.getElementById('tab15s').className = 'mode-tab' + (fmt==='15s' ? ' active' : '');
    document.getElementById('tab7s').className = 'mode-tab' + (fmt==='7s' ? ' active' : '');
