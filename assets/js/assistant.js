/*
 * Business Growth Finance — docked AI assistant panel.
 * Injects a slide-in right-hand panel + launcher on advisor pages.
 * The "AI" is pattern-matched locally (demo); in production this is
 * Claude / Azure OpenAI reading the free-text command.
 *
 * Include AFTER demo.js. Exposes window.LGAssistant = { open, close, toggle }.
 */
(function () {
  if (window.LGAssistant) return

  // ---- inject DOM ----
  var backdrop = document.createElement('div')
  backdrop.className = 'lg-asst__backdrop'

  var fab = document.createElement('button')
  fab.className = 'lg-fab'
  fab.title = 'Ask the assistant'
  fab.innerHTML = '<span class="fas fa-magic"></span>'

  var panel = document.createElement('div')
  panel.className = 'lg-asst'
  panel.innerHTML =
    '<div class="lg-asst__head">' +
    '<span class="avatar avatar-sm"><span class="avatar-title rounded-circle bg-primary"><span class="fas fa-magic"></span></span></span>' +
    '<div class="flex"><div class="font-weight-bold" style="line-height:1.1">Assistant</div><small class="text-muted">Type a request in plain English</small></div>' +
    '<button class="btn btn-sm btn-light" id="lg-asst-close" title="Close"><i class="material-icons">close</i></button>' +
    '</div>' +
    '<div class="lg-asst__body" id="lg-asst-thread"></div>' +
    '<div class="lg-asst__foot">' +
    '<div class="d-flex flex-wrap mb-2" id="lg-asst-suggest" style="gap:.4rem"></div>' +
    '<div class="input-group input-group-merge">' +
    '<input id="lg-asst-cmd" type="text" class="form-control form-control-appended" placeholder="Set up a refinance for…" autocomplete="off">' +
    '<div class="input-group-append"><button class="btn btn-primary" id="lg-asst-send"><i class="material-icons">send</i></button></div>' +
    '</div>' +
    '<p class="text-center text-muted mt-2 mb-0"><small>Demo — pattern-matched locally. Real build: Claude / Azure OpenAI.</small></p>' +
    '</div>'

  document.body.appendChild(backdrop)
  document.body.appendChild(fab)
  document.body.appendChild(panel)

  var thread = panel.querySelector('#lg-asst-thread')
  var greeted = false

  // ---- open/close ----
  function open() {
    panel.classList.add('is-open')
    backdrop.classList.add('is-open')
    document.body.classList.add('lg-asst-open')
    if (!greeted) {
      greeted = true
      var who = (LG.getPersona() || {}).name || 'there'
      bubble('ai', 'Hi ' + LG.esc(who.split(' ')[0]) + ' 👋 Just off a call? Tell me who the client is and what you need — I’ll create their file and send the upload request.')
    }
    setTimeout(function () {
      var i = panel.querySelector('#lg-asst-cmd')
      if (i) i.focus()
    }, 300)
  }
  function close() {
    panel.classList.remove('is-open')
    backdrop.classList.remove('is-open')
    document.body.classList.remove('lg-asst-open')
  }
  function toggle() {
    panel.classList.contains('is-open') ? close() : open()
  }

  fab.addEventListener('click', open)
  backdrop.addEventListener('click', close)
  panel.querySelector('#lg-asst-close').addEventListener('click', close)
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') close()
  })

  // ---- chat rendering ----
  function bubble(who, html) {
    var ai = who === 'ai'
    var wrap = document.createElement('div')
    wrap.className = 'lg-msg ' + (ai ? 'lg-msg--ai' : 'lg-msg--me')
    wrap.innerHTML =
      (ai ? '<span class="avatar avatar-sm"><span class="avatar-title rounded-circle bg-primary"><span class="fas fa-magic"></span></span></span>' : '') +
      '<div class="lg-msg__bubble">' + html + '</div>'
    thread.appendChild(wrap)
    wrap.scrollIntoView({ behavior: 'smooth', block: 'end' })
    return wrap
  }
  function typing() {
    var wrap = document.createElement('div')
    wrap.className = 'lg-msg lg-msg--ai'
    wrap.innerHTML =
      '<span class="avatar avatar-sm"><span class="avatar-title rounded-circle bg-primary"><span class="fas fa-magic"></span></span></span>' +
      '<div class="lg-msg__bubble"><span class="lg-typing"><span></span><span></span><span></span></span></div>'
    thread.appendChild(wrap)
    wrap.scrollIntoView({ behavior: 'smooth', block: 'end' })
    return wrap
  }

  // ---- the "AI": parse a natural-language command ----
  var KIND_WORDS = [
    ['id', /\b(id|identity|licence|license|passport|driver'?s?)\b/i],
    ['payslip', /\b(payslip|pay slip|payslips|income|salary|wage|wages)\b/i],
    ['bank_statement', /\b(bank|statement|statements|transactions?)\b/i],
    ['tax', /\b(tax|notice of assessment|noa|tax return|group cert)\b/i]
  ]
  function parse(text) {
    var t = text.trim()
    var low = t.toLowerCase()
    var email = (t.match(/[\w.+-]+@[\w-]+\.[\w.-]+/) || [null])[0]
    var name = null
    var m =
      t.match(/(?:for|client|applicant|borrower|named|call(?:ed)?)\s+([A-Z][a-zA-Z'’-]+(?:\s+[A-Z][a-zA-Z'’-]+)?)/) ||
      t.match(/\b([A-Z][a-z]+\s+[A-Z][a-z]+)\b/)
    if (m) name = m[1]

    var purpose = /refinanc/i.test(low)
      ? 'Home loan — refinance'
      : /first home/i.test(low)
        ? 'First home buyer'
        : /invest/i.test(low)
          ? 'Investment property'
          : /(personal|car|asset|equipment)/i.test(low)
            ? 'Personal / asset finance'
            : /(purchase|buying|buy a|new home)/i.test(low)
              ? 'Home loan — new purchase'
              : 'Home loan'

    var kinds = []
    if (/\b(all|everything|full|standard|usual|the lot|complete)\b/i.test(low)) {
      kinds = ['id', 'payslip', 'bank_statement', 'tax']
    } else {
      KIND_WORDS.forEach(function (k) {
        if (k[1].test(low)) kinds.push(k[0])
      })
    }
    var kindsGiven = kinds.length > 0
    if (!kindsGiven) kinds = ['id', 'payslip', 'bank_statement', 'tax']

    var loan = null
    var lm = t.match(/\$?\s?([0-9][0-9,]{3,})(?:\s?k)?/i)
    if (lm && /(loan|borrow|amount|\$)/i.test(low)) loan = Number(lm[1].replace(/,/g, ''))

    var isStatus =
      /(status|outstanding|waiting on|what.*(left|need|missing|outstanding)|chasing|progress|up to)/i.test(low) &&
      !/(set up|create|new|start|onboard|invite|request|send)/i.test(low)

    return { intent: isStatus ? 'status' : name || email ? 'create' : 'help', name: name, email: email, purpose: purpose, kinds: kinds, kindsGiven: kindsGiven, loan: loan }
  }

  function docList(kinds) {
    return kinds
      .map(function (k) {
        return LG.KIND_LABEL[k]
      })
      .join(', ')
      .replace(/, ([^,]*)$/, ' and $1')
  }

  function handle(text) {
    var p = parse(text)

    if (p.intent === 'help') {
      return (
        "I can set a client up after a call. Tell me who it's for and what you need — e.g. " +
        '<em>“Start a home loan for Daniel Osei, daniel@email.com — ID, two payslips and 90 days of bank statements.”</em>' +
        ' Or ask <em>“What’s outstanding for Priya?”</em>'
      )
    }

    if (p.intent === 'status') {
      var s = LG.load()
      var q = (p.name || '').toLowerCase()
      var c = s.clients.filter(function (x) {
        return (x.firstName + ' ' + x.lastName).toLowerCase().indexOf(q) >= 0
      })[0]
      if (!c) return "I couldn't find a client called <strong>" + LG.esc(p.name || '—') + '</strong>. Check the <a href="clients.html">clients list</a>?'
      var awaiting = [],
        review = 0,
        verified = 0
      c.requirements.forEach(function (r) {
        var d = LG.docForReq(c, r.id)
        if (!d || d.status === 'awaiting' || d.status === 'rejected') awaiting.push(r.label)
        else if (d.status === 'in_review') review++
        else if (d.status === 'verified') verified++
      })
      return (
        '<strong>' + LG.esc(c.firstName + ' ' + c.lastName) + '</strong> — ' + c.purpose + '<br>' +
        '✅ ' + verified + ' verified · 🕑 ' + review + ' ready to review<br>' +
        (awaiting.length ? '📮 Waiting on: ' + LG.esc(awaiting.join(', ')) : '🎉 Everything is in.') +
        '<br><br><a href="client.html?id=' + c.id + '">Open ' + LG.esc(c.firstName) + '’s file →</a>'
      )
    }

    // create
    var first = 'New',
      last = 'Client'
    if (p.name) {
      var parts = p.name.split(/\s+/)
      first = parts[0]
      last = parts.slice(1).join(' ')
    }
    var email = p.email
    var madeEmail = false
    if (!email) {
      email = (first + '.' + (last || 'client')).toLowerCase().replace(/[^a-z.]/g, '') + '@example.com'
      madeEmail = true
    }
    var id = LG.inviteClient({
      firstName: first,
      lastName: last,
      email: email,
      purpose: p.purpose,
      loanAmount: p.loan || 0,
      kinds: p.kinds
    })
    return (
      'Done. ✅<br><br>' +
      'Created a file for <strong>' + LG.esc((first + ' ' + last).trim()) + '</strong> (' + p.purpose + '), ' +
      'emailed <strong>' + LG.esc(email) + '</strong> a secure upload link' + (madeEmail ? ' <span class="text-muted">(placeholder email)</span>' : '') + ', ' +
      'and requested: <strong>' + docList(p.kinds) + '</strong>' + (p.kindsGiven ? '' : ' <span class="text-muted">(standard set)</span>') + '.' +
      (p.loan ? '<br>Loan amount noted: <strong>' + LG.money(p.loan) + '</strong>.' : '') +
      '<br><br><a href="client.html?id=' + id + '">Open ' + LG.esc(first) + '’s file →</a>'
    )
  }

  function send(text) {
    if (!text.trim()) return
    bubble('me', LG.esc(text))
    var t = typing()
    setTimeout(function () {
      t.remove()
      bubble('ai', handle(text))
    }, 800)
  }

  var input = panel.querySelector('#lg-asst-cmd')
  panel.querySelector('#lg-asst-send').addEventListener('click', function () {
    send(input.value)
    input.value = ''
    input.focus()
  })
  input.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') {
      e.preventDefault()
      send(input.value)
      input.value = ''
    }
  })

  // suggestion chips
  var SUGGESTIONS = [
    'Refinance for Sarah Chen, sarah@email.com — ID, 2 payslips, bank statements',
    'First-home buyer Tom Reid — the full set',
    "What's outstanding for Priya?"
  ]
  var sug = panel.querySelector('#lg-asst-suggest')
  SUGGESTIONS.forEach(function (sTxt) {
    var b = document.createElement('button')
    b.className = 'lg-suggest'
    b.textContent = sTxt.length > 34 ? sTxt.slice(0, 32) + '…' : sTxt
    b.title = sTxt
    b.addEventListener('click', function () {
      send(sTxt)
    })
    sug.appendChild(b)
  })

  window.LGAssistant = { open: open, close: close, toggle: toggle }
})()
