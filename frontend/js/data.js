/**
 * data.js — Shared data store for InsiderShield
 * Simulates the backend CERT-dataset-based ML pipeline outputs.
 */

var IS_DATA = (function () {

  var users = [
    {
      id: 1, name: 'John Doe', initials: 'JD', dept: 'Engineering',
      risk: 72, incidents: 3, status: 'flagged', lastActive: 'just now',
      email: 'john.doe@org.com', workstation: 'WS-ENG-04',
      events: [
        { t: '14:32', type: 'USB Mount',         sev: 'high', detail: 'External drive inserted at workstation WS-ENG-04', model: 'Random Forest' },
        { t: '14:10', type: 'Bulk File Copy',     sev: 'high', detail: '230 files copied to personal folder in 4 minutes', model: 'AdaBoost' },
        { t: '13:55', type: 'After-hours login',  sev: 'med',  detail: 'Login detected at 23:55, outside normal hours',    model: 'XGBoost' }
      ]
    },
    {
      id: 2, name: 'Sara Patel', initials: 'SP', dept: 'Finance',
      risk: 45, incidents: 1, status: 'active', lastActive: '5 min ago',
      email: 'sara.patel@org.com', workstation: 'WS-FIN-02',
      events: [
        { t: '13:20', type: 'Email exfiltration', sev: 'med', detail: 'Large attachment (14 MB) sent to external address', model: 'SVM' }
      ]
    },
    {
      id: 3, name: 'Mike Rhys', initials: 'MR', dept: 'HR',
      risk: 88, incidents: 7, status: 'flagged', lastActive: '2 min ago',
      email: 'mike.rhys@org.com', workstation: 'WS-HR-01',
      events: [
        { t: '14:30', type: 'Privilege escalation', sev: 'high', detail: 'Attempt to access payroll DB without permission',      model: 'Random Forest' },
        { t: '12:00', type: 'Data exfiltration',    sev: 'high', detail: '1.2 GB downloaded to external USB in 3 minutes',       model: 'AdaBoost' },
        { t: '10:15', type: 'VPN anomaly',           sev: 'med',  detail: 'Login from unusual geo-location (Tor exit node)',      model: 'KNN' },
        { t: '09:30', type: 'Unauthorised access',   sev: 'high', detail: 'Accessed restricted executive compensation files',     model: 'XGBoost' },
        { t: '09:00', type: 'USB Mount',             sev: 'med',  detail: 'Unregistered device plugged in at HR workstation',     model: 'Random Forest' }
      ]
    },
    {
      id: 4, name: 'Amy Liu', initials: 'AL', dept: 'R&D',
      risk: 20, incidents: 0, status: 'active', lastActive: '1 hr ago',
      email: 'amy.liu@org.com', workstation: 'WS-RND-07',
      events: []
    },
    {
      id: 5, name: 'Tom Grant', initials: 'TG', dept: 'Operations',
      risk: 61, incidents: 2, status: 'active', lastActive: '30 min ago',
      email: 'tom.grant@org.com', workstation: 'WS-OPS-03',
      events: [
        { t: '11:00', type: 'Unusual print job', sev: 'med', detail: 'Confidential strategy doc printed outside business hours', model: 'Naive Bayes' },
        { t: '09:45', type: 'USB Mount',         sev: 'low', detail: 'Authorized USB device connected (flagged for logging)',     model: 'Decision Tree' }
      ]
    }
  ];

  var ML_MODELS = [
    { name: 'Random Forest', acc: 97.5, color: '#185fa5' },
    { name: 'AdaBoost',      acc: 97.5, color: '#1d9e75' },
    { name: 'XGBoost',       acc: 96.1, color: '#d85a30' },
    { name: 'SVM',           acc: 93.4, color: '#ba7517' },
    { name: 'KNN',           acc: 91.0, color: '#534ab7' },
    { name: 'Naive Bayes',   acc: 89.3, color: '#d4537e' },
    { name: 'Decision Tree', acc: 88.7, color: '#0f6e56' },
    { name: 'Logistic Reg.', acc: 87.2, color: '#888780' }
  ];

  var LIVE_EVENTS = [
    { type: 'File read',     path: '/private/salary.xlsx',        sev: 'high' },
    { type: 'Network out',   path: '185.220.101.x:443',           sev: 'med'  },
    { type: 'Print job',     path: 'HR_employee_list.docx',       sev: 'med'  },
    { type: 'Email sent',    path: 'external@gmail.com',          sev: 'med'  },
    { type: 'Login',         path: 'VPN node US-East',            sev: 'low'  },
    { type: 'USB Mount',     path: 'Drive E: (unregistered)',      sev: 'high' },
    { type: 'DB query',      path: 'SELECT * FROM payroll LIMIT 0',sev: 'high' },
    { type: 'File copy',     path: '/docs/ → /tmp/export/',       sev: 'med'  }
  ];

  function timeStr() {
    var n = new Date();
    return n.getHours().toString().padStart(2,'0') + ':' +
           n.getMinutes().toString().padStart(2,'0') + ':' +
           n.getSeconds().toString().padStart(2,'0');
  }

  function riskColor(r) {
    return r >= 75 ? '#e24b4a' : r >= 50 ? '#ef9f27' : '#63991a';
  }

  function sevBadge(s) {
    if (s === 'high') return '<span class="badge badge-danger">High</span>';
    if (s === 'med')  return '<span class="badge badge-warning">Medium</span>';
    return '<span class="badge badge-info">Low</span>';
  }

  function statusBadge(s) {
    if (s === 'flagged')  return '<span class="badge badge-danger">Flagged</span>';
    if (s === 'inactive') return '<span class="badge badge-warning">Inactive</span>';
    return '<span class="badge badge-success">Active</span>';
  }

  function sevIcon(s) {
    if (s === 'high') return '<div class="threat-icon high">&#9888;</div>';
    if (s === 'med')  return '<div class="threat-icon med">&#9679;</div>';
    return '<div class="threat-icon low">&#9432;</div>';
  }

  return { users, ML_MODELS, LIVE_EVENTS, timeStr, riskColor, sevBadge, statusBadge, sevIcon };
})();
