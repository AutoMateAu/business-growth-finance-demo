/*
 * Injects the FlowDash navbar + sidebar shell into a page.
 * Must run AFTER demo.js and BEFORE the vendor/app scripts so that
 * material-design-kit initialises the drawer against a complete DOM.
 *
 * Page setup:
 *   <body class="layout-default" data-active="dashboard">
 *     <div class="preloader"></div>
 *     <div class="mdk-header-layout js-mdk-header-layout">
 *       <div id="lg-header"></div>
 *       <div class="mdk-header-layout__content">
 *         <div class="mdk-drawer-layout js-mdk-drawer-layout" data-push data-responsive-width="992px">
 *           <div class="mdk-drawer-layout__content page"> ...page content... </div>
 *           <div id="lg-drawer"></div>
 *         </div>
 *       </div>
 *     </div>
 */
(function () {
  var active = document.body.getAttribute('data-active') || ''
  var p = LG.getPersona() || { name: 'Sam Lusk' }
  var name = p.name || 'Sam Lusk'
  var initials = name
    .split(' ')
    .map(function (w) {
      return w[0]
    })
    .join('')
    .slice(0, 2)
    .toUpperCase()

  var logo =
    '<svg xmlns="http://www.w3.org/2000/svg" class="mr-2" fill="none" stroke="currentColor" style="width:20px" viewBox="0 0 24 24">' +
    '<path d="M4 19h16" stroke-width="2" stroke-linecap="round"/>' +
    '<path d="M6 15l4-5 3 3 5-7" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'

  var header =
    '<div id="header" class="mdk-header js-mdk-header m-0" data-fixed>' +
    '<div class="mdk-header__content">' +
    '<div class="navbar navbar-expand-sm navbar-main navbar-light bg-white border-bottom pr-0" id="navbar" data-primary>' +
    '<div class="container-fluid p-0">' +
    '<button class="navbar-toggler navbar-toggler-right d-block d-lg-none" type="button" data-toggle="sidebar"><span class="navbar-toggler-icon"></span></button>' +
    '<a href="dashboard.html" class="navbar-brand p-0 mr-3"><img src="assets/images/bgf-logo.png" alt="Business Growth Finance" class="bgf-logo bgf-logo--nav"></a>' +
    '<form class="search-form d-none d-sm-flex flex" onsubmit="return false"><button class="btn" type="submit"><i class="material-icons">search</i></button><input type="text" class="form-control" placeholder="Search clients"></form>' +
    '<ul class="nav navbar-nav d-none d-sm-flex ml-auto border-left navbar-height align-items-center">' +
    '<li class="nav-item dropdown">' +
    '<a href="#account_menu" class="nav-link dropdown-toggle" data-toggle="dropdown" data-caret="false">' +
    '<span class="mr-2 d-none d-md-flex-inline"><span class="text-body">' + LG.esc(name) + '</span></span>' +
    '<span class="avatar avatar-sm"><span class="avatar-title rounded-circle bg-primary">' + initials + '</span></span></a>' +
    '<div id="account_menu" class="dropdown-menu dropdown-menu-right">' +
    '<div class="dropdown-item-text dropdown-item-text--lh"><div><strong>' + LG.esc(name) + '</strong></div><div class="text-muted">Business Growth Finance</div></div>' +
    '<div class="dropdown-divider"></div>' +
    '<a class="dropdown-item" href="javascript:void(0)" onclick="LG.logout()"><i class="material-icons">exit_to_app</i> Sign out</a>' +
    '</div></li></ul>' +
    '</div></div></div></div>'

  function item(id, href, icon, label) {
    return (
      '<li class="sidebar-menu-item' + (active === id ? ' active' : '') + '">' +
      '<a class="sidebar-menu-button" href="' + href + '">' +
      '<i class="sidebar-menu-icon sidebar-menu-icon--left material-icons">' + icon + '</i>' +
      '<span class="sidebar-menu-text">' + label + '</span></a></li>'
    )
  }

  var drawer =
    '<div class="mdk-drawer js-mdk-drawer" id="default-drawer" data-align="start">' +
    '<div class="mdk-drawer__content">' +
    '<div class="sidebar sidebar-light sidebar-left sidebar-p-t" data-perfect-scrollbar>' +
    '<div class="sidebar-heading">Workspace</div>' +
    '<ul class="sidebar-menu">' +
    item('dashboard', 'dashboard.html', 'dvr', 'Dashboard') +
    item('clients', 'clients.html', 'contacts', 'Clients') +
    '<li class="sidebar-menu-item">' +
    '<a class="sidebar-menu-button" href="javascript:void(0)" onclick="window.LGAssistant&&LGAssistant.toggle()">' +
    '<i class="sidebar-menu-icon sidebar-menu-icon--left material-icons">comment</i>' +
    '<span class="sidebar-menu-text">Assistant</span>' +
    '<span class="badge badge-soft-primary ml-auto">AI</span></a></li>' +
    '</ul>' +
    '<div class="sidebar-block">' +
    '<a href="clients.html?invite=1" class="btn btn-primary btn-block"><i class="material-icons mr-1">person_add</i> Invite client</a>' +
    '</div>' +
    '<div class="sidebar-heading">Compliance</div>' +
    '<div class="sidebar-p-a sidebar-b-y">' +
    '<div class="d-flex align-items-center mb-1"><span class="fas fa-shield-alt text-success mr-2"></span><strong class="text-body">AU data residency</strong></div>' +
    '<small class="text-muted">Documents are processed in Azure Australia East. Nothing leaves the region.</small>' +
    '</div>' +
    '<div class="d-flex align-items-center sidebar-p-a border-top sidebar-account">' +
    '<span class="avatar avatar-sm mr-2"><span class="avatar-title rounded-circle bg-primary">' + initials + '</span></span>' +
    '<span class="flex d-flex flex-column"><strong>' + LG.esc(name) + '</strong><small class="text-muted text-uppercase">Advisor</small></span>' +
    '<a href="javascript:void(0)" class="text-muted ml-auto" title="Sign out" onclick="LG.logout()"><i class="material-icons">exit_to_app</i></a>' +
    '</div>' +
    '</div></div></div>'

  document.getElementById('lg-header').innerHTML = header
  document.getElementById('lg-drawer').innerHTML = drawer
})()
