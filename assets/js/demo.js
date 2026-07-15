/*
 * Ledgerline demo engine.
 * Plain browser JS on top of the FlowDash template. No backend:
 * state lives in localStorage, "AI extraction" is simulated locally.
 */
(function (window) {
  'use strict'

  var STORE_KEY = 'ledgerline_state_v1'
  var PERSONA_KEY = 'ledgerline_persona_v1'
  var DAY = 86400000,
    HOUR = 3600000,
    MIN = 60000

  // ---------- extraction templates (simulated Azure Document Intelligence) ----------
  var TEMPLATES = {
    payslip: [
      { key: 'employer', label: 'Employer', type: 'text', band: [0.94, 0.99], values: ['Brightwater Logistics Pty Ltd', 'Aurora Health Group', 'Meridian Advisory Services'] },
      { key: 'employee', label: 'Employee name', type: 'text', band: [0.95, 0.99], values: ['Jordan Hayes', 'Jordan A Hayes'] },
      { key: 'pay_period', label: 'Pay period', type: 'text', band: [0.88, 0.97], values: ['01 Jun – 14 Jun 2026', '18 May – 31 May 2026'] },
      { key: 'gross', label: 'Gross (this pay)', type: 'money', band: [0.9, 0.98], values: ['$4,615.38', '$4,230.77'] },
      { key: 'tax', label: 'PAYG withheld', type: 'money', band: [0.86, 0.96], values: ['$1,142.00', '$1,003.00'] },
      { key: 'net', label: 'Net pay', type: 'money', band: [0.9, 0.98], values: ['$3,473.38', '$3,227.77'] },
      { key: 'ytd_gross', label: 'YTD gross', type: 'money', band: [0.72, 0.9], values: ['$110,769.12', '$101,538.48'] },
      { key: 'super', label: 'Super paid', type: 'money', band: [0.68, 0.88], values: ['$530.77', '$486.54'] }
    ],
    bank_statement: [
      { key: 'holder', label: 'Account holder', type: 'text', band: [0.93, 0.99], values: ['Jordan Hayes', 'MR J HAYES'] },
      { key: 'bank', label: 'Institution', type: 'text', band: [0.95, 0.99], values: ['Commonwealth Bank', 'Westpac', 'ANZ'] },
      { key: 'bsb', label: 'BSB', type: 'id', band: [0.9, 0.98], values: ['062-000', '032-002'] },
      { key: 'account', label: 'Account number', type: 'id', band: [0.88, 0.97], values: ['1029 4471', '5581 2200'] },
      { key: 'period', label: 'Statement period', type: 'text', band: [0.85, 0.95], values: ['1 May – 31 May 2026', '1 Apr – 30 Apr 2026'] },
      { key: 'opening', label: 'Opening balance', type: 'money', band: [0.82, 0.94], values: ['$12,880.14', '$9,204.55'] },
      { key: 'closing', label: 'Closing balance', type: 'money', band: [0.82, 0.94], values: ['$14,102.68', '$12,880.14'] },
      { key: 'salary_credits', label: 'Salary credits (detected)', type: 'money', band: [0.6, 0.82], values: ['$6,946.76', '$6,455.54'] },
      { key: 'recurring', label: 'Recurring commitments', type: 'text', band: [0.55, 0.78], values: ['Rent $2,150 · Car loan $612', 'Mortgage $2,480 · Childcare $340'] }
    ],
    tax: [
      { key: 'name', label: 'Taxpayer', type: 'text', band: [0.93, 0.99], values: ['Jordan Hayes', 'Hayes, Jordan A'] },
      { key: 'fy', label: 'Financial year', type: 'text', band: [0.92, 0.99], values: ['2024–25', '2023–24'] },
      { key: 'tfn', label: 'TFN present', type: 'text', band: [0.9, 0.98], values: ['Yes (masked ***456)', 'Yes'] },
      { key: 'taxable_income', label: 'Taxable income', type: 'money', band: [0.84, 0.95], values: ['$118,450.00', '$104,900.00'] },
      { key: 'tax_paid', label: 'Tax paid', type: 'money', band: [0.8, 0.93], values: ['$29,632.00', '$24,118.00'] },
      { key: 'assessment', label: 'Notice of assessment', type: 'text', band: [0.7, 0.9], values: ['Balance $0.00 (assessed)', 'Refund $1,204.00'] }
    ],
    id: [
      { key: 'name', label: 'Full name', type: 'text', band: [0.95, 0.99], values: ['Jordan Alex Hayes'] },
      { key: 'dob', label: 'Date of birth', type: 'date', band: [0.9, 0.98], values: ['14/03/1989', '02/11/1991'] },
      { key: 'doc_type', label: 'Document type', type: 'text', band: [0.96, 0.99], values: ['NSW Driver Licence', 'AU Passport'] },
      { key: 'doc_number', label: 'Document number', type: 'id', band: [0.83, 0.95], values: ['1840 5567', 'PA294 4187'] },
      { key: 'expiry', label: 'Expiry', type: 'date', band: [0.86, 0.96], values: ['21/07/2028', '09/2031'] },
      { key: 'address', label: 'Address', type: 'text', band: [0.58, 0.8], values: ['42 Kilburn St, Newtown NSW 2042', '7/19 Foveaux St, Surry Hills NSW 2010'] }
    ]
  }

  function hash(s) {
    var h = 0
    for (var i = 0; i < s.length; i++) {
      h = (h << 5) - h + s.charCodeAt(i)
      h |= 0
    }
    return Math.abs(h)
  }

  function extract(kind, fileName) {
    var t = TEMPLATES[kind] || []
    var seed = hash(fileName + kind)
    return t.map(function (f, i) {
      var value = f.values[(seed + i) % f.values.length]
      var frac = (hash(fileName + f.key) % 1000) / 1000
      var conf = Math.round((f.band[0] + (f.band[1] - f.band[0]) * frac) * 100) / 100
      return { key: f.key, label: f.label, value: value, type: f.type, confidence: conf, edited: false }
    })
  }

  // ---------- labels / formatting ----------
  var KIND_LABEL = { payslip: 'Payslip', bank_statement: 'Bank statement', tax: 'Tax document', id: 'Identity document' }
  var KIND_ICON = { payslip: 'receipt', bank_statement: 'account_balance', tax: 'description', id: 'perm_identity' }
  var STATUS = {
    awaiting: { label: 'Awaiting upload', badge: 'badge-soft-secondary', dot: 'secondary' },
    processing: { label: 'Reading…', badge: 'badge-soft-info', dot: 'info' },
    in_review: { label: 'Ready to review', badge: 'badge-soft-warning', dot: 'warning' },
    verified: { label: 'Verified', badge: 'badge-soft-success', dot: 'success' },
    rejected: { label: 'Sent back', badge: 'badge-soft-danger', dot: 'danger' }
  }

  function money(n) {
    return '$' + Number(n).toLocaleString('en-AU', { maximumFractionDigits: 0 })
  }
  function initials(f, l) {
    return ((f || '')[0] || '') + ((l || '')[0] || '')
  }
  function relTime(ts) {
    if (!ts) return '—'
    var d = Date.now() - ts,
      m = Math.round(d / MIN)
    if (m < 1) return 'just now'
    if (m < 60) return m + 'm ago'
    var h = Math.round(m / 60)
    if (h < 24) return h + 'h ago'
    var dd = Math.round(h / 24)
    return dd === 1 ? 'yesterday' : dd + 'd ago'
  }
  function confLevel(c) {
    if (c < 0.75) return 'low'
    if (c < 0.9) return 'medium'
    return 'high'
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
    })
  }

  // ---------- seed ----------
  var reqSeq = 0
  function reqId() {
    return 'req_' + ++reqSeq
  }
  var REQ_DEF = {
    id: { label: 'Photo ID', note: 'Driver licence or passport — a clear photo is fine.' },
    payslip: { label: 'Two most recent payslips', note: 'Consecutive pay periods, please.' },
    bank_statement: { label: 'Bank statements (last 90 days)', note: 'The account your salary is paid into.' },
    tax: { label: 'Latest tax return or notice of assessment', note: '' }
  }
  var KIND_ORDER = ['id', 'payslip', 'bank_statement', 'tax']

  function buildRequirements(kinds) {
    var seen = {}
    return KIND_ORDER.filter(function (k) {
      return kinds.indexOf(k) >= 0 && !seen[k] && (seen[k] = 1)
    }).map(function (k) {
      return { id: reqId(), kind: k, label: REQ_DEF[k].label, note: REQ_DEF[k].note }
    })
  }
  function checklist() {
    return buildRequirements(KIND_ORDER)
  }
  var docSeq = 0
  function docId() {
    return 'doc_' + ++docSeq
  }
  function mkDoc(reqRef, kind, fileName, status, agoMs) {
    return {
      id: docId(),
      requirementId: reqRef,
      kind: kind,
      fileName: fileName,
      fileKind: /\.pdf$/i.test(fileName) ? 'pdf' : 'image',
      preview: null,
      status: status,
      uploadedAt: Date.now() - agoMs,
      processAt: 0,
      processedAt: status === 'processing' ? 0 : Date.now() - agoMs + 3000,
      fields: status === 'awaiting' ? [] : extract(kind, fileName),
      rejectionReason: ''
    }
  }

  function seed() {
    var jr = checklist()
    var jordan = {
      id: 'client_jordan', firstName: 'Jordan', lastName: 'Hayes', email: 'jordan.hayes@example.com',
      phone: '0412 004 118', purpose: 'Home loan — refinance', loanAmount: 640000,
      invitedAt: Date.now() - 2 * DAY, lastActivity: Date.now() - 40 * MIN,
      requirements: jr,
      documents: [mkDoc(jr[0].id, 'id', 'drivers-licence.jpg', 'verified', 2 * DAY), mkDoc(jr[1].id, 'payslip', 'payslip-jun-14.pdf', 'in_review', 40 * MIN)]
    }
    var pr = checklist()
    var priya = {
      id: 'client_priya', firstName: 'Priya', lastName: 'Nair', email: 'priya.nair@example.com',
      phone: '0433 210 887', purpose: 'First home buyer', loanAmount: 720000,
      invitedAt: Date.now() - 5 * DAY, lastActivity: Date.now() - 3 * HOUR,
      requirements: pr,
      documents: [mkDoc(pr[0].id, 'id', 'passport.jpg', 'verified', 4 * DAY), mkDoc(pr[1].id, 'payslip', 'payslip-may.pdf', 'verified', 4 * DAY), mkDoc(pr[2].id, 'bank_statement', 'cba-statement-q2.pdf', 'in_review', 3 * HOUR)]
    }
    var mr = checklist()
    var marcus = {
      id: 'client_marcus', firstName: 'Marcus', lastName: 'Bianchi', email: 'marcus.b@example.com',
      phone: '0400 771 903', purpose: 'Investment property', loanAmount: 910000,
      invitedAt: Date.now() - 9 * DAY, lastActivity: Date.now() - DAY,
      requirements: mr,
      documents: [mkDoc(mr[0].id, 'id', 'licence.jpg', 'verified', 8 * DAY), mkDoc(mr[1].id, 'payslip', 'payslip.pdf', 'verified', 8 * DAY), mkDoc(mr[2].id, 'bank_statement', 'westpac.pdf', 'verified', 7 * DAY), mkDoc(mr[3].id, 'tax', 'tax-return.pdf', 'verified', 6 * DAY)]
    }
    var er = checklist()
    var eleni = {
      id: 'client_eleni', firstName: 'Eleni', lastName: 'Costa', email: 'eleni.costa@example.com',
      phone: '0421 556 118', purpose: 'Home loan — new purchase', loanAmount: 555000,
      invitedAt: Date.now() - 6 * HOUR, lastActivity: Date.now() - 20 * MIN,
      requirements: er, documents: []
    }
    return { clients: [jordan, priya, marcus, eleni] }
  }

  // ---------- persistence ----------
  function load() {
    try {
      var raw = localStorage.getItem(STORE_KEY)
      if (raw) return JSON.parse(raw)
    } catch (e) {}
    var s = seed()
    save(s)
    return s
  }
  function save(s) {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(s))
    } catch (e) {
      // Likely quota (big image previews). Drop previews and retry once.
      try {
        s.clients.forEach(function (c) {
          c.documents.forEach(function (d) {
            d.preview = null
          })
        })
        localStorage.setItem(STORE_KEY, JSON.stringify(s))
      } catch (e2) {}
    }
  }
  function reset() {
    localStorage.removeItem(STORE_KEY)
    localStorage.removeItem(PERSONA_KEY)
  }

  // ---------- persona ----------
  function getPersona() {
    try {
      return JSON.parse(localStorage.getItem(PERSONA_KEY) || 'null')
    } catch (e) {
      return null
    }
  }
  function setPersona(p) {
    localStorage.setItem(PERSONA_KEY, JSON.stringify(p))
  }

  // ---------- queries ----------
  function getClient(s, id) {
    return s.clients.filter(function (c) {
      return c.id === id
    })[0]
  }
  function docForReq(c, reqRef) {
    return c.documents.filter(function (d) {
      return d.requirementId === reqRef
    })[0]
  }
  function progress(c) {
    var total = c.requirements.length,
      verified = 0,
      inReview = 0,
      processing = 0
    c.requirements.forEach(function (r) {
      var d = docForReq(c, r.id)
      if (!d) return
      if (d.status === 'verified') verified++
      else if (d.status === 'in_review') inReview++
      else if (d.status === 'processing') processing++
    })
    return { total: total, verified: verified, inReview: inReview, processing: processing, pct: total ? Math.round((verified / total) * 100) : 0 }
  }

  // ---------- actions ----------
  function uploadDoc(clientId, req, fileName, fileKind, preview) {
    var s = load()
    var c = getClient(s, clientId)
    if (!c) return
    var delay = 2200 + (hash(fileName + Date.now()) % 1500)
    var d = {
      id: docId(), requirementId: req.id, kind: req.kind, fileName: fileName,
      fileKind: fileKind, preview: preview || null, status: 'processing',
      uploadedAt: Date.now(), processAt: Date.now() + delay, processedAt: 0, fields: [], rejectionReason: ''
    }
    c.documents = c.documents.filter(function (x) {
      return x.requirementId !== req.id
    })
    c.documents.push(d)
    c.lastActivity = Date.now()
    save(s)
    return d.id
  }
  function tick() {
    var s = load(),
      changed = false
    s.clients.forEach(function (c) {
      c.documents.forEach(function (d) {
        if (d.status === 'processing' && d.processAt && Date.now() >= d.processAt) {
          d.status = 'in_review'
          d.processedAt = Date.now()
          d.fields = extract(d.kind, d.fileName)
          changed = true
        }
      })
    })
    if (changed) save(s)
    return changed
  }
  function updateField(clientId, dId, key, value) {
    var s = load(),
      c = getClient(s, clientId)
    if (!c) return
    var d = c.documents.filter(function (x) {
      return x.id === dId
    })[0]
    if (!d) return
    d.fields.forEach(function (f) {
      if (f.key === key) {
        f.value = value
        f.edited = true
        f.confidence = Math.max(f.confidence, 0.99)
      }
    })
    save(s)
  }
  function setStatus(clientId, dId, status, reason) {
    var s = load(),
      c = getClient(s, clientId)
    if (!c) return
    var d = c.documents.filter(function (x) {
      return x.id === dId
    })[0]
    if (!d) return
    d.status = status
    if (reason != null) d.rejectionReason = reason
    c.lastActivity = Date.now()
    save(s)
  }
  function inviteClient(input) {
    var s = load()
    var id = 'client_' + hash(input.email + Date.now())
    var reqs = input.kinds && input.kinds.length ? buildRequirements(input.kinds) : checklist()
    s.clients.unshift({
      id: id, firstName: input.firstName, lastName: input.lastName, email: input.email,
      phone: input.phone || '', purpose: input.purpose || 'Home loan', loanAmount: input.loanAmount || 0,
      invitedAt: Date.now(), lastActivity: Date.now(), requirements: reqs, documents: []
    })
    save(s)
    return id
  }

  // ---------- guards ----------
  function requireAdvisor() {
    var p = getPersona()
    if (!p || p.kind !== 'advisor') {
      location.href = 'index.html'
      return null
    }
    return p
  }
  function requireClient() {
    var p = getPersona()
    if (!p || p.kind !== 'client') {
      location.href = 'index.html'
      return null
    }
    return p
  }
  function logout() {
    localStorage.removeItem(PERSONA_KEY)
    location.href = 'index.html'
  }

  window.LG = {
    load: load, save: save, reset: reset,
    getPersona: getPersona, setPersona: setPersona,
    getClient: getClient, docForReq: docForReq, progress: progress,
    uploadDoc: uploadDoc, tick: tick, updateField: updateField, setStatus: setStatus, inviteClient: inviteClient,
    requireAdvisor: requireAdvisor, requireClient: requireClient, logout: logout,
    extract: extract, money: money, initials: initials, relTime: relTime, confLevel: confLevel, esc: esc,
    KIND_LABEL: KIND_LABEL, KIND_ICON: KIND_ICON, STATUS: STATUS
  }
})(window)
