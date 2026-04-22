/**
 * admin-threats.js — Full threat log with filters, charts and export
 */
requireAnyAuth();

var users = IS_DATA.users;
var allThreats = [];
users.forEach(function(u){
  u.events.forEach(function(e){
    allThreats.push({ ts: e.t, user: u.name, dept: u.dept, type: e.type, detail: e.detail, model: e.model, sev: e.sev, status: 'open' });
  });
});
// Add some extra synthetic threats for demo richness
allThreats.push({ ts:'09:12',user:'Sara Patel',dept:'Finance',type:'Unusual login time',detail:'Login at 06:12 AM, 3 hours before normal start', model:'XGBoost',sev:'low',status:'resolved'});
allThreats.push({ ts:'08:55',user:'Tom Grant',dept:'Operations',type:'Mass file access',detail:'142 files accessed in 5 minutes', model:'Random Forest',sev:'med',status:'open'});

// Populate dept filter
var depts = [...new Set(users.map(function(u){return u.dept;}))];
var df = document.getElementById('deptFilter');
depts.forEach(function(d){ var o=document.createElement('option'); o.value=d; o.textContent=d; df.appendChild(o); });

function renderThreats(){
  var sevF  = document.getElementById('sevFilter').value;
  var deptF = document.getElementById('deptFilter').value;
  var rows  = allThreats.filter(function(t){
    return (!sevF || t.sev===sevF) && (!deptF || t.dept===deptF);
  });
  var tbody = document.getElementById('threatBody');
  tbody.innerHTML = rows.map(function(t,i){
    var statusBadge = t.status==='resolved' ?
      '<span class="badge badge-success">Resolved</span>' :
      '<span class="badge badge-warning">Open</span>';
    return '<tr>' +
      '<td style="font-family:monospace;font-size:12px">'+t.ts+'</td>'+
      '<td><div class="user-row-info"><div class="avatar" style="width:22px;height:22px;font-size:9px">'+t.user.slice(0,2).toUpperCase()+'</div>'+t.user+'</div></td>'+
      '<td style="font-size:12px;color:var(--text-secondary)">'+t.dept+'</td>'+
      '<td style="font-weight:500">'+t.type+'</td>'+
      '<td style="font-size:12px;color:var(--text-secondary);max-width:220px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="'+t.detail+'">'+t.detail+'</td>'+
      '<td style="font-size:11px;color:var(--text-muted)">'+t.model+'</td>'+
      IS_DATA.sevBadge(t.sev).replace('<span','<td><span').replace('</span>','</span></td>')+
      '<td style="display:flex;gap:5px;align-items:center">'+statusBadge+'<button class="btn-sm" style="font-size:10px;padding:2px 7px" onclick="resolveRow(this)">Resolve</button></td>'+
      '</tr>';
  }).join('');
  if(!rows.length) tbody.innerHTML='<tr><td colspan="8" style="text-align:center;color:var(--text-muted);padding:20px">No threats match filters.</td></tr>';
}

function resolveRow(btn){ var cells=btn.closest('tr').cells; cells[7].innerHTML='<span class="badge badge-success">Resolved</span>'; btn.remove(); }

// Charts
var hrLabels = Array.from({length:12},function(_,i){return (8+i)+':00';});
var threatChart = new Chart(document.getElementById('threatTimeChart'),{
  type:'line',
  data:{labels:hrLabels,datasets:[{label:'Threats',data:hrLabels.map(function(){return Math.floor(Math.random()*5);}),borderColor:'#e24b4a',backgroundColor:'rgba(226,75,74,.07)',tension:.4,pointRadius:2,borderWidth:1.5}]},
  options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false}},scales:{x:{ticks:{font:{size:10}}},y:{ticks:{font:{size:10},stepSize:1}}}}
});
setInterval(function(){threatChart.data.datasets[0].data.shift();threatChart.data.datasets[0].data.push(Math.floor(Math.random()*6));threatChart.update('none');},3000);

var sevColors=['#e24b4a','#ef9f27','#63991a'];
var sevLabels=['High','Medium','Low'];
var sevData=[allThreats.filter(function(t){return t.sev==='high';}).length, allThreats.filter(function(t){return t.sev==='med';}).length, allThreats.filter(function(t){return t.sev==='low';}).length];
new Chart(document.getElementById('sevChart'),{
  type:'doughnut',
  data:{labels:sevLabels,datasets:[{data:sevData,backgroundColor:sevColors,borderWidth:0}]},
  options:{responsive:true,maintainAspectRatio:false,cutout:'60%',plugins:{legend:{display:false}}}
});
document.getElementById('sevLegend').innerHTML=sevLabels.map(function(l,i){
  return '<span><span class="legend-dot" style="background:'+sevColors[i]+'"></span>'+l+' ('+sevData[i]+')</span>';
}).join('');

function exportThreats(){
  var wb=XLSX.utils.book_new();
  var data=[['Timestamp','User','Department','Event Type','Details','ML Model','Severity','Status']];
  allThreats.forEach(function(t){data.push([t.ts,t.user,t.dept,t.type,t.detail,t.model,t.sev,t.status]);});
  XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(data),'Threat Log');
  XLSX.writeFile(wb,'InsiderShield_ThreatLog.xlsx');
}

renderThreats();
