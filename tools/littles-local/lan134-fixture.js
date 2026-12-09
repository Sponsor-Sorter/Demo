'use strict';
window.lan134QA={completions:[],voices:[]};
window.meadowWeeklyFair={getQualityBuild:()=>document.querySelector('#legacy-quality').checked?133:134};
window.meadowLittlesAccess={begin:()=>true,complete:id=>{lan134QA.completions.push(id);return true;}};
window.meadowAudio={speak:id=>lan134QA.voices.push(id),play(){},stopVoice(){}};
const localSave={};
window.meadowLittlesApp={getState:()=>localSave,save(){},notify:text=>document.querySelector('#fixture-status').textContent=text};
