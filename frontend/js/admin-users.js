/**
 * admin-users.js — User management table with flag/activate/modal
 */
requireAnyAuth();

var users = IS_DATA.users;

function initStats(){
  var el = document.getElementById('userStats');
  var flagged = users.filter(function(u){return u.status==='flagged';}).length;
  el.innerHTML=[
    {label:'Total users',   val:users.length,  sub:'Registered'},
    {label:'Active',        val:users.filter(function(u){return u.status==='active';}).length, sub:'Normal activity'},
    {label:'Flagged',       val:flagged,        sub:'Needs review', color:'#e24b4a'},
    {label:'High risk (75+)',val:users.filter(function(u){return u.risk>=75;}).length, sub:'Immediate action', color:'#e24b4a'}
  ].map(function(s){
    return '<div class="stat-card"><div class="stat-label">'+s.label+'</div>' +
      '<div class="stat-value"'+(s.color?' style="color:'+s.color+'"':'')+'>'+s.val+'</div>' +
      '<div class="stat-sub">'+s.sub+'</div></div>';
  }).join('');
}

function renderTable(){
  var search  = document.getElementById('userSearch').value.toLowerCase();
  var statusF = document.getElementById('statusFilter').value;
  var rows = users.filter(function(u){
    var matchName = !search || u.name.toLowerCase().includes(search) || u.dept.toLowerCase().includes(search);
    var matchStatus = !statusF || u.status === statusF;
    return matchName && matchStatus;
  });
  var tbody = document.getElementById('userTableBody');
  tbody.innerHTML = rows.map(function(u){
    var riskBar = '<div class="risk-bar-wrap" style="width:80px"><div class="risk-bar" style="width:'+u.risk+'%;background:'+IS_DATA.riskColor(u.risk)+'"></div></div>';
    return '<tr>' +
      '<td><div class="user-row-info"><div class="avatar">'+u.initials+'</div><div><div>'+u.name+'</div><div class="user-dept">'+u.email+'</div></div></div></td>'+
      '<td>'+u.dept+'</td>'+
      '<td><span style="font-weight:500;color:'+IS_DATA.riskColor(u.risk)+'">'+u.risk+'</span> '+riskBar+'</td>'+
      '<td>'+u.incidents+'</td>'+
      '<td style="font-size:12px;color:var(--text-muted)">'+u.lastActive+'</td>'+
      '<td>'+IS_DATA.statusBadge(u.status)+'</td>'+
      '<td style="display:flex;gap:6px">' +
        '<button class="btn-sm" style="font-size:11px;padding:3px 8px" onclick="viewUser('+u.id+')">View</button>' +
        '<button class="btn-sm btn-danger" style="font-size:11px;padding:3px 8px" id="flagBtn'+u.id+'" onclick="toggleFlag('+u.id+')">'+
          (u.status==='flagged'?'Unflag':'Flag')+'</button>'+
      '</td>'+
      '</tr>';
  }).join('');
  if (!rows.length) tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;color:var(--text-muted);padding:20px">No users found.</td></tr>';
}

function toggleFlag(id){
  var u = users.find(function(x){return x.id===id;});
  if(!u) return;
  u.status = u.status==='flagged' ? 'active' : 'flagged';
  renderTable();
  initStats();
}

function viewUser(id){
  var u = users.find(function(x){return x.id===id;});
  if(!u) return;
  var evHtml = u.events.length ?
    u.events.map(function(e){return '<div class="threat-event">'+IS_DATA.sevIcon(e.sev)+'<div><div class="threat-name">'+e.type+'</div><div class="threat-detail">'+e.detail+'</div><div class="threat-time">'+e.t+' — detected by '+e.model+'</div></div></div>';}).join('') :
    '<p style="font-size:13px;color:var(--text-muted)">No incidents recorded.</p>';
  document.getElementById('modalContent').innerHTML =
    '<div style="display:flex;align-items:center;gap:12px;margin-bottom:16px">' +
      '<div class="avatar avatar-lg">'+u.initials+'</div>' +
      '<div><div style="font-size:16px;font-weight:500">'+u.name+'</div>' +
        '<div style="font-size:12px;color:var(--text-muted)">'+u.dept+' — '+u.workstation+'</div></div></div>'+
    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:14px">'+
      '<div class="stat-card"><div class="stat-label">Risk score</div><div class="stat-value" style="color:'+IS_DATA.riskColor(u.risk)+'">'+u.risk+'</div></div>'+
      '<div class="stat-card"><div class="stat-label">Incidents</div><div class="stat-value">'+u.incidents+'</div></div>'+
    '</div>'+
    '<h4 style="font-size:13px;margin-bottom:8px">Threat events</h4>' + evHtml;
  document.getElementById('userModal').style.display='flex';
}

function closeModal(e){ if(e.target===e.currentTarget) document.getElementById('userModal').style.display='none'; }

function exportUsers(){
  var wb = XLSX.utils.book_new();
  var data = [['Name','Department','Email','Workstation','Risk Score','Incidents','Status','Last Active']];
  users.forEach(function(u){data.push([u.name,u.dept,u.email,u.workstation,u.risk,u.incidents,u.status,u.lastActive]);});
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(data), 'Users');
  XLSX.writeFile(wb, 'InsiderShield_Users.xlsx');
}

initStats();
renderTable();
