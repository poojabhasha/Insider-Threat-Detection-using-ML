/**
 * admin-reports.js — Excel export functions for all report types
 */
requireAnyAuth();

var users = IS_DATA.users;
var exportLog = [];

function logExport(name) {
  exportLog.unshift({ name: name, time: new Date().toLocaleString() });
  var el = document.getElementById('exportHistory');
  el.innerHTML = exportLog.map(function(e) {
    return '<div class="feed-row">' +
      '<span style="font-size:13px;font-weight:500">&#10003; ' + e.name + '</span>' +
      '<span class="feed-time">' + e.time + '</span></div>';
  }).join('');
}

function styleSheet(ws) {
  /* Basic column width helper */
  return ws;
}

function exportFullReport() {
  var wb = XLSX.utils.book_new();

  /* Sheet 1 — User Risk Summary */
  var s1 = [['Name','Department','Email','Workstation','Risk Score','Risk Level','Incidents','Status','Last Active']];
  users.forEach(function(u) {
    s1.push([u.name, u.dept, u.email, u.workstation, u.risk,
      u.risk>=75?'High':u.risk>=50?'Medium':'Low', u.incidents, u.status, u.lastActive]);
  });
  var ws1 = XLSX.utils.aoa_to_sheet(s1);
  ws1['!cols'] = [{wch:18},{wch:14},{wch:24},{wch:16},{wch:12},{wch:10},{wch:10},{wch:10},{wch:16}];
  XLSX.utils.book_append_sheet(wb, ws1, 'User Risk Summary');

  /* Sheet 2 — Threat Details */
  var s2 = [['Timestamp','User','Department','Event Type','Details','ML Model','Severity']];
  users.forEach(function(u) {
    u.events.forEach(function(e) {
      s2.push([e.t, u.name, u.dept, e.type, e.detail, e.model, e.sev]);
    });
  });
  var ws2 = XLSX.utils.aoa_to_sheet(s2);
  ws2['!cols'] = [{wch:10},{wch:16},{wch:14},{wch:24},{wch:46},{wch:16},{wch:8}];
  XLSX.utils.book_append_sheet(wb, ws2, 'Threat Details');

  /* Sheet 3 — Department Summary */
  var depts = [...new Set(users.map(function(u){return u.dept;}))];
  var s3 = [['Department','Total Users','Total Incidents','Avg Risk Score','Flagged Users']];
  depts.forEach(function(d) {
    var du = users.filter(function(u){return u.dept===d;});
    s3.push([d, du.length,
      du.reduce(function(s,u){return s+u.incidents;},0),
      Math.round(du.reduce(function(s,u){return s+u.risk;},0)/du.length),
      du.filter(function(u){return u.status==='flagged';}).length]);
  });
  var ws3 = XLSX.utils.aoa_to_sheet(s3);
  ws3['!cols'] = [{wch:16},{wch:14},{wch:18},{wch:16},{wch:14}];
  XLSX.utils.book_append_sheet(wb, ws3, 'Department Summary');

  XLSX.writeFile(wb, 'InsiderShield_FullReport.xlsx');
  logExport('Full Threat Report');
}

function exportUserRisk() {
  var wb = XLSX.utils.book_new();
  var data = [['Name','Department','Email','Risk Score','Risk Level','Incidents','Status']];
  users.forEach(function(u) {
    data.push([u.name, u.dept, u.email, u.risk,
      u.risk>=75?'High':u.risk>=50?'Medium':'Low', u.incidents, u.status]);
  });
  var ws = XLSX.utils.aoa_to_sheet(data);
  ws['!cols'] = [{wch:18},{wch:14},{wch:26},{wch:12},{wch:10},{wch:10},{wch:10}];
  XLSX.utils.book_append_sheet(wb, ws, 'User Risk Summary');
  XLSX.writeFile(wb, 'InsiderShield_UserRisk.xlsx');
  logExport('User Risk Summary');
}

function exportHighRisk() {
  var wb = XLSX.utils.book_new();

  /* High-severity events */
  var s1 = [['Timestamp','User','Department','Event Type','Details','ML Model']];
  users.forEach(function(u) {
    u.events.filter(function(e){return e.sev==='high';}).forEach(function(e) {
      s1.push([e.t, u.name, u.dept, e.type, e.detail, e.model]);
    });
  });
  var ws1 = XLSX.utils.aoa_to_sheet(s1);
  ws1['!cols'] = [{wch:10},{wch:16},{wch:14},{wch:24},{wch:46},{wch:16}];
  XLSX.utils.book_append_sheet(wb, ws1, 'High-Severity Events');

  /* Flagged users */
  var s2 = [['Name','Department','Email','Risk Score','Incidents']];
  users.filter(function(u){return u.status==='flagged';}).forEach(function(u) {
    s2.push([u.name, u.dept, u.email, u.risk, u.incidents]);
  });
  var ws2 = XLSX.utils.aoa_to_sheet(s2);
  ws2['!cols'] = [{wch:18},{wch:14},{wch:26},{wch:12},{wch:12}];
  XLSX.utils.book_append_sheet(wb, ws2, 'Flagged Users');

  XLSX.writeFile(wb, 'InsiderShield_HighRisk.xlsx');
  logExport('High-Risk Incidents Report');
}

function exportDeptReport() {
  var wb = XLSX.utils.book_new();
  var depts = [...new Set(users.map(function(u){return u.dept;}))];

  /* Summary */
  var s1 = [['Department','Total Users','Total Incidents','Avg Risk Score','High Risk Users','Flagged']];
  depts.forEach(function(d) {
    var du = users.filter(function(u){return u.dept===d;});
    s1.push([d, du.length,
      du.reduce(function(s,u){return s+u.incidents;},0),
      Math.round(du.reduce(function(s,u){return s+u.risk;},0)/du.length),
      du.filter(function(u){return u.risk>=75;}).length,
      du.filter(function(u){return u.status==='flagged';}).length]);
  });
  var ws1 = XLSX.utils.aoa_to_sheet(s1);
  ws1['!cols'] = [{wch:16},{wch:14},{wch:18},{wch:16},{wch:16},{wch:10}];
  XLSX.utils.book_append_sheet(wb, ws1, 'Department Summary');

  /* Per-department incidents */
  var s2 = [['Department','User','Event Type','Severity','Timestamp']];
  depts.forEach(function(d) {
    users.filter(function(u){return u.dept===d;}).forEach(function(u) {
      u.events.forEach(function(e) {
        s2.push([d, u.name, e.type, e.sev, e.t]);
      });
    });
  });
  var ws2 = XLSX.utils.aoa_to_sheet(s2);
  ws2['!cols'] = [{wch:14},{wch:16},{wch:24},{wch:10},{wch:10}];
  XLSX.utils.book_append_sheet(wb, ws2, 'Per-Department Incidents');

  XLSX.writeFile(wb, 'InsiderShield_DeptReport.xlsx');
  logExport('Department Report');
}
