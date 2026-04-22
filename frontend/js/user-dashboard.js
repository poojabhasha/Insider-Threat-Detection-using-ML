/**
 * user-dashboard.js — Logic for the user dashboard page
 */
requireAnyAuth();

var charts = {};
var u = IS_DATA.users[0];

function initClock() {
  function tick() {
    var el = document.getElementById('clockDisplay');
    if (el) el.textContent = new Date().toLocaleString();
  }
  tick(); setInterval(tick, 1000);
}

function initStats() {
  document.getElementById('greetHeading').textContent =
    'Welcome back, ' + u.name;
  document.getElementById('riskScore').textContent = u.risk;
  document.getElementById('riskScore').style.color = IS_DATA.riskColor(u.risk);
  document.getElementById('riskBar').style.width = u.risk + '%';
  document.getElementById('riskBar').style.background = IS_DATA.riskColor(u.risk);
  document.getElementById('incidentCount').textContent = u.incidents;
}

function initBehavChart() {
  var hours = Array.from({length: 24}, function(_, i) { return i + ':00'; });
  var behav = hours.map(function(_, i) {
    return Math.max(5, Math.floor(Math.random() * 55 + 10));
  });
  behav[14] = u.risk + 15; behav[13] = u.risk + 5;
  var ctx = document.getElementById('behavChart');
  charts.behav = new Chart(ctx, {
    type: 'line',
    data: {
      labels: hours,
      datasets: [{
        label: 'Behaviour score',
        data: behav,
        borderColor: '#378add',
        backgroundColor: 'rgba(55,138,221,.07)',
        tension: 0.4, pointRadius: 2, borderWidth: 1.5
      }]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        x: { ticks: { font: { size: 10 }, maxTicksLimit: 8, autoSkip: true } },
        y: { min: 0, max: 100, ticks: { font: { size: 10 } } }
      }
    }
  });
  // Real-time update every 2 s
  setInterval(function() {
    if (!charts.behav) return;
    charts.behav.data.datasets[0].data.shift();
    charts.behav.data.datasets[0].data.push(Math.floor(Math.random() * 70 + 10));
    charts.behav.update('none');
    var fc = document.getElementById('fileCount');
    if (fc && Math.random() > 0.6) fc.textContent = parseInt(fc.textContent) + 1;
  }, 2000);
}

function initPieChart() {
  var labels = ['File access', 'Logins', 'USB', 'Network', 'Email'];
  var colors = ['#378add', '#1d9e75', '#d85a30', '#ba7517', '#d4537e'];
  var data   = [38, 22, 12, 18, 10];
  new Chart(document.getElementById('activityPie'), {
    type: 'doughnut',
    data: { labels: labels, datasets: [{ data: data, backgroundColor: colors, borderWidth: 0 }] },
    options: { responsive: true, maintainAspectRatio: false, cutout: '65%', plugins: { legend: { display: false } } }
  });
  var legend = document.getElementById('pieLegend');
  legend.innerHTML = labels.map(function(l, i) {
    return '<span><span class="legend-dot" style="background:' + colors[i] + '"></span>' + l + ' ' + data[i] + '%</span>';
  }).join('');
}

function initEvents() {
  var el = document.getElementById('recentEvents');
  if (!u.events.length) {
    el.innerHTML = '<p style="font-size:13px;color:var(--text-muted);padding:8px 0">No recent threat events.</p>';
    return;
  }
  el.innerHTML = u.events.map(function(ev) {
    return '<div class="threat-event">' + IS_DATA.sevIcon(ev.sev) +
      '<div><div class="threat-name">' + ev.type +
      ' <span class="threat-time">' + ev.t + '</span></div>' +
      '<div class="threat-detail">' + ev.detail + '</div></div></div>';
  }).join('');
}

initClock();
initStats();
initBehavChart();
initPieChart();
initEvents();
