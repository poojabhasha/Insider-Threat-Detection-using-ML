/**
 * user-threats.js — Threat analysis charts and anomaly table
 */
requireAnyAuth();

var u = IS_DATA.users[0];

// Risk gauge
var score = u.risk;
new Chart(document.getElementById('riskGauge'), {
  type: 'doughnut',
  data: {
    labels: ['Risk', 'Safe'],
    datasets: [{ data: [score, 100 - score], backgroundColor: [IS_DATA.riskColor(score), '#f1efe8'], borderWidth: 0 }]
  },
  options: {
    responsive: true, maintainAspectRatio: false,
    cutout: '72%', rotation: -90, circumference: 180,
    plugins: { legend: { display: false } }
  }
});
document.getElementById('riskLabel').innerHTML =
  'Score: <b style="color:' + IS_DATA.riskColor(score) + '">' + score + '</b> / 100 — ' + IS_DATA.sevBadge(score >= 75 ? 'high' : score >= 50 ? 'med' : 'low') + ' risk';

// Detection methods
var detColors = ['#185fa5','#1d9e75','#d85a30','#ba7517'];
var detLabels = ['Random Forest','AdaBoost','XGBoost','SVM'];
new Chart(document.getElementById('detectionChart'), {
  type: 'doughnut',
  data: { labels: detLabels, datasets: [{ data: [38,28,22,12], backgroundColor: detColors, borderWidth: 0 }] },
  options: { responsive: true, maintainAspectRatio: false, cutout: '60%', plugins: { legend: { display: false } } }
});
var detLegend = document.getElementById('detLegend');
detLegend.innerHTML = detLabels.map(function(l,i){
  return '<span><span class="legend-dot" style="background:' + detColors[i] + '"></span>' + l + '</span>';
}).join('');

// Model accuracy
var wrap = document.getElementById('modelAccWrap');
wrap.innerHTML = IS_DATA.ML_MODELS.map(function(m) {
  return '<div class="model-row"><div class="model-label-row"><span>' + m.name + '</span><span>' + m.acc + '%</span></div>' +
    '<div class="model-bar-wrap"><div class="model-bar" style="width:' + m.acc + '%;background:' + m.color + '"></div></div></div>';
}).join('');

// Anomaly table
var tbody = document.getElementById('anomalyBody');
var anoms = u.events.length ? u.events : [{ t: '--', type: 'No anomalies', sev: 'low', detail: 'Behaviour within normal parameters', model: 'N/A' }];
tbody.innerHTML = anoms.map(function(a) {
  return '<tr>' +
    '<td>' + a.t + '</td>' +
    '<td style="font-weight:500">' + a.type + '</td>' +
    '<td style="color:var(--text-secondary);font-size:12px">' + a.detail + '</td>' +
    '<td style="font-size:12px;color:var(--text-muted)">' + a.model + '</td>' +
    '<td>' + IS_DATA.sevBadge(a.sev) + '</td>' +
    '<td><button class="btn-sm" style="font-size:11px;padding:3px 10px" onclick="ack(this)">Acknowledge</button></td>' +
    '</tr>';
}).join('');

function ack(btn) {
  btn.textContent = 'Acknowledged';
  btn.disabled = true;
  btn.style.opacity = '0.4';
  var td = btn.closest('tr').cells[6];
  if (td) td.innerHTML = '<span class="badge badge-success">Resolved</span>';
}
