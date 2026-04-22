/**
 * admin-dashboard.js — Admin overview charts and stats
 */
requireAnyAuth();

var users = IS_DATA.users;

function initClock(){
  function tick(){ var el=document.getElementById('clockDisplay'); if(el) el.textContent=new Date().toLocaleString(); }
  tick(); setInterval(tick,1000);
}

function initStats(){
  var total   = users.length;
  var avgRisk = Math.round(users.reduce(function(s,u){return s+u.risk;},0)/total);
  var totalInc= users.reduce(function(s,u){return s+u.incidents;},0);
  var flagged = users.filter(function(u){return u.status==='flagged';}).length;
  var el = document.getElementById('adminStats');
  el.innerHTML = [
    {label:'Total users',    val:total,                       sub:'Monitored',        color:''},
    {label:'Avg risk score', val:avgRisk,                     sub:'Organization-wide',color:IS_DATA.riskColor(avgRisk)},
    {label:'Total incidents',val:totalInc,                    sub:'Last 24 hours',    color:''},
    {label:'Flagged users',  val:flagged,                     sub:'Require review',   color:'#e24b4a'}
  ].map(function(s){
    return '<div class="stat-card"><div class="stat-label">'+s.label+'</div>' +
      '<div class="stat-value"'+(s.color?' style="color:'+s.color+'"':'')+'>'+s.val+'</div>' +
      '<div class="stat-sub">'+s.sub+'</div></div>';
  }).join('');
}

function initOrgRisk(){
  var hrs = Array.from({length:12},function(_,i){return (8+i)+':00';});
  var colors = ['#e24b4a','#185fa5','#1d9e75'];
  var datasets = users.slice(0,3).map(function(u,i){
    return {
      label:u.name,
      data:hrs.map(function(){return Math.max(10,u.risk+Math.floor(Math.random()*20-10));}),
      borderColor:colors[i], backgroundColor:'transparent', tension:.4, pointRadius:1, borderWidth:1.5
    };
  });
  var chart = new Chart(document.getElementById('orgRiskChart'),{
    type:'line',
    data:{labels:hrs, datasets:datasets},
    options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false}},
      scales:{x:{ticks:{font:{size:9},maxTicksLimit:6,autoSkip:true}},y:{min:0,max:100,ticks:{font:{size:10}}}}}
  });
  var leg = document.getElementById('orgLegend');
  leg.innerHTML = users.slice(0,3).map(function(u,i){
    return '<span><span class="legend-dot" style="background:'+colors[i]+'"></span>'+u.name+'</span>';
  }).join('');
  setInterval(function(){
    chart.data.datasets.forEach(function(ds){ds.data.shift();ds.data.push(Math.floor(Math.random()*70+15));});
    chart.update('none');
  },2000);
}

function initDeptChart(){
  var depts = [...new Set(users.map(function(u){return u.dept;}))];
  var inc   = depts.map(function(d){return users.filter(function(u){return u.dept===d;}).reduce(function(s,u){return s+u.incidents;},0);});
  new Chart(document.getElementById('deptChart'),{
    type:'bar',
    data:{labels:depts,datasets:[{label:'Incidents',data:inc,backgroundColor:'#f09595',borderRadius:4,borderWidth:0}]},
    options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false}},
      scales:{x:{ticks:{font:{size:10}}},y:{ticks:{font:{size:10}}}}}
  });
}

function initRiskDist(){
  var high=users.filter(function(u){return u.risk>=75;}).length;
  var med =users.filter(function(u){return u.risk>=50&&u.risk<75;}).length;
  var low =users.filter(function(u){return u.risk<50;}).length;
  new Chart(document.getElementById('riskDistChart'),{
    type:'doughnut',
    data:{labels:['High','Medium','Low'],datasets:[{data:[high,med,low],backgroundColor:['#e24b4a','#ef9f27','#63991a'],borderWidth:0}]},
    options:{responsive:true,maintainAspectRatio:false,cutout:'60%',plugins:{legend:{display:true,position:'bottom',labels:{font:{size:10},boxWidth:8}}}}
  });
}

function initAlertTypes(){
  var types=['USB Mount','File Copy','Email','Login Anomaly','Privilege Escalation'];
  var cnts =[8,12,5,7,3];
  var colors=['#185fa5','#d85a30','#ba7517','#534ab7','#e24b4a'];
  new Chart(document.getElementById('alertTypeChart'),{
    type:'bar',
    data:{labels:types,datasets:[{data:cnts,backgroundColor:colors,borderWidth:0,borderRadius:4}]},
    options:{responsive:true,maintainAspectRatio:false,indexAxis:'y',plugins:{legend:{display:false}},
      scales:{x:{ticks:{font:{size:10}}},y:{ticks:{font:{size:10}}}}}
  });
  document.getElementById('alertLegend').innerHTML=types.map(function(t,i){
    return '<span><span class="legend-dot" style="background:'+colors[i]+'"></span>'+t+'</span>';
  }).join('');
}

function initTopUsers(){
  var sorted = users.slice().sort(function(a,b){return b.risk-a.risk;}).slice(0,5);
  var tbody = document.getElementById('topUsersTable');
  tbody.innerHTML = sorted.map(function(u){
    return '<tr>' +
      '<td><div class="user-row-info"><div class="avatar">'+u.initials+'</div><div>'+u.name+'<div class="user-dept">'+u.email+'</div></div></div></td>'+
      '<td>'+u.dept+'</td>'+
      '<td><span style="font-weight:500;color:'+IS_DATA.riskColor(u.risk)+'">'+u.risk+'</span>/100</td>'+
      '<td>'+u.incidents+'</td>'+
      '<td>'+IS_DATA.statusBadge(u.status)+'</td>'+
      '<td style="font-size:12px;color:var(--text-muted)">'+u.lastActive+'</td>'+
      '</tr>';
  }).join('');
}

initClock(); initStats(); initOrgRisk(); initDeptChart(); initRiskDist(); initAlertTypes(); initTopUsers();
