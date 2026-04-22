/**
 * user-activity.js — Live event feed + activity charts
 */
requireAnyAuth();

var feedData = [
  { t: '14:33:01', type: 'File read',    path: '/docs/Q3_report.xlsx',      sev: 'low'  },
  { t: '14:32:45', type: 'USB mount',    path: 'External drive E: (unregistered)', sev: 'high' },
  { t: '14:30:12', type: 'Print job',    path: 'Confidential_strategy.docx', sev: 'med'  },
  { t: '14:28:00', type: 'Network out',  path: '185.220.x.x:443',           sev: 'low'  },
  { t: '14:25:33', type: 'Login',        path: 'Workstation WS-ENG-04',     sev: 'low'  },
  { t: '14:20:11', type: 'Email sent',   path: 'external@gmail.com',        sev: 'med'  },
  { t: '14:15:05', type: 'File copy',    path: '/private/ → /tmp/export/',  sev: 'high' }
];

function renderFeed() {
  var typeF = document.getElementById('filterType').value;
  var sevF  = document.getElementById('filterSev').value;
  var feed  = document.getElementById('liveFeed');
  var rows  = feedData.filter(function(e) {
    var matchType = !typeF || e.type.includes(typeF);
    var matchSev  = !sevF  || e.sev === sevF;
    return matchType && matchSev;
  });
  if (!rows.length) {
    feed.innerHTML = '<p style="font-size:13px;color:var(--text-muted);padding:8px 0">No events match current filters.</p>';
    return;
  }
  feed.innerHTML = rows.map(function(e) {
    return '<div class="feed-row">' +
      IS_DATA.sevBadge(e.sev) +
      '<span class="feed-time">' + e.t + '</span>' +
      '<span class="feed-event">' + e.type + '</span>' +
      '<span class="feed-path">' + e.path + '</span>' +
      '</div>';
  }).join('');
}

function filterFeed() { renderFeed(); }

renderFeed();

// Live updates
setInterval(function() {
  var pool = IS_DATA.LIVE_EVENTS;
  var pick = pool[Math.floor(Math.random() * pool.length)];
  feedData.unshift({ t: IS_DATA.timeStr(), type: pick.type, path: pick.path, sev: pick.sev });
  if (feedData.length > 50) feedData.pop();
  renderFeed();
}, 2500);

// Login chart
var days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
new Chart(document.getElementById('loginChart'), {
  type: 'bar',
  data: { labels: days, datasets: [{ label: 'Logins', data: [4,6,5,8,3,1,2], backgroundColor: '#b5d4f4', borderWidth: 0, borderRadius: 4 }] },
  options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { x: { ticks: { font: { size: 10 } } }, y: { ticks: { font: { size: 10 } } } } }
});

// File access chart
var hrs = Array.from({length:12}, function(_,i){ return (8+i)+':00'; });
var fileChart = new Chart(document.getElementById('fileChart'), {
  type: 'line',
  data: { labels: hrs, datasets: [{ label: 'Files', data: hrs.map(function(){ return Math.floor(Math.random()*20+2); }), borderColor: '#1d9e75', backgroundColor: 'rgba(29,158,117,.07)', tension: 0.4, pointRadius: 2, borderWidth: 1.5 }] },
  options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { x: { ticks: { font: { size: 10 } } }, y: { ticks: { font: { size: 10 } } } } }
});

setInterval(function() {
  fileChart.data.datasets[0].data.shift();
  fileChart.data.datasets[0].data.push(Math.floor(Math.random() * 22 + 1));
  fileChart.update('none');
}, 3000);
