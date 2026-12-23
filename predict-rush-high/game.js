(() => {
'use strict';

const $=id=>document.getElementById(id);
const els={
  medals:$('medals'),atEarned:$('atEarned'),streak:$('streak'),modeChip:$('modeChip'),
  gaugeText:$('gaugeText'),gauge:[...document.querySelectorAll('#gauge i')],machine:$('machine'),
  roundTitle:$('roundTitle'),roundRule:$('roundRule'),payTable:$('payTable'),atStatus:$('atStatus'),
  atPhaseLabel:$('atPhaseLabel'),atGameText:$('atGameText'),atProgress:$('atProgress'),atStatusNote:$('atStatusNote'),
  reels:[$('r1'),$('r2'),$('r3')],sumLine:$('sumLine'),probabilityPanel:$('probabilityPanel'),
  probTitle:$('probTitle'),probSub:$('probSub'),pLow:$('pLow'),pMid:$('pMid'),pHigh:$('pHigh'),
  choiceArea:$('choiceArea'),startBtn:$('startBtn'),startMain:$('startMain'),startSub:$('startSub'),
  message:$('message'),gamesStat:$('gamesStat'),hitRateStat:$('hitRateStat'),atCountStat:$('atCountStat'),
  maxStreakStat:$('maxStreakStat'),historyToggle:$('historyToggle'),historyPanel:$('historyPanel'),
  historyList:$('historyList'),firstHitStat:$('firstHitStat'),highRushCountStat:$('highRushCountStat'),
  highRushAvgBonusStat:$('highRushAvgBonusStat'),highRushMaxBonusStat:$('highRushMaxBonusStat'),
  highRushAvgGainStat:$('highRushAvgGainStat'),highRushMaxGainStat:$('highRushMaxGainStat'),
  currentDroughtStat:$('currentDroughtStat'),maxDroughtStat:$('maxDroughtStat'),totalBonusStat:$('totalBonusStat'),
  avgBonusStat:$('avgBonusStat'),judgeRateStat:$('judgeRateStat'),avgAtGainStat:$('avgAtGainStat'),
  maxAtGainStat:$('maxAtGainStat'),totalBetStat:$('totalBetStat'),totalPayoutStat:$('totalPayoutStat'),
  netStat:$('netStat'),rtpStat:$('rtpStat'),settingsBtn:$('settingsBtn'),settingsDialog:$('settingsDialog'),
  probToggle:$('probToggle'),soundToggle:$('soundToggle'),vibrateToggle:$('vibrateToggle'),
  autoToggle:$('autoToggle'),autoMode:$('autoMode'),autoSpeed:$('autoSpeed'),resetBtn:$('resetBtn'),
  turbo10:$('turbo10'),turbo100:$('turbo100'),turboUntilHighRush:$('turboUntilHighRush'),turboUntilSuperMode:$('turboUntilSuperMode'),turboStop:$('turboStop'),turboStatus:$('turboStatus')
};

const PAY={low:5,mid:8,high:15};
const LABEL={low:'LOW',mid:'MID',high:'HIGH'};
const NORMAL_BET=20;
const AT_BET=1;
const NORMAL_JUDGE_REWARD=20;
const NATURAL_JUDGE_RATE=509/729;
const HIGH_RUSH_UP_RATE=.094;
const RATE_UP_CHANCE_RATE=.12;
const SUPER_RATE_UP_CHANCE_RATE=.25;
const RUNE_DRIVE_RATE=.10;
const RUNE_GAMES=3;
const RUNE_HR_RATE_STEP=.05;
// The base mode trades its former 15% post-failure revival for a pre-judge guarantee.
const BOOST_REVIVAL_RATE=.15;
const SUPER_REVIVAL_RATE=.40;
const BASE_TARGET_RATE=BOOST_REVIVAL_RATE+(1-BOOST_REVIVAL_RATE)*NATURAL_JUDGE_RATE;
const BOOST_TARGET_RATE=.85;
const SUPER_TARGET_RATE=.94;
const SUPER_MODES=[
  {name:'BOOST',weight:40,multipliers:[{value:1,weight:95},{value:2,weight:4},{value:5,weight:1}]},
  {name:'HYPER',weight:57,multipliers:[{value:1,weight:77},{value:2,weight:21},{value:3,weight:1},{value:5,weight:1}]},
  {name:'LEGEND',weight:3,multipliers:[{value:1,weight:10},{value:2,weight:10},{value:3,weight:15},{value:5,weight:25},{value:10,weight:40}]}
];
function guaranteeRateForTarget(target,revivalRate){
  const rateWithoutGuarantee=NATURAL_JUDGE_RATE+(1-NATURAL_JUDGE_RATE)*revivalRate;
  return (target-rateWithoutGuarantee)/(1-rateWithoutGuarantee);
}
const GUARANTEE_RATE=guaranteeRateForTarget(BASE_TARGET_RATE,0);
const BOOST_GUARANTEE_RATE=guaranteeRateForTarget(BOOST_TARGET_RATE,BOOST_REVIVAL_RATE);
const SUPER_GUARANTEE_RATE=guaranteeRateForTarget(SUPER_TARGET_RATE,SUPER_REVIVAL_RATE);
let state=freshState();

function freshState(){
  return{
    medals:8000,gauge:0,phase:'normal',atEarned:0,atGame:0,atSet:0,waiting:false,
    highRush:false,highRushSet:0,highRushEarned:0,highRushBoosted:false,highRushSuperBoosted:false,superMode:null,superMultiplier:1,guaranteedJudge:false,
    runeGame:0,runeCount:0,values:[null,null,null],history:[],
    normalGames:0,normalHits:0,atCount:0,highRushCount:0,maxSet:0,currentDrought:0,maxDrought:0,
    totalBonus:0,totalBet:0,totalPayout:0,completedAtCount:0,totalAtGain:0,maxAtGain:0,
    completedHighRushCount:0,totalHighRushBonus:0,maxHighRushBonus:0,totalHighRushGain:0,maxHighRushGain:0,
    analytics:{g:0,counts:{normal:0,at:0,rune:0,judge:0,boost:0,superboost:0,hrend:0},peak:0,trough:0,points:[{g:0,d:0}],at:[],active:null},
    judgeAttempts:0,judgeHits:0,fastForwardHighRushCredit:false,settings:{probability:true,sound:true,vibrate:true,auto:false,autoMode:'semi',autoSpeed:'normal'}
  };
}

let autoRunning=false;
let autoPausedForManual=false;
let autoTimer=null;
const turbo={active:false,mode:'cycles',target:0,completedAtStart:0,normalGamesStart:0,medalsStart:0,betStart:0,payoutStart:0,steps:0,timer:null};
let turboProcessing=false;

const roll=()=>1+Math.floor(Math.random()*9);
const classify=sum=>sum<=15?'low':sum<=20?'mid':'high';
const signed=n=>n===0?'±0':(n>0?'+':'')+n;
const signedFixed=(n,d=1)=>{
  const s=Number(n).toFixed(d);
  return Number(n)===0?'±'+s:(Number(n)>0?'+':'')+s;
};

function highRushPay(set){
  const base=set<=5?{low:9,mid:15,high:27}:set<=10?{low:18,mid:30,high:54}:{low:30,mid:50,high:90};
  if(!state.highRushSuperBoosted)return base;
  const m=state.superMultiplier;
  return{low:base.low*m,mid:base.mid*m,high:base.high*m};
}
function weightedDraw(table){
  const value=Math.random()*100;
  let cumulative=0;
  for(const entry of table){
    cumulative+=entry.weight;
    if(value<cumulative)return entry;
  }
  return table[table.length-1];
}
function drawSuperMultiplier(){
  const mode=SUPER_MODES.find(x=>x.name===state.superMode);
  if(!mode)throw Error('SUPER MODEが未設定です');
  state.superMultiplier=weightedDraw(mode.multipliers).value;
}
function enterSuperMode(){
  state.superMode=weightedDraw(SUPER_MODES).name;
  state.highRushSuperBoosted=true;
  drawSuperMultiplier();
}
function nextSuperBonusMultiplier(){
  if(state.highRushSuperBoosted)drawSuperMultiplier();
}
function currentGuaranteeRate(){
  if(state.highRushSuperBoosted)return SUPER_GUARANTEE_RATE;
  if(state.highRushBoosted)return BOOST_GUARANTEE_RATE;
  return GUARANTEE_RATE;
}

function currentRevivalRate(){
  if(state.highRushSuperBoosted)return SUPER_REVIVAL_RATE;
  if(state.highRushBoosted)return BOOST_REVIVAL_RATE;
  return 0;
}

function currentRevivalRateLabel(){
  return Math.round(currentRevivalRate()*100)+'%';
}

function currentHighRushRateLabel(){
  if(state.highRushSuperBoosted)return '94%';
  if(state.highRushBoosted)return '85.0%';
  return '約74.4%';
}

function currentNormalHighRushUpRate(){
  return HIGH_RUSH_UP_RATE+state.runeCount*RUNE_HR_RATE_STEP;
}

function currentNormalHighRushUpLabel(){
  return (currentNormalHighRushUpRate()*100).toFixed(1)+'%';
}

function autoDelay(){
  return state.settings.autoSpeed==='fast'?120:320;
}

function optimalNormalChoice(first,gauge){
  if(gauge<=1){
    if(first<=5)return 'low';
    if(first<=7)return 'mid';
    return 'high';
  }
  if(gauge<=3){
    if(first<=6)return 'low';
    if(first<=8)return 'mid';
    return 'high';
  }
  return first<=6?'low':'mid';
}

function highestProbabilityChoice(){
  const p=realProbabilities();
  let best='low';
  if(p.mid>p[best])best='mid';
  if(p.high>p[best])best='high';
  return best;
}

function autoChoice(){
  if(state.phase==='normal')return optimalNormalChoice(state.values[0],state.gauge);
  if(state.phase==='rune')return 'low';
  if(state.phase==='at'){
    const sum=state.values.reduce((a,b)=>a+b,0);
    return classify(sum);
  }
  if(state.phase==='judge'||state.phase==='boost'||state.phase==='superboost')return highestProbabilityChoice();
  return null;
}

function canAutoProceed(){
  if(state.phase==='normal'&&state.medals<NORMAL_BET)return false;
  if(state.phase==='at'&&state.medals<AT_BET&&!state.fastForwardHighRushCredit)return false;
  return true;
}

function isManualAutoPhase(){
  if(state.settings.autoMode==='full')return false;
  return state.phase==='rune'||state.phase==='judge'||state.phase==='boost'||state.phase==='superboost'||state.phase==='hrend';
}

function clearAutoTimer(){
  if(autoTimer!==null){
    clearTimeout(autoTimer);
    autoTimer=null;
  }
}

function scheduleAuto(){
  clearAutoTimer();
  if(!autoRunning)return;
  autoTimer=setTimeout(autoStep,autoDelay());
}

function stopAuto(message=''){
  clearAutoTimer();
  autoRunning=false;
  autoPausedForManual=false;
  if(message)setMessage(message,'lose');
  render();
}

function continueAuto(){
  clearAutoTimer();
  if(!autoRunning)return;
  if(isManualAutoPhase()){
    autoPausedForManual=true;
    render();
    return;
  }
  autoPausedForManual=false;
  render();
  scheduleAuto();
}

function startAuto(){
  if(!state.settings.auto||autoRunning)return;
  if(!canAutoProceed()){
    setMessage('最適AUTOを開始できません。メダルが不足しています。','lose');
    render();
    return;
  }
  autoRunning=true;
  autoPausedForManual=false;
  setMessage(state.settings.autoMode==='full'
    ?'全自動AUTO開始。特殊区間も含めて最適打ちで自動進行します。'
    :'最適AUTO開始。特殊区間では自動停止して手動操作に切り替わります。');
  continueAuto();
}

function autoStep(){
  if(!autoRunning)return;
  if(!state.settings.auto){
    stopAuto();
    return;
  }
  if(!canAutoProceed()){
    stopAuto('最適AUTO停止。メダルが不足しています。');
    return;
  }
  if(isManualAutoPhase()){
    autoPausedForManual=true;
    render();
    return;
  }
  if(state.waiting){
    const pred=autoChoice();
    if(!pred){
      stopAuto('最適AUTO停止。選択できない状態です。');
      return;
    }
    choose(pred);
  }else{
    startRound();
    if(autoRunning)continueAuto();
  }
}

function vibration(pattern){
  if(turboProcessing)return;
  if(!state.settings.vibrate)return;
  try{navigator.vibrate&&navigator.vibrate(pattern)}catch(_){}
}

function tone(type){
  if(turboProcessing)return;
  if(!state.settings.sound)return;
  try{
    const C=window.AudioContext||window.webkitAudioContext;
    if(!C)return;
    const c=new C(),g=c.createGain();
    g.gain.value=.035;g.connect(c.destination);
    const ns=type==='rush'?[659,784,988,1175]:type==='at'?[523,659,784]:type==='win'?[659,784]:type==='lose'?[220,175]:[440];
    ns.forEach((f,i)=>{const o=c.createOscillator();o.frequency.value=f;o.connect(g);const s=c.currentTime+i*.07;o.start(s);o.stop(s+.10)});
    setTimeout(()=>c.close(),650);
  }catch(_){}
}

function setMessage(text,type=''){
  if(turboProcessing)return;
  els.message.textContent=text;
  els.message.classList.remove('win','lose');
  if(type)els.message.classList.add(type);
}

function maybeStartRateUpChance(prefix){
  if(!state.highRushBoosted&&Math.random()<RATE_UP_CHANCE_RATE){
    state.phase='boost';state.values=[null,null,null];
    setMessage(prefix+' CONTINUE RATE CHANCE発生！ 成功で85% MODE。','win');
    vibration([25,20,25,20,100]);tone('rush');
    return true;
  }
  if(state.highRushBoosted&&!state.highRushSuperBoosted&&Math.random()<SUPER_RATE_UP_CHANCE_RATE){
    state.phase='superboost';state.values=[null,null,null];
    setMessage(prefix+' SUPER RATE UP CHANCE発生！ 成功で94% BOOST / HYPER / LEGEND MODE。','win');
    vibration([30,18,30,18,120]);tone('rush');
    return true;
  }
  return false;
}

function animate(index){
  if(turboProcessing)return;
  const e=els.reels[index];
  e.classList.remove('pop');void e.offsetWidth;e.classList.add('pop');
  setTimeout(()=>e.classList.remove('pop'),220);
}

function realProbabilities(){
  const counts={low:0,mid:0,high:0};
  let total=0;
  if(!state.waiting||state.phase==='rune'){
    for(let x=1;x<=9;x++)for(let y=1;y<=9;y++)for(let z=1;z<=9;z++){counts[classify(x+y+z)]++;total++}
  }else if(state.phase==='judge'||state.phase==='boost'||state.phase==='superboost'){
    const base=state.values[0]+state.values[1];
    for(let z=1;z<=9;z++){counts[classify(base+z)]++;total++}
  }else{
    const base=state.values[0];
    for(let y=1;y<=9;y++)for(let z=1;z<=9;z++){counts[classify(base+y+z)]++;total++}
  }
  return{low:counts.low/total,mid:counts.mid/total,high:counts.high/total};
}

function showProbability(){
  if(turboProcessing)return;
  if(!state.settings.probability){els.probabilityPanel.classList.add('is-hidden');return}
  if(state.phase==='at'&&state.waiting){
    const sum=state.values.reduce((a,b)=>a+b,0);
    const answer=classify(sum);
    els.probTitle.textContent=state.highRush?'HIGH RUSH BONUS '+state.highRushSet:'HIT PROBABILITY';
    els.probSub.textContent='3リール公開済み・正解は確定';
    els.pLow.textContent=answer==='low'?'100%':'0%';
    els.pMid.textContent=answer==='mid'?'100%':'0%';
    els.pHigh.textContent=answer==='high'?'100%':'0%';
  }else if(state.phase==='judge'&&state.guaranteedJudge){
    els.probTitle.textContent='GUARANTEED CONTINUE';
    els.probSub.textContent=(currentGuaranteeRate()*100).toFixed(1)+'% ASSIST当選・予想不要';
    els.pLow.textContent='—';els.pMid.textContent='—';els.pHigh.textContent='100%';
  }else{
    const p=realProbabilities();
    els.probTitle.textContent=state.phase==='rune'?'RUNE DRIVE':state.phase==='superboost'?'SUPER RATE UP CHANCE':state.phase==='boost'?'CONTINUE RATE CHANCE':state.phase==='judge'?'BATTLE JUDGE':'HIT PROBABILITY';
    els.probSub.textContent=state.waiting?(state.phase==='rune'?'0リール公開・完全3択':state.phase==='superboost'?'成功で94%継続＋報酬MODE（BOOST / HYPER / LEGEND）':state.phase==='boost'?'成功でHIGH RUSH継続期待度85%':'公開情報から算出'):'リール公開前の基礎確率';
    els.pLow.textContent=(p.low*100).toFixed(1)+'%';
    els.pMid.textContent=(p.mid*100).toFixed(1)+'%';
    els.pHigh.textContent=(p.high*100).toFixed(1)+'%';
  }
  els.probabilityPanel.classList.remove('is-hidden');
}

function renderAtProgress(){
  els.atProgress.innerHTML='';
  els.atProgress.style.gridTemplateColumns='repeat(10,1fr)';
  for(let i=0;i<10;i++){
    const d=document.createElement('i');
    d.classList.toggle('on',i<state.atGame);
    els.atProgress.appendChild(d);
  }
}

function renderRuneProgress(){
  els.atProgress.innerHTML='';
  els.atProgress.style.gridTemplateColumns='repeat('+RUNE_GAMES+',1fr)';
  for(let i=0;i<RUNE_GAMES;i++){
    const d=document.createElement('i');
    d.classList.toggle('on',i<state.runeGame);
    els.atProgress.appendChild(d);
  }
}


function renderDetailedStats(){
  els.firstHitStat.textContent=state.atCount?'1/'+(state.normalGames/state.atCount).toFixed(1):'—';
  els.highRushCountStat.textContent=state.highRushCount;
  els.highRushAvgBonusStat.textContent=state.completedHighRushCount?(state.totalHighRushBonus/state.completedHighRushCount).toFixed(2):'—';
  els.highRushMaxBonusStat.textContent=state.completedHighRushCount?state.maxHighRushBonus:'—';
  els.highRushAvgGainStat.textContent=state.completedHighRushCount?signedFixed(state.totalHighRushGain/state.completedHighRushCount,1)+'枚':'—';
  els.highRushMaxGainStat.textContent=state.completedHighRushCount?signed(state.maxHighRushGain)+'枚':'—';
  els.currentDroughtStat.textContent=state.currentDrought+'G';
  els.maxDroughtStat.textContent=state.maxDrought+'G';
  els.totalBonusStat.textContent=state.totalBonus;
  els.avgBonusStat.textContent=state.atCount?(state.totalBonus/state.atCount).toFixed(2):'—';
  els.judgeRateStat.textContent=state.judgeAttempts?((state.judgeHits/state.judgeAttempts)*100).toFixed(1)+'%':'—';
  els.avgAtGainStat.textContent=state.completedAtCount?signedFixed(state.totalAtGain/state.completedAtCount,1)+'枚':'—';
  els.maxAtGainStat.textContent=state.completedAtCount?signed(state.maxAtGain)+'枚':'—';
  els.totalBetStat.textContent=state.totalBet+'枚';
  els.totalPayoutStat.textContent=state.totalPayout+'枚';
  els.netStat.textContent=signed(state.totalPayout-state.totalBet)+'枚';
  els.rtpStat.textContent=state.totalBet?((state.totalPayout/state.totalBet)*100).toFixed(2)+'%':'—';
}

function render(){
  if(turboProcessing)return;
  els.medals.textContent=state.medals;
  els.atEarned.textContent=state.phase==='normal'?0:signed(state.atEarned);
  els.streak.textContent=state.phase==='normal'?'—':state.atSet;
  els.gaugeText.textContent=state.gauge+' / 5';
  els.gauge.forEach((g,i)=>g.classList.toggle('on',i<state.gauge));
  els.modeChip.className='mode-chip';
  els.machine.className='machine';
  els.atStatus.className='at-status is-hidden';
  els.atProgress.innerHTML='';

  if(state.phase==='normal'){
    els.modeChip.textContent='NORMAL';
    els.roundTitle.textContent='NORMAL GAME';
    els.roundRule.textContent=NORMAL_BET+' BET / 1 REEL OPEN';
    els.payTable.innerHTML='<span>LOW <b>5</b></span><span>MID <b>8</b></span><span>HIGH <b>15</b></span>';
    els.startMain.textContent=NORMAL_BET+'枚でSTART';
    els.startSub.textContent='第1リールを公開';
  }else if(state.phase==='rune'){
    els.modeChip.textContent='RUNE DRIVE';
    els.modeChip.classList.add('rune');
    els.machine.classList.add('rune');
    els.roundTitle.textContent='RUNE DRIVE';
    els.roundRule.textContent='BET 0 / 0 REELS OPEN / 3 GAMES';
    els.payTable.innerHTML='<span>RUNE <b>'+state.runeCount+'</b></span><span>GAME <b>'+(state.runeGame+1)+' / '+RUNE_GAMES+'</b></span>';
    els.atStatus.classList.remove('is-hidden');
    els.atStatus.classList.add('rune');
    els.atPhaseLabel.textContent='RUNE DRIVE';
    els.atGameText.textContent=(state.runeGame+1)+' / '+RUNE_GAMES;
    els.atStatusNote.textContent='3G固定。全リール非公開でLOW / MID / HIGHを予想。1G的中ごとに1 RUNE。1 RUNEごとに通常ATのHIGH RUSH昇格率が+5pt。';
    renderRuneProgress();
    els.startMain.textContent='RUNE DRIVE / '+(state.runeGame+1)+'G';
    els.startSub.textContent='0リール開示・BET 0';
  }else if(state.phase==='at'){
    els.atStatus.classList.remove('is-hidden');
    els.atGameText.textContent=(state.atGame+1)+' / 10';
    renderAtProgress();
    if(state.highRush){
      const hrPay=highRushPay(state.highRushSet);
      els.atPhaseLabel.textContent=(state.highRushSuperBoosted?state.superMode+' MODE / ':'')+'HIGH RUSH BONUS '+state.highRushSet;
      els.modeChip.textContent=state.highRushSuperBoosted?state.superMode+' B'+state.highRushSet:'HIGH RUSH B'+state.highRushSet;
      els.modeChip.classList.add('high');
      els.machine.classList.add('high');
      els.atStatus.classList.add('high');
      els.roundTitle.textContent=state.highRushSuperBoosted?state.superMode+' MODE':'HIGH RUSH';
      els.roundRule.textContent='1 BET / 3 REELS OPEN'+(state.highRushSuperBoosted?' / ×'+state.superMultiplier:'');
      els.payTable.innerHTML='<span>LOW <b>'+hrPay.low+'</b></span><span>MID <b>'+hrPay.mid+'</b></span><span>HIGH <b>'+hrPay.high+'</b></span>';
      els.atStatusNote.textContent='10G BONUS・配当 '+hrPay.low+' / '+hrPay.mid+' / '+hrPay.high+' / 継続期待度 '+currentHighRushRateLabel()+(state.highRushSuperBoosted?' / '+state.superMode+' MODE・今回の倍率 ×'+state.superMultiplier:'')+'。';
      els.startMain.textContent='1枚で HIGH RUSH / '+(state.atGame+1)+'G';
      els.startSub.textContent='10G BONUS・配当 '+hrPay.low+' / '+hrPay.mid+' / '+hrPay.high+(state.highRushSuperBoosted?'・'+state.superMode+' MODE ×'+state.superMultiplier+' / 94%':state.highRushBoosted?'・85% MODE':'');
    }else{
      els.atPhaseLabel.textContent='BONUS '+state.atSet+(state.runeCount?' / RUNE '+state.runeCount:'');
      els.modeChip.textContent='BONUS '+state.atSet;
      els.modeChip.classList.add('at');
      els.machine.classList.add('at');
      els.roundTitle.textContent='PREDICT AT';
      els.roundRule.textContent='1 BET / 3 REELS OPEN';
      els.payTable.innerHTML='<span>LOW <b>5</b></span><span>MID <b>8</b></span><span>HIGH <b>15</b></span>';
      els.atStatusNote.textContent='10Gで1ボーナス。通常ATのBATTLE JUDGE成功で+20枚、さらに'+currentNormalHighRushUpLabel()+'でHIGH RUSHへ直接昇格。'+(state.runeCount?' RUNE '+state.runeCount+'個で昇格率+'+(state.runeCount*5)+'pt。':'');
      els.startMain.textContent='1枚で BONUS '+state.atSet+' / '+(state.atGame+1)+'G';
      els.startSub.textContent='3リールを全部公開';
    }
  }else if(state.phase==='hrend'){
    els.modeChip.textContent='HIGH RUSH END';
    els.modeChip.classList.add('hrend');
    els.machine.classList.add('hrend');
    els.roundTitle.textContent='HIGH RUSH END';
    els.roundRule.textContent='END / '+currentRevivalRateLabel()+' REVIVAL';
    els.payTable.innerHTML='<span>END <b>'+currentRevivalRateLabel()+' REVIVAL</b></span>';
    els.atStatus.classList.remove('is-hidden');
    els.atStatus.classList.add('hrend');
    els.atPhaseLabel.textContent='BATTLE JUDGE FAILED';
    els.atGameText.textContent='END';
    els.atStatusNote.textContent='BATTLE JUDGE失敗。ENDを押した瞬間に'+currentRevivalRateLabel()+'でREVIVALを抽選します。';
    renderAtProgress();
    els.startMain.textContent='END';
    els.startSub.textContent='タップで終了 / '+currentRevivalRateLabel()+' REVIVAL抽選';
  }else if(state.phase==='boost'||state.phase==='superboost'){
    const isSuper=state.phase==='superboost';
    els.modeChip.textContent=isSuper?'SUPER RATE UP':'RATE UP CHANCE';
    els.modeChip.classList.add('boost');
    els.machine.classList.add('boost');
    els.roundTitle.textContent=isSuper?'SUPER RATE UP CHANCE':'CONTINUE RATE CHANCE';
    els.roundRule.textContent='BET 0 / HIT → '+(isSuper?'94%報酬':'85%')+' MODE';
    els.payTable.innerHTML='<span>HIT <b>'+(isSuper?'94%報酬':'85%')+' MODE</b></span><span>MISS <b>HR CONTINUE</b></span>';
    els.atStatus.classList.remove('is-hidden');
    els.atStatus.classList.add('boost');
    els.atPhaseLabel.textContent=isSuper?'HIGH RUSH SUPER RATE UP':'HIGH RUSH RATE UP';
    els.atGameText.textContent=isSuper?'85% → 94%':'74% → 85%';
    els.atStatusNote.textContent='継続はすでに確定済み。LOW / MID / HIGHを予想し、成功で'+(isSuper?'94%継続の報酬MODEを抽選。BOOST 40% / HYPER 57% / LEGEND 3%。各BONUS開始時に倍率を再抽選':'HIGH RUSH終了まで継続期待度85%')+'。失敗しても次BONUSへ。';
    els.startMain.textContent=(isSuper?'SUPER ':'')+'RATE UP CHANCE START';
    els.startSub.textContent='成功で'+(isSuper?'94%報酬':'85%')+' MODE / BET 0';
  }else if(state.guaranteedJudge){
    const assist=(currentGuaranteeRate()*100).toFixed(1);
    els.modeChip.textContent='GUARANTEED JUDGE';
    els.modeChip.classList.add('guaranteed');
    els.machine.classList.add('guaranteed');
    els.roundTitle.textContent='BATTLE JUDGE';
    els.roundRule.textContent=assist+'% ASSIST / CONTINUE';
    els.payTable.innerHTML='<span>RESULT <b>CONTINUE</b></span>';
    els.atStatus.classList.remove('is-hidden');
    els.atStatus.classList.add('guaranteed');
    els.atPhaseLabel.textContent='HIGH RUSH BONUS '+state.highRushSet+' COMPLETE';
    els.atGameText.textContent='10 / 10';
    els.atStatusNote.textContent=state.highRushSuperBoosted?'確定継続。'+state.superMode+' MODE（94%）のまま次BONUSへ。次セットの倍率は再抽選。':state.highRushBoosted?'確定継続。次BONUSは確定し、さらに25%でSUPER RATE UP CHANCEを抽選。':'確定継続。次BONUSは確定し、さらに12%でRATE UP CHANCEを抽選。';
    renderAtProgress();
    els.startMain.textContent='確定継続';
    els.startSub.textContent=state.highRushSuperBoosted?'タップで次BONUSへ':state.highRushBoosted?'タップで継続 / 25% SUPER抽選':'タップで継続 / 12% RATE UP抽選';
  }else{
    els.modeChip.textContent='BATTLE JUDGE';
    els.modeChip.classList.add('judge');
    els.machine.classList.add('judge');
    els.roundTitle.textContent='BATTLE JUDGE';
    els.roundRule.textContent=(state.highRush?'HIGH RUSH / ':'')+'BONUS '+state.atSet+' CONTINUE?';
    els.payTable.innerHTML='<span>HIT <b>NEXT BONUS</b></span><span>MISS <b>END</b></span>';
    els.atStatus.classList.remove('is-hidden');
    els.atStatus.classList.add('judge');
    els.atPhaseLabel.textContent=state.highRush?'HIGH RUSH BONUS '+state.highRushSet+' COMPLETE':'BONUS '+state.atSet+' COMPLETE';
    els.atGameText.textContent='10 / 10';
    els.atStatusNote.textContent=state.highRush?(state.highRushSuperBoosted?state.superMode+' MODE（94%継続） / HIGH RUSH継続を賭けたBATTLE JUDGE。失敗後はENDで40% REVIVAL抽選。':state.highRushBoosted?'85% MODE / HIGH RUSH継続を賭けたBATTLE JUDGE。失敗後はENDで15% REVIVAL抽選。':'BATTLE JUDGE成功で継続確定。失敗するとHIGH RUSH終了（REVIVALなし）。'):'成功で+20枚＋次BONUS。HIGH RUSH昇格率 '+currentNormalHighRushUpLabel()+(state.runeCount?'（RUNE '+state.runeCount+'）':'')+'。';
    renderAtProgress();
    els.startMain.textContent='BATTLE JUDGE START';
    els.startSub.textContent='成功で BONUS '+(state.atSet+1)+' / BET 0';
  }

  state.values.forEach((v,i)=>{
    const s=els.reels[i].querySelector('span');
    s.textContent=v==null?'?':v;
    els.reels[i].classList.toggle('covered',v==null);
  });

  const insufficient=(state.phase==='normal'&&state.medals<NORMAL_BET)||(state.phase==='at'&&state.medals<AT_BET&&!state.fastForwardHighRushCredit);
  els.startBtn.disabled=autoRunning?false:insufficient;
  if(state.settings.auto){
    if(autoRunning&&autoPausedForManual){
      if(state.waiting){
        els.choiceArea.classList.remove('is-hidden');
        els.startBtn.classList.add('is-hidden');
      }else{
        els.choiceArea.classList.add('is-hidden');
        els.startBtn.classList.remove('is-hidden');
      }
    }else{
      els.choiceArea.classList.add('is-hidden');
      els.startBtn.classList.remove('is-hidden');
      if(autoRunning){
        els.startMain.textContent='AUTO STOP';
        els.startSub.textContent=(state.settings.autoMode==='full'?'全自動':'特殊区間手動')+' / '+(state.settings.autoSpeed==='fast'?'FAST':'NORMAL');
      }else{
        els.startMain.textContent='AUTO START';
        els.startSub.textContent=(state.settings.autoMode==='full'?'全自動・最適打ち':'特殊区間手動・最適打ち')+' / '+(state.settings.autoSpeed==='fast'?'FAST':'NORMAL');
      }
    }
  }else if(state.waiting){
    els.choiceArea.classList.remove('is-hidden');
    els.startBtn.classList.add('is-hidden');
  }else{
    els.choiceArea.classList.add('is-hidden');
    els.startBtn.classList.remove('is-hidden');
  }
  if(turbo.active){
    els.startBtn.disabled=true;
    els.choiceArea.classList.add('is-hidden');
    els.startBtn.classList.remove('is-hidden');
    els.startMain.textContent='SUPER FAST AUTO';
    els.startSub.textContent=turbo.mode==='highRush'?'HIGH RUSH到達まで高速消化中':turbo.mode==='superMode'?'94%報酬MODE到達まで高速消化中':(state.completedAtCount-turbo.completedAtStart)+' / '+turbo.target+' サイクル進行中';
  }
  showProbability();
  els.gamesStat.textContent=state.normalGames;
  els.hitRateStat.textContent=state.normalGames?((state.normalHits/state.normalGames)*100).toFixed(1)+'%':'—';
  els.atCountStat.textContent=state.atCount;
  els.maxStreakStat.textContent=state.maxSet;
  renderDetailedStats();renderHistory();updateTurboControls();renderAnalytics();
}

function resolveGuaranteedJudge(){
  countAnalyticsRound('judge');
  state.judgeAttempts++;state.judgeHits++;
  addHistory('確定JUDGE','ASSIST','CONTINUE','—',true,0);
  state.atSet++;state.highRushSet++;state.totalBonus++;state.maxSet=Math.max(state.maxSet,state.atSet);
  state.atGame=0;state.guaranteedJudge=false;state.values=[null,null,null];
  nextSuperBonusMultiplier();
  if(!maybeStartRateUpChance('確定継続！ さらに')){
    state.phase='at';
    setMessage('確定継続！ HIGH RUSH BONUS '+state.highRushSet+'へ。','win');
    vibration([25,20,25,20,80]);tone('rush');
  }
  recordAnalyticsPoint();
  render();
  if(autoRunning)continueAuto();
}

function resolveHighRushEnd(){
  countAnalyticsRound('hrend');
  if(Math.random()<currentRevivalRate()){
    state.atSet++;state.highRushSet++;state.totalBonus++;state.maxSet=Math.max(state.maxSet,state.atSet);
    state.atGame=0;state.guaranteedJudge=false;state.values=[null,null,null];
    nextSuperBonusMultiplier();
    if(!maybeStartRateUpChance('REVIVAL！')){
      state.phase='at';
      setMessage('REVIVAL当選！ HIGH RUSH BONUS '+state.highRushSet+'へ復活！','win');
      vibration([30,20,30,20,120]);tone('rush');
    }
  }else{
    finishAt();
  }
  recordAnalyticsPoint();
  render();
  if(autoRunning)continueAuto();
}

function startRound(){
  if(state.waiting)return;
  if(state.phase==='hrend'){
    resolveHighRushEnd();return;
  }
  if(state.phase==='normal'){
    if(!turbo.active&&state.medals<NORMAL_BET)return;
    state.medals-=NORMAL_BET;state.totalBet+=NORMAL_BET;
    state.values=[roll(),null,null];animate(0);
    if(!turboProcessing)els.sumLine.textContent='第1リール '+state.values[0]+' / 残り2リール';
    setMessage('ATゲージ '+state.gauge+'。LOW / MID / HIGH を選択。');
  }else if(state.phase==='rune'){
    state.values=[null,null,null];
    if(!turboProcessing)els.sumLine.textContent='? + ? + ? / 3リール非公開';
    setMessage('RUNE DRIVE '+(state.runeGame+1)+'G。完全ノーヒントでLOW / MID / HIGHを選択。');
  }else if(state.phase==='at'){
    if(!turbo.active&&state.medals<AT_BET&&!state.fastForwardHighRushCredit)return;
    state.medals-=AT_BET;state.totalBet+=AT_BET;state.atEarned-=AT_BET;
    if(state.highRush)state.highRushEarned-=AT_BET;
    state.values=[roll(),roll(),roll()];
    state.values.forEach((_,i)=>animate(i));
    if(!turboProcessing)els.sumLine.textContent='3リール公開済み / 確率欄の100%が正解';
    const bonusLabel=state.highRush?'HIGH RUSH BONUS '+state.highRushSet:'BONUS '+state.atSet;
    setMessage(bonusLabel+' / '+(state.atGame+1)+'G。正解ゾーンを選択。');
  }else if(state.phase==='judge'&&state.guaranteedJudge){
    resolveGuaranteedJudge();return;
  }else{
    state.values=[roll(),roll(),null];animate(0);animate(1);
    if(!turboProcessing)els.sumLine.textContent='公開合計 '+(state.values[0]+state.values[1])+' + ?';
    if(state.phase==='superboost')setMessage('SUPER RATE UP CHANCE。継続は確定済み。成功で94%継続＋報酬MODE（BOOST / HYPER / LEGEND）。');
    else if(state.phase==='boost')setMessage('CONTINUE RATE CHANCE。継続は確定済み。成功でHIGH RUSH継続期待度85%。');
    else setMessage('BATTLE JUDGE。成功でBONUS '+(state.atSet+1)+'へ。HIGH RUSH昇格率 '+currentNormalHighRushUpLabel()+'。');
  }
  state.waiting=true;
  if(!turboProcessing){showProbability();els.choiceArea.classList.remove('is-hidden');els.startBtn.classList.add('is-hidden');}
  vibration(18);tone('tap');render();
}

function addHistory(mode,pred,actual,sum,hit,reward){
  state.history.unshift({mode,pred,actual,sum,hit,reward});
  state.history=state.history.slice(0,10);
}

function renderHistory(){
  if(!state.history.length){els.historyList.innerHTML='<div class="history-row"><span>—</span><span>まだ結果がありません</span><span></span></div>';return}
  els.historyList.innerHTML='';
  state.history.forEach(h=>{
    const r=document.createElement('div');r.className='history-row';
    r.innerHTML='<span>'+h.mode+'</span><span>'+h.pred+' → '+h.sum+' ('+h.actual+')</span><strong class="'+(h.hit?'good':'bad')+'">'+(h.hit?(h.reward?('+'+h.reward):'HIT'):'MISS')+'</strong>';
    els.historyList.appendChild(r);
  });
}

function finishAt(){
  completeAnalyticsAt();
  const total=state.atEarned,bonuses=state.atSet,continues=Math.max(0,bonuses-1),wasHigh=state.highRush;
  const highRushBonuses=state.highRushSet,highRushGain=state.highRushEarned;
  state.completedAtCount++;state.totalAtGain+=total;state.maxAtGain=Math.max(state.maxAtGain,total);
  if(wasHigh){
    state.completedHighRushCount++;state.totalHighRushBonus+=highRushBonuses;
    state.maxHighRushBonus=Math.max(state.maxHighRushBonus,highRushBonuses);
    state.totalHighRushGain+=highRushGain;
    state.maxHighRushGain=state.completedHighRushCount===1?highRushGain:Math.max(state.maxHighRushGain,highRushGain);
  }
  state.phase='normal';state.fastForwardHighRushCredit=false;state.atEarned=0;state.atGame=0;state.atSet=0;state.highRush=false;state.highRushSet=0;state.highRushEarned=0;state.highRushBoosted=false;state.highRushSuperBoosted=false;state.superMode=null;state.superMultiplier=1;state.guaranteedJudge=false;state.runeGame=0;state.runeCount=0;state.values=[null,null,null];
  setMessage((wasHigh?'HIGH RUSH経由AT':'AT')+'終了 / '+bonuses+'ボーナス / '+continues+'回継続 / AT累計 '+signed(total)+'枚。','lose');
  vibration(110);tone('lose');
}

function choose(pred){
  if(!state.waiting)return;
  const originalPhase=state.phase;
  const droughtBefore=state.currentDrought;
  countAnalyticsRound(originalPhase);
  let actual,hit,reward=0,sum=0;

  if(state.phase==='rune'){
    state.values=[roll(),roll(),roll()];state.values.forEach((_,i)=>animate(i));
    sum=state.values.reduce((a,b)=>a+b,0);actual=classify(sum);hit=pred===actual;state.runeGame++;
    if(hit)state.runeCount++;
    if(!turboProcessing)els.sumLine.textContent='TOTAL '+sum+' = '+LABEL[actual];
    addHistory('RUNE '+state.runeGame,LABEL[pred],LABEL[actual],sum,hit,0);
    if(state.runeGame>=RUNE_GAMES){
      state.phase='at';state.values=[null,null,null];
      setMessage('RUNE DRIVE終了 / '+state.runeCount+' RUNE獲得。HIGH RUSH昇格率 '+currentNormalHighRushUpLabel()+'でBONUS 1 START！',state.runeCount?'win':'');
      vibration(state.runeCount?[25,18,60]:45);tone(state.runeCount?'at':'tap');
    }else{
      setMessage((hit?'的中！ 1 RUNE獲得。':'MISS。RUNE獲得なし。')+' 現在 '+state.runeCount+' RUNE / 残り '+(RUNE_GAMES-state.runeGame)+'G。',hit?'win':'lose');
      vibration(hit?[20,18,40]:45);tone(hit?'win':'lose');
    }
  }else if(state.phase==='at'){
    sum=state.values.reduce((a,b)=>a+b,0);actual=classify(sum);hit=pred===actual;state.atGame++;
    if(!turboProcessing)els.sumLine.textContent='TOTAL '+sum+' = '+LABEL[actual];
    if(hit){
      reward=state.highRush?highRushPay(state.highRushSet)[actual]:PAY[actual];
      state.medals+=reward;state.totalPayout+=reward;state.atEarned+=reward;
      if(state.highRush)state.highRushEarned+=reward;
      setMessage((state.highRush?'HIGH RUSH / ':'')+LABEL[actual]+' 正解！ 払出 +'+reward+'枚。','win');
      vibration([20,18,30]);tone(state.highRush?'rush':'win');
    }else{
      setMessage('不正解。正解は '+LABEL[actual]+'。払出0枚 / このG差枚 -1。','lose');vibration(55);tone('lose');
    }
    addHistory((state.highRush?'HR'+state.highRushSet:'B'+state.atSet),LABEL[pred],LABEL[actual],sum,hit,reward);
    if(state.atGame>=10){
      state.phase='judge';state.guaranteedJudge=state.highRush&&Math.random()<currentGuaranteeRate();
      const completedLabel=state.highRush?'HIGH RUSH BONUS '+state.highRushSet:'BONUS '+state.atSet;
      setMessage(completedLabel+'終了！ AT累計 '+signed(state.atEarned)+'枚。次は'+(state.guaranteedJudge?'確定継続JUDGE！':'BATTLE JUDGE。'),state.guaranteedJudge?'win':'');
      if(state.guaranteedJudge)tone('rush');
    }
  }else if(state.phase==='judge'){
    state.values[2]=roll();animate(2);sum=state.values.reduce((a,b)=>a+b,0);actual=classify(sum);hit=pred===actual;
    state.judgeAttempts++;if(hit)state.judgeHits++;
    if(!turboProcessing)els.sumLine.textContent='TOTAL '+sum+' = '+LABEL[actual];
    if(hit){
      const normalJudgeReward=state.highRush?0:NORMAL_JUDGE_REWARD;
      if(normalJudgeReward){
        state.medals+=normalJudgeReward;state.totalPayout+=normalJudgeReward;state.atEarned+=normalJudgeReward;
      }
      addHistory('JUDGE',LABEL[pred],LABEL[actual],sum,true,normalJudgeReward);
      state.atSet++;state.totalBonus++;state.maxSet=Math.max(state.maxSet,state.atSet);state.atGame=0;
      if(state.highRush){
        state.highRushSet++;
        nextSuperBonusMultiplier();
        if(!maybeStartRateUpChance('BATTLE JUDGE成功！')){
          state.phase='at';
          setMessage('BATTLE JUDGE成功！ HIGH RUSH BONUS '+state.highRushSet+'へ。','win');
          vibration([30,25,30,25,70]);tone('rush');
        }
      }else if(Math.random()<currentNormalHighRushUpRate()){
        state.highRush=true;state.highRushSet=1;state.highRushEarned=0;state.highRushBoosted=false;state.highRushSuperBoosted=false;state.superMode=null;state.superMultiplier=1;state.highRushCount++;state.phase='at';state.values=[null,null,null];
        setMessage('BATTLE JUDGE成功！ +'+NORMAL_JUDGE_REWARD+'枚 / HIGH RUSH昇格！ BONUS 1 START！','win');
        vibration([30,20,30,20,100]);tone('rush');
      }else{
        state.phase='at';
        setMessage('BATTLE JUDGE成功！ +'+NORMAL_JUDGE_REWARD+'枚 / BONUS '+state.atSet+'へ。次回HR昇格率 '+currentNormalHighRushUpLabel()+'。','win');
        vibration([30,25,30,25,70]);tone('at');
      }
    }else{
      addHistory('JUDGE',LABEL[pred],LABEL[actual],sum,false,0);
      if(state.highRush&&currentRevivalRate()>0){
        state.phase='hrend';state.guaranteedJudge=false;
        setMessage('BATTLE JUDGE失敗。HIGH RUSH END。ENDを押して'+currentRevivalRateLabel()+' REVIVAL抽選へ。','lose');
        vibration(110);tone('lose');
      }else{
        finishAt();
      }
    }
  }else if(state.phase==='boost'||state.phase==='superboost'){
    const isSuper=state.phase==='superboost';
    state.values[2]=roll();animate(2);sum=state.values.reduce((a,b)=>a+b,0);actual=classify(sum);hit=pred===actual;
    if(!turboProcessing)els.sumLine.textContent='TOTAL '+sum+' = '+LABEL[actual];
    addHistory(isSuper?'SUPER UP':'RATE UP',LABEL[pred],LABEL[actual],sum,hit,0);
    state.phase='at';state.values=[null,null,null];
    if(hit){
      if(isSuper){
        enterSuperMode();
        setMessage('SUPER RATE UP成功！ 94% '+state.superMode+' MODE突入！ 今回の配当倍率 ×'+state.superMultiplier+'。','win');
      }else{
        state.highRushBoosted=true;
        setMessage('RATE UP成功！ HIGH RUSHが85% MODEへ昇格！','win');
      }
      vibration([30,20,30,20,120]);tone('rush');
    }else{
      setMessage(isSuper?'SUPER RATE UP失敗。85% MODEのままHIGH RUSH BONUS '+state.highRushSet+'へ。':'RATE UP失敗。継続期待度は約74.4%のまま。HIGH RUSH BONUS '+state.highRushSet+'へ。','lose');
      vibration(55);tone('lose');
    }
  }else{
    state.values[1]=roll();state.values[2]=roll();animate(1);animate(2);
    sum=state.values.reduce((a,b)=>a+b,0);actual=classify(sum);hit=pred===actual;
    state.normalGames++;state.currentDrought++;state.maxDrought=Math.max(state.maxDrought,state.currentDrought);
    if(!turboProcessing)els.sumLine.textContent='TOTAL '+sum+' = '+LABEL[actual];
    if(hit){
      state.normalHits++;reward=PAY[pred];state.medals+=reward;state.totalPayout+=reward;state.gauge+=pred==='high'?2:1;
      if(state.gauge>=5){
        const runeDrive=Math.random()<RUNE_DRIVE_RATE;
        state.gauge=0;state.phase=runeDrive?'rune':'at';state.atEarned=0;state.atGame=0;state.atSet=1;state.highRush=false;state.highRushSet=0;state.highRushEarned=0;state.highRushBoosted=false;state.highRushSuperBoosted=false;state.superMode=null;state.superMultiplier=1;state.guaranteedJudge=false;state.runeGame=0;state.runeCount=0;state.values=[null,null,null];
        state.atCount++;state.totalBonus++;state.maxSet=Math.max(state.maxSet,1);state.currentDrought=0;
        if(runeDrive){
          setMessage('的中 +'+reward+'枚。GAUGE MAX → RUNE DRIVE突入！ 3Gの完全3択勝負。','win');vibration([25,18,25,18,100]);tone('rush');
        }else{
          setMessage('的中 +'+reward+'枚。GAUGE MAX → BONUS 1 START！','win');vibration([30,25,30,25,70]);tone('at');
        }
      }else{
        setMessage('的中。+'+reward+'枚 / ゲージ+'+(pred==='high'?2:1)+'。','win');vibration(35);tone('win');
      }
    }else{
      state.gauge=0;setMessage('MISS。'+LABEL[actual]+' / ATゲージ消滅。','lose');vibration(80);tone('lose');
    }
    addHistory('通常',LABEL[pred],LABEL[actual],sum,hit,reward);
  }

  if(originalPhase==='normal'&&state.phase!=='normal')startAnalyticsAt(droughtBefore+1);
  recordAnalyticsPoint();
  state.waiting=false;
  if(!turboProcessing){els.choiceArea.classList.add('is-hidden');els.startBtn.classList.remove('is-hidden');}
  render();
  if(autoRunning)continueAuto();
}


function syncTurboReels(){
  if(state.waiting){
    if(state.phase==='normal')els.sumLine.textContent='第1リール '+state.values[0]+' / 残り2リール';
    else if(state.phase==='rune')els.sumLine.textContent='? + ? + ? / 3リール非公開';
    else if(state.phase==='at')els.sumLine.textContent='3リール公開済み / 確率欄の100%が正解';
    else els.sumLine.textContent='公開合計 '+(state.values[0]+state.values[1])+' + ?';
  }else if(state.phase==='normal')els.sumLine.textContent='STARTで第1リールを公開';
  else if(state.phase==='hrend')els.sumLine.textContent='HIGH RUSH END / REVIVAL抽選待ち';
  else els.sumLine.textContent='STARTで次の抽選へ';
}
function turboProgress(){
  const count=state.completedAtCount-turbo.completedAtStart;
  return turbo.mode==='cycles'?Math.min(turbo.target,count):count;
}
function turboReachedGoal(){
  if(turbo.mode==='highRush')return state.highRush;
  if(turbo.mode==='superMode')return state.highRushSuperBoosted;
  return turboProgress()>=turbo.target;
}
function updateTurboControls(){
  els.turbo10.disabled=turbo.active;
  els.turbo100.disabled=turbo.active;
  els.turboUntilHighRush.disabled=turbo.active||state.highRush;
  els.turboUntilSuperMode.disabled=turbo.active||state.highRushSuperBoosted;
  els.turboStop.classList.toggle('is-hidden',!turbo.active);
  els.settingsBtn.disabled=turbo.active;
  if(turbo.active){
    const progress=turbo.mode==='highRush'
      ?'HIGH RUSH待機 / 終了AT '+turboProgress()+'回 / 通常 '+(state.normalGames-turbo.normalGamesStart)+'G'
      :turbo.mode==='superMode'
        ?'94%報酬MODE待機 / 終了AT '+turboProgress()+'回 / 通常 '+(state.normalGames-turbo.normalGamesStart)+'G'
        :turboProgress()+' / '+turbo.target+' サイクル';
    els.turboStatus.textContent='超高速消化中：'+progress+'　｜　現在 '+signed(state.medals)+'枚（メダル不足でも継続）';
  }
}
function stopTurbo(message){
  if(turbo.timer!==null){clearTimeout(turbo.timer);turbo.timer=null;}
  if(!turbo.active)return;
  turbo.active=false;
  turboProcessing=false;
  const done=turboProgress();
  const delta=state.medals-turbo.medalsStart;
  const bets=state.totalBet-turbo.betStart;
  const pays=state.totalPayout-turbo.payoutStart;
  const pct=bets?(pays/bets*100).toFixed(2)+'%':'—';
  const status=message||(turbo.mode==='highRush'
    ?'HIGH RUSH待機を停止（終了AT '+done+'回）'
    :turbo.mode==='superMode'
      ?'94%報酬MODE待機を停止（終了AT '+done+'回）'
      :'超高速AUTO '+done+' / '+turbo.target+' サイクル完了');
  const details='　区間差枚 '+signed(delta)+'枚 / 区間機械割 '+pct+
    ' / 現在 '+signed(state.medals)+'枚';
  els.turboStatus.textContent=status+details;
  syncTurboReels();
  setMessage(status+details,((turbo.mode==='highRush'&&state.highRush)||(turbo.mode==='superMode'&&state.highRushSuperBoosted)||delta>=0)?'win':'lose');
  updateTurboControls();
  render();
}
function turboTick(){
  turbo.timer=null;
  if(!turbo.active)return;
  turboProcessing=true;
  let failure='';
  // Bounded chunks preserve UI responsiveness and the STOP button.
  try{
    for(let i=0;i<1200&&turbo.active;i++){
      if(turboReachedGoal())break;
      if(++turbo.steps>5000000)throw Error('処理回数の上限に達しました');
      if(state.waiting){
        const choice=autoChoice();
        if(!choice)throw Error('予想できない状態です');
        choose(choice);
      }else{
        startRound();
      }
    }
  }catch(e){failure=e.message||'原因不明のエラー';}
  turboProcessing=false;
  if(!turbo.active)return;
  if(failure){stopTurbo('超高速AUTOを停止：'+failure);return;}
  if(turboReachedGoal()){
    if(turbo.mode==='highRush'||turbo.mode==='superMode'){
      // Keep every skipped bet/result and preserve the user's optimal AUTO setting.
      // If balance fell below 1 medal, allow the reached mode to be played.
      state.fastForwardHighRushCredit=state.medals<AT_BET;
      stopTurbo(turbo.mode==='superMode'
        ?'94% '+state.superMode+' MODE突入！ 初回倍率 ×'+state.superMultiplier+'。ここからプレイできます。'
        :'HIGH RUSH突入！ ここからプレイできます。');
    }else{
      stopTurbo('超高速AUTO '+turbo.target+' サイクル完了');
    }
    return;
  }
  updateTurboControls();
  syncTurboReels();
  render();
  turbo.timer=setTimeout(turboTick,0);
}
function startTurbo(cycles){
  const untilHighRush=cycles==='highRush';
  const untilSuperMode=cycles==='superMode';
  if(turbo.active||(!untilHighRush&&!untilSuperMode&&![10,100].includes(cycles)))return;
  if(untilHighRush&&state.highRush){
    els.turboStatus.textContent='すでにHIGH RUSH中です。現在のBONUSをプレイできます。';
    return;
  }
  if(untilSuperMode&&state.highRushSuperBoosted){
    els.turboStatus.textContent='すでに94% '+state.superMode+' MODE中です。現在のBONUSをプレイできます。';
    return;
  }
  if(autoRunning)stopAuto();
  turbo.active=true;
  turbo.mode=untilHighRush?'highRush':untilSuperMode?'superMode':'cycles';
  turbo.target=(untilHighRush||untilSuperMode)?0:cycles;
  turbo.completedAtStart=state.completedAtCount;
  turbo.normalGamesStart=state.normalGames;
  turbo.medalsStart=state.medals;
  turbo.betStart=state.totalBet;
  turbo.payoutStart=state.totalPayout;
  turbo.steps=0;
  updateTurboControls();
  render();
  turbo.timer=setTimeout(turboTick,0);
}

function reset(){
  if(turbo.active)stopTurbo('超高速AUTOをリセットのため停止');
  clearAutoTimer();autoRunning=false;autoPausedForManual=false;
  const keep={...state.settings};state=freshState();state.settings=keep;analyticsPage=0;saveAnalyticsSession(true);
  els.choiceArea.classList.add('is-hidden');els.startBtn.classList.remove('is-hidden');
  if(!turboProcessing)els.sumLine.textContent='STARTで第1リールを公開';setMessage('セッションをリセットしました。');render();els.settingsDialog.close();
}


/* Session analytics: completed rounds only; does not draw random numbers. */
const ANALYTICS_KEY='predict-rush-high-session-v1';
const fmtAnalytics=n=>Number(n).toLocaleString('ja-JP');
const netAnalytics=()=>state.totalPayout-state.totalBet;
let analyticsPage=0,analyticsRange=0,analyticsFrame=0,lastAnalyticsSave=0;
function countAnalyticsRound(phase){
  const a=state.analytics;
  a.g++;a.counts[phase]++;
}
function recordAnalyticsPoint(){
  const a=state.analytics,d=netAnalytics();
  a.peak=Math.max(a.peak,d);a.trough=Math.min(a.trough,d);
  a.points.push({g:a.g,d});
  if(a.points.length>16000){
    // Preserve endpoints and extrema, compress only older points.
    const old=a.points.slice(0,12000),next=[];
    for(let i=0;i<old.length;i+=8){
      const group=old.slice(i,i+8);
      const min=group.reduce((x,y)=>x.d<=y.d?x:y);
      const max=group.reduce((x,y)=>x.d>=y.d?x:y);
      next.push(...[...new Set([group[0],min,max,group[group.length-1]])].sort((x,y)=>x.g-y.g));
    }
    a.points=next.concat(a.points.slice(12000));
  }
}
function startAnalyticsAt(drought){
  const a=state.analytics;
  a.active={id:state.atCount,entryG:a.g,normalG:state.normalGames,drought,startDiff:netAnalytics(),runeDrive:state.phase==='rune'};
}
function analyticsMode(){
  return state.highRushSuperBoosted?'94% '+state.superMode:state.highRushBoosted?'85% MODE':state.highRush?'HIGH RUSH':'PREDICT AT';
}
function completeAnalyticsAt(){
  const a=state.analytics;
  if(!a.active)return;
  a.at.push({...a.active,endG:a.g,games:a.g-a.active.entryG,bonuses:state.atSet,coins:state.atEarned,endDiff:netAnalytics(),mode:analyticsMode(),runes:state.runeCount,highRushBonuses:state.highRushSet,highRushCoins:state.highRushEarned});
  a.active=null;
}
function analyticsDownload(name,data,type){
  const url=URL.createObjectURL(new Blob([data],{type})),link=document.createElement('a');
  link.href=url;link.download=name;document.body.appendChild(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function saveAnalyticsSession(force=false){
  if(!force&&Date.now()-lastAnalyticsSave<3000)return;
  lastAnalyticsSave=Date.now();
  try{
    localStorage.setItem(ANALYTICS_KEY,JSON.stringify({version:1,state}));
    $('analyticsSave').textContent='自動保存済み';
  }catch(e){$('analyticsSave').textContent='保存できません・JSON出力推奨';}
}
function restoreAnalyticsSession(){
  try{
    const v=JSON.parse(localStorage.getItem(ANALYTICS_KEY)||'null'),s=v?.state,a=s?.analytics;
    if(v?.version!==1||!a||!Number.isSafeInteger(a.g)||a.g<0||!Array.isArray(a.points)||!a.points.length||!Array.isArray(a.at)||!s.settings||!Array.isArray(s.values)||!['normal','at','rune','judge','boost','superboost','hrend'].includes(s.phase))return;
    if(!Number.isFinite(s.medals)||s.medals!==8000+s.totalPayout-s.totalBet)return;
    state=s;
  }catch(e){/* Unavailable storage is not a gameplay error. */}
}
function installAnalytics(){
  const panel=document.createElement('section');
  panel.className='stats-panel analytics-panel';
  panel.innerHTML='<div class="section-heading compact"><strong>実戦データ</strong><small id="analyticsSave">ブラウザ内保存</small></div>'+
    '<div id="analyticsMetrics" class="detail-stats"></div>'+
    '<div class="section-heading compact analytics-chart-head"><strong>差枚推移</strong><div class="analytics-buttons" aria-label="グラフ範囲"><button data-analytics-range="1000" type="button">1千G</button><button data-analytics-range="5000" type="button">5千G</button><button data-analytics-range="0" type="button" class="selected">全期間</button></div></div>'+
    '<canvas id="analyticsChart" role="img" aria-label="総消化ゲーム数と差枚の推移"></canvas>'+
    '<p class="analytics-note">金線：差枚 ／ 青色の帯：AT区間。BET 0の予想・確定JUDGE・REVIVAL判定も各1Gとして集計。結果確定時点を記録します。長期データは極値を残して間引きます。</p>'+
    '<div class="section-heading compact analytics-chart-head"><strong>AT履歴</strong><span id="analyticsAtCount"></span></div>'+
    '<div id="analyticsAtActive" class="analytics-note"></div>'+
    '<div class="analytics-scroll"><table class="analytics-table"><thead><tr><th>No.</th><th>初当り総G</th><th>通常ハマり</th><th>BONUS</th><th>AT純増</th><th>到達モード</th><th>消化G</th><th>終了差枚</th></tr></thead><tbody id="analyticsAtRows"></tbody></table></div>'+
    '<div class="analytics-buttons analytics-pagination"><button id="analyticsPrev" type="button">新しい履歴</button><span id="analyticsPage"></span><button id="analyticsNext" type="button">古い履歴</button></div>'+
    '<div class="analytics-buttons analytics-chart-head"><button id="analyticsExport" type="button">JSON出力</button><button id="analyticsCsv" type="button">AT CSV</button></div>'+
    '<p class="analytics-note">初期8,000枚からの増減を差枚とします。データは手動・AUTO・高速AUTO共通。リセットで現在の実戦を消去します。</p>';
  const stats=els.historyPanel.closest('.stats-panel');
  stats.before(panel);
  const style=document.createElement('style');
  style.textContent='.analytics-panel .detail-stats{margin:10px 0}.analytics-panel .detail-stat b{font-variant-numeric:tabular-nums;overflow-wrap:anywhere;white-space:normal}.analytics-panel .detail-stat span{white-space:normal}.analytics-chart-head{margin-top:16px}.analytics-buttons{display:flex;gap:6px;flex-wrap:wrap;align-items:center}.analytics-buttons button{font:inherit;font-size:11px;font-weight:700;border:1px solid var(--line);border-radius:7px;background:#131e2b;color:var(--text);padding:7px 8px;cursor:pointer}.analytics-buttons button.selected{border-color:var(--gold);color:var(--gold)}.analytics-buttons button:disabled{opacity:.4;cursor:default}#analyticsChart{display:block;width:100%;height:235px;margin:8px 0}.analytics-note{font-size:10px;color:var(--muted);line-height:1.6;margin:6px 0}.analytics-scroll{overflow-x:auto;max-width:100%;margin-top:8px}.analytics-table{border-collapse:collapse;width:100%;white-space:nowrap;font-size:11px;text-align:right}.analytics-table th,.analytics-table td{padding:8px 6px;border-bottom:1px solid var(--line)}.analytics-table th{font-size:10px;color:var(--muted)}.analytics-table td:first-child,.analytics-table th:first-child{text-align:left}.analytics-pagination{margin-top:8px;justify-content:center;font-size:10px;color:var(--muted)}.analytics-panel .positive{color:#83e6ae}.analytics-panel .negative{color:#ff9aa4}#analyticsSave,#analyticsAtCount{font-size:10px;color:var(--muted)}';
  document.head.appendChild(style);
  panel.querySelectorAll('[data-analytics-range]').forEach(b=>b.addEventListener('click',()=>{
    analyticsRange=Number(b.dataset.analyticsRange);
    panel.querySelectorAll('[data-analytics-range]').forEach(x=>x.classList.toggle('selected',x===b));
    drawAnalyticsChart();
  }));
  $('analyticsPrev').addEventListener('click',()=>{analyticsPage=Math.max(0,analyticsPage-1);renderAnalytics();});
  $('analyticsNext').addEventListener('click',()=>{analyticsPage++;renderAnalytics();});
  $('analyticsExport').addEventListener('click',()=>analyticsDownload('predict-rush-high-'+state.analytics.g+'G.json',JSON.stringify({version:1,created:new Date().toISOString(),state},null,2),'application/json'));
  $('analyticsCsv').addEventListener('click',()=>{
    const headers=['No','初当り総G','通常ハマり','BONUS','AT純増','到達モード','消化G','開始差枚','終了差枚','RUNE DRIVE','RUNE数','HR BONUS','HR純増'];
    const rows=state.analytics.at.map(x=>[x.id,x.entryG,x.drought,x.bonuses,x.coins,x.mode,x.games,x.startDiff,x.endDiff,x.runeDrive?'あり':'なし',x.runes,x.highRushBonuses,x.highRushCoins]);
    analyticsDownload('predict-rush-high-at.csv','\ufeff'+[headers,...rows].map(r=>r.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n'),'text/csv;charset=utf-8');
  });
  window.addEventListener('resize',queueAnalyticsChart);
  window.addEventListener('pagehide',()=>saveAnalyticsSession(true));
}
function queueAnalyticsChart(){
  if(analyticsFrame)return;
  analyticsFrame=requestAnimationFrame(()=>{analyticsFrame=0;drawAnalyticsChart();});
}
function renderAnalytics(){
  const a=state.analytics,d=netAnalytics(),sg=n=>signed(n)+'枚',c=a.counts;
  const metrics=[
    ['総回転',fmtAnalytics(a.g)+'G'],['現在差枚',sg(d)],['実績機械割',state.totalBet?(100*state.totalPayout/state.totalBet).toFixed(2)+'%':'—'],
    ['通常時',fmtAnalytics(c.normal)+'G'],['AT BONUS消化',fmtAnalytics(c.at)+'G'],['特殊区間',fmtAnalytics(a.g-c.normal-c.at)+'G'],
    ['AT初当たり',fmtAnalytics(state.atCount)+'回'],['AT初当たり確率',state.atCount?'1/'+(state.normalGames/state.atCount).toFixed(1):'—'],['最大通常ハマり',fmtAnalytics(state.maxDrought)+'G'],
    ['最大BONUS',fmtAnalytics(state.maxSet)+'連'],['最大AT純増',sg(Math.max(state.maxAtGain,state.atEarned))],['最大 / 最低差枚',signed(a.peak)+' / '+signed(a.trough)],
    ['総投入',fmtAnalytics(state.totalBet)+'枚'],['総払出',fmtAnalytics(state.totalPayout)+'枚'],['HIGH RUSH昇格',fmtAnalytics(state.highRushCount)+'回']
  ];
  $('analyticsMetrics').innerHTML=metrics.map(([k,v],i)=>'<div class="detail-stat"><span>'+k+'</span><b class="'+(i===1?(d>=0?'positive':'negative'):'')+'">'+v+'</b></div>').join('');
  $('analyticsAtCount').textContent='終了済み '+fmtAnalytics(a.at.length)+'件';
  $('analyticsAtActive').textContent=a.active?'進行中：AT '+a.active.id+' ／ '+analyticsMode()+' ／ '+state.atSet+' BONUS ／ '+sg(state.atEarned):'進行中のATなし';
  const size=15,pages=Math.max(1,Math.ceil(a.at.length/size));
  analyticsPage=Math.min(analyticsPage,pages-1);
  const end=a.at.length-analyticsPage*size,start=Math.max(0,end-size);
  $('analyticsAtRows').innerHTML=a.at.slice(start,end).reverse().map(x=>'<tr>'+[x.id,fmtAnalytics(x.entryG),fmtAnalytics(x.drought),x.bonuses,sg(x.coins),x.mode,fmtAnalytics(x.games),sg(x.endDiff)].map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')||'<tr><td colspan="8">まだ終了済みATはありません。</td></tr>';
  $('analyticsPage').textContent=(analyticsPage+1)+' / '+pages;
  $('analyticsPrev').disabled=analyticsPage===0;$('analyticsNext').disabled=analyticsPage+1>=pages;
  queueAnalyticsChart();saveAnalyticsSession();
}
function drawAnalyticsChart(){
  const canvas=$('analyticsChart'),w=canvas.clientWidth,h=canvas.clientHeight;
  if(!w||!h)return;
  const dpi=Math.min(window.devicePixelRatio||1,2);
  canvas.width=Math.round(w*dpi);canvas.height=Math.round(h*dpi);
  const c=canvas.getContext('2d');if(!c)return;c.scale(dpi,dpi);
  const a=state.analytics,lo=analyticsRange?Math.max(0,a.g-analyticsRange):0,hi=Math.max(lo+1,a.g);
  let i=a.points.findIndex(p=>p.g>=lo);if(i<0)i=a.points.length-1;
  let pts=a.points.slice(Math.max(0,i-1));
  if(pts.length>1&&pts[0].g<lo){const p=pts[0],q=pts[1];pts[0]={g:lo,d:p.d+(q.d-p.d)*(lo-p.g)/(q.g-p.g)};}
  let min=0,max=0;for(const p of pts){min=Math.min(min,p.d);max=Math.max(max,p.d);}
  if(min===max){min=-100;max=100;}
  const pad=(max-min)*.08;min-=pad;max+=pad;
  const L=65,R=17,T=12,B=27,W=Math.max(1,w-L-R),H=Math.max(1,h-T-B);
  const x=g=>L+(g-lo)/(hi-lo)*W,y=d=>T+(max-d)/(max-min)*H;
  c.font='10px system-ui';c.textAlign='right';c.lineWidth=1;
  for(let j=0;j<=4;j++){const v=max-(max-min)*j/4,yy=y(v);c.strokeStyle='#293a4e';c.beginPath();c.moveTo(L,yy);c.lineTo(L+W,yy);c.stroke();c.fillStyle='#a5afc0';c.fillText(fmtAnalytics(Math.round(v)),L-5,yy+3);}
  c.save();c.beginPath();c.rect(L,T,W,H);c.clip();
  c.fillStyle='rgba(73,157,233,.15)';
  for(const item of a.at){if(item.endG<lo)continue;c.fillRect(x(item.entryG),T,Math.max(1,x(item.endG)-x(item.entryG)),H);}
  if(a.active)c.fillRect(x(a.active.entryG),T,Math.max(1,x(a.g)-x(a.active.entryG)),H);
  c.strokeStyle='#7c879a';c.beginPath();c.moveTo(L,y(0));c.lineTo(L+W,y(0));c.stroke();
  c.strokeStyle='#f6cd65';c.lineWidth=1.8;c.beginPath();pts.forEach((p,j)=>j?c.lineTo(x(p.g),y(p.d)):c.moveTo(x(p.g),y(p.d)));c.stroke();
  const last=pts[pts.length-1];if(last){c.fillStyle='#f6cd65';c.beginPath();c.arc(x(last.g),y(last.d),2.5,0,Math.PI*2);c.fill();}
  c.restore();c.fillStyle='#a5afc0';c.textAlign='center';
  const ticks=Math.min(4,hi-lo);for(let j=0;j<=ticks;j++)c.fillText(fmtAnalytics(Math.round(lo+(hi-lo)*j/ticks))+'G',L+W*j/ticks,h-7);
}

installAnalytics();restoreAnalyticsSession();
els.probToggle.checked=state.settings.probability;
els.soundToggle.checked=state.settings.sound;
els.vibrateToggle.checked=state.settings.vibrate;
if(state.waiting){els.sumLine.textContent='前回の予想選択から再開';setMessage('保存した実戦を再開しました。');}
else if(state.analytics.g)setMessage('保存した実戦を再開しました。');

els.turbo10.addEventListener('click',()=>startTurbo(10));
els.turbo100.addEventListener('click',()=>startTurbo(100));
els.turboUntilHighRush.addEventListener('click',()=>startTurbo('highRush'));
els.turboUntilSuperMode.addEventListener('click',()=>startTurbo('superMode'));
els.turboStop.addEventListener('click',()=>stopTurbo(turbo.mode==='highRush'
  ?'HIGH RUSHまでの高速消化を途中停止（終了AT '+turboProgress()+'回）'
  :turbo.mode==='superMode'
    ?'94%報酬MODEまでの高速消化を途中停止（終了AT '+turboProgress()+'回）'
    :'超高速AUTOを途中停止：'+turboProgress()+' / '+turbo.target+' サイクル'));

els.startBtn.addEventListener('click',()=>{
  if(turbo.active)return;
  if(state.settings.auto){
    if(autoRunning&&autoPausedForManual)startRound();
    else if(autoRunning)stopAuto();
    else startAuto();
  }else{
    startRound();
  }
});
document.querySelectorAll('[data-choice]').forEach(b=>b.addEventListener('click',()=>{if(!turbo.active)choose(b.dataset.choice)}));
els.historyToggle.addEventListener('click',()=>{const hidden=els.historyPanel.classList.toggle('is-hidden');els.historyToggle.textContent=hidden?'詳細を見る':'詳細を閉じる'});
els.settingsBtn.addEventListener('click',()=>{if(!turbo.active)els.settingsDialog.showModal()});
els.probToggle.addEventListener('change',()=>{state.settings.probability=els.probToggle.checked;showProbability()});
els.soundToggle.addEventListener('change',()=>state.settings.sound=els.soundToggle.checked);
els.vibrateToggle.addEventListener('change',()=>state.settings.vibrate=els.vibrateToggle.checked);
els.autoToggle.addEventListener('change',()=>{
  if(turbo.active){els.autoToggle.checked=state.settings.auto;return;}
  state.settings.auto=els.autoToggle.checked;
  if(!state.settings.auto&&autoRunning)stopAuto();
  else render();
});
els.autoMode.addEventListener('change',()=>{
  if(turbo.active){els.autoMode.value=state.settings.autoMode;return;}
  state.settings.autoMode=els.autoMode.value;
  if(autoRunning)continueAuto();
  else render();
});
els.autoSpeed.addEventListener('change',()=>{
  if(turbo.active){els.autoSpeed.value=state.settings.autoSpeed;return;}
  state.settings.autoSpeed=els.autoSpeed.value;
  if(autoRunning&&!autoPausedForManual)scheduleAuto();
  render();
});
els.resetBtn.addEventListener('click',()=>{if(confirm('メダル・ゲージ・戦績をすべてリセットしますか？'))reset()});

els.autoToggle.checked=state.settings.auto;
els.autoMode.value=state.settings.autoMode;
els.autoSpeed.value=state.settings.autoSpeed;
updateTurboControls();
render();
})();
